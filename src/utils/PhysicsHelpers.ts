import * as THREE from 'three';

/**
 * Checks if the WebGL context is running on a software renderer (SwiftShader, llvmpipe, etc.)
 */
export function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Creates standard physics lab lighting rig:
 * - Directional Key light (warm, casts shadows)
 * - Hemisphere light (sky/ground contrast)
 * - Rim/accent light
 */
export function setupLabLighting(scene: THREE.Scene, isSoftwareGl: boolean): {
  keyLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  ambientLight: THREE.AmbientLight;
} {
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xbdd4f0, 1.15);
  hemiLight.position.set(0, 50, 0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.65);
  keyLight.position.set(15, 25, 15);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 100;
    const d = 25;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.85);
  rimLight.position.set(-15, 12, -15);
  scene.add(rimLight);

  return { keyLight, hemiLight, rimLight, ambientLight };
}

/**
 * Creates a clean bright daylight lab coordinate floor grid
 */
export function createLabGrid(
  size = 40,
  divisions = 40,
  centerColor = 0x0284c7,
  gridColor = 0xc2d7f2,
  groundColor = 0xe1edfc
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'lab-grid';

  // Ground plane to receive shadows
  const planeGeo = new THREE.PlaneGeometry(size * 1.8, size * 1.8);
  const planeMat = new THREE.MeshStandardMaterial({
    color: groundColor,
    roughness: 0.92,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const plane = new THREE.Mesh(planeGeo, planeMat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = -0.01;
  plane.receiveShadow = true;
  group.add(plane);

  // Main coordinate grid lines
  const gridHelper = new THREE.GridHelper(size, divisions, centerColor, gridColor);
  gridHelper.position.y = 0.001;
  group.add(gridHelper);

  // Subtle origin ring marker
  const originGeo = new THREE.RingGeometry(0.18, 0.25, 32);
  const originMat = new THREE.MeshBasicMaterial({ color: centerColor, side: THREE.DoubleSide });
  const originMesh = new THREE.Mesh(originGeo, originMat);
  originMesh.rotation.x = -Math.PI / 2;
  originMesh.position.y = 0.005;
  group.add(originMesh);

  return group;
}

/**
 * Creates an interactive 3D vector arrow with an optional floating label
 */
export class VectorArrow {
  public group: THREE.Group;
  private shaft: THREE.Mesh;
  private cone: THREE.Mesh;
  private material: THREE.MeshStandardMaterial;

  constructor(color: number = 0x38bdf8, radius = 0.04) {
    this.group = new THREE.Group();

    this.material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.3,
      metalness: 0.6,
      emissive: color,
      emissiveIntensity: 0.25,
    });

    const shaftGeo = new THREE.CylinderGeometry(radius, radius, 1, 16);
    shaftGeo.translate(0, 0.5, 0);
    this.shaft = new THREE.Mesh(shaftGeo, this.material);

    const headRadius = radius * 2.8;
    const headHeight = radius * 5.0;
    const coneGeo = new THREE.ConeGeometry(headRadius, headHeight, 16);
    coneGeo.translate(0, headHeight / 2, 0);
    this.cone = new THREE.Mesh(coneGeo, this.material);

    this.group.add(this.shaft);
    this.group.add(this.cone);
    this.group.visible = false;
  }

  public set(origin: THREE.Vector3, dir: THREE.Vector3, length: number): void {
    if (length <= 0.001) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;
    this.group.position.copy(origin);

    const headHeight = 0.22;
    const shaftLength = Math.max(0.01, length - headHeight);

    this.shaft.scale.set(1, shaftLength, 1);
    this.cone.position.set(0, shaftLength, 0);

    const normalizedDir = dir.clone().normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion().setFromUnitVectors(up, normalizedDir);
    this.group.quaternion.copy(quat);
  }

  public setColor(color: number): void {
    this.material.color.setHex(color);
    this.material.emissive.setHex(color);
  }

  public dispose(): void {
    this.shaft.geometry.dispose();
    this.cone.geometry.dispose();
    this.material.dispose();
  }
}

/**
 * Creates dynamic glowing trail line for moving physics bodies
 */
export class TrailLine {
  public line: THREE.Line;
  private geometry: THREE.BufferGeometry;
  private material: THREE.LineBasicMaterial;
  private maxPoints: number;
  private points: THREE.Vector3[] = [];
  private positions: Float32Array;

  constructor(maxPoints = 250, color = 0x60a5fa) {
    this.maxPoints = maxPoints;
    this.positions = new Float32Array(maxPoints * 3);
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.material = new THREE.LineBasicMaterial({
      color,
      linewidth: 2,
      transparent: true,
      opacity: 0.85,
    });
    this.line = new THREE.Line(this.geometry, this.material);
    this.line.frustumCulled = false;
  }

  public addPoint(point: THREE.Vector3): void {
    this.points.push(point.clone());
    if (this.points.length > this.maxPoints) {
      this.points.shift();
    }
    const posAttr = this.geometry.getAttribute('position') as THREE.BufferAttribute;
    const array = posAttr.array as Float32Array;
    for (let i = 0; i < this.points.length; i++) {
      array[i * 3] = this.points[i].x;
      array[i * 3 + 1] = this.points[i].y;
      array[i * 3 + 2] = this.points[i].z;
    }
    this.geometry.setDrawRange(0, this.points.length);
    posAttr.needsUpdate = true;
  }

  public clear(): void {
    this.points = [];
    this.geometry.setDrawRange(0, 0);
    const posAttr = this.geometry.getAttribute('position') as THREE.BufferAttribute;
    posAttr.needsUpdate = true;
  }

  public dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}

/**
 * Thoroughly disposes a Three.js Object3D and all its descendants to prevent RAM leaks
 */
export function disposeHierarchy(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line || child instanceof THREE.Points) {
      if (child.geometry) {
        child.geometry.dispose();
      }
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach((mat) => mat.dispose());
        } else {
          child.material.dispose();
        }
      }
    }
  });
}
