import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { VectorArrow, disposeHierarchy } from '../utils/PhysicsHelpers';
import { calc1DCollision } from '../physics/calculations';

export class CollisionModule implements SimulationModule {
  public id = '05_collision';
  public number = 5;
  public title = 'Momentum, Impuls & Tumbukan 3D';
  public subtitle = 'Kekekalan Momentum & Koefisien Restitusi';
  public grade = 'X' as const;
  public category = 'Momentum & Impuls';
  public description = 'Simulasi tumbukan 1 dimensi antara dua bola elastis/plastis di atas rel presisi dengan panah vektor momentum dan telemetri energi kinetik.';

  private rootGroup = new THREE.Group();
  private trackMesh!: THREE.Mesh;
  private ball1Mesh!: THREE.Mesh;
  private ball2Mesh!: THREE.Mesh;
  private p1Arrow!: VectorArrow;
  private p2Arrow!: VectorArrow;

  // State
  private x1 = -6.0;
  private x2 = 6.0;
  private v1 = 4.0;
  private v2 = -3.0;
  private hasCollided = false;
  private collisionCount = 0;

  public getDefaultParams(): Record<string, any> {
    return {
      mass1: 2.0,
      mass2: 3.0,
      v1_init: 5.0,
      v2_init: -3.0,
      restitution: 0.8,
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      { key: 'mass1', label: 'Massa Bola 1 (m₁)', type: 'slider', min: 0.5, max: 10.0, step: 0.5, unit: 'kg', defaultValue: 2.0 },
      { key: 'mass2', label: 'Massa Bola 2 (m₂)', type: 'slider', min: 0.5, max: 10.0, step: 0.5, unit: 'kg', defaultValue: 3.0 },
      { key: 'v1_init', label: 'Kecepatan Awal Bola 1 (v₁)', type: 'slider', min: 0.0, max: 10.0, step: 0.5, unit: 'm/s', defaultValue: 5.0 },
      { key: 'v2_init', label: 'Kecepatan Awal Bola 2 (v₂)', type: 'slider', min: -10.0, max: 0.0, step: 0.5, unit: 'm/s', defaultValue: -3.0 },
      { key: 'restitution', label: 'Koefisien Restitusi (e)', type: 'slider', min: 0.0, max: 1.0, step: 0.05, unit: '', defaultValue: 0.8 },
      { key: 'triggerCollide', label: 'Luncurkan Tumbukan', type: 'button', defaultValue: '', actionName: 'triggerCollide' },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Hukum Kekekalan Momentum Linier & Tumbukan',
      topic: 'Momentum dan Impuls',
      concept:
        'Hukum kekekalan momentum linier menyatakan bahwa jika tidak ada gaya luar netto yang bekerja pada sistem (ΣF_ext = 0), maka momentum total sebelum tumbukan sama dengan momentum total setelah tumbukan (p1 + p2 = p1\' + p2\'). Nilai koefisien restitusi (e) menentukan kelentingan tumbukan: e = 1 (lenting sempurna, energi kinetik kekal), 0 < e < 1 (lenting sebagian), dan e = 0 (tidak lenting sama sekali / menempel).',
      formulas: [
        { name: 'Kekekalan Momentum', formula: 'm_1 v_1 + m_2 v_2 = m_1 v_1\' + m_2 v_2\'', description: 'Jumlah momentum kekal pada setiap jenis tumbukan' },
        { name: 'Koefisien Restitusi', formula: 'e = -\\frac{v_1\' - v_2\'}{v_1 - v_2}', description: 'Rasio kecepatan relatif sesudah vs sebelum tumbukan' },
        { name: 'Impuls', formula: 'I = \\int F dt = \\Delta p = m(v\' - v)', description: 'Perubahan momentum yang dialami masing-masing bola' },
      ],
      realWorldApplication: 'Desain crumple zone mobil, permainan biliar/karambol, dan dinamika partikel subatomik.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 6, 16);

    // Linear track bed (metallic guide rails)
    const trackGeo = new THREE.BoxGeometry(20, 0.25, 2.0);
    const trackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.5 });
    this.trackMesh = new THREE.Mesh(trackGeo, trackMat);
    this.trackMesh.position.y = 0.125;
    this.trackMesh.receiveShadow = true;
    this.rootGroup.add(this.trackMesh);

    // Side safety buffers at rails ends
    const endMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });
    const endGeo = new THREE.BoxGeometry(0.3, 0.8, 2.0);
    const leftEnd = new THREE.Mesh(endGeo, endMat); leftEnd.position.set(-10, 0.5, 0);
    const rightEnd = new THREE.Mesh(endGeo, endMat); rightEnd.position.set(10, 0.5, 0);
    this.rootGroup.add(leftEnd, rightEnd);

    // Ball 1 (Cyan)
    const b1Geo = new THREE.SphereGeometry(0.6, 24, 24);
    const b1Mat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, metalness: 0.8, roughness: 0.2 });
    this.ball1Mesh = new THREE.Mesh(b1Geo, b1Mat);
    this.ball1Mesh.castShadow = true;
    this.rootGroup.add(this.ball1Mesh);

    // Ball 2 (Amber / Orange)
    const b2Geo = new THREE.SphereGeometry(0.6, 24, 24);
    const b2Mat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.2 });
    this.ball2Mesh = new THREE.Mesh(b2Geo, b2Mat);
    this.ball2Mesh.castShadow = true;
    this.rootGroup.add(this.ball2Mesh);

    // Momentum arrows
    this.p1Arrow = new VectorArrow(0x06b6d4, 0.035);
    this.p2Arrow = new VectorArrow(0xf59e0b, 0.035);
    this.rootGroup.add(this.p1Arrow.group, this.p2Arrow.group);

    this.reset(this.getDefaultParams());
  }

  public triggerAction(actionName: string, params: Record<string, any>): void {
    if (actionName === 'triggerCollide') {
      this.reset(params);
    }
  }

  public reset(params: Record<string, any>): void {
    this.x1 = -6.0;
    this.x2 = 6.0;
    this.v1 = params.v1_init ?? 5.0;
    this.v2 = params.v2_init ?? -3.0;
    this.hasCollided = false;
    this.collisionCount = 0;
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    const m1 = params.mass1 ?? 2.0;
    const m2 = params.mass2 ?? 3.0;
    const e = params.restitution ?? 0.8;

    // Radius proportional to cube root of mass for realistic scale
    const r1 = 0.35 * Math.cbrt(m1);
    const r2 = 0.35 * Math.cbrt(m2);
    this.ball1Mesh.scale.setScalar(r1 / 0.6);
    this.ball2Mesh.scale.setScalar(r2 / 0.6);

    if (isRunning) {
      this.x1 += this.v1 * delta;
      this.x2 += this.v2 * delta;

      // Check collision between ball 1 and ball 2
      const minDist = r1 + r2;
      if (this.x2 - this.x1 <= minDist && this.v1 > this.v2) {
        // Resolve collision using pure physics calculation
        const result = calc1DCollision(m1, m2, this.v1, this.v2, e);
        this.v1 = result.v1_prime;
        this.v2 = result.v2_prime;
        this.hasCollided = true;
        this.collisionCount++;

        // Separate spheres to prevent overlap sticking
        const overlap = minDist - (this.x2 - this.x1);
        this.x1 -= overlap / 2;
        this.x2 += overlap / 2;
      }

      // Check boundary walls
      if (this.x1 - r1 <= -9.8 && this.v1 < 0) {
        this.v1 = -this.v1 * 0.9;
        this.x1 = -9.8 + r1;
      }
      if (this.x2 + r2 >= 9.8 && this.v2 > 0) {
        this.v2 = -this.v2 * 0.9;
        this.x2 = 9.8 - r2;
      }
    }

    const y1 = 0.25 + r1;
    const y2 = 0.25 + r2;
    this.ball1Mesh.position.set(this.x1, y1, 0);
    this.ball2Mesh.position.set(this.x2, y2, 0);

    // Momentum calculations
    const p1 = m1 * this.v1;
    const p2 = m2 * this.v2;
    const p_total = p1 + p2;
    const Ek1 = 0.5 * m1 * this.v1 * this.v1;
    const Ek2 = 0.5 * m2 * this.v2 * this.v2;
    const Ek_total = Ek1 + Ek2;

    // Momentum arrows
    const scale = 0.12;
    if (Math.abs(p1) > 0.05) {
      const dir1 = new THREE.Vector3(Math.sign(p1), 0, 0);
      this.p1Arrow.set(this.ball1Mesh.position, dir1, Math.abs(p1) * scale);
    } else {
      this.p1Arrow.group.visible = false;
    }

    if (Math.abs(p2) > 0.05) {
      const dir2 = new THREE.Vector3(Math.sign(p2), 0, 0);
      this.p2Arrow.set(this.ball2Mesh.position, dir2, Math.abs(p2) * scale);
    } else {
      this.p2Arrow.group.visible = false;
    }

    return {
      'Momentum Bola 1 (p₁)': `${p1.toFixed(2)} kg·m/s`,
      'Momentum Bola 2 (p₂)': `${p2.toFixed(2)} kg·m/s`,
      'Total Momentum (p)': `${p_total.toFixed(2)} kg·m/s`,
      'Kecepatan Bola 1 (v₁)': `${this.v1.toFixed(2)} m/s`,
      'Kecepatan Bola 2 (v₂)': `${this.v2.toFixed(2)} m/s`,
      'Total Energi Kinetik (Ek)': `${Ek_total.toFixed(2)} J`,
      'Status Tumbukan': this.hasCollided ? `Sudah Bertumbukan (${this.collisionCount}x)` : 'Mendekat Menuju Tabrakan',
      'Tipe Tumbukan': e === 1 ? 'Lenting Sempurna' : e === 0 ? 'Tidak Lenting Sama Sekali' : 'Lenting Sebagian',
    };
  }

  public dispose(): void {
    this.p1Arrow.dispose();
    this.p2Arrow.dispose();
    disposeHierarchy(this.rootGroup);
  }
}
