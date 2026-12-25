import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { VectorArrow, disposeHierarchy } from '../utils/PhysicsHelpers';
import { calcArchimedes } from '../physics/calculations';

export class FluidMechanicsModule implements SimulationModule {
  public id = '09_fluid';
  public number = 9;
  public title = 'Fluida Statis & Dinamis: Archimedes & Venturi';
  public subtitle = 'Hukum Archimedes, Gaya Apung & Asas Bernoulli (Pipa Venturi)';
  public grade = 'XI' as const;
  public category = 'Mekanika Fluida';
  public description = 'Visualisasi gaya apung benda pada tangki fluida (Hukum Archimedes) dan visualisasi aliran fluida dinamis menyempit pada pipa Venturi (Bernoulli).';

  private rootGroup = new THREE.Group();
  private archimedesGroup = new THREE.Group();
  private venturiGroup = new THREE.Group();

  // Archimedes elements
  private tankMesh!: THREE.Mesh;
  private waterMesh!: THREE.Mesh;
  private floatingBlockMesh!: THREE.Mesh;
  private faArrow!: VectorArrow; // Buoyant force
  private fgArrow!: VectorArrow; // Gravity force

  // Venturi elements
  private venturiPipeMesh!: THREE.Mesh;
  private particlesMesh!: THREE.InstancedMesh;
  private particlePositions: THREE.Vector3[] = [];
  private particleSpeeds: number[] = [];
  private readonly numParticles = 60;

  // Block physics state
  private blockY = 3.0;
  private blockVelY = 0;

  public getDefaultParams(): Record<string, any> {
    return {
      mode: 'archimedes',
      rhoObject: 700, // kg/m^3 (wood)
      rhoFluid: 1000, // kg/m^3 (water)
      fluidFlowSpeed: 2.0, // m/s for venturi
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      {
        key: 'mode',
        label: 'Mode Simulasi',
        type: 'select',
        defaultValue: 'archimedes',
        options: [
          { label: 'Fluida Statis: Gaya Apung Archimedes', value: 'archimedes' },
          { label: 'Fluida Dinamis: Pipa Venturi (Bernoulli)', value: 'venturi' },
        ],
      },
      { key: 'rhoObject', label: 'Massa Jenis Benda (ρ_b)', type: 'slider', min: 200, max: 2000, step: 50, unit: 'kg/m³', defaultValue: 700 },
      { key: 'rhoFluid', label: 'Massa Jenis Fluida (ρ_f)', type: 'slider', min: 600, max: 1400, step: 50, unit: 'kg/m³', defaultValue: 1000 },
      { key: 'fluidFlowSpeed', label: 'Kecepatan Alir Venturi', type: 'slider', min: 0.5, max: 5.0, step: 0.2, unit: 'm/s', defaultValue: 2.0 },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Mekanika Fluida: Hukum Archimedes & Asas Bernoulli',
      topic: 'Fluida Statis & Dinamis',
      concept:
        'Hukum Archimedes menyatakan bahwa benda yang tercelup sebagian atau seluruhnya ke dalam fluida akan mengalami gaya ke atas (gaya apung FA) yang besarnya sama dengan berat fluida yang dipindahkan (FA = ρ_f · g · V_celup). Pada fluida dinamis ideal tak termampatkan, Asas Kontinuitas (A1 v1 = A2 v2) dan Hukum Bernoulli menyatakan bahwa pada bagian pipa yang menyempit, kecepatan fluida meningkat sedangkan tekanannya menurun (P + 1/2 ρ v² = konstan).',
      formulas: [
        { name: 'Gaya Apung Archimedes', formula: 'F_A = \\rho_f \\cdot g \\cdot V_{celup}', description: 'Gaya ke atas yang dialami benda di dalam fluida' },
        { name: 'Kondisi Apung / Tenggelam', formula: '\\rho_b < \\rho_f \\text{ (Terapung)}, \\quad \\rho_b = \\rho_f \\text{ (Melayang)}, \\quad \\rho_b > \\rho_f \\text{ (Tenggelam)}', description: 'Hubungan massa jenis terhadap posisi kesetimbangan' },
        { name: 'Persamaan Kontinuitas', formula: 'A_1 v_1 = A_2 v_2', description: 'Debit aliran fluida tetap sepanjang penampang pipa' },
        { name: 'Persamaan Bernoulli', formula: 'P_1 + \\frac{1}{2}\\rho v_1^2 = P_2 + \\frac{1}{2}\\rho v_2^2', description: 'Hubungan tekanan dan laju fluida pada ketinggian sama' },
      ],
      realWorldApplication: 'Kapal selam, balon udara, karburator mesin, tabung pitot pesawat, dan alat semprot parfum/insektisida.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 7, 16);

    // ================== A. ARCHIMEDES GROUP ==================
    this.rootGroup.add(this.archimedesGroup);

    // Glass Tank
    const tankGeo = new THREE.BoxGeometry(6, 6, 6);
    const tankMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.25,
      roughness: 0.1,
      metalness: 0.1,
      depthWrite: false,
    });
    this.tankMesh = new THREE.Mesh(tankGeo, tankMat);
    this.tankMesh.position.y = 3;
    this.archimedesGroup.add(this.tankMesh);

    // Water inside tank (height = 4.5)
    const waterGeo = new THREE.BoxGeometry(5.8, 4.5, 5.8);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.6,
      roughness: 0.1,
      metalness: 0.2,
    });
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.position.y = 2.25;
    this.archimedesGroup.add(this.waterMesh);

    // Floating Object (Cube with volume 1 m^3 => side = 1.2 m)
    const blockGeo = new THREE.BoxGeometry(1.2, 1.2, 1.2);
    const blockMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4, metalness: 0.1 });
    this.floatingBlockMesh = new THREE.Mesh(blockGeo, blockMat);
    this.floatingBlockMesh.castShadow = true;
    this.archimedesGroup.add(this.floatingBlockMesh);

    // Force Arrows: Green for Buoyant FA, Red for Gravity Fg
    this.faArrow = new VectorArrow(0x10b981, 0.04);
    this.fgArrow = new VectorArrow(0xef4444, 0.04);
    this.archimedesGroup.add(this.faArrow.group, this.fgArrow.group);

    // ================== B. VENTURI GROUP ==================
    this.rootGroup.add(this.venturiGroup);

    // Venturi Pipe Geometry: wide (ends) -> constricted (center)
    const points: THREE.Vector2[] = [];
    for (let i = 0; i <= 30; i++) {
      const x = -8 + (i / 30) * 16;
      // Neck radius drops from 1.6 to 0.7 at x=0
      const neckFactor = Math.exp(-(x * x) / 8);
      const r = 1.6 - 0.9 * neckFactor;
      points.push(new THREE.Vector2(r, x));
    }
    const pipeGeo = new THREE.LatheGeometry(points, 32);
    pipeGeo.rotateZ(Math.PI / 2); // align along X axis
    const pipeMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.35,
      roughness: 0.1,
      metalness: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.venturiPipeMesh = new THREE.Mesh(pipeGeo, pipeMat);
    this.venturiPipeMesh.position.set(0, 3.5, 0);
    this.venturiGroup.add(this.venturiPipeMesh);

    // Streamline particles in Venturi
    const particleGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    this.particlesMesh = new THREE.InstancedMesh(particleGeo, particleMat, this.numParticles);
    this.particlesMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.venturiGroup.add(this.particlesMesh);

    // Initialize random particle positions along pipe
    for (let i = 0; i < this.numParticles; i++) {
      const px = -7.5 + Math.random() * 15;
      const neck = Math.exp(-(px * px) / 8);
      const maxR = (1.6 - 0.9 * neck) * 0.75;
      const angle = Math.random() * Math.PI * 2;
      const rad = Math.random() * maxR;
      this.particlePositions.push(new THREE.Vector3(px, 3.5 + Math.sin(angle) * rad, Math.cos(angle) * rad));
      this.particleSpeeds.push(1.0);
    }

    this.reset(this.getDefaultParams());
  }

  public reset(_params: Record<string, any>): void {
    this.blockY = 4.8;
    this.blockVelY = 0;
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    const isArchimedes = params.mode === 'archimedes';
    this.archimedesGroup.visible = isArchimedes;
    this.venturiGroup.visible = !isArchimedes;

    if (isArchimedes) {
      const rhoObject = params.rhoObject ?? 700;
      const rhoFluid = params.rhoFluid ?? 1000;
      const g = 9.8;
      const volumeTotal = 1.0; // 1 m^3

      const { buoyantForce, weightObject, state, submergedVolume } = calcArchimedes(
        rhoFluid,
        rhoObject,
        volumeTotal,
        g
      );

      // Water top surface is at y = 4.5
      const waterSurfaceY = 4.5;
      const blockHeight = 1.2;

      if (isRunning) {
        // Physical buoyant dynamic response
        // Target equilibrium Y
        let targetY = 0;
        if (state === 'Terapung') {
          const submergedHeight = (submergedVolume / volumeTotal) * blockHeight;
          targetY = waterSurfaceY - submergedHeight + blockHeight / 2;
        } else if (state === 'Melayang') {
          targetY = 2.5;
        } else {
          // Tenggelam to floor (tank floor is at y = 0 + 0.6 = 0.6)
          targetY = 0.6;
        }

        // Spring-damper relaxation towards equilibrium
        const diff = targetY - this.blockY;
        const forceSpring = diff * 8.0;
        this.blockVelY += forceSpring * delta;
        this.blockVelY *= 0.92; // fluid viscosity damping
        this.blockY += this.blockVelY * delta;

        // Ground clamping
        if (this.blockY < 0.6) {
          this.blockY = 0.6;
          this.blockVelY = 0;
        }
      }

      this.floatingBlockMesh.position.set(0, this.blockY, 0);

      // Arrows
      const scale = 0.0003;
      this.faArrow.set(this.floatingBlockMesh.position, new THREE.Vector3(0, 1, 0), buoyantForce * scale);
      this.fgArrow.set(this.floatingBlockMesh.position, new THREE.Vector3(0, -1, 0), weightObject * scale);

      return {
        'Keadaan Benda': state,
        'Massa Jenis Benda (ρ_b)': `${rhoObject} kg/m³`,
        'Massa Jenis Fluida (ρ_f)': `${rhoFluid} kg/m³`,
        'Gaya Apung (Fa)': `${buoyantForce.toFixed(1)} N`,
        'Berat Benda (W)': `${weightObject.toFixed(1)} N`,
        'Volume Tercelup': `${(submergedVolume * 100).toFixed(1)}% (${submergedVolume.toFixed(2)} m³)`,
        'Rasio Massa Jenis (ρ_b / ρ_f)': `${(rhoObject / rhoFluid).toFixed(2)}`,
      };
    } else {
      // Venturi mode
      const baseSpeed = params.fluidFlowSpeed ?? 2.0;
      const dummy = new THREE.Object3D();

      if (isRunning) {
        for (let i = 0; i < this.numParticles; i++) {
          const p = this.particlePositions[i];
          // Venturi acceleration: A1 v1 = A2 v2 => v(x) inversely proportional to radius squared
          const neck = Math.exp(-(p.x * p.x) / 8);
          const r = 1.6 - 0.9 * neck;
          const areaRatio = Math.pow(1.6 / r, 2);
          const currentSpeed = baseSpeed * areaRatio;

          p.x += currentSpeed * delta;
          if (p.x > 7.5) {
            p.x = -7.5;
            const angle = Math.random() * Math.PI * 2;
            const rad = Math.random() * (1.6 * 0.75);
            p.y = 3.5 + Math.sin(angle) * rad;
            p.z = Math.cos(angle) * rad;
          }

          dummy.position.copy(p);
          dummy.updateMatrix();
          this.particlesMesh.setMatrixAt(i, dummy.matrix);
        }
        this.particlesMesh.instanceMatrix.needsUpdate = true;
      }

      const v1 = baseSpeed;
      const v2 = baseSpeed * Math.pow(1.6 / 0.7, 2); // center constriction
      const rho = 1000;
      const deltaP = 0.5 * rho * (v2 * v2 - v1 * v1); // Bernoulli pressure drop

      return {
        'Kecepatan Penampang Lebar (v₁)': `${v1.toFixed(2)} m/s`,
        'Kecepatan Penampang Sempit (v₂)': `${v2.toFixed(2)} m/s`,
        'Penurunan Tekanan Venturi (ΔP)': `${(deltaP / 1000).toFixed(2)} kPa`,
        'Asas Bernoulli': 'Laju fluida naik di leher sempit -> Tekanan fluida turun',
        'Efek': 'Menghisap fluida sekunder (Aspirator / Karburator)',
      };
    }
  }

  public dispose(): void {
    this.faArrow.dispose();
    this.fgArrow.dispose();
    disposeHierarchy(this.rootGroup);
  }
}
