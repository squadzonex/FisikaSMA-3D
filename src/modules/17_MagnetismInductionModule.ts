import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { VectorArrow, TrailLine, disposeHierarchy } from '../utils/PhysicsHelpers';
import { calcLorentzFaraday } from '../physics/calculations';

export class MagnetismInductionModule implements SimulationModule {
  public id = '17_magnetism';
  public number = 17;
  public title = 'Medan Magnet, Gaya Lorentz & Induksi Faraday';
  public subtitle = 'Gerak Heliks Partikel Bermuatan & GGL Induksi Elektromagnetik';
  public grade = 'XII' as const;
  public category = 'Listrik & Magnet';
  public description = 'Visualisasi lintasan heliks gaya Lorentz q(v × B) dan visualisasi fluks magnet batang keluar-masuk kumparan tembaga membangkitkan GGL Faraday.';

  private rootGroup = new THREE.Group();
  private lorentzGroup = new THREE.Group();
  private inductionGroup = new THREE.Group();

  // Mode 1: Lorentz particle & trajectory
  private particleMesh!: THREE.Mesh;
  private particlePos = new THREE.Vector3(0, 3, 0);
  private particleVel = new THREE.Vector3(4, 1.5, 0);
  private lorentzTrail!: TrailLine;
  private lorentzArrow!: VectorArrow;
  private velArrow!: VectorArrow;
  private bFieldArrows: VectorArrow[] = [];

  // Mode 2: Faraday Induction (Coil, Bar Magnet, Galvanometer, Inductor Lamp)
  private coilMesh!: THREE.Mesh;
  private barMagnetGroup = new THREE.Group();
  private inductionBulbMesh!: THREE.Mesh;
  private inductionLight!: THREE.PointLight;
  private magnetX = -5.0;
  private magnetDir = 1;

  public getDefaultParams(): Record<string, any> {
    return {
      mode: 'lorentz',
      bField: 1.5, // Tesla
      particleCharge: 1.0, // positive
      coilTurns: 200, // N
      magnetSpeed: 3.0, // m/s
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      {
        key: 'mode',
        label: 'Mode Elektromagnetik',
        type: 'select',
        defaultValue: 'lorentz',
        options: [
          { label: 'Gaya Lorentz (Lintasan Heliks Partikel)', value: 'lorentz' },
          { label: 'Induksi Faraday (Magnet & Kumparan)', value: 'faraday' },
        ],
      },
      { key: 'bField', label: 'Kuat Medan Magnet (B)', type: 'slider', min: 0.5, max: 4.0, step: 0.25, unit: 'Tesla', defaultValue: 1.5 },
      { key: 'particleCharge', label: 'Muatan Partikel (q)', type: 'slider', min: -2.0, max: 2.0, step: 0.5, unit: 'q₀', defaultValue: 1.0 },
      { key: 'coilTurns', label: 'Jumlah Lilitan Kumparan (N)', type: 'slider', min: 50, max: 500, step: 50, unit: 'lilitan', defaultValue: 200 },
      { key: 'magnetSpeed', label: 'Kecepatan Gerak Magnet (v)', type: 'slider', min: 1.0, max: 6.0, step: 0.5, unit: 'm/s', defaultValue: 3.0 },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Gaya Lorentz & Hukum Induksi Elektromagnetik Faraday',
      topic: 'Kemagnetan & Induksi',
      concept:
        'Gaya Lorentz adalah gaya yang dialami oleh muatan listrik yang bergerak di dalam medan magnetik homogen: F = q(v × B). Karena arah gaya tegak lurus terhadap kecepatan dan medan magnet, gaya ini tidak melakukan usaha melainkan membelokkan lintasan muatan menjadi lingkaran atau heliks 3D. Hukum Induksi Faraday menyatakan bahwa perubahan fluks magnetik (ΔΦ/Δt) yang dilingkupi suatu rangkaian menghasilkan Gaya Gerak Listrik (GGL) induksi ε = -N(dΦ/dt). Tanda negatif (Hukum Lenz) menunjukkan bahwa arus induksi selalu melawan penyebab timbulnya perubahan fluks.',
      formulas: [
        { name: 'Gaya Lorentz Vektor', formula: '\\vec{F} = q (\\vec{v} \\times \\vec{B})', description: 'Gaya pembelok muatan berkecepatan v dalam medan B' },
        { name: 'Jari-jari Lintasan Heliks', formula: 'R = \\frac{m v_\\perp}{|q| B}', description: 'Radius siklotron gerak melingkar partikel' },
        { name: 'Hukum Faraday', formula: '\\varepsilon = -N \\frac{\\Delta \\Phi}{\\Delta t} = -N \\frac{d(B A \\cos\\theta)}{dt}', description: 'GGL induksi yang dibangkitkan pada kumparan N lilitan' },
        { name: 'Hukum Lenz', formula: '\\text{Arah arus induksi menentang perubahan fluks}', description: 'Kekekalan energi pada induksi elektromagnetik' },
      ],
      realWorldApplication: 'Generator listrik PLN, trafo transformator daya, rem magnetik kereta peluru maglev, motor listrik mobil EV, dan spektrometer massa kimia.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 8, 16);

    // ================= A. LORENTZ GROUP =================
    this.rootGroup.add(this.lorentzGroup);

    // Charged particle (glowing yellow/cyan sphere)
    const pGeo = new THREE.SphereGeometry(0.35, 24, 24);
    const pMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.8,
      roughness: 0.2,
      emissive: 0xd97706,
      emissiveIntensity: 0.5,
    });
    this.particleMesh = new THREE.Mesh(pGeo, pMat);
    this.lorentzGroup.add(this.particleMesh);

    // Helical trail
    this.lorentzTrail = new TrailLine(350, 0x38bdf8);
    this.lorentzGroup.add(this.lorentzTrail.line);

    // Vector Arrows: Red for Lorentz force, Green for velocity
    this.lorentzArrow = new VectorArrow(0xef4444, 0.035);
    this.velArrow = new VectorArrow(0x10b981, 0.035);
    this.lorentzGroup.add(this.lorentzArrow.group, this.velArrow.group);

    // Ambient Magnetic field lines representation (pointing in +Z direction)
    for (let x = -5; x <= 5; x += 2.5) {
      for (let y = 1; y <= 6; y += 2.5) {
        const bArrow = new VectorArrow(0x64748b, 0.02);
        bArrow.set(new THREE.Vector3(x, y, -4), new THREE.Vector3(0, 0, 1), 8);
        this.bFieldArrows.push(bArrow);
        this.lorentzGroup.add(bArrow.group);
      }
    }

    // ================= B. FARADAY INDUCTION GROUP =================
    this.rootGroup.add(this.inductionGroup);

    // 1. Solenoid Copper Coil (Tube helix)
    const coilPts: THREE.Vector3[] = [];
    const turns = 14;
    const coilRadius = 1.2;
    const coilLength = 5.0;
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const angle = t * Math.PI * 2 * turns;
      const x = -coilLength / 2 + t * coilLength;
      const y = 3.0 + Math.sin(angle) * coilRadius;
      const z = Math.cos(angle) * coilRadius;
      coilPts.push(new THREE.Vector3(x, y, z));
    }
    const coilCurve = new THREE.CatmullRomCurve3(coilPts);
    const coilGeo = new THREE.TubeGeometry(coilCurve, 100, 0.08, 8, false);
    const coilMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.95, roughness: 0.15 });
    this.coilMesh = new THREE.Mesh(coilGeo, coilMat);
    this.inductionGroup.add(this.coilMesh);

    // 2. Bar Magnet (Red North pole [N] + Blue South pole [S])
    const poleGeo = new THREE.BoxGeometry(1.4, 0.8, 0.8);
    const nMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, metalness: 0.5 });
    const sMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.3, metalness: 0.5 });

    const nPole = new THREE.Mesh(poleGeo, nMat); nPole.position.x = 0.7;
    const sPole = new THREE.Mesh(poleGeo, sMat); sPole.position.x = -0.7;
    this.barMagnetGroup.add(nPole, sPole);
    this.barMagnetGroup.position.set(this.magnetX, 3.0, 0);
    this.inductionGroup.add(this.barMagnetGroup);

    // 3. Induction Indicator Bulb connected to coil leads
    const indBulbGeo = new THREE.SphereGeometry(0.5, 16, 16);
    const indBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.1,
      transparent: true,
      opacity: 0.8,
    });
    this.inductionBulbMesh = new THREE.Mesh(indBulbGeo, indBulbMat);
    this.inductionBulbMesh.position.set(0, 5.2, 0);
    this.inductionGroup.add(this.inductionBulbMesh);

    this.inductionLight = new THREE.PointLight(0xfef08a, 0.5, 10);
    this.inductionLight.position.set(0, 5.2, 0);
    this.inductionGroup.add(this.inductionLight);

    this.reset(this.getDefaultParams());
  }

  public reset(_params: Record<string, any>): void {
    this.particlePos.set(0, 3, 0);
    this.particleVel.set(4, 1.2, 0);
    this.lorentzTrail.clear();
    this.magnetX = -6.0;
    this.magnetDir = 1;
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    const isLorentz = params.mode === 'lorentz';
    this.lorentzGroup.visible = isLorentz;
    this.inductionGroup.visible = !isLorentz;

    if (isLorentz) {
      const B = params.bField ?? 1.5;
      const q = params.particleCharge ?? 1.0;
      const m = 1.0; // unit mass

      if (isRunning) {
        // B field points along +Z: B_vec = (0, 0, B)
        // F = q * (v x B) = q * (vy * B, -vx * B, 0)
        const substeps = 6;
        const dt = delta / substeps;

        for (let s = 0; s < substeps; s++) {
          const fx = q * this.particleVel.y * B;
          const fy = -q * this.particleVel.x * B;
          const fz = 0;

          const ax = fx / m;
          const ay = fy / m;
          const az = fz / m;

          this.particleVel.x += ax * dt;
          this.particleVel.y += ay * dt;
          this.particleVel.z += az * dt;

          this.particlePos.x += this.particleVel.x * dt;
          this.particlePos.y += this.particleVel.y * dt;
          this.particlePos.z += (this.particleVel.z + 0.5) * dt; // axial drift creating 3D helix

          // Loop boundary wrap
          if (this.particlePos.z > 8.0) {
            this.particlePos.z = -8.0;
            this.lorentzTrail.clear();
          }
        }

        this.lorentzTrail.addPoint(this.particlePos);
      }

      this.particleMesh.position.copy(this.particlePos);

      // Force vector calculation
      const F_vec = new THREE.Vector3(
        q * this.particleVel.y * B,
        -q * this.particleVel.x * B,
        0
      );
      const F_mag = F_vec.length();

      this.lorentzArrow.set(this.particlePos, F_vec.clone().normalize(), Math.min(2.5, F_mag * 0.4));
      this.velArrow.set(this.particlePos, this.particleVel.clone().normalize(), 1.5);

      const v_perp = Math.hypot(this.particleVel.x, this.particleVel.y);
      const cyclotronRadius = (m * v_perp) / (Math.abs(q) * B || 0.001);

      return {
        'Kuat Medan Magnet (B)': `${B.toFixed(2)} Tesla`,
        'Muatan Partikel (q)': `${q > 0 ? '+' : ''}${q} e`,
        'Besar Gaya Lorentz (F)': `${F_mag.toFixed(2)} N`,
        'Jari-jari Heliks (R)': `${cyclotronRadius.toFixed(2)} m`,
        'Kecepatan Tegak Lurus (v_perp)': `${v_perp.toFixed(2)} m/s`,
        'Lintasan': 'Heliks 3D berputar akibat medan magnet homogen',
      };
    } else {
      // Faraday Induction mode
      const N = params.coilTurns ?? 200;
      const vMagnet = params.magnetSpeed ?? 3.0;

      if (isRunning) {
        this.magnetX += this.magnetDir * vMagnet * delta;
        if (this.magnetX > 5.5) {
          this.magnetX = 5.5;
          this.magnetDir = -1;
        } else if (this.magnetX < -5.5) {
          this.magnetX = -5.5;
          this.magnetDir = 1;
        }
      }

      this.barMagnetGroup.position.set(this.magnetX, 3.0, 0);

      // Magnetic flux rate of change: peak dPhi/dt when entering/leaving coil (-2.5 and +2.5)
      const distToEdge = Math.min(Math.abs(this.magnetX + 2.5), Math.abs(this.magnetX - 2.5));
      const fluxRateFactor = Math.exp(-distToEdge * distToEdge) * vMagnet;
      const inducedEMF = (N / 100) * fluxRateFactor * 3.5;

      // Glow bulb with induced EMF
      const bulbMat = this.inductionBulbMesh.material as THREE.MeshStandardMaterial;
      bulbMat.emissiveIntensity = Math.min(2.5, inducedEMF * 0.4);
      this.inductionLight.intensity = Math.min(3.0, inducedEMF * 0.5);

      return {
        'Jumlah Lilitan (N)': `${N} lilitan`,
        'Kecepatan Magnet': `${vMagnet.toFixed(1)} m/s`,
        'GGL Induksi Faraday (ε)': `${inducedEMF.toFixed(2)} Volt`,
        'Posisi Magnet': `${this.magnetX.toFixed(2)} m (${this.magnetDir > 0 ? 'Maju' : 'Mundur'})`,
        'Hukum Lenz': 'Arus induksi timbul menentang gerakan kutub magnet',
        'Status Lampu Induksi': inducedEMF > 3.0 ? 'Menyala Terang karena Perubahan Fluks Cepat' : 'Meredup saat Magnet Jauh / Diam',
      };
    }
  }

  public dispose(): void {
    this.lorentzTrail.dispose();
    this.lorentzArrow.dispose();
    this.velArrow.dispose();
    for (const a of this.bFieldArrows) a.dispose();
    disposeHierarchy(this.rootGroup);
  }
}
