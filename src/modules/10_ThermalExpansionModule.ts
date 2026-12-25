import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { disposeHierarchy } from '../utils/PhysicsHelpers';
import { calcThermalExpansion } from '../physics/calculations';

interface MetalProperty {
  name: string;
  alpha: number; // Koefisien muai panjang (/°C)
  c: number; // Kalor jenis (J/kg·°C)
  density: number; // kg/m^3
  baseColor: number;
}

const METALS: Record<string, MetalProperty> = {
  aluminium: { name: 'Aluminium', alpha: 24e-6, c: 900, density: 2700, baseColor: 0xd1d5db },
  tembaga: { name: 'Tembaga (Copper)', alpha: 17e-6, c: 390, density: 8960, baseColor: 0xb45309 },
  baja: { name: 'Baja (Steel)', alpha: 12e-6, c: 450, density: 7850, baseColor: 0x64748b },
};

export class ThermalExpansionModule implements SimulationModule {
  public id = '10_thermal';
  public number = 10;
  public title = 'Suhu, Kalor & Pemuaian Termal 3D';
  public subtitle = 'Pemuaian Panjang Logam & Kalor Konduksi Pembakar Bunsen';
  public grade = 'XI' as const;
  public category = 'Termodinamika & Kalor';
  public description = 'Visualisasi pemuaian batang logam di atas pembakar Bunsen dengan gradien warna membara dan getaran kisi atom internal.';

  private rootGroup = new THREE.Group();
  private rodMesh!: THREE.Mesh;
  private bunsenGroup = new THREE.Group();
  private flameMesh!: THREE.Mesh;
  private dialNeedleMesh!: THREE.Mesh;
  private atomicLatticeMesh!: THREE.InstancedMesh;

  private currentTemp = 25; // °C ambient
  private currentDeltaL = 0;
  private readonly numAtoms = 36;
  private atomBasePositions: THREE.Vector3[] = [];

  public getDefaultParams(): Record<string, any> {
    return {
      metalType: 'aluminium',
      targetTemp: 350,
      initialLength: 4.0,
      crossSectionArea: 0.002, // m^2
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      {
        key: 'metalType',
        label: 'Jenis Logam',
        type: 'select',
        defaultValue: 'aluminium',
        options: [
          { label: 'Aluminium (α = 24 × 10⁻⁶ /°C)', value: 'aluminium' },
          { label: 'Tembaga (α = 17 × 10⁻⁶ /°C)', value: 'tembaga' },
          { label: 'Baja (α = 12 × 10⁻⁶ /°C)', value: 'baja' },
        ],
      },
      { key: 'targetTemp', label: 'Suhu Target Pemanas (T)', type: 'slider', min: 25, max: 700, step: 25, unit: '°C', defaultValue: 350 },
      { key: 'initialLength', label: 'Panjang Awal Batang (L₀)', type: 'slider', min: 2.0, max: 6.0, step: 0.5, unit: 'm', defaultValue: 4.0 },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Suhu, Pemuaian Termal & Kalor Konduksi',
      topic: 'Kalor dan Teori Termal',
      concept:
        'Kenaikan suhu menyebabkan energi kinetik getaran atom dalam kisi kristal padat meningkat, sehingga jarak antar atom merenggang secara mikroskopis dan menimbulkan pemuaian makroskopis. Pemuaian panjang berbanding lurus dengan panjang awal (L0), koefisien muai panjang (α), dan kenaikan suhu (ΔT). Kalor yang diserap benda dirumuskan dengan Q = m·c·ΔT.',
      formulas: [
        { name: 'Pemuaian Panjang', formula: '\\Delta L = L_0 \\cdot \\alpha \\cdot \\Delta T', description: 'Pertambahan panjang logam akibat kenaikan suhu' },
        { name: 'Panjang Akhir', formula: 'L_t = L_0(1 + \\alpha \\cdot \\Delta T)', description: 'Panjang total benda setelah pemanasan' },
        { name: 'Kalor yang Diserap', formula: 'Q = m \\cdot c \\cdot \\Delta T', description: 'Jumlah energi panas yang diserap logam' },
      ],
      realWorldApplication: 'Celah pemuaian rel kereta api dan jembatan, bimetal termostat oven/setrika, serta kabel listrik PLN yang mengendur di siang hari.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 5, 12);

    // 1. Bunsen Burner Assembly
    const burnerBaseGeo = new THREE.CylinderGeometry(0.8, 1.0, 0.3, 24);
    const burnerMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
    const bBase = new THREE.Mesh(burnerBaseGeo, burnerMat);
    bBase.position.y = 0.15;
    this.bunsenGroup.add(bBase);

    const tubeGeo = new THREE.CylinderGeometry(0.18, 0.18, 1.4, 16);
    const tubeMesh = new THREE.Mesh(tubeGeo, burnerMat);
    tubeMesh.position.y = 1.0;
    this.bunsenGroup.add(tubeMesh);

    // Flame mesh (glowing cone with flickering emissive)
    const flameGeo = new THREE.ConeGeometry(0.35, 1.2, 16);
    flameGeo.translate(0, 0.6, 0);
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.0,
      transparent: true,
      opacity: 0.85,
    });
    this.flameMesh = new THREE.Mesh(flameGeo, flameMat);
    this.flameMesh.position.set(0, 1.7, 0);
    this.bunsenGroup.add(this.flameMesh);

    this.rootGroup.add(this.bunsenGroup);

    // 2. Metal Rod (mounted horizontally over burner at y = 3.0)
    const rodGeo = new THREE.CylinderGeometry(0.2, 0.2, 1, 32);
    rodGeo.rotateZ(Math.PI / 2); // along X axis
    const rodMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.85, roughness: 0.2 });
    this.rodMesh = new THREE.Mesh(rodGeo, rodMat);
    this.rodMesh.position.set(0, 3.0, 0);
    this.rodMesh.castShadow = true;
    this.rootGroup.add(this.rodMesh);

    // Rod mounts/supports at both sides
    const mountGeo = new THREE.BoxGeometry(0.3, 3.0, 0.8);
    const mountMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
    const leftMount = new THREE.Mesh(mountGeo, mountMat); leftMount.position.set(-2.8, 1.5, 0);
    const rightMount = new THREE.Mesh(mountGeo, mountMat); rightMount.position.set(2.8, 1.5, 0);
    this.rootGroup.add(leftMount, rightMount);

    // 3. Dial Gauge Indicator at right end (dilatometer visual)
    const gaugeGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.1, 24);
    gaugeGeo.rotateX(Math.PI / 2);
    const gaugeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
    const gaugeMesh = new THREE.Mesh(gaugeGeo, gaugeMat);
    gaugeMesh.position.set(3.4, 3.0, 0);
    this.rootGroup.add(gaugeMesh);

    const needleGeo = new THREE.BoxGeometry(0.04, 0.45, 0.02);
    needleGeo.translate(0, 0.2, 0);
    const needleMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    this.dialNeedleMesh = new THREE.Mesh(needleGeo, needleMat);
    this.dialNeedleMesh.position.set(3.4, 3.0, 0.06);
    this.rootGroup.add(this.dialNeedleMesh);

    // 4. Atomic Lattice visualization (floating magnified inset)
    const atomGeo = new THREE.SphereGeometry(0.08, 12, 12);
    const atomMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.3 });
    this.atomicLatticeMesh = new THREE.InstancedMesh(atomGeo, atomMat, this.numAtoms);
    this.atomicLatticeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.atomicLatticeMesh.position.set(0, 4.5, 0);
    this.rootGroup.add(this.atomicLatticeMesh);

    // Initialize atom positions in 3x12 grid
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 3; j++) {
        const x = -2.2 + i * 0.4;
        const y = (j - 1) * 0.3;
        this.atomBasePositions.push(new THREE.Vector3(x, y, 0));
      }
    }

    this.reset(this.getDefaultParams());
  }

  public reset(_params: Record<string, any>): void {
    this.currentTemp = 25;
    this.currentDeltaL = 0;
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    const metal = METALS[params.metalType] || METALS.aluminium;
    const targetTemp = params.targetTemp ?? 350;
    const L0 = params.initialLength ?? 4.0;

    if (isRunning) {
      // Newton cooling / heating relaxation
      const rate = 0.5;
      this.currentTemp += (targetTemp - this.currentTemp) * rate * delta;

      // Flame flicker
      this.flameMesh.scale.y = 1.0 + Math.sin(performance.now() * 0.02) * 0.15;
    }

    const deltaT = Math.max(0, this.currentTemp - 25);
    const { deltaL, finalL, Q } = calcThermalExpansion(
      L0,
      metal.alpha,
      deltaT,
      metal.density * L0 * 0.002, // mass = rho * V
      metal.c
    );
    this.currentDeltaL = deltaL;

    // Visual thermal expansion: scale factor amplified 150x so mm expansion is beautifully visible
    const visualAmplification = 150;
    const visualLength = L0 + deltaL * visualAmplification;
    this.rodMesh.scale.set(1, visualLength, 1);

    // Color shift based on temperature (room temp gray -> orange-red incandescence at 600°C)
    const heatRatio = Math.min(1.0, (this.currentTemp - 25) / 600);
    const rodMat = this.rodMesh.material as THREE.MeshStandardMaterial;
    if (heatRatio > 0.3) {
      const glowR = 1.0;
      const glowG = Math.max(0, 0.4 - heatRatio * 0.3);
      rodMat.emissive.setRGB(glowR * (heatRatio - 0.2), glowG * (heatRatio - 0.2), 0);
      rodMat.emissiveIntensity = heatRatio * 1.5;
    } else {
      rodMat.emissive.setHex(0x000000);
      rodMat.emissiveIntensity = 0;
    }

    // Dial needle rotates with expansion
    this.dialNeedleMesh.rotation.z = -deltaL * 5000;

    // Jitter atoms in lattice proportional to temperature (Brownian thermal vibration)
    const jitterAmp = 0.01 + heatRatio * 0.06;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < this.numAtoms; i++) {
      const base = this.atomBasePositions[i];
      const jx = (Math.random() - 0.5) * jitterAmp;
      const jy = (Math.random() - 0.5) * jitterAmp;
      dummy.position.set(base.x + jx, base.y + jy, base.z);
      dummy.updateMatrix();
      this.atomicLatticeMesh.setMatrixAt(i, dummy.matrix);
    }
    this.atomicLatticeMesh.instanceMatrix.needsUpdate = true;

    return {
      'Logam Terpilih': metal.name,
      'Suhu Sekarang (T)': `${this.currentTemp.toFixed(1)} °C`,
      'Kenaikan Suhu (ΔT)': `${deltaT.toFixed(1)} °C`,
      'Pemuaian Panjang (ΔL)': `${(deltaL * 1000).toFixed(3)} mm (${deltaL.toExponential(3)} m)`,
      'Panjang Akhir (Lt)': `${finalL.toFixed(5)} m`,
      'Kalor Diserap (Q)': `${(Q / 1000).toFixed(1)} kJ`,
      'Koefisien Muai (α)': `${metal.alpha * 1e6} × 10⁻⁶ /°C`,
    };
  }

  public dispose(): void {
    disposeHierarchy(this.rootGroup);
  }
}
