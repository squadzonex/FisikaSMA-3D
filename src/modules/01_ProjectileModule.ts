import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { VectorArrow, TrailLine, disposeHierarchy } from '../utils/PhysicsHelpers';

export class ProjectileModule implements SimulationModule {
  public id = '01_projectile';
  public number = 1;
  public title = 'Gerak Parabola & Hambatan Udara';
  public subtitle = 'Kinematika 2 Dimensi & Balistik';
  public grade = 'X' as const;
  public category = 'Kinematika & Dinamika';
  public description = 'Simulasi lintasan peluru dengan sudut elevasi, kecepatan awal, hambatan udara, dan pantulan lantai berkoefisien restitusi.';

  private rootGroup = new THREE.Group();
  private cannonGroup = new THREE.Group();
  private barrelMesh!: THREE.Mesh;
  private projectileMesh!: THREE.Mesh;
  private velocityArrow!: VectorArrow;
  private vxArrow!: VectorArrow;
  private vyArrow!: VectorArrow;
  private trail!: TrailLine;

  // State
  private posX = 0;
  private posY = 0;
  private posZ = 0;
  private velX = 0;
  private velY = 0;
  private velZ = 0;
  private flightTime = 0;
  private isLaunched = false;
  private maxHeightReached = 0;
  private maxRangeReached = 0;
  private mass = 1.0; // kg

  public getDefaultParams(): Record<string, any> {
    return {
      angle: 45,
      v0: 18,
      gravity: 9.8,
      airResistance: 0.05,
      restitution: 0.6,
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      { key: 'angle', label: 'Sudut Elevasi (θ)', type: 'slider', min: 5, max: 85, step: 1, unit: '°', defaultValue: 45 },
      { key: 'v0', label: 'Kecepatan Awal (v₀)', type: 'slider', min: 5, max: 35, step: 1, unit: 'm/s', defaultValue: 18 },
      { key: 'gravity', label: 'Percepatan Gravitasi (g)', type: 'slider', min: 1.6, max: 20.0, step: 0.2, unit: 'm/s²', defaultValue: 9.8 },
      { key: 'airResistance', label: 'Koefisien Hambatan Udara (k)', type: 'slider', min: 0.0, max: 0.2, step: 0.01, unit: '', defaultValue: 0.05 },
      { key: 'restitution', label: 'Koefisien Restitusi Pantul (e)', type: 'slider', min: 0.0, max: 0.85, step: 0.05, unit: '', defaultValue: 0.6 },
      { key: 'fire', label: 'Luncurkan Peluru', type: 'button', defaultValue: '', actionName: 'fire' },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Gerak Parabola (Gerak Peluru)',
      topic: 'Kinematika 2 Dimensi',
      concept:
        'Gerak parabola adalah perpaduan dua gerak sekaligus yang saling tegak lurus: Gerak Lurus Beraturan (GLB) pada sumbu horizontal (X) dan Gerak Lurus Berubah Beraturan (GLBB) diperlambat/dipercepat pada sumbu vertikal (Y) di bawah pengaruh percepatan gravitasi.',
      formulas: [
        { name: 'Kecepatan Awal X & Y', formula: 'v_{0x} = v_0 \\cos\\theta, \\quad v_{0y} = v_0 \\sin\\theta', description: 'Dekomposisi vektor kecepatan awal' },
        { name: 'Ketinggian Maksimum', formula: 'h_{max} = \\frac{v_0^2 \\sin^2\\theta}{2g}', description: 'Titik tertinggi saat kecepatan vertikal vy = 0' },
        { name: 'Jarak Terjauh (X max)', formula: 'X_{max} = \\frac{v_0^2 \\sin(2\\theta)}{g}', description: 'Jangkauan terjauh di permukaan tanah' },
        { name: 'Hambatan Udara', formula: '\\vec{F}_{drag} = -k |\\vec{v}| \\vec{v}', description: 'Gaya gesek fluida udara berlawanan arah gerak' },
      ],
      realWorldApplication: 'Balistik militer, lemparan bola basket, tembakan roket air, dan lintasan air mancur taman.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);

    // Camera optimal view
    camera.position.set(-5, 8, 22);

    // 1. Cannon Model (Turntable base, mount struts, tilting barrel)
    const baseGeo = new THREE.CylinderGeometry(1.0, 1.2, 0.4, 24);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.7 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = 0.2;
    this.cannonGroup.add(base);

    // Wheel accents
    const wheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.2, 16);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
    const wheel1 = new THREE.Mesh(wheelGeo, wheelMat);
    wheel1.rotation.z = Math.PI / 2;
    wheel1.position.set(0, 0.5, 0.8);
    const wheel2 = wheel1.clone();
    wheel2.position.set(0, 0.5, -0.8);
    this.cannonGroup.add(wheel1, wheel2);

    // Barrel
    const barrelGeo = new THREE.CylinderGeometry(0.24, 0.32, 2.2, 24);
    barrelGeo.translate(0, 1.1, 0); // pivot at base
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.25 });
    this.barrelMesh = new THREE.Mesh(barrelGeo, barrelMat);
    this.barrelMesh.position.set(0, 0.5, 0);
    this.cannonGroup.add(this.barrelMesh);

    this.rootGroup.add(this.cannonGroup);

    // 2. Projectile Sphere
    const projGeo = new THREE.SphereGeometry(0.22, 24, 24);
    const projMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.9,
      roughness: 0.2,
      emissive: 0xd97706,
      emissiveIntensity: 0.3,
    });
    this.projectileMesh = new THREE.Mesh(projGeo, projMat);
    this.projectileMesh.castShadow = true;
    this.projectileMesh.position.set(0, 0.5, 0);
    this.rootGroup.add(this.projectileMesh);

    // 3. Trail line
    this.trail = new TrailLine(300, 0x38bdf8);
    this.rootGroup.add(this.trail.line);

    // 4. Vector Arrows
    this.velocityArrow = new VectorArrow(0x10b981, 0.035); // Green total v
    this.vxArrow = new VectorArrow(0x3b82f6, 0.025); // Blue vx
    this.vyArrow = new VectorArrow(0xef4444, 0.025); // Red vy
    this.rootGroup.add(this.velocityArrow.group, this.vxArrow.group, this.vyArrow.group);

    this.reset(this.getDefaultParams());
  }

  public triggerAction(actionName: string, params: Record<string, any>): void {
    if (actionName === 'fire') {
      this.fire(params);
    }
  }

  private fire(params: Record<string, any>): void {
    const angleRad = (params.angle * Math.PI) / 180;
    const barrelLength = 2.2;
    this.posX = Math.cos(angleRad) * barrelLength;
    this.posY = 0.5 + Math.sin(angleRad) * barrelLength;
    this.posZ = 0;

    this.velX = params.v0 * Math.cos(angleRad);
    this.velY = params.v0 * Math.sin(angleRad);
    this.velZ = 0;

    this.flightTime = 0;
    this.maxHeightReached = this.posY;
    this.maxRangeReached = 0;
    this.isLaunched = true;
    this.trail.clear();
  }

  public reset(params: Record<string, any>): void {
    this.isLaunched = false;
    this.flightTime = 0;
    this.maxHeightReached = 0;
    this.maxRangeReached = 0;

    const angleRad = (params.angle * Math.PI) / 180;
    this.barrelMesh.rotation.z = -(Math.PI / 2 - angleRad);

    this.posX = 0;
    this.posY = 0.5;
    this.posZ = 0;
    this.velX = 0;
    this.velY = 0;
    this.velZ = 0;

    this.projectileMesh.position.set(this.posX, this.posY, this.posZ);
    this.trail.clear();
    this.velocityArrow.group.visible = false;
    this.vxArrow.group.visible = false;
    this.vyArrow.group.visible = false;
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    const angleRad = (params.angle * Math.PI) / 180;
    this.barrelMesh.rotation.z = -(Math.PI / 2 - angleRad);

    if (isRunning && this.isLaunched) {
      // Sub-stepping for physics accuracy
      const steps = 4;
      const dt = delta / steps;
      const k = params.airResistance || 0;
      const g = params.gravity || 9.8;
      const e = params.restitution ?? 0.6;

      for (let s = 0; s < steps; s++) {
        const v = Math.hypot(this.velX, this.velY);
        // Drag acceleration = -k * v * v_dir / m
        const ax = -k * v * this.velX;
        const ay = -g - k * v * this.velY;

        this.velX += ax * dt;
        this.velY += ay * dt;

        this.posX += this.velX * dt;
        this.posY += this.velY * dt;
        this.flightTime += dt;

        if (this.posY > this.maxHeightReached) this.maxHeightReached = this.posY;
        if (this.posX > this.maxRangeReached) this.maxRangeReached = this.posX;

        // Ground collision & bounce
        if (this.posY <= 0.22) {
          this.posY = 0.22;
          this.velY = -this.velY * e;
          this.velX *= 0.95; // ground friction

          // Settle if bounce is small
          if (Math.abs(this.velY) < 0.4) {
            this.velY = 0;
            if (Math.abs(this.velX) < 0.1) {
              this.velX = 0;
              this.isLaunched = false;
              break;
            }
          }
        }
      }

      this.projectileMesh.position.set(this.posX, this.posY, this.posZ);
      this.trail.addPoint(this.projectileMesh.position);

      // Vector arrows
      const origin = this.projectileMesh.position;
      const speed = Math.hypot(this.velX, this.velY);
      const scale = 0.15;

      if (speed > 0.1) {
        this.velocityArrow.set(origin, new THREE.Vector3(this.velX, this.velY, 0), speed * scale);
        this.vxArrow.set(origin, new THREE.Vector3(this.velX, 0, 0), Math.abs(this.velX) * scale);
        this.vyArrow.set(origin, new THREE.Vector3(0, this.velY, 0), Math.abs(this.velY) * scale);
      } else {
        this.velocityArrow.group.visible = false;
        this.vxArrow.group.visible = false;
        this.vyArrow.group.visible = false;
      }
    } else if (!this.isLaunched) {
      // Keep projectile inside cannon muzzle before launch
      const muzzleDist = 2.2;
      this.posX = Math.cos(angleRad) * muzzleDist;
      this.posY = 0.5 + Math.sin(angleRad) * muzzleDist;
      this.projectileMesh.position.set(this.posX, this.posY, this.posZ);
    }

    const currentSpeed = Math.hypot(this.velX, this.velY);
    const Ek = 0.5 * this.mass * currentSpeed * currentSpeed;
    const Ep = this.mass * (params.gravity || 9.8) * Math.max(0, this.posY);

    return {
      'Waktu Terbang (t)': `${this.flightTime.toFixed(2)} s`,
      'Posisi Horisontal (X)': `${this.posX.toFixed(2)} m`,
      'Ketinggian (Y)': `${this.posY.toFixed(2)} m`,
      'Kecepatan Total (v)': `${currentSpeed.toFixed(2)} m/s`,
      'Kecepatan vx': `${this.velX.toFixed(2)} m/s`,
      'Kecepatan vy': `${this.velY.toFixed(2)} m/s`,
      'Tinggi Maksimum': `${this.maxHeightReached.toFixed(2)} m`,
      'Jangkauan Terjauh': `${this.maxRangeReached.toFixed(2)} m`,
      'Energi Kinetik (Ek)': `${Ek.toFixed(1)} J`,
      'Energi Potensial (Ep)': `${Ep.toFixed(1)} J`,
      'Status': this.isLaunched ? 'Peluru Mengudara' : 'Siap Meluncur',
    };
  }

  public dispose(): void {
    this.trail.dispose();
    this.velocityArrow.dispose();
    this.vxArrow.dispose();
    this.vyArrow.dispose();
    disposeHierarchy(this.rootGroup);
  }
}
