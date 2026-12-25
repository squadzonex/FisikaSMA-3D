import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { VectorArrow, disposeHierarchy } from '../utils/PhysicsHelpers';
import { calcTorqueEquilibrium } from '../physics/calculations';

export class EquilibriumTorqueModule implements SimulationModule {
  public id = '08_torque';
  public number = 8;
  public title = 'Kesetimbangan Benda Tegar & Torsi';
  public subtitle = 'Momen Gaya (Torsi) & Hukum Titik Tumpu (Jungkat-Jungkit)';
  public grade = 'XI' as const;
  public category = 'Dinamika Benda Tegar';
  public description = 'Simulasi kesetimbangan statis batang berporos di atas tumpuan pisau dengan slider massa beban dan lengan kuasa kiri/kanan.';

  private rootGroup = new THREE.Group();
  private fulcrumMesh!: THREE.Mesh;
  private beamGroup = new THREE.Group();
  private beamMesh!: THREE.Mesh;
  private leftWeightMesh!: THREE.Mesh;
  private rightWeightMesh!: THREE.Mesh;
  private leftTorqueArrow!: VectorArrow;
  private rightTorqueArrow!: VectorArrow;

  private beamAngle = 0; // Current tilt angle in radians
  private angularVel = 0;

  public getDefaultParams(): Record<string, any> {
    return {
      massLeft: 4.0,
      distLeft: 2.0,
      massRight: 2.0,
      distRight: 4.0,
      gravity: 9.8,
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      { key: 'massLeft', label: 'Massa Beban Kiri (m₁)', type: 'slider', min: 0.5, max: 10.0, step: 0.5, unit: 'kg', defaultValue: 4.0 },
      { key: 'distLeft', label: 'Jarak Lengan Kiri (r₁)', type: 'slider', min: 0.5, max: 5.0, step: 0.2, unit: 'm', defaultValue: 2.0 },
      { key: 'massRight', label: 'Massa Beban Kanan (m₂)', type: 'slider', min: 0.5, max: 10.0, step: 0.5, unit: 'kg', defaultValue: 2.0 },
      { key: 'distRight', label: 'Jarak Lengan Kanan (r₂)', type: 'slider', min: 0.5, max: 5.0, step: 0.2, unit: 'm', defaultValue: 4.0 },
      { key: 'gravity', label: 'Percepatan Gravitasi (g)', type: 'slider', min: 1.6, max: 20.0, step: 0.2, unit: 'm/s²', defaultValue: 9.8 },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Kesetimbangan Statis Benda Tegar & Momen Gaya (Torsi)',
      topic: 'Kesetimbangan Benda Tegar',
      concept:
        'Sebuah benda tegar berada dalam kesetimbangan statis lengkap jika memenuhi dua syarat: (1) Kesetimbangan Translasi (ΣF = 0) dan (2) Kesetimbangan Rotasi (Στ = 0 terhadap sembarang titik poros). Momen gaya atau torsi adalah ukuran keefektifan gaya dalam memutar benda terhadap porosnya (τ = r × F = r · F · sinθ).',
      formulas: [
        { name: 'Momen Gaya (Torsi)', formula: '\\tau = r \\cdot F \\sin\\theta', description: 'Hasil perkalian silang lengan torsi dengan gaya' },
        { name: 'Syarat Kesetimbangan Rotasi', formula: '\\sum \\tau = \\tau_{kiri} - \\tau_{kanan} = 0', description: 'Jumlah torsi searah jarum jam sama dengan torsi berlawanan jarum jam' },
        { name: 'Hukum Tuas / Titik Tumpu', formula: 'm_1 \\cdot r_1 = m_2 \\cdot r_2', description: 'Keseimbangan beban pada tuas atau jungkat-jungkit' },
      ],
      realWorldApplication: 'Jembatan gantung, derek crane pelabuhan, jungkat-jungkit taman, dan kunci inggris/tuas mekanik.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 5, 14);

    // 1. Fulcrum / Wedge Stand
    const fulcrumGeo = new THREE.ConeGeometry(1.0, 2.5, 4); // pyramid wedge
    fulcrumGeo.rotateY(Math.PI / 4);
    const fulcrumMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 });
    this.fulcrumMesh = new THREE.Mesh(fulcrumGeo, fulcrumMat);
    this.fulcrumMesh.position.y = 1.25;
    this.rootGroup.add(this.fulcrumMesh);

    // 2. Beam assembly (pivoted at (0, 2.5, 0))
    this.beamGroup.position.set(0, 2.5, 0);

    const beamGeo = new THREE.BoxGeometry(11, 0.25, 0.8);
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.7, roughness: 0.3 });
    this.beamMesh = new THREE.Mesh(beamGeo, beamMat);
    this.beamMesh.castShadow = true;
    this.beamGroup.add(this.beamMesh);

    // Metric markings on beam
    const markMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (let x = -5; x <= 5; x += 1) {
      if (x === 0) continue;
      const markGeo = new THREE.BoxGeometry(0.04, 0.26, 0.82);
      const mark = new THREE.Mesh(markGeo, markMat);
      mark.position.x = x;
      this.beamGroup.add(mark);
    }

    // 3. Left Weight (Box)
    const leftGeo = new THREE.BoxGeometry(0.8, 0.8, 0.8);
    const leftMat = new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.8, roughness: 0.2 });
    this.leftWeightMesh = new THREE.Mesh(leftGeo, leftMat);
    this.leftWeightMesh.position.y = 0.5;
    this.leftWeightMesh.castShadow = true;
    this.beamGroup.add(this.leftWeightMesh);

    // 4. Right Weight (Cylinder)
    const rightGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.8, 24);
    const rightMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.2 });
    this.rightWeightMesh = new THREE.Mesh(rightGeo, rightMat);
    this.rightWeightMesh.position.y = 0.5;
    this.rightWeightMesh.castShadow = true;
    this.beamGroup.add(this.rightWeightMesh);

    this.rootGroup.add(this.beamGroup);

    // Torque arrows
    this.leftTorqueArrow = new VectorArrow(0x10b981, 0.035);
    this.rightTorqueArrow = new VectorArrow(0xf59e0b, 0.035);
    this.rootGroup.add(this.leftTorqueArrow.group, this.rightTorqueArrow.group);

    this.reset(this.getDefaultParams());
  }

  public reset(_params: Record<string, any>): void {
    this.beamAngle = 0;
    this.angularVel = 0;
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    const mLeft = params.massLeft ?? 4.0;
    const dLeft = params.distLeft ?? 2.0;
    const mRight = params.massRight ?? 2.0;
    const dRight = params.distRight ?? 4.0;
    const g = params.gravity ?? 9.8;

    // Position weights along the beam
    this.leftWeightMesh.position.x = -dLeft;
    this.rightWeightMesh.position.x = dRight;

    // Scale weights visually by mass
    this.leftWeightMesh.scale.setScalar(0.7 * Math.cbrt(mLeft / 4.0));
    this.rightWeightMesh.scale.setScalar(0.7 * Math.cbrt(mRight / 2.0));

    // Decoupled physics calculation
    const { tauLeft, tauRight, tauNet, isBalanced } = calcTorqueEquilibrium(mLeft, dLeft, mRight, dRight, g);

    if (isRunning) {
      // Angular acceleration: alpha = tauNet / I_total
      const I_beam = (1 / 12) * 5.0 * 11 * 11;
      const I_weights = mLeft * dLeft * dLeft + mRight * dRight * dRight;
      const I_total = I_beam + I_weights;

      const alpha = (tauNet / I_total) * 1.5;
      this.angularVel += alpha * delta;
      this.angularVel *= 0.96; // mechanical joint damping
      this.beamAngle += this.angularVel * delta;

      // Limit physical tilt to ground contact (+/- 22 degrees)
      const maxTilt = (22 * Math.PI) / 180;
      if (this.beamAngle > maxTilt) {
        this.beamAngle = maxTilt;
        this.angularVel = 0;
      } else if (this.beamAngle < -maxTilt) {
        this.beamAngle = -maxTilt;
        this.angularVel = 0;
      }
    }

    this.beamGroup.rotation.z = this.beamAngle;

    // Position torque force arrows
    const scale = 0.04;
    const leftWorldPos = new THREE.Vector3();
    this.leftWeightMesh.getWorldPosition(leftWorldPos);
    this.leftTorqueArrow.set(leftWorldPos, new THREE.Vector3(0, -1, 0), mLeft * g * scale);

    const rightWorldPos = new THREE.Vector3();
    this.rightWeightMesh.getWorldPosition(rightWorldPos);
    this.rightTorqueArrow.set(rightWorldPos, new THREE.Vector3(0, -1, 0), mRight * g * scale);

    return {
      'Torsi Kiri (τ₁)': `${tauLeft.toFixed(2)} N·m`,
      'Torsi Kanan (τ₂)': `${tauRight.toFixed(2)} N·m`,
      'Torsi Bersih (Στ)': `${tauNet.toFixed(2)} N·m`,
      'Kemiringan Batang': `${((this.beamAngle * 180) / Math.PI).toFixed(1)}°`,
      'Status Keseimbangan': isBalanced ? 'SEIMBANG SEMPURNA (Στ = 0)' : tauNet > 0 ? 'Miring ke Kiri (τ₁ > τ₂)' : 'Miring ke Kanan (τ₂ > τ₁)',
      'Produk m1·r1': `${(mLeft * dLeft).toFixed(2)} kg·m`,
      'Produk m2·r2': `${(mRight * dRight).toFixed(2)} kg·m`,
    };
  }

  public dispose(): void {
    this.leftTorqueArrow.dispose();
    this.rightTorqueArrow.dispose();
    disposeHierarchy(this.rootGroup);
  }
}
