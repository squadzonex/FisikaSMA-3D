import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { VectorArrow, disposeHierarchy } from '../utils/PhysicsHelpers';
import { calcCoulombForce } from '../physics/calculations';

export class ElectrostaticsModule implements SimulationModule {
  public id = '15_electrostatics';
  public number = 15;
  public title = 'Listrik Statis & Medan Listrik 3D';
  public subtitle = 'Hukum Coulomb, Gaya Elektrostatik & Matriks Vektor Medan Listrik';
  public grade = 'XII' as const;
  public category = 'Listrik & Magnet';
  public description = 'Simulasi dua muatan listrik titik positif/negatif dengan medan vektor gaya Coulomb 3D serta visualisasi medan serba sama kapasitor keping sejajar.';

  private rootGroup = new THREE.Group();
  private charge1Mesh!: THREE.Mesh;
  private charge2Mesh!: THREE.Mesh;
  private fieldArrows: VectorArrow[] = [];
  private capacitorGroup = new THREE.Group();

  public getDefaultParams(): Record<string, any> {
    return {
      viewMode: 'point_charges',
      q1: 3.0, // microCoulombs
      q2: -3.0,
      distance: 4.0, // meters
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      {
        key: 'viewMode',
        label: 'Tampilan Sistem Listrik',
        type: 'select',
        defaultValue: 'point_charges',
        options: [
          { label: 'Dua Muatan Titik (Dipol / Monopol)', value: 'point_charges' },
          { label: 'Kapasitor Keping Sejajar', value: 'capacitor' },
        ],
      },
      { key: 'q1', label: 'Muatan 1 (q₁)', type: 'slider', min: -5.0, max: 5.0, step: 0.5, unit: 'μC', defaultValue: 3.0 },
      { key: 'q2', label: 'Muatan 2 (q₂)', type: 'slider', min: -5.0, max: 5.0, step: 0.5, unit: 'μC', defaultValue: -3.0 },
      { key: 'distance', label: 'Jarak Antar Muatan (r)', type: 'slider', min: 2.0, max: 8.0, step: 0.5, unit: 'm', defaultValue: 4.0 },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Hukum Coulomb & Kuat Medan Listrik',
      topic: 'Listrik Statis',
      concept:
        'Hukum Coulomb menyatakan bahwa gaya tarik-menarik atau tolak-menolak antara dua muatan listrik sebanding dengan perkalian besar kedua muatan dan berbanding terbalik dengan kuadrat jarak pisahnya (F = k·|q1·q2|/r²). Muatan sejenis tolak-menolak dan muatan berlawanan jenis tarik-menarik. Kuat medan listrik E didefinisikan sebagai gaya per satuan muatan uji positif (E = F/q_0), dengan arah garis medan memancar keluar dari muatan positif dan masuk menuju muatan negatif.',
      formulas: [
        { name: 'Hukum Coulomb', formula: 'F = k \\frac{|q_1 q_2|}{r^2}, \\quad k = 8.99 \\times 10^9 \\text{ N}\\cdot\\text{m}^2/\\text{C}^2', description: 'Besar gaya elektrostatik antar dua muatan' },
        { name: 'Kuat Medan Listrik', formula: '\\vec{E} = \\sum k \\frac{q_i}{r_i^2} \\hat{r}_i', description: 'Vektor resultan kuat medan listrik di suatu titik' },
        { name: 'Medan Kapasitor Keping Sejajar', formula: 'E = \\frac{\\sigma}{\\varepsilon_0} = \\frac{V}{d}', description: 'Kuat medan homogen di antara dua keping bermuatan lawan' },
      ],
      realWorldApplication: 'Mesin fotokopi xerografi, penangkap debu cerobong asap (electrostatic precipitator), perisai sangkar Faraday, dan layar sentuh kapasitif smartphone.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 10, 16);

    // 1. Charge 1 Mesh
    const chargeGeo = new THREE.SphereGeometry(0.6, 24, 24);
    const c1Mat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.4,
      metalness: 0.7,
      roughness: 0.2,
    });
    this.charge1Mesh = new THREE.Mesh(chargeGeo, c1Mat);
    this.charge1Mesh.castShadow = true;
    this.rootGroup.add(this.charge1Mesh);

    // 2. Charge 2 Mesh
    const c2Mat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.4,
      metalness: 0.7,
      roughness: 0.2,
    });
    this.charge2Mesh = new THREE.Mesh(chargeGeo, c2Mat);
    this.charge2Mesh.castShadow = true;
    this.rootGroup.add(this.charge2Mesh);

    // 3. Grid of 3D Field Vector Arrows (7 x 5 grid in X-Z plane)
    for (let x = -6; x <= 6; x += 2.0) {
      for (let z = -4; z <= 4; z += 2.0) {
        const arrow = new VectorArrow(0x38bdf8, 0.025);
        this.fieldArrows.push(arrow);
        this.rootGroup.add(arrow.group);
      }
    }

    // 4. Parallel Plate Capacitor Group
    const plateGeo = new THREE.BoxGeometry(0.2, 4.0, 6.0);
    const p1Mat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.8, roughness: 0.2 });
    const p2Mat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, metalness: 0.8, roughness: 0.2 });

    const plate1 = new THREE.Mesh(plateGeo, p1Mat); plate1.position.set(-2.5, 3.0, 0);
    const plate2 = new THREE.Mesh(plateGeo, p2Mat); plate2.position.set(2.5, 3.0, 0);
    this.capacitorGroup.add(plate1, plate2);
    this.capacitorGroup.visible = false;
    this.rootGroup.add(this.capacitorGroup);

    this.reset(this.getDefaultParams());
  }

  public reset(_params: Record<string, any>): void {
    //
  }

  public update(_delta: number, params: Record<string, any>, _isRunning: boolean): Record<string, any> {
    const isCapacitor = params.viewMode === 'capacitor';
    this.capacitorGroup.visible = isCapacitor;
    this.charge1Mesh.visible = !isCapacitor;
    this.charge2Mesh.visible = !isCapacitor;

    const q1 = params.q1 ?? 3.0;
    const q2 = params.q2 ?? -3.0;
    const dist = params.distance ?? 4.0;

    // Position charges at (-dist/2, 2.5, 0) and (dist/2, 2.5, 0)
    const pos1 = new THREE.Vector3(-dist / 2, 2.5, 0);
    const pos2 = new THREE.Vector3(dist / 2, 2.5, 0);
    this.charge1Mesh.position.copy(pos1);
    this.charge2Mesh.position.copy(pos2);

    // Color code: Red for positive (+), Blue for negative (-)
    const mat1 = this.charge1Mesh.material as THREE.MeshStandardMaterial;
    mat1.color.setHex(q1 >= 0 ? 0xef4444 : 0x3b82f6);
    mat1.emissive.setHex(q1 >= 0 ? 0xb91c1c : 0x1d4ed8);
    this.charge1Mesh.scale.setScalar(Math.max(0.3, 0.3 + Math.abs(q1) * 0.1));

    const mat2 = this.charge2Mesh.material as THREE.MeshStandardMaterial;
    mat2.color.setHex(q2 >= 0 ? 0xef4444 : 0x3b82f6);
    mat2.emissive.setHex(q2 >= 0 ? 0xb91c1c : 0x1d4ed8);
    this.charge2Mesh.scale.setScalar(Math.max(0.3, 0.3 + Math.abs(q2) * 0.1));

    // Update field arrows
    let arrowIdx = 0;
    for (let x = -6; x <= 6; x += 2.0) {
      for (let z = -4; z <= 4; z += 2.0) {
        if (arrowIdx >= this.fieldArrows.length) break;
        const arrow = this.fieldArrows[arrowIdx++];
        const samplePos = new THREE.Vector3(x, 2.5, z);

        if (isCapacitor) {
          // Homogeneous field directed from + plate to - plate (left to right)
          if (x > -2.3 && x < 2.3) {
            arrow.set(samplePos, new THREE.Vector3(1, 0, 0), 1.2);
            arrow.setColor(0x10b981);
          } else {
            arrow.group.visible = false;
          }
        } else {
          // Point charge field superposition: E = k * q / r^2
          const r1 = samplePos.clone().sub(pos1);
          const r2 = samplePos.clone().sub(pos2);
          const d1 = r1.length();
          const d2 = r2.length();

          if (d1 < 0.7 || d2 < 0.7) {
            arrow.group.visible = false;
            continue;
          }

          // E1 = q1 / d1^2 in r1 dir
          const e1 = r1.normalize().multiplyScalar(q1 / (d1 * d1));
          // E2 = q2 / d2^2 in r2 dir
          const e2 = r2.normalize().multiplyScalar(q2 / (d2 * d2));
          const eTotal = e1.add(e2);
          const eMag = eTotal.length();

          const dir = eTotal.normalize();
          const arrowLength = Math.min(1.6, eMag * 1.5);
          arrow.set(samplePos, dir, arrowLength);
          arrow.setColor(0x38bdf8);
        }
      }
    }

    const { F, isAttractive } = calcCoulombForce(q1, q2, dist);

    return {
      'Gaya Coulomb (F)': `${F.toFixed(3)} N`,
      'Interaksi Gaya': isAttractive ? 'TARIK-MENARIK (Muatan Berlawanan)' : 'TOLAK-MENOLAK (Muatan Sejenis)',
      'Muatan q₁': `${q1 > 0 ? '+' : ''}${q1} μC`,
      'Muatan q₂': `${q2 > 0 ? '+' : ''}${q2} μC`,
      'Jarak Pisah (r)': `${dist.toFixed(2)} m`,
      'Kuat Medan di Pusat (E_tengah)': `${(((q1 - q2) / Math.pow(dist / 2, 2)) * 8.99).toFixed(1)} kN/C`,
    };
  }

  public dispose(): void {
    for (const a of this.fieldArrows) a.dispose();
    disposeHierarchy(this.rootGroup);
  }
}
