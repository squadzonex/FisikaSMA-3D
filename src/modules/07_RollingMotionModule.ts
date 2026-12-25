import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { disposeHierarchy } from '../utils/PhysicsHelpers';
import { calcRollingMotion } from '../physics/calculations';

export class RollingMotionModule implements SimulationModule {
  public id = '07_rolling';
  public number = 7;
  public title = 'Dinamika Rotasi: Lomba Menggelinding';
  public subtitle = 'Momen Inersia & Percepatan Gerak Menggelinding Murni';
  public grade = 'XI' as const;
  public category = 'Dinamika Benda Tegar';
  public description = 'Perlombaan menggelinding murni 3 objek berbeda (Bola Pejal k=0.4, Silinder Pejal k=0.5, dan Cincin Tipis k=1.0) di bidang miring.';

  private rootGroup = new THREE.Group();
  private rampMesh!: THREE.Mesh;
  private sphereMesh!: THREE.Mesh;
  private cylinderMesh!: THREE.Mesh;
  private ringMesh!: THREE.Mesh;

  // Race state
  private isRacing = false;
  private raceTime = 0;
  private sSphere = 0;
  private sCylinder = 0;
  private sRing = 0;
  private vSphere = 0;
  private vCylinder = 0;
  private vRing = 0;
  private readonly trackDistance = 10.0;

  public getDefaultParams(): Record<string, any> {
    return {
      inclineAngle: 25,
      mass: 1.5,
      gravity: 9.8,
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      { key: 'inclineAngle', label: 'Sudut Kemiringan (θ)', type: 'slider', min: 10, max: 40, step: 1, unit: '°', defaultValue: 25 },
      { key: 'mass', label: 'Massa Benda (m)', type: 'slider', min: 0.5, max: 5.0, step: 0.5, unit: 'kg', defaultValue: 1.5 },
      { key: 'gravity', label: 'Percepatan Gravitasi (g)', type: 'slider', min: 1.6, max: 20.0, step: 0.2, unit: 'm/s²', defaultValue: 9.8 },
      { key: 'startRace', label: 'Mulai Lomba', type: 'button', defaultValue: '', actionName: 'startRace' },
      { key: 'resetRace', label: 'Kembali ke Garis Start', type: 'button', defaultValue: '', actionName: 'resetRace' },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Dinamika Rotasi & Momen Inersia Menggelinding',
      topic: 'Dinamika Rotasi Benda Tegar',
      concept:
        'Pada gerak menggelinding murni tanpa slip (v = ω·R), energi potensial gravitasi berubah menjadi dua bentuk energi kinetik: translasi (1/2 m v²) dan rotasi (1/2 I ω²). Percepatan linier benda yang menggelinding dirumuskan sebagai a = (g sinθ) / (1 + k), di mana k adalah konstanta bentuk momen inersia (I = k m R²). Karena k_bola (0.4) < k_silinder (0.5) < k_cincin (1.0), maka bola pejal selalu menang paling cepat, disusul silinder pejal, dan cincin tipis paling lambat — independen dari massa maupun jari-jari!',
      formulas: [
        { name: 'Momen Inersia', formula: 'I = k m R^2', description: 'Ukuran kelembaman benda berotasi pada porosnya' },
        { name: 'Percepatan Menggelinding', formula: 'a = \\frac{g \\sin\\theta}{1 + k}', description: 'Percepatan linier pusat massa menggelinding tanpa slip' },
        { name: 'Faktor Bentuk (k)', formula: 'k_{bola} = 0.4, \\; k_{silinder} = 0.5, \\; k_{cincin} = 1.0', description: 'Nilai konstanta geometri untuk masing-masing bentuk' },
      ],
      realWorldApplication: 'Desain roda kendaraan, bantalan bola (ball bearings), dan stabilitas putaran silinder mesin.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 10, 18);

    // 1. Wide 3-lane ramp
    const rampGeo = new THREE.BoxGeometry(10, 0.3, 12);
    const rampMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.3 });
    this.rampMesh = new THREE.Mesh(rampGeo, rampMat);
    this.rampMesh.receiveShadow = true;
    this.rootGroup.add(this.rampMesh);

    // Lane dividers
    const dividerMat = new THREE.MeshBasicMaterial({ color: 0x475569 });
    for (const z of [-2, 2]) {
      const divGeo = new THREE.BoxGeometry(10.2, 0.35, 0.08);
      const div = new THREE.Mesh(divGeo, dividerMat);
      div.position.set(0, 0.05, z);
      this.rampMesh.add(div);
    }

    // 2. Object 1: Solid Sphere (Lane 1: z = -4)
    const sphereGeo = new THREE.SphereGeometry(0.5, 24, 24);
    const sphereMat = new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.7, roughness: 0.2 });
    this.sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
    this.sphereMesh.castShadow = true;
    this.rootGroup.add(this.sphereMesh);

    // 3. Object 2: Solid Cylinder (Lane 2: z = 0)
    const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.8, 24);
    const cylMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.7, roughness: 0.2 });
    this.cylinderMesh = new THREE.Mesh(cylGeo, cylMat);
    this.cylinderMesh.rotation.x = Math.PI / 2;
    this.cylinderMesh.castShadow = true;
    this.rootGroup.add(this.cylinderMesh);

    // 4. Object 3: Thin Ring / Hoop (Lane 3: z = 4)
    const ringGeo = new THREE.TorusGeometry(0.48, 0.08, 16, 32);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.2 });
    this.ringMesh = new THREE.Mesh(ringGeo, ringMat);
    this.ringMesh.castShadow = true;
    this.rootGroup.add(this.ringMesh);

    this.reset(this.getDefaultParams());
  }

  public triggerAction(actionName: string, params: Record<string, any>): void {
    if (actionName === 'startRace') {
      this.isRacing = true;
    } else if (actionName === 'resetRace') {
      this.reset(params);
    }
  }

  public reset(_params: Record<string, any>): void {
    this.isRacing = false;
    this.raceTime = 0;
    this.sSphere = 0;
    this.sCylinder = 0;
    this.sRing = 0;
    this.vSphere = 0;
    this.vCylinder = 0;
    this.vRing = 0;
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    const angleDeg = params.inclineAngle ?? 25;
    const g = params.gravity ?? 9.8;
    const theta = (angleDeg * Math.PI) / 180;

    // Orient Ramp
    this.rampMesh.rotation.z = -theta;
    this.rampMesh.position.set(0, 3, 0);

    // Theoretical Accelerations:
    // a = (g sin theta) / (1 + k)
    const { a: aSphere } = calcRollingMotion(angleDeg, 0.4, g);
    const { a: aCylinder } = calcRollingMotion(angleDeg, 0.5, g);
    const { a: aRing } = calcRollingMotion(angleDeg, 1.0, g);

    if (isRunning && this.isRacing) {
      this.raceTime += delta;

      if (this.sSphere < this.trackDistance) {
        this.vSphere += aSphere * delta;
        this.sSphere = Math.min(this.trackDistance, this.sSphere + this.vSphere * delta);
      }
      if (this.sCylinder < this.trackDistance) {
        this.vCylinder += aCylinder * delta;
        this.sCylinder = Math.min(this.trackDistance, this.sCylinder + this.vCylinder * delta);
      }
      if (this.sRing < this.trackDistance) {
        this.vRing += aRing * delta;
        this.sRing = Math.min(this.trackDistance, this.sRing + this.vRing * delta);
      }
    }

    // Convert s along incline to 3D world positions
    const rampStartOffset = -4.5;
    const computePos = (s: number, z: number) => {
      const u = rampStartOffset + s;
      const x = u * Math.cos(theta);
      const y = 3 - u * Math.sin(theta) + 0.5;
      return new THREE.Vector3(x, y, z);
    };

    const pSphere = computePos(this.sSphere, -4);
    const pCyl = computePos(this.sCylinder, 0);
    const pRing = computePos(this.sRing, 4);

    this.sphereMesh.position.copy(pSphere);
    this.cylinderMesh.position.copy(pCyl);
    this.ringMesh.position.copy(pRing);

    // Spin rotations proportional to distance (theta_rot = s / R)
    const R = 0.5;
    this.sphereMesh.rotation.z = -this.sSphere / R;
    this.cylinderMesh.rotation.x = Math.PI / 2;
    this.cylinderMesh.rotation.z = -this.sCylinder / R;
    this.ringMesh.rotation.y = 0;
    this.ringMesh.rotation.z = -this.sRing / R;

    return {
      'Percepatan Bola Pejal (k=0.4)': `${aSphere.toFixed(2)} m/s² (Juara 1)`,
      'Percepatan Silinder Pejal (k=0.5)': `${aCylinder.toFixed(2)} m/s² (Juara 2)`,
      'Percepatan Cincin Tipis (k=1.0)': `${aRing.toFixed(2)} m/s² (Juara 3)`,
      'Waktu Balap': `${this.raceTime.toFixed(2)} s`,
      'Jarak Bola': `${this.sSphere.toFixed(2)} m`,
      'Jarak Silinder': `${this.sCylinder.toFixed(2)} m`,
      'Jarak Cincin': `${this.sRing.toFixed(2)} m`,
      'Status': this.isRacing
        ? this.sRing >= this.trackDistance ? 'Balapan Selesai!' : 'Sedang Berlomba Menggelinding'
        : 'Menunggu Start Balapan',
    };
  }

  public dispose(): void {
    disposeHierarchy(this.rootGroup);
  }
}
