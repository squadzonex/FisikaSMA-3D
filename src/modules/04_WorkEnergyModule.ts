import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { TrailLine, disposeHierarchy } from '../utils/PhysicsHelpers';

export class WorkEnergyModule implements SimulationModule {
  public id = '04_work_energy';
  public number = 4;
  public title = 'Usaha & Kekekalan Energi (Roller Coaster 3D)';
  public subtitle = 'Konversi Energi Potensial, Kinetik & Usaha Gaya Non-Konservatif';
  public grade = 'X' as const;
  public category = 'Usaha & Energi';
  public description = 'Simulasi kereta meluncur di atas rel roller coaster lengkung 3D dengan visualisasi konversi energi potensial dan kinetik secara simultan.';

  private rootGroup = new THREE.Group();
  private trackMesh!: THREE.Mesh;
  private railMesh2!: THREE.Mesh;
  private cartMesh!: THREE.Group;
  private epBarMesh!: THREE.Mesh;
  private ekBarMesh!: THREE.Mesh;
  private trail!: TrailLine;

  private curve!: THREE.CatmullRomCurve3;
  private tParam = 0; // 0 to 1 along curve
  private currentSpeed = 0; // m/s
  private totalLength = 30; // approx curve length
  private maxHeight = 10;

  public getDefaultParams(): Record<string, any> {
    return {
      startHeight: 9.0,
      mass: 2.0,
      friction: 0.02,
      gravity: 9.8,
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      { key: 'startHeight', label: 'Ketinggian Lepas Awal (h₀)', type: 'slider', min: 4.0, max: 10.0, step: 0.5, unit: 'm', defaultValue: 9.0 },
      { key: 'mass', label: 'Massa Kereta (m)', type: 'slider', min: 1.0, max: 10.0, step: 0.5, unit: 'kg', defaultValue: 2.0 },
      { key: 'friction', label: 'Koefisien Gesek Rel (μ)', type: 'slider', min: 0.0, max: 0.1, step: 0.005, unit: '', defaultValue: 0.02 },
      { key: 'gravity', label: 'Percepatan Gravitasi (g)', type: 'slider', min: 1.6, max: 20.0, step: 0.2, unit: 'm/s²', defaultValue: 9.8 },
      { key: 'resetRide', label: 'Lepas Kereta dari Atas', type: 'button', defaultValue: '', actionName: 'resetRide' },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Hukum Kekekalan Energi Mekanik',
      topic: 'Usaha dan Energi',
      concept:
        'Jika hanya gaya gravitasi (gaya konservatif) yang bekerja pada suatu sistem terisolasi, maka Energi Mekanik total sistem selalu bernilai konstan (Em = Ep + Ek = konstan). Jika terdapat gaya gesek (gaya non-konservatif), energi mekanik berkurang sebesar usaha yang dilakukan oleh gesekan (Wgesek = ΔEm) dan berubah menjadi energi termal.',
      formulas: [
        { name: 'Energi Potensial Gravitasi', formula: 'E_p = m g h', description: 'Energi yang tersimpan akibat posisi ketinggian benda' },
        { name: 'Energi Kinetik', formula: 'E_k = \\frac{1}{2} m v^2', description: 'Energi yang dimiliki benda akibat gerak kecepatannya' },
        { name: 'Kekekalan Energi (Tanpa Gesek)', formula: 'E_{m1} = E_{m2} \\implies m g h_1 + \\frac{1}{2}mv_1^2 = m g h_2 + \\frac{1}{2}mv_2^2', description: 'Konversi bolak-balik antara Ep dan Ek' },
        { name: 'Teorema Usaha-Energi', formula: 'W_{gesek} = \\Delta E_m = E_{m2} - E_{m1} = -f_k \\cdot s', description: 'Disipasi energi mekanik menjadi panas' },
      ],
      realWorldApplication: 'Desain wahana roller coaster, turbin pembangkit listrik tenaga air (PLTA), dan pendaratan pesawat luar angkasa.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 12, 24);

    // Build CatmullRomCurve3 roller coaster track with hill, loop/valley, and rise
    const points = [
      new THREE.Vector3(-14, 9.5, -4),
      new THREE.Vector3(-10, 8.5, -2),
      new THREE.Vector3(-5, 1.2, 0),
      new THREE.Vector3(0, 6.0, 2),
      new THREE.Vector3(5, 1.0, 0),
      new THREE.Vector3(10, 5.0, -2),
      new THREE.Vector3(14, 2.5, -4),
    ];
    this.curve = new THREE.CatmullRomCurve3(points);
    this.totalLength = this.curve.getLength();

    // 1. Dual Track Rail (TubeGeometry)
    const trackGeo = new THREE.TubeGeometry(this.curve, 100, 0.12, 12, false);
    const trackMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.8, roughness: 0.2 });
    this.trackMesh = new THREE.Mesh(trackGeo, trackMat);
    this.trackMesh.castShadow = true;
    this.rootGroup.add(this.trackMesh);

    // Track support pillars
    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      const pillarGeo = new THREE.CylinderGeometry(0.15, 0.2, pt.y, 16);
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.set(pt.x, pt.y / 2, pt.z);
      this.rootGroup.add(pillar);
    }

    // 2. Cart Mesh (3-part procedural model)
    this.cartMesh = new THREE.Group();
    // Body
    const bodyGeo = new THREE.BoxGeometry(1.2, 0.5, 0.7);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.3 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    this.cartMesh.add(body);
    // Wheels
    const wGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.1, 16);
    const wMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const w1 = new THREE.Mesh(wGeo, wMat); w1.rotation.x = Math.PI / 2; w1.position.set(-0.4, -0.25, 0.38);
    const w2 = new THREE.Mesh(wGeo, wMat); w2.rotation.x = Math.PI / 2; w2.position.set(0.4, -0.25, 0.38);
    const w3 = new THREE.Mesh(wGeo, wMat); w3.rotation.x = Math.PI / 2; w3.position.set(-0.4, -0.25, -0.38);
    const w4 = new THREE.Mesh(wGeo, wMat); w4.rotation.x = Math.PI / 2; w4.position.set(0.4, -0.25, -0.38);
    this.cartMesh.add(w1, w2, w3, w4);
    this.rootGroup.add(this.cartMesh);

    // 3. 3D In-Scene Telemetry Energy Bars (floating right next to track)
    const barHolder = new THREE.Group();
    barHolder.position.set(-14, 1, 6);

    const barGeo = new THREE.BoxGeometry(0.6, 1, 0.6);
    barGeo.translate(0, 0.5, 0);

    const epMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x1d4ed8, emissiveIntensity: 0.4 });
    this.epBarMesh = new THREE.Mesh(barGeo, epMat);
    this.epBarMesh.position.x = -0.5;

    const ekMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x047857, emissiveIntensity: 0.4 });
    this.ekBarMesh = new THREE.Mesh(barGeo, ekMat);
    this.ekBarMesh.position.x = 0.5;

    barHolder.add(this.epBarMesh, this.ekBarMesh);
    this.rootGroup.add(barHolder);

    // 4. Trail
    this.trail = new TrailLine(200, 0xf59e0b);
    this.rootGroup.add(this.trail.line);

    this.reset(this.getDefaultParams());
  }

  public triggerAction(actionName: string, params: Record<string, any>): void {
    if (actionName === 'resetRide') {
      this.reset(params);
    }
  }

  public reset(_params: Record<string, any>): void {
    this.tParam = 0.001;
    this.currentSpeed = 0.5;
    this.trail.clear();
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    const m = params.mass ?? 2.0;
    const g = params.gravity ?? 9.8;
    const friction = params.friction ?? 0.02;

    const currentPt = this.curve.getPointAt(this.tParam);
    const hCurrent = currentPt.y;

    if (isRunning) {
      // Tangent direction at current t
      const tangent = this.curve.getTangentAt(this.tParam);
      // Slope sin(theta) = tangent.y
      const sinTheta = tangent.y;

      // Acceleration along track: a = -g * sin(theta) - friction * g * cos(theta) * sign(v)
      const a_gravity = -g * sinTheta;
      const a_friction = -friction * g * Math.sign(this.currentSpeed || 1);
      const a_total = a_gravity + a_friction;

      this.currentSpeed += a_total * delta;

      // Advance tParam
      const dtParam = (this.currentSpeed * delta) / this.totalLength;
      this.tParam += dtParam;

      // Bounce at track ends
      if (this.tParam >= 0.99) {
        this.tParam = 0.99;
        this.currentSpeed = -Math.abs(this.currentSpeed) * 0.85;
      } else if (this.tParam <= 0.001) {
        this.tParam = 0.001;
        this.currentSpeed = Math.abs(this.currentSpeed) * 0.85;
      }

      this.trail.addPoint(this.cartMesh.position);
    }

    // Orient Cart on Track
    const pt = this.curve.getPointAt(this.tParam);
    const tangent = this.curve.getTangentAt(this.tParam);
    this.cartMesh.position.copy(pt).add(new THREE.Vector3(0, 0.35, 0));

    // Align cart rotation to tangent
    const lookTarget = pt.clone().add(tangent);
    this.cartMesh.lookAt(lookTarget);

    // Energy calculations
    const Ep = m * g * Math.max(0, hCurrent);
    const Ek = 0.5 * m * this.currentSpeed * this.currentSpeed;
    const Em = Ep + Ek;

    // Update 3D Bar indicators
    const maxBarScale = 0.035;
    this.epBarMesh.scale.set(1, Math.max(0.1, Ep * maxBarScale), 1);
    this.ekBarMesh.scale.set(1, Math.max(0.1, Ek * maxBarScale), 1);

    return {
      'Ketinggian Kereta (h)': `${hCurrent.toFixed(2)} m`,
      'Kecepatan (v)': `${Math.abs(this.currentSpeed).toFixed(2)} m/s`,
      'Energi Potensial (Ep)': `${Ep.toFixed(1)} J`,
      'Energi Kinetik (Ek)': `${Ek.toFixed(1)} J`,
      'Energi Mekanik Total (Em)': `${Em.toFixed(1)} J`,
      'Posisi Track (%)': `${(this.tParam * 100).toFixed(0)} %`,
      'Gaya Normal Rel (N)': `${(m * (g + Math.pow(this.currentSpeed, 2) / 4)).toFixed(1)} N`,
    };
  }

  public dispose(): void {
    this.trail.dispose();
    disposeHierarchy(this.rootGroup);
  }
}
