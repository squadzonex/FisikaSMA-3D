import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { detectSoftwareGl, setupLabLighting, createLabGrid, disposeHierarchy } from '../utils/PhysicsHelpers';
import { SimulationModule } from '../types/physics';
import { ThemeConfig, THEMES } from '../utils/theme';

export type CameraPreset = 'perspective' | 'front' | 'side' | 'top';

export class PhysicsLabManager {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public controls: OrbitControls;
  public isSoftwareGl: boolean;

  private moduleGroup: THREE.Group;
  private currentModule: SimulationModule | null = null;
  private isRunning: boolean = true;
  private timeScale: number = 1.0;
  private animationFrameId: number = 0;
  private timeoutId: number = 0;
  private lastTime: number = 0;
  private onTelemetryCallback?: (telemetry: Record<string, any>, force?: boolean) => void;
  private currentParams: Record<string, any> = {};
  private hemiLightRef?: THREE.HemisphereLight;
  private appliedPortraitScale: number = 1.0;
  private verticalShiftFraction: number = 0.0;
  private moduleDefaultCamPos: THREE.Vector3 = new THREE.Vector3(12, 10, 16);
  private moduleDefaultTarget: THREE.Vector3 = new THREE.Vector3(0, 2.5, 0);

  constructor(container: HTMLElement) {
    this.isSoftwareGl = detectSoftwareGl();

    // Scene setup with bright, cheerful daylight studio base
    this.scene = new THREE.Scene();
    const defaultTheme = THEMES['sky-breeze'];
    this.scene.background = new THREE.Color(defaultTheme.sceneBg);
    this.scene.fog = new THREE.FogExp2(defaultTheme.fogColor, 0.012);

    // Camera setup
    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000);
    this.camera.position.set(12, 10, 16);

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.05;
    this.controls.maxDistance = 120;
    this.controls.minDistance = 2;
    this.controls.maxPolarAngle = Math.PI / 2 + 0.05; // slightly below horizon
    this.controls.target.set(0, 2.5, 0);

    // PMREM procedural environment for crisp PBR reflections
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch {
      // Fallback
    }

    // Default lighting and bright lab grid
    const lights = setupLabLighting(this.scene, this.isSoftwareGl);
    this.hemiLightRef = lights.hemiLight;
    const grid = createLabGrid(
      50,
      50,
      defaultTheme.gridCenterColor,
      defaultTheme.gridLineColor,
      defaultTheme.groundColor
    );
    this.scene.add(grid);

    // Dedicated group for the active module's 3D entities
    this.moduleGroup = new THREE.Group();
    this.moduleGroup.name = 'active-physics-module';
    this.scene.add(this.moduleGroup);

    // Handle resize
    window.addEventListener('resize', this.onWindowResize);

    // Start loop
    this.lastTime = performance.now();
    this.startLoop();
  }

  private getPortraitScale(aspect: number): number {
    if (aspect >= 1.0) return 1.0;
    // Gently pull camera back on narrow portrait screens so horizontal apparatus fits cleanly
    return Math.min(2.15, 0.92 / Math.max(aspect, 0.42));
  }

  private applyViewOffset(): void {
    const container = this.renderer.domElement.parentElement;
    if (!container) return;
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    if (width >= 640 || Math.abs(this.verticalShiftFraction) < 0.001) {
      this.camera.clearViewOffset();
    } else {
      const offsetY = Math.round(this.verticalShiftFraction * height);
      this.camera.setViewOffset(width, height, 0, offsetY, width, height);
    }
    this.camera.updateProjectionMatrix();
  }

  public setVerticalShiftFraction(fraction: number): void {
    this.verticalShiftFraction = fraction;
    this.applyViewOffset();
  }

  private applyPortraitFraming(resetBaseline = false): void {
    const targetScale = this.getPortraitScale(this.camera.aspect);
    const prevScale = resetBaseline ? 1.0 : this.appliedPortraitScale;
    const ratio = targetScale / prevScale;

    if (Math.abs(ratio - 1.0) > 0.005) {
      const offset = this.camera.position.clone().sub(this.controls.target);
      offset.multiplyScalar(ratio);
      this.camera.position.copy(this.controls.target).add(offset);
    }

    this.appliedPortraitScale = targetScale;
    this.controls.update();
  }

  private onWindowResize = () => {
    const container = this.renderer.domElement.parentElement;
    if (!container) return;
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera.aspect = width / height;
    this.renderer.setSize(width, height);
    this.applyViewOffset();
    this.applyPortraitFraming(false);
  };

  public setTelemetryCallback(callback: (telemetry: Record<string, any>, force?: boolean) => void): void {
    this.onTelemetryCallback = callback;
  }

  public loadModule(module: SimulationModule, initialParams?: Record<string, any>): void {
    // 1. Thoroughly dispose prior module to keep RAM under 6GB
    if (this.currentModule) {
      this.currentModule.dispose();
      this.currentModule = null;
    }

    // Clear module group
    while (this.moduleGroup.children.length > 0) {
      const child = this.moduleGroup.children[0];
      this.moduleGroup.remove(child);
      disposeHierarchy(child);
    }

    // 2. Set new module
    this.currentModule = module;
    this.currentParams = initialParams ? { ...initialParams } : { ...module.getDefaultParams() };

    // Set default camera perspective (unscaled baseline before module.init)
    this.camera.position.set(12, 10, 16);
    this.controls.target.set(0, 2.5, 0);
    this.appliedPortraitScale = 1.0;

    // Initialize module into moduleGroup (may set its own camera.position)
    this.currentModule.init(this.moduleGroup as unknown as THREE.Scene, this.camera, this.renderer);

    // Save module's unscaled default camera framing for accurate Reset
    this.moduleDefaultCamPos.copy(this.camera.position);
    this.moduleDefaultTarget.copy(this.controls.target);

    // Apply portrait pullback after module sets its baseline camera
    this.applyPortraitFraming(true);

    // Trigger initial frame (bypass throttle so telemetry updates immediately)
    if (this.onTelemetryCallback) {
      const initialTele = this.currentModule.update(0.016, this.currentParams, false);
      this.onTelemetryCallback(initialTele, true);
    }
  }

  public updateParams(newParams: Record<string, any>): void {
    this.currentParams = { ...this.currentParams, ...newParams };
  }

  public getParams(): Record<string, any> {
    return this.currentParams;
  }

  public triggerAction(actionName: string): void {
    if (this.currentModule && this.currentModule.triggerAction) {
      this.currentModule.triggerAction(actionName, this.currentParams);
    }
  }

  public resetSimulation(defaultParams?: Record<string, any>): void {
    if (!this.currentModule) return;

    if (defaultParams) {
      this.currentParams = { ...defaultParams };
    } else {
      this.currentParams = { ...this.currentModule.getDefaultParams() };
    }

    this.timeScale = 1.0;
    this.currentModule.reset(this.currentParams);

    // Restore module's default camera framing cleanly (preserving portrait scaling & sheet offset)
    this.camera.position.copy(this.moduleDefaultCamPos);
    this.controls.target.copy(this.moduleDefaultTarget);
    this.appliedPortraitScale = 1.0;
    this.applyPortraitFraming(true);
    this.applyViewOffset();

    // Force immediate physics mesh sync & unthrottled telemetry refresh (even when paused)
    const tele = this.currentModule.update(0, this.currentParams, false);
    if (this.onTelemetryCallback && tele) {
      this.onTelemetryCallback(tele, true);
    }
    this.renderer.render(this.scene, this.camera);
  }

  public setRunning(running: boolean): void {
    this.isRunning = running;
  }

  public getRunning(): boolean {
    return this.isRunning;
  }

  public setTimeScale(scale: number): void {
    this.timeScale = scale;
  }

  public getTimeScale(): number {
    return this.timeScale;
  }

  public setCameraPreset(preset: CameraPreset): void {
    switch (preset) {
      case 'perspective':
        this.camera.position.set(12, 10, 16);
        this.controls.target.set(0, 2.5, 0);
        break;
      case 'front':
        this.camera.position.set(0, 5, 20);
        this.controls.target.set(0, 3, 0);
        break;
      case 'side':
        this.camera.position.set(20, 5, 0);
        this.controls.target.set(0, 3, 0);
        break;
      case 'top':
        this.camera.position.set(0, 25, 0.01);
        this.controls.target.set(0, 0, 0);
        break;
    }
    this.applyPortraitFraming(true);
  }

  public setTheme(theme: ThemeConfig): void {
    if (this.scene) {
      this.scene.background = new THREE.Color(theme.sceneBg);
      this.scene.fog = new THREE.FogExp2(theme.fogColor, 0.012);
      if (this.hemiLightRef) {
        this.hemiLightRef.color.setHex(theme.hemiSkyColor);
        this.hemiLightRef.groundColor.setHex(theme.hemiGroundColor);
      }
      const existingGrid = this.scene.getObjectByName('lab-grid');
      if (existingGrid) {
        this.scene.remove(existingGrid);
        disposeHierarchy(existingGrid);
        const newGrid = createLabGrid(
          50,
          50,
          theme.gridCenterColor,
          theme.gridLineColor,
          theme.groundColor
        );
        this.scene.add(newGrid);
      }
    }
  }

  private startLoop(): void {
    const tick = () => {
      const now = performance.now();
      const rawDelta = Math.min((now - this.lastTime) / 1000, 0.1);
      this.lastTime = now;
      const effectiveDelta = rawDelta * this.timeScale;

      // Update module
      if (this.currentModule) {
        const telemetry = this.currentModule.update(effectiveDelta, this.currentParams, this.isRunning);
        if (this.onTelemetryCallback && telemetry) {
          this.onTelemetryCallback(telemetry);
        }
      }

      // Update controls
      this.controls.update();

      // Render
      this.renderer.render(this.scene, this.camera);
      (window as any).__renderCount = ((window as any).__renderCount || 0) + 1;

      // Schedule next frame
      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.animationFrameId = requestAnimationFrame(tick);
      }
    };

    (window as any).__physicsManager = this;
    // Start with immediate tick
    tick();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    let sync: WebGLSync | null = null;
    try {
      sync = gl && typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (gl) gl.flush();
    } catch {
      sync = null;
    }

    if (!sync) {
      this.timeoutId = window.setTimeout(cb, 40);
      return;
    }

    const poll = () => {
      try {
        const state = gl.getSyncParameter(sync!, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.timeoutId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync!);
          this.timeoutId = window.setTimeout(cb, 40);
        }
      } catch {
        this.timeoutId = window.setTimeout(cb, 40);
      }
    };
    this.timeoutId = window.setTimeout(poll, 5);
  }

  public dispose(): void {
    cancelAnimationFrame(this.animationFrameId);
    clearTimeout(this.timeoutId);
    window.removeEventListener('resize', this.onWindowResize);

    if (this.currentModule) {
      this.currentModule.dispose();
    }

    disposeHierarchy(this.scene);
    this.renderer.dispose();
  }
}
