import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { disposeHierarchy } from '../utils/PhysicsHelpers';
import { calcIdealGas } from '../physics/calculations';

interface GasParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
}

export class IdealGasModule implements SimulationModule {
  public id = '11_gas';
  public number = 11;
  public title = 'Teori Kinetik Gas Ideal 3D';
  public subtitle = 'Tekanan Gas, Suhu Mutlak & Kecepatan Efektif Partikel (v_rms)';
  public grade = 'XI' as const;
  public category = 'Termodinamika & Kalor';
  public description = 'Simulasi partikel gas ideal berkecepatan Maxwell-Boltzmann yang bertumbukan elastis di dalam silinder piston kaca transparan.';

  private rootGroup = new THREE.Group();
  private containerMesh!: THREE.Mesh;
  private pistonMesh!: THREE.Mesh;
  private particlesMesh!: THREE.InstancedMesh;

  private particles: GasParticle[] = [];
  private readonly maxParticles = 120;
  private boxWidth = 5.0;
  private boxDepth = 5.0;
  private boxHeight = 5.0; // modified by piston

  // Wall collision impulse tracking for real-time pressure measurement
  private impulseSum = 0;
  private impulseTime = 0;
  private measuredPressure = 0;

  public getDefaultParams(): Record<string, any> {
    return {
      temperature: 300, // Kelvin
      pistonHeight: 5.0, // meters (affects volume)
      particleCount: 120,
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      { key: 'temperature', label: 'Suhu Mutlak (T)', type: 'slider', min: 100, max: 900, step: 25, unit: 'K', defaultValue: 300 },
      { key: 'pistonHeight', label: 'Tinggi Piston / Volume (V)', type: 'slider', min: 2.5, max: 7.0, step: 0.25, unit: 'm', defaultValue: 5.0 },
      { key: 'particleCount', label: 'Jumlah Partikel Gas (N)', type: 'slider', min: 30, max: 120, step: 10, unit: '', defaultValue: 120 },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Teori Kinetik Gas Ideal & Hukum Gas Ideal',
      topic: 'Teori Kinetik Gas',
      concept:
        'Gas ideal diasumsikan terdiri dari partikel-partikel bermassa titik yang bergerak secara acak dalam segala arah dan bertumbukan lenting sempurna dengan dinding wadah tanpa gaya tarik antarmolekul. Tekanan gas timbul akibat transfer momentum dari tumbukan partikel pada dinding. Energi kinetik translasi rata-rata partikel sebanding langsung dengan suhu mutlak gas (Ek = 3/2 k_B T).',
      formulas: [
        { name: 'Persamaan Gas Ideal', formula: 'P V = N k_B T = n R T', description: 'Hubungan fundamental tekanan, volume, mol, dan suhu' },
        { name: 'Kecepatan Efektif (v_rms)', formula: 'v_{rms} = \\sqrt{\\frac{3 k_B T}{m}}', description: 'Kecepatan akar kuadrat rata-rata molekul gas' },
        { name: 'Energi Kinetik Rata-rata', formula: '\\bar{E}_k = \\frac{3}{2} k_B T', description: 'Energi kinetik termal tiap molekul gas monoatomik' },
        { name: 'Tekanan Gas', formula: 'P = \\frac{2}{3} \\frac{N}{V} \\bar{E}_k', description: 'Tekanan yang dihasilkan partikel pada dinding' },
      ],
      realWorldApplication: 'Piston mesin bakar torak, tabung gas bertekanan medis, balon udara panas, dan ban kendaraan.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 5, 14);

    // 1. Transparent Glass Chamber Box
    const glassGeo = new THREE.BoxGeometry(this.boxWidth, 7.0, this.boxDepth);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.2,
      roughness: 0.1,
      metalness: 0.1,
      depthWrite: false,
    });
    this.containerMesh = new THREE.Mesh(glassGeo, glassMat);
    this.containerMesh.position.y = 3.5;
    this.rootGroup.add(this.containerMesh);

    // Chamber base frame
    const baseGeo = new THREE.BoxGeometry(this.boxWidth + 0.4, 0.4, this.boxDepth + 0.4);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = 0.2;
    this.rootGroup.add(baseMesh);

    // 2. Movable Piston Head (Metallic lid with handle rod)
    const pistonGeo = new THREE.BoxGeometry(this.boxWidth - 0.05, 0.4, this.boxDepth - 0.05);
    const pistonMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.2 });
    this.pistonMesh = new THREE.Mesh(pistonGeo, pistonMat);
    this.pistonMesh.castShadow = true;

    // Piston top handle rod
    const handleGeo = new THREE.CylinderGeometry(0.2, 0.2, 3.0, 16);
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.1 });
    const handle = new THREE.Mesh(handleGeo, handleMat);
    handle.position.y = 1.7;
    this.pistonMesh.add(handle);

    this.rootGroup.add(this.pistonMesh);

    // 3. 120 Gas Particles using InstancedMesh
    const particleGeo = new THREE.SphereGeometry(0.12, 12, 12);
    const particleMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.4,
      metalness: 0.5,
      roughness: 0.3,
    });
    this.particlesMesh = new THREE.InstancedMesh(particleGeo, particleMat, this.maxParticles);
    this.particlesMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.rootGroup.add(this.particlesMesh);

    // Populate particles
    for (let i = 0; i < this.maxParticles; i++) {
      const pos = new THREE.Vector3(
        (Math.random() - 0.5) * (this.boxWidth - 0.5),
        0.5 + Math.random() * (this.boxHeight - 1.0),
        (Math.random() - 0.5) * (this.boxDepth - 0.5)
      );
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 4
      );
      this.particles.push({ pos, vel });
    }

    this.reset(this.getDefaultParams());
  }

  public reset(_params: Record<string, any>): void {
    this.impulseSum = 0;
    this.impulseTime = 0;
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    const T = params.temperature ?? 300;
    const h = params.pistonHeight ?? 5.0;
    const N = Math.min(this.maxParticles, params.particleCount ?? 120);

    this.boxHeight = h;
    this.pistonMesh.position.y = h;

    // v_rms scales with sqrt(T)
    const baseSpeed = Math.sqrt(T / 300) * 4.5;
    const halfW = (this.boxWidth - 0.25) / 2;
    const halfD = (this.boxDepth - 0.25) / 2;
    const minY = 0.4 + 0.12;
    const maxY = h - 0.2 - 0.12;

    const dummy = new THREE.Object3D();

    if (isRunning) {
      this.impulseTime += delta;

      for (let i = 0; i < N; i++) {
        const p = this.particles[i];

        // Ensure velocity magnitude matches current temperature distribution
        const currentSpeed = p.vel.length();
        if (currentSpeed > 0.01) {
          p.vel.setLength(baseSpeed);
        } else {
          p.vel.set((Math.random() - 0.5) * baseSpeed, (Math.random() - 0.5) * baseSpeed, (Math.random() - 0.5) * baseSpeed);
        }

        p.pos.addScaledVector(p.vel, delta);

        // Elastic collisions with walls
        // X walls
        if (p.pos.x > halfW) {
          p.pos.x = halfW;
          p.vel.x = -Math.abs(p.vel.x);
          this.impulseSum += 2 * Math.abs(p.vel.x);
        } else if (p.pos.x < -halfW) {
          p.pos.x = -halfW;
          p.vel.x = Math.abs(p.vel.x);
          this.impulseSum += 2 * Math.abs(p.vel.x);
        }

        // Z walls
        if (p.pos.z > halfD) {
          p.pos.z = halfD;
          p.vel.z = -Math.abs(p.vel.z);
          this.impulseSum += 2 * Math.abs(p.vel.z);
        } else if (p.pos.z < -halfD) {
          p.pos.z = -halfD;
          p.vel.z = Math.abs(p.vel.z);
          this.impulseSum += 2 * Math.abs(p.vel.z);
        }

        // Y walls (floor and movable piston)
        if (p.pos.y > maxY) {
          p.pos.y = maxY;
          p.vel.y = -Math.abs(p.vel.y);
          this.impulseSum += 2 * Math.abs(p.vel.y);
        } else if (p.pos.y < minY) {
          p.pos.y = minY;
          p.vel.y = Math.abs(p.vel.y);
          this.impulseSum += 2 * Math.abs(p.vel.y);
        }

        dummy.position.copy(p.pos);
        dummy.updateMatrix();
        this.particlesMesh.setMatrixAt(i, dummy.matrix);
      }

      // Hide inactive particles beyond N
      for (let i = N; i < this.maxParticles; i++) {
        dummy.position.set(0, -999, 0);
        dummy.updateMatrix();
        this.particlesMesh.setMatrixAt(i, dummy.matrix);
      }

      this.particlesMesh.instanceMatrix.needsUpdate = true;

      // Update measured wall pressure
      if (this.impulseTime > 0.5) {
        const wallArea = 2 * (this.boxWidth * this.boxDepth + this.boxWidth * h + this.boxDepth * h);
        this.measuredPressure = (this.impulseSum / (this.impulseTime * wallArea)) * 25;
        this.impulseSum = 0;
        this.impulseTime = 0;
      }
    }

    const volume = this.boxWidth * this.boxDepth * h;
    const { P, v_rms, Ek_avg } = calcIdealGas(N, T, volume);

    return {
      'Suhu Mutlak (T)': `${T} K (${(T - 273.15).toFixed(1)} °C)`,
      'Volume Ruang (V)': `${volume.toFixed(1)} m³ (Tinggi: ${h.toFixed(2)} m)`,
      'Kecepatan Efektif (v_rms)': `${v_rms.toFixed(1)} m/s`,
      'Tekanan Gas Ideal (P)': `${(P * 1e20).toFixed(2)} kPa (relatif)`,
      'Energi Kinetik Rata-rata': `${(Ek_avg * 1e21).toFixed(2)} × 10⁻²¹ J`,
      'Jumlah Partikel (N)': `${N} molekul`,
    };
  }

  public dispose(): void {
    disposeHierarchy(this.rootGroup);
  }
}
