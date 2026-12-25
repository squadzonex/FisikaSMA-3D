import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { disposeHierarchy } from '../utils/PhysicsHelpers';
import { calcHarmonicMotion } from '../physics/calculations';

export class HarmonicMotionModule implements SimulationModule {
  public id = '12_harmonic';
  public number = 12;
  public title = 'Getaran Harmonik Sederhana: Bandul & Pegas';
  public subtitle = 'Osilasi Harmonik Matematis & Sistem Massa-Pegas Heliks 3D';
  public grade = 'XI' as const;
  public category = 'Getaran & Gelombang';
  public description = 'Simulasi berdampingan antara bandul matematis dan sistem massa pegas spiral heliks 3D dinamis dengan variasi massa, panjang tali, konstanta pegas, dan redaman.';

  private rootGroup = new THREE.Group();
  private standGroup = new THREE.Group();

  // Pendulum elements (Left side, x = -3)
  private pendulumPivot = new THREE.Vector3(-3.5, 7.0, 0);
  private pendulumStringLine!: THREE.Line;
  private pendulumBobMesh!: THREE.Mesh;
  private theta = 0.5; // radians
  private thetaVel = 0;

  // Spring elements (Right side, x = +3)
  private springPivot = new THREE.Vector3(3.5, 7.0, 0);
  private springMesh!: THREE.Mesh;
  private springMassMesh!: THREE.Mesh;
  private springY = 4.0;
  private springVelY = 0;

  public getDefaultParams(): Record<string, any> {
    return {
      pendulumLength: 4.5,
      springConstant: 40,
      mass: 2.0,
      damping: 0.05,
      gravity: 9.8,
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      { key: 'pendulumLength', label: 'Panjang Tali Bandul (L)', type: 'slider', min: 2.0, max: 6.0, step: 0.2, unit: 'm', defaultValue: 4.5 },
      { key: 'springConstant', label: 'Konstanta Pegas (k)', type: 'slider', min: 10, max: 100, step: 5, unit: 'N/m', defaultValue: 40 },
      { key: 'mass', label: 'Massa Beban (m)', type: 'slider', min: 0.5, max: 5.0, step: 0.5, unit: 'kg', defaultValue: 2.0 },
      { key: 'damping', label: 'Koefisien Redaman (b)', type: 'slider', min: 0.0, max: 0.3, step: 0.02, unit: '', defaultValue: 0.05 },
      { key: 'gravity', label: 'Percepatan Gravitasi (g)', type: 'slider', min: 1.6, max: 20.0, step: 0.2, unit: 'm/s²', defaultValue: 9.8 },
      { key: 'resetOsc', label: 'Simpangkan Kembali', type: 'button', defaultValue: '', actionName: 'resetOsc' },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Getaran Harmonik Sederhana (GHS) & Osilasi Teredam',
      topic: 'Getaran Harmonik',
      concept:
        'Getaran harmonik sederhana adalah gerak bolak-balik di sekitar titik kesetimbangan yang terjadi karena adanya gaya pemulih (restoring force). Pada bandul matematis, gaya pemulih adalah F = -mg sinθ, sedangkan pada pegas adalah hukum Hooke F = -k·x. Periode getaran bandul hanya bergantung pada panjang tali L dan percepatan gravitasi g, sedangkan periode pegas hanya bergantung pada massa m dan konstanta pegas k.',
      formulas: [
        { name: 'Periode Bandul Matematis', formula: 'T_{bandul} = 2\\pi \\sqrt{\\frac{L}{g}}', description: 'Waktu satu getaran penuh bandul' },
        { name: 'Periode Sistem Pegas', formula: 'T_{pegas} = 2\\pi \\sqrt{\\frac{m}{k}}', description: 'Waktu satu getaran penuh pegas' },
        { name: 'Persamaan Simpangan', formula: 'y(t) = A \\cos(\\omega t + \\phi_0)', description: 'Posisi simpangan tiap saat' },
        { name: 'Kecepatan Sudut', formula: '\\omega = 2\\pi f = \\frac{2\\pi}{T}', description: 'Frekuensi sudut getaran' },
      ],
      realWorldApplication: 'Jam pendulum antik, suspensi shockbreaker mobil, seismograf pendeteksi gempa, dan gedung pencakar langit tuned mass damper.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 6, 16);

    // 1. Heavy Metal Support Stand Rig
    const standMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
    // Horizontal top beam
    const topBeamGeo = new THREE.BoxGeometry(10, 0.4, 0.6);
    const topBeam = new THREE.Mesh(topBeamGeo, standMat);
    topBeam.position.set(0, 7.2, 0);
    this.standGroup.add(topBeam);

    // Vertical pillars at ends
    const colGeo = new THREE.CylinderGeometry(0.2, 0.25, 7.2, 16);
    const col1 = new THREE.Mesh(colGeo, standMat); col1.position.set(-4.8, 3.6, 0);
    const col2 = new THREE.Mesh(colGeo, standMat); col2.position.set(4.8, 3.6, 0);
    this.standGroup.add(col1, col2);

    this.rootGroup.add(this.standGroup);

    // 2. Pendulum (Left side)
    const bobGeo = new THREE.SphereGeometry(0.5, 24, 24);
    const bobMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.8, roughness: 0.2 });
    this.pendulumBobMesh = new THREE.Mesh(bobGeo, bobMat);
    this.pendulumBobMesh.castShadow = true;
    this.rootGroup.add(this.pendulumBobMesh);

    const strGeo = new THREE.BufferGeometry().setFromPoints([
      this.pendulumPivot,
      new THREE.Vector3(-3.5, 3.0, 0),
    ]);
    const strMat = new THREE.LineBasicMaterial({ color: 0xe2e8f0, linewidth: 2 });
    this.pendulumStringLine = new THREE.Line(strGeo, strMat);
    this.rootGroup.add(this.pendulumStringLine);

    // 3. Spring System (Right side)
    const springDummyGeo = new THREE.BufferGeometry();
    const springMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });
    this.springMesh = new THREE.Mesh(springDummyGeo, springMat);
    this.springMesh.castShadow = true;
    this.rootGroup.add(this.springMesh);

    const massGeo = new THREE.CylinderGeometry(0.5, 0.55, 0.8, 24);
    const massMat = new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.7, roughness: 0.3 });
    this.springMassMesh = new THREE.Mesh(massGeo, massMat);
    this.springMassMesh.castShadow = true;
    this.rootGroup.add(this.springMassMesh);

    this.reset(this.getDefaultParams());
  }

  public triggerAction(actionName: string, params: Record<string, any>): void {
    if (actionName === 'resetOsc') {
      this.reset(params);
    }
  }

  public reset(_params: Record<string, any>): void {
    this.theta = 0.55; // 31 degrees
    this.thetaVel = 0;
    this.springY = 2.5; // stretched down
    this.springVelY = 0;
  }

  private updateHelixSpringGeometry(topY: number, bottomY: number): void {
    // Generate dynamic 3D helix curve between top and bottom
    const turns = 10;
    const radius = 0.35;
    const points: THREE.Vector3[] = [];
    const numPoints = 80;

    for (let i = 0; i <= numPoints; i++) {
      const t = i / numPoints;
      const angle = t * Math.PI * 2 * turns;
      const x = this.springPivot.x + Math.sin(angle) * radius;
      const y = topY + t * (bottomY - topY);
      const z = Math.cos(angle) * radius;
      points.push(new THREE.Vector3(x, y, z));
    }

    const curve = new THREE.CatmullRomCurve3(points);
    this.springMesh.geometry.dispose();
    this.springMesh.geometry = new THREE.TubeGeometry(curve, 70, 0.05, 8, false);
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    const L = params.pendulumLength ?? 4.5;
    const k = params.springConstant ?? 40;
    const m = params.mass ?? 2.0;
    const b = params.damping ?? 0.05;
    const g = params.gravity ?? 9.8;

    if (isRunning) {
      // 1. Pendulum Euler-Cromer integration
      // d^2(theta)/dt^2 = -(g/L) sin(theta) - (b/m) theta_vel
      const alphaPendulum = -(g / L) * Math.sin(this.theta) - (b / m) * this.thetaVel;
      this.thetaVel += alphaPendulum * delta;
      this.theta += this.thetaVel * delta;

      // 2. Spring Euler-Cromer integration
      // Equilibrium position y_eq = 7.0 - (L_unstretched + m*g/k)
      const L_unstretched = 2.5;
      const y_eq = 7.0 - (L_unstretched + (m * g) / k);
      const dy = this.springY - y_eq;
      const aSpring = (-k * dy - b * 5.0 * this.springVelY) / m;
      this.springVelY += aSpring * delta;
      this.springY += this.springVelY * delta;
    }

    // Update Pendulum 3D visuals
    const bobX = this.pendulumPivot.x + L * Math.sin(this.theta);
    const bobY = this.pendulumPivot.y - L * Math.cos(this.theta);
    this.pendulumBobMesh.position.set(bobX, bobY, 0);

    const strAttr = this.pendulumStringLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = strAttr.array as Float32Array;
    arr[0] = this.pendulumPivot.x; arr[1] = this.pendulumPivot.y; arr[2] = 0;
    arr[3] = bobX; arr[4] = bobY; arr[5] = 0;
    strAttr.needsUpdate = true;

    // Update Spring 3D visuals
    this.updateHelixSpringGeometry(7.0, this.springY + 0.4);
    this.springMassMesh.position.set(this.springPivot.x, this.springY, 0);

    // Theoretical periods
    const { T_pendulum, f_pendulum, T_spring, f_spring } = calcHarmonicMotion(L, k, m, g);

    return {
      'Periode Bandul (T)': `${T_pendulum.toFixed(2)} s`,
      'Frekuensi Bandul (f)': `${f_pendulum.toFixed(2)} Hz`,
      'Periode Pegas (T)': `${T_spring.toFixed(2)} s`,
      'Frekuensi Pegas (f)': `${f_spring.toFixed(2)} Hz`,
      'Sudut Bandul (θ)': `${((this.theta * 180) / Math.PI).toFixed(1)}°`,
      'Simpangan Pegas (y)': `${(this.springY - 4.0).toFixed(2)} m`,
      'Energi Total Osilasi': `${(0.5 * k * Math.pow(this.springY - 4.0, 2)).toFixed(2)} J`,
    };
  }

  public dispose(): void {
    disposeHierarchy(this.rootGroup);
  }
}
