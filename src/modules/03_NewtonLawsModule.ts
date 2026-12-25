import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { VectorArrow, disposeHierarchy } from '../utils/PhysicsHelpers';
import { calcInclinePulley } from '../physics/calculations';

export class NewtonLawsModule implements SimulationModule {
  public id = '03_newton';
  public number = 3;
  public title = 'Hukum Newton: Bidang Miring & Katrol';
  public subtitle = 'Dinamika Partikel & Analisis Gaya Bebas';
  public grade = 'X' as const;
  public category = 'Kinematika & Dinamika';
  public description = 'Simulasi sistem balok di atas bidang miring yang dihubungkan tali melalui katrol ke beban gantung, lengkap dengan diagram gaya bebas.';

  private rootGroup = new THREE.Group();
  private inclineMesh!: THREE.Mesh;
  private pulleyMesh!: THREE.Mesh;
  private block1Mesh!: THREE.Mesh;
  private block2Mesh!: THREE.Mesh;
  private stringLine!: THREE.Line;

  // Free Body Diagram Arrows
  private weightArrow!: VectorArrow; // W = mg
  private normalArrow!: VectorArrow; // N
  private frictionArrow!: VectorArrow; // f
  private tension1Arrow!: VectorArrow; // T on m1
  private tension2Arrow!: VectorArrow; // T on m2
  private weight2Arrow!: VectorArrow; // W2 on m2

  // State
  private s1 = 3.0; // position along incline from base
  private velocity = 0;
  private readonly inclineLength = 8.0;

  public getDefaultParams(): Record<string, any> {
    return {
      angle: 30,
      mass1: 3.0,
      mass2: 2.5,
      frictionCoeff: 0.2,
      gravity: 9.8,
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      { key: 'angle', label: 'Kemiringan Bidang (θ)', type: 'slider', min: 0, max: 60, step: 1, unit: '°', defaultValue: 30 },
      { key: 'mass1', label: 'Massa Balok 1 (m₁)', type: 'slider', min: 0.5, max: 10.0, step: 0.5, unit: 'kg', defaultValue: 3.0 },
      { key: 'mass2', label: 'Massa Beban Gantung (m₂)', type: 'slider', min: 0.5, max: 10.0, step: 0.5, unit: 'kg', defaultValue: 2.5 },
      { key: 'frictionCoeff', label: 'Koefisien Gesek (μ)', type: 'slider', min: 0.0, max: 0.8, step: 0.05, unit: '', defaultValue: 0.2 },
      { key: 'gravity', label: 'Percepatan Gravitasi (g)', type: 'slider', min: 1.6, max: 20.0, step: 0.2, unit: 'm/s²', defaultValue: 9.8 },
      { key: 'resetPos', label: 'Atur Ulang Posisi', type: 'button', defaultValue: '', actionName: 'resetPos' },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Hukum II Newton pada Sistem Katrol & Bidang Miring',
      topic: 'Dinamika Newton',
      concept:
        'Hukum II Newton menyatakan bahwa percepatan sebuah benda berbanding lurus dengan resultan gaya yang bekerja dan berbanding terbalik dengan massa totalnya (ΣF = m·a). Pada sistem bidang miring dengan katrol, arah gerak ditentukan oleh persaingan antara komponen berat m1 (m1 g sinθ) dan berat beban gantung m2 (m2 g), dikurangi gaya gesek kinetik.',
      formulas: [
        { name: 'Gaya Normal', formula: 'N = m_1 g \\cos\\theta', description: 'Gaya kontak tegak lurus bidang miring' },
        { name: 'Gaya Gesek Kinetik', formula: 'f_k = \\mu_k N = \\mu_k m_1 g \\cos\\theta', description: 'Gaya hambat kontak permukaan' },
        { name: 'Percepatan Sistem', formula: 'a = \\frac{m_2 g - m_1 g \\sin\\theta - f_k}{m_1 + m_2}', description: 'Percepatan bersama kedua massa jika m2 menarik ke bawah' },
        { name: 'Tegangan Tali', formula: 'T = m_2(g - a)', description: 'Gaya tegang tali penghubung yang bekerja pada beban m2' },
      ],
      realWorldApplication: 'Elevator berpengimbang (counterweight), derek katrol konstruksi, dan sistem rem tanjakan.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(4, 8, 16);

    // 1. Incline Wedge Mesh (Dynamic procedural geometry)
    const inclineMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.3 });
    const dummyGeo = new THREE.BufferGeometry();
    this.inclineMesh = new THREE.Mesh(dummyGeo, inclineMat);
    this.inclineMesh.castShadow = true;
    this.inclineMesh.receiveShadow = true;
    this.rootGroup.add(this.inclineMesh);

    // 2. Pulley (Cylinder at the apex)
    const pulleyGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.2, 24);
    const pulleyMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.2 });
    this.pulleyMesh = new THREE.Mesh(pulleyGeo, pulleyMat);
    this.pulleyMesh.rotation.z = Math.PI / 2;
    this.rootGroup.add(this.pulleyMesh);

    // 3. Block 1 (on incline)
    const b1Geo = new THREE.BoxGeometry(1.0, 0.6, 0.8);
    const b1Mat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.5, roughness: 0.3 });
    this.block1Mesh = new THREE.Mesh(b1Geo, b1Mat);
    this.block1Mesh.castShadow = true;
    this.rootGroup.add(this.block1Mesh);

    // 4. Block 2 (hanging weight)
    const b2Geo = new THREE.CylinderGeometry(0.4, 0.45, 0.8, 16);
    const b2Mat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, metalness: 0.6, roughness: 0.3 });
    this.block2Mesh = new THREE.Mesh(b2Geo, b2Mat);
    this.block2Mesh.castShadow = true;
    this.rootGroup.add(this.block2Mesh);

    // 5. Connecting String
    const stringGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 0),
    ]);
    const stringMat = new THREE.LineBasicMaterial({ color: 0xf8fafc, linewidth: 2 });
    this.stringLine = new THREE.Line(stringGeo, stringMat);
    this.rootGroup.add(this.stringLine);

    // 6. Free Body Diagram Force Arrows
    this.weightArrow = new VectorArrow(0xef4444, 0.03); // Red: W1
    this.normalArrow = new VectorArrow(0x10b981, 0.03); // Green: N
    this.frictionArrow = new VectorArrow(0xf59e0b, 0.025); // Amber: f
    this.tension1Arrow = new VectorArrow(0x8b5cf6, 0.028); // Purple: T1
    this.tension2Arrow = new VectorArrow(0x8b5cf6, 0.028); // Purple: T2
    this.weight2Arrow = new VectorArrow(0xef4444, 0.03); // Red: W2
    this.rootGroup.add(
      this.weightArrow.group,
      this.normalArrow.group,
      this.frictionArrow.group,
      this.tension1Arrow.group,
      this.tension2Arrow.group,
      this.weight2Arrow.group
    );

    this.reset(this.getDefaultParams());
  }

  public triggerAction(actionName: string, params: Record<string, any>): void {
    if (actionName === 'resetPos') {
      this.reset(params);
    }
  }

  public reset(_params: Record<string, any>): void {
    this.s1 = 4.0;
    this.velocity = 0;
  }

  private rebuildInclineGeometry(angleDeg: number): { apexX: number; apexY: number } {
    const theta = (angleDeg * Math.PI) / 180;
    const L = this.inclineLength;
    const baseWidth = L * Math.cos(theta);
    const apexHeight = Math.max(0.2, L * Math.sin(theta));
    const depth = 2.4;

    // Build triangular prism geometry
    // Base origin at (-baseWidth/2, 0, 0)
    const x0 = -baseWidth / 2;
    const x1 = baseWidth / 2;
    const zHalf = depth / 2;

    const vertices = new Float32Array([
      // Front triangle
      x0, 0, zHalf,  x1, 0, zHalf,  x1, apexHeight, zHalf,
      // Back triangle
      x0, 0, -zHalf, x1, apexHeight, -zHalf, x1, 0, -zHalf,
      // Incline ramp plane
      x0, 0, zHalf,  x1, apexHeight, zHalf,  x1, apexHeight, -zHalf,
      x0, 0, zHalf,  x1, apexHeight, -zHalf, x0, 0, -zHalf,
      // Back vertical plane
      x1, 0, zHalf,  x1, 0, -zHalf,  x1, apexHeight, -zHalf,
      x1, 0, zHalf,  x1, apexHeight, -zHalf, x1, apexHeight, zHalf,
    ]);

    this.inclineMesh.geometry.dispose();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    this.inclineMesh.geometry = geo;

    return { apexX: x1, apexY: apexHeight };
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    const angleDeg = params.angle ?? 30;
    const m1 = params.mass1 ?? 3.0;
    const m2 = params.mass2 ?? 2.5;
    const mu = params.frictionCoeff ?? 0.2;
    const g = params.gravity ?? 9.8;

    const { apexX, apexY } = this.rebuildInclineGeometry(angleDeg);
    const theta = (angleDeg * Math.PI) / 180;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    // Physics calculations using decoupled module
    const { a, tension, N, f_friction } = calcInclinePulley(angleDeg, m1, m2, mu, g);

    if (isRunning) {
      this.velocity += a * delta;
      this.s1 += this.velocity * delta;

      // Clamp limits
      if (this.s1 < 1.0) {
        this.s1 = 1.0;
        this.velocity = 0;
      } else if (this.s1 > this.inclineLength - 1.2) {
        this.s1 = this.inclineLength - 1.2;
        this.velocity = 0;
      }
    }

    // Position Pulley at the apex
    const pulleyPos = new THREE.Vector3(apexX + 0.35, apexY + 0.2, 0);
    this.pulleyMesh.position.copy(pulleyPos);

    // Position Block 1 along the ramp
    const xBase = -this.inclineLength * cosT / 2;
    const b1X = xBase + this.s1 * cosT;
    const b1Y = this.s1 * sinT + 0.3;
    this.block1Mesh.position.set(b1X, b1Y, 0);
    this.block1Mesh.rotation.z = theta;

    // Position Block 2 hanging from the pulley
    // String length constant: s1 + s2 = constant
    const s2 = (this.inclineLength - this.s1) + 1.5;
    const b2X = apexX + 0.7;
    const b2Y = Math.max(0.4, apexY - s2 * 0.45);
    this.block2Mesh.position.set(b2X, b2Y, 0);

    // Update String
    const strAttr = this.stringLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = strAttr.array as Float32Array;
    arr[0] = b1X; arr[1] = b1Y + 0.1; arr[2] = 0;
    arr[3] = pulleyPos.x; arr[4] = pulleyPos.y; arr[5] = 0;
    arr[6] = b2X; arr[7] = b2Y + 0.4; arr[8] = 0;
    strAttr.needsUpdate = true;

    // Free body diagram arrows
    const scale = 0.05;
    // W1 on m1
    this.weightArrow.set(this.block1Mesh.position, new THREE.Vector3(0, -1, 0), m1 * g * scale);
    // N on m1 (normal to ramp)
    const normalDir = new THREE.Vector3(-sinT, cosT, 0).normalize();
    this.normalArrow.set(this.block1Mesh.position, normalDir, N * scale);
    // T1 on m1 (along ramp toward apex)
    const upRampDir = new THREE.Vector3(cosT, sinT, 0).normalize();
    this.tension1Arrow.set(this.block1Mesh.position, upRampDir, tension * scale);
    // Friction on m1 (opposes motion or potential motion)
    const frictionDir = a > 0 ? new THREE.Vector3(-cosT, -sinT, 0) : upRampDir;
    this.frictionArrow.set(this.block1Mesh.position, frictionDir, f_friction * scale);

    // Arrows on m2
    this.weight2Arrow.set(this.block2Mesh.position, new THREE.Vector3(0, -1, 0), m2 * g * scale);
    this.tension2Arrow.set(this.block2Mesh.position, new THREE.Vector3(0, 1, 0), tension * scale);

    return {
      'Percepatan Sistem (a)': `${a.toFixed(2)} m/s²`,
      'Kecepatan (v)': `${this.velocity.toFixed(2)} m/s`,
      'Tegangan Tali (T)': `${tension.toFixed(2)} N`,
      'Gaya Normal (N)': `${N.toFixed(2)} N`,
      'Gaya Gesek (f)': `${f_friction.toFixed(2)} N`,
      'Berat m1 (W1)': `${(m1 * g).toFixed(2)} N`,
      'Berat m2 (W2)': `${(m2 * g).toFixed(2)} N`,
      'Posisi Balok 1': `${this.s1.toFixed(2)} m`,
      'Status': Math.abs(a) < 0.01 ? 'Diam (Kesetimbangan Statis)' : a > 0 ? 'm2 Menarik Turun' : 'm1 Meluncur Turun',
    };
  }

  public dispose(): void {
    this.weightArrow.dispose();
    this.normalArrow.dispose();
    this.frictionArrow.dispose();
    this.tension1Arrow.dispose();
    this.tension2Arrow.dispose();
    this.weight2Arrow.dispose();
    disposeHierarchy(this.rootGroup);
  }
}
