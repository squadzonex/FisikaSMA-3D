import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { VectorArrow, TrailLine, disposeHierarchy } from '../utils/PhysicsHelpers';

export class GravityOrbitModule implements SimulationModule {
  public id = '06_gravity_orbit';
  public number = 6;
  public title = 'Hukum Gravitasi Newton & Orbit Planet';
  public subtitle = 'Mekanika Benda Langit & Hukum Kepler';
  public grade = 'X' as const;
  public category = 'Gravitasi & Astrofisika';
  public description = 'Simulasi gerak orbit planet mengelilingi bintang pusat dengan visualisasi vektor gaya gravitasi universal, kecepatan orbital, dan hukum Kepler.';

  private rootGroup = new THREE.Group();
  private starMesh!: THREE.Mesh;
  private starGlowMesh!: THREE.Mesh;
  private planetMesh!: THREE.Mesh;
  private trail!: TrailLine;
  private fgArrow!: VectorArrow;
  private vArrow!: VectorArrow;

  // Orbit state
  private pos = new THREE.Vector3(8, 0, 0);
  private vel = new THREE.Vector3(0, 0, 3.5);
  private starMass = 100;
  private readonly G = 1.0; // Scaled gravitational constant for visual orbit

  public getDefaultParams(): Record<string, any> {
    return {
      starMass: 100,
      initialRadius: 8.0,
      initialVelocity: 3.5,
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      { key: 'starMass', label: 'Massa Bintang Pusat (M)', type: 'slider', min: 40, max: 250, step: 10, unit: 'M_sun', defaultValue: 100 },
      { key: 'initialRadius', label: 'Jarak Orbit Awal (r₀)', type: 'slider', min: 4.0, max: 14.0, step: 0.5, unit: 'AU', defaultValue: 8.0 },
      { key: 'initialVelocity', label: 'Kecepatan Tangensial Awal (v₀)', type: 'slider', min: 1.5, max: 6.0, step: 0.2, unit: 'km/s', defaultValue: 3.5 },
      { key: 'resetOrbit', label: 'Reset Orbit', type: 'button', defaultValue: '', actionName: 'resetOrbit' },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Hukum Gravitasi Universal Newton & Hukum Kepler',
      topic: 'Hukum Gravitasi Newton',
      concept:
        'Setiap partikel di alam semesta saling menarik partikel lain dengan gaya yang sebanding dengan hasil kali kedua massa dan berbanding terbalik dengan kuadrat jarak antar keduanya (F = G M m / r²). Gaya sentripetal yang dialami planet dipasok secara penuh oleh gaya gravitasi bintang pusat. Johannes Kepler merumuskan bahwa orbit planet berbentuk elips dengan matahari berada di salah satu titik fokusnya.',
      formulas: [
        { name: 'Gaya Gravitasi Universal', formula: 'F_g = G \\frac{M \\cdot m}{r^2}', description: 'Gaya tarik gravitasi dua benda bermassa' },
        { name: 'Kecepatan Orbit Melingkar', formula: 'v_{orbit} = \\sqrt{\\frac{G M}{r}}', description: 'Kecepatan yang dibutuhkan untuk mempertahankan orbit lingkaran sempurna' },
        { name: 'Hukum III Kepler', formula: '\\frac{T^2}{r^3} = \\frac{4\\pi^2}{G M} = \\text{konstan}', description: 'Kuadrat periode revolusi sebanding dengan pangkat tiga jari-jari rata-rata' },
      ],
      realWorldApplication: 'Peluncuran satelit geostasioner, misi teleskop James Webb di titik Lagrange, dan lintasan wahana antariksa Voyager.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 22, 16);

    // 1. Central Star (Glowing Sun)
    const starGeo = new THREE.SphereGeometry(1.6, 32, 32);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
    this.starMesh = new THREE.Mesh(starGeo, starMat);
    this.rootGroup.add(this.starMesh);

    // Star corona halo
    const glowGeo = new THREE.SphereGeometry(2.2, 32, 32);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.25,
      side: THREE.BackSide,
    });
    this.starGlowMesh = new THREE.Mesh(glowGeo, glowMat);
    this.rootGroup.add(this.starGlowMesh);

    // 2. Planet (Atmospheric sphere)
    const planetGeo = new THREE.SphereGeometry(0.5, 24, 24);
    const planetMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.4,
      metalness: 0.1,
    });
    this.planetMesh = new THREE.Mesh(planetGeo, planetMat);
    this.planetMesh.castShadow = true;
    this.rootGroup.add(this.planetMesh);

    // 3. Trail
    this.trail = new TrailLine(350, 0x38bdf8);
    this.rootGroup.add(this.trail.line);

    // 4. Force & Velocity Arrows
    this.fgArrow = new VectorArrow(0xef4444, 0.04); // Red: Gravity force towards star
    this.vArrow = new VectorArrow(0x10b981, 0.04); // Green: Velocity tangential
    this.rootGroup.add(this.fgArrow.group, this.vArrow.group);

    this.reset(this.getDefaultParams());
  }

  public triggerAction(actionName: string, params: Record<string, any>): void {
    if (actionName === 'resetOrbit') {
      this.reset(params);
    }
  }

  public reset(params: Record<string, any>): void {
    const r0 = params.initialRadius ?? 8.0;
    const v0 = params.initialVelocity ?? 3.5;
    this.starMass = params.starMass ?? 100;

    this.pos.set(r0, 0, 0);
    this.vel.set(0, 0, v0);
    this.trail.clear();
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    this.starMass = params.starMass ?? 100;
    const starScale = Math.cbrt(this.starMass / 100);
    this.starMesh.scale.setScalar(starScale);
    this.starGlowMesh.scale.setScalar(starScale);

    if (isRunning) {
      // RK4 or Velocity Verlet / sub-stepping for orbital stability
      const substeps = 8;
      const dt = delta / substeps;

      for (let s = 0; s < substeps; s++) {
        const rDist = this.pos.length();
        if (rDist < 1.6 * starScale) {
          // Planet crashed into star, bounce out
          this.vel.multiplyScalar(-0.5);
          this.pos.setLength(1.6 * starScale + 0.01);
          break;
        }

        // a = -G * M * r_vec / r^3
        const accMag = (this.G * this.starMass) / (rDist * rDist);
        const acc = this.pos.clone().negate().normalize().multiplyScalar(accMag);

        this.vel.addScaledVector(acc, dt);
        this.pos.addScaledVector(this.vel, dt);
      }

      this.trail.addPoint(this.pos);
    }

    this.planetMesh.position.copy(this.pos);

    // Orbital calculations
    const rCurrent = this.pos.length();
    const speed = this.vel.length();
    const Fg = (this.G * this.starMass * 1.0) / (rCurrent * rCurrent);
    const v_circ = Math.sqrt((this.G * this.starMass) / rCurrent);
    const periodEstimate = (2 * Math.PI * rCurrent) / (v_circ || 0.1);

    // Vector arrows
    const fgDir = this.pos.clone().negate().normalize();
    this.fgArrow.set(this.pos, fgDir, Math.min(3.5, Fg * 1.5));

    const vDir = this.vel.clone().normalize();
    this.vArrow.set(this.pos, vDir, Math.min(3.5, speed * 0.45));

    return {
      'Jarak ke Bintang (r)': `${rCurrent.toFixed(2)} AU`,
      'Kecepatan Orbital (v)': `${speed.toFixed(2)} km/s`,
      'Kecepatan Orbit Melingkar (v_circ)': `${v_circ.toFixed(2)} km/s`,
      'Gaya Gravitasi (Fg)': `${Fg.toFixed(2)} N (relatif)`,
      'Estimasi Periode (T)': `${periodEstimate.toFixed(1)} s`,
      'Eksentrisitas Orbit': Math.abs(speed - v_circ) < 0.2 ? 'Melingkar (e ≈ 0)' : speed > v_circ ? 'Elips Melebar (e > 0)' : 'Elips Rapat (e > 0)',
    };
  }

  public dispose(): void {
    this.fgArrow.dispose();
    this.vArrow.dispose();
    this.trail.dispose();
    disposeHierarchy(this.rootGroup);
  }
}
