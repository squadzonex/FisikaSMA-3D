import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { TrailLine, disposeHierarchy } from '../utils/PhysicsHelpers';
import { calcModernPhysics } from '../physics/calculations';

interface RadioactiveNucleus {
  pos: THREE.Vector3;
  decayed: boolean;
  decayTime: number;
}

export class ModernPhysicsModule implements SimulationModule {
  public id = '18_modern';
  public number = 18;
  public title = 'Fisika Modern: Efek Fotolistrik, Atom Bohr & Peluruhan Inti';
  public subtitle = 'Kuantum Cahaya Einstein, Tingkat Energi Bohr & Waktu Paruh Radioaktif';
  public grade = 'XII' as const;
  public category = 'Fisika Modern & Kuantum';
  public description = 'Visualisasi model atom Bohr dengan emisi foton kuantum pada Efek Fotolistrik serta simulasi peluruhan acak 100 inti radioaktif berwaktu paruh.';

  private rootGroup = new THREE.Group();
  private bohrGroup = new THREE.Group();
  private decayGroup = new THREE.Group();

  // Mode 1: Bohr Atom & Photoelectric effect
  private nucleusMesh!: THREE.Mesh;
  private electronOrbits: THREE.Line[] = [];
  private electronMesh!: THREE.Mesh;
  private photonMesh!: THREE.Mesh;
  private emittedElectronMesh!: THREE.Mesh;
  private photonTrail!: TrailLine;
  private electronAngle = 0;
  private photonX = -8.0;
  private isPhotoelectricFired = false;
  private emittedElectronPos = new THREE.Vector3(0, 0, 0);
  private emittedElectronVel = new THREE.Vector3(0, 0, 0);

  // Mode 2: Radioactive Decay
  private nucleiMesh!: THREE.InstancedMesh;
  private nuclei: RadioactiveNucleus[] = [];
  private readonly totalNuclei = 100;
  private decayElapsed = 0;

  public getDefaultParams(): Record<string, any> {
    return {
      mode: 'photoelectric',
      wavelength: 280, // nm (UV)
      workFunction: 2.2, // eV (Potassium / Kalium)
      halfLife: 5.0, // seconds
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      {
        key: 'mode',
        label: 'Mode Fisika Kuantum',
        type: 'select',
        defaultValue: 'photoelectric',
        options: [
          { label: 'Efek Fotolistrik & Model Atom Bohr', value: 'photoelectric' },
          { label: 'Peluruhan Inti Radioaktif (Waktu Paruh)', value: 'decay' },
        ],
      },
      { key: 'wavelength', label: 'Panjang Gelombang Foton (λ)', type: 'slider', min: 150, max: 700, step: 25, unit: 'nm', defaultValue: 280 },
      { key: 'workFunction', label: 'Fungsi Kerja Logam (W₀)', type: 'slider', min: 1.5, max: 5.0, step: 0.1, unit: 'eV', defaultValue: 2.2 },
      { key: 'halfLife', label: 'Waktu Paruh (T₁/₂)', type: 'slider', min: 2.0, max: 15.0, step: 1.0, unit: 'detik', defaultValue: 5.0 },
      { key: 'firePhoton', label: 'Tembakkan Foton / Reset Peluruhan', type: 'button', defaultValue: '', actionName: 'firePhoton' },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Efek Fotolistrik Einstein & Hukum Peluruhan Radioaktif',
      topic: 'Fisika Kuantum & Inti',
      concept:
        'Efek Fotolistrik membuktikan sifat partikel dari cahaya (foton): elektron hanya dapat lepas dari permukaan logam jika energi foton pengion melebihi fungsi kerja ambang logam (E_foton = h·f ≥ W0). Energi kinetik elektron foto yang lepas dirumuskan dengan Ek_maks = h·f - W0. Pada fisika inti, peluruhan radioaktif adalah proses acak di mana jumlah inti aktif berkurang secara eksponensial terhadap waktu paruh T1/2: N(t) = N0 · (1/2)^(t / T1/2).',
      formulas: [
        { name: 'Energi Kuantum Foton', formula: 'E = h f = \\frac{h c}{\\lambda}', description: 'Paket energi gelombang elektromagnetik' },
        { name: 'Persamaan Efek Fotolistrik', formula: 'E_{k\\_maks} = h f - W_0 = e V_0', description: 'Energi kinetik maksimum fotoelektron' },
        { name: 'Frekuensi Ambang Logam', formula: 'f_0 = \\frac{W_0}{h}, \\quad \\lambda_0 = \\frac{h c}{W_0}', description: 'Batas minimum frekuensi foton untuk melepaskan elektron' },
        { name: 'Hukum Peluruhan Radioaktif', formula: 'N(t) = N_0 \\left(\\frac{1}{2}\\right)^{\\frac{t}{T_{1/2}}} = N_0 e^{-\\lambda t}', description: 'Penyusutan jumlah inti atom aktif seiring waktu' },
      ],
      realWorldApplication: 'Sensor fotodioda kamera digital, panel surya photovoltaic (PLTS), penanggalan radiokarbon fosil (Carbon Dating C-14), dan radioterapi kanker nuklir.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 10, 16);

    // ================= A. BOHR ATOM & PHOTOELECTRIC =================
    this.rootGroup.add(this.bohrGroup);

    // 1. Nucleus (cluster of protons and neutrons)
    const nucGeo = new THREE.SphereGeometry(0.8, 24, 24);
    const nucMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.5,
      metalness: 0.8,
      roughness: 0.2,
    });
    this.nucleusMesh = new THREE.Mesh(nucGeo, nucMat);
    this.nucleusMesh.position.set(0, 3.5, 0);
    this.bohrGroup.add(this.nucleusMesh);

    // 2. Circular Bohr Orbits (n = 1, n = 2, n = 3)
    const orbitRadii = [2.2, 3.8, 5.4];
    for (const r of orbitRadii) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 64; i++) {
        const th = (i / 64) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(th) * r, 0, Math.sin(th) * r));
      }
      const orbGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const orbMat = new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.6 });
      const orbLine = new THREE.Line(orbGeo, orbMat);
      orbLine.position.set(0, 3.5, 0);
      this.electronOrbits.push(orbLine);
      this.bohrGroup.add(orbLine);
    }

    // 3. Orbiting Electron (Blue sphere)
    const elGeo = new THREE.SphereGeometry(0.25, 16, 16);
    const elMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.6,
    });
    this.electronMesh = new THREE.Mesh(elGeo, elMat);
    this.bohrGroup.add(this.electronMesh);

    // 4. Incident Photon (Yellow energy packet)
    const photonGeo = new THREE.ConeGeometry(0.2, 0.6, 16);
    photonGeo.rotateZ(-Math.PI / 2);
    const photonMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    this.photonMesh = new THREE.Mesh(photonGeo, photonMat);
    this.bohrGroup.add(this.photonMesh);

    this.photonTrail = new TrailLine(80, 0xfacc15);
    this.bohrGroup.add(this.photonTrail.line);

    // 5. Emitted photoelectron
    const emittedGeo = new THREE.SphereGeometry(0.25, 16, 16);
    const emittedMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.6,
    });
    this.emittedElectronMesh = new THREE.Mesh(emittedGeo, emittedMat);
    this.emittedElectronMesh.visible = false;
    this.bohrGroup.add(this.emittedElectronMesh);

    // ================= B. RADIOACTIVE DECAY =================
    this.rootGroup.add(this.decayGroup);

    // 100 atomic nuclei in 10 x 10 grid
    const atomGeo = new THREE.SphereGeometry(0.22, 16, 16);
    const atomMat = new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.7, roughness: 0.3 });
    this.nucleiMesh = new THREE.InstancedMesh(atomGeo, atomMat, this.totalNuclei);
    this.nucleiMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.decayGroup.add(this.nucleiMesh);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < 10; i++) {
      for (let j = 0; j < 10; j++) {
        const x = -4.5 + j * 1.0;
        const z = -4.5 + i * 1.0;
        const pos = new THREE.Vector3(x, 1.0, z);
        this.nuclei.push({ pos, decayed: false, decayTime: 0 });
        dummy.position.copy(pos);
        dummy.updateMatrix();
        this.nucleiMesh.setMatrixAt(i * 10 + j, dummy.matrix);
      }
    }
    this.nucleiMesh.instanceMatrix.needsUpdate = true;

    this.reset(this.getDefaultParams());
  }

  public triggerAction(actionName: string, params: Record<string, any>): void {
    if (actionName === 'firePhoton') {
      this.reset(params);
    }
  }

  public reset(params: Record<string, any>): void {
    // Reset Bohr photoelectric
    this.photonX = -8.0;
    this.isPhotoelectricFired = false;
    this.emittedElectronMesh.visible = false;
    this.photonTrail.clear();

    // Reset radioactive decay
    this.decayElapsed = 0;
    const halfLife = params.halfLife ?? 5.0;
    const lambda = Math.LN2 / halfLife;

    // Assign random decay lifetime based on exponential distribution: t = -ln(U) / lambda
    for (let i = 0; i < this.totalNuclei; i++) {
      const u = Math.random();
      const life = -Math.log(Math.max(0.001, u)) / lambda;
      this.nuclei[i].decayed = false;
      this.nuclei[i].decayTime = life;
    }
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    const isPhotoelectric = params.mode === 'photoelectric';
    this.bohrGroup.visible = isPhotoelectric;
    this.decayGroup.visible = !isPhotoelectric;

    if (isPhotoelectric) {
      const wavelength = params.wavelength ?? 280;
      const W0 = params.workFunction ?? 2.2;
      const { E_photon_eV, Ek_electron_eV, canEmitElectrons } = calcModernPhysics(
        wavelength,
        W0,
        100,
        0,
        5
      );

      // Orbit electron
      if (isRunning) {
        this.electronAngle += delta * 3.5;
      }
      const r_orbit = 3.8;
      const elX = Math.cos(this.electronAngle) * r_orbit;
      const elZ = Math.sin(this.electronAngle) * r_orbit;
      this.electronMesh.position.set(elX, 3.5, elZ);

      // Photon packet propagation
      if (isRunning) {
        this.photonX += delta * 9.0;
        this.photonMesh.position.set(this.photonX, 3.5, 0);
        this.photonTrail.addPoint(this.photonMesh.position);

        // Strike atom at center x = 0
        if (this.photonX >= 0 && !this.isPhotoelectricFired) {
          this.isPhotoelectricFired = true;
          if (canEmitElectrons) {
            this.emittedElectronMesh.visible = true;
            this.emittedElectronPos.set(0, 3.5, 0);
            const vSpeed = Math.sqrt(Ek_electron_eV) * 4.0;
            this.emittedElectronVel.set(vSpeed * 0.8, vSpeed * 0.6, 0);
          }
        }

        // Move ejected photoelectron
        if (this.emittedElectronMesh.visible) {
          this.emittedElectronPos.addScaledVector(this.emittedElectronVel, delta);
          this.emittedElectronMesh.position.copy(this.emittedElectronPos);
        }

        // Reset photon loop
        if (this.photonX > 8.0) {
          this.photonX = -8.0;
          this.isPhotoelectricFired = false;
          this.photonTrail.clear();
        }
      }

      return {
        'Panjang Gelombang Foton (λ)': `${wavelength} nm`,
        'Energi Foton (E = hc/λ)': `${E_photon_eV.toFixed(2)} eV`,
        'Fungsi Kerja Logam (W₀)': `${W0.toFixed(2)} eV`,
        'Energi Kinetik Elektron (Ek)': `${canEmitElectrons ? Ek_electron_eV.toFixed(2) + ' eV' : '0 eV (Di bawah ambang)'}`,
        'Status Emisi Fotoelektron': canEmitElectrons ? 'FOTOELEKTRON TERLEPAS (E > W₀)' : 'TIDAK ADA EMISI (E < W₀)',
        'Frekuensi Ambang': `${((W0 * 1.602e-19) / 6.626e-34 / 1e14).toFixed(2)} × 10¹⁴ Hz`,
      };
    } else {
      // Radioactive Decay Mode
      const halfLife = params.halfLife ?? 5.0;

      if (isRunning) {
        this.decayElapsed += delta;
      }

      let remainingCount = 0;
      const dummy = new THREE.Object3D();
      const activeColor = new THREE.Color(0x10b981); // Green = active radioisotope
      const decayedColor = new THREE.Color(0x334155); // Dark Slate = decayed stable daughter

      for (let i = 0; i < this.totalNuclei; i++) {
        const nuc = this.nuclei[i];
        if (this.decayElapsed >= nuc.decayTime) {
          nuc.decayed = true;
          this.nucleiMesh.setColorAt(i, decayedColor);
        } else {
          remainingCount++;
          this.nucleiMesh.setColorAt(i, activeColor);
        }

        dummy.position.copy(nuc.pos);
        dummy.updateMatrix();
        this.nucleiMesh.setMatrixAt(i, dummy.matrix);
      }

      if (this.nucleiMesh.instanceColor) {
        this.nucleiMesh.instanceColor.needsUpdate = true;
      }

      // Theoretical calculation
      const theoreticalRemaining = Math.round(this.totalNuclei * Math.pow(0.5, this.decayElapsed / halfLife));

      return {
        'Waktu Berjalan (t)': `${this.decayElapsed.toFixed(1)} detik`,
        'Waktu Paruh (T₁/₂)': `${halfLife.toFixed(1)} detik`,
        'Jumlah Inti Aktif Tersisa (N)': `${remainingCount} dari ${this.totalNuclei} inti`,
        'Prediksi Teoretis': `${theoreticalRemaining} inti (${(Math.pow(0.5, this.decayElapsed / halfLife) * 100).toFixed(1)}%)`,
        'Jumlah Inti Meluruh': `${this.totalNuclei - remainingCount} inti (Terpancar radiasi α/β)`,
        'Status Sampel': remainingCount === 0 ? 'Seluruh Inti Telah Meluruh' : `Sedang Meluruh (λ = ${(Math.LN2 / halfLife).toFixed(3)} s⁻¹)`,
      };
    }
  }

  public dispose(): void {
    this.photonTrail.dispose();
    disposeHierarchy(this.rootGroup);
  }
}
