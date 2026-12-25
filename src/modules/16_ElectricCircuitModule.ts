import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { disposeHierarchy } from '../utils/PhysicsHelpers';
import { calcCircuit } from '../physics/calculations';

export class ElectricCircuitModule implements SimulationModule {
  public id = '16_circuits';
  public number = 16;
  public title = 'Rangkaian Listrik Dinamis & Aliran Elektron 3D';
  public subtitle = 'Hukum Ohm, Rangkaian Seri/Paralel & Daya Lampu Pijar';
  public grade = 'XII' as const;
  public category = 'Listrik & Magnet';
  public description = 'Model 3D rangkaian tertutup dengan visualisasi aliran elektron mikroskopis di dalam kabel transparan, resistor keramik, dan bohlam pijar.';

  private rootGroup = new THREE.Group();
  private batteryGroup = new THREE.Group();
  private bulbMesh!: THREE.Mesh;
  private bulbGlowMesh!: THREE.Mesh;
  private bulbLight!: THREE.PointLight;
  private resistorMesh!: THREE.Mesh;
  private wireLinesGroup = new THREE.Group();
  private electronsMesh!: THREE.InstancedMesh;

  private electronProgress: number[] = [];
  private readonly numElectrons = 40;
  private wirePathPoints: THREE.Vector3[] = [];

  public getDefaultParams(): Record<string, any> {
    return {
      voltage: 12.0, // Volts
      resistance: 6.0, // Ohms
      circuitType: 'seri',
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      {
        key: 'circuitType',
        label: 'Konfigurasi Rangkaian',
        type: 'select',
        defaultValue: 'seri',
        options: [
          { label: 'Rangkaian Seri', value: 'seri' },
          { label: 'Rangkaian Paralel (2 Cabang)', value: 'paralel' },
        ],
      },
      { key: 'voltage', label: 'Tegangan Baterai (V)', type: 'slider', min: 1.5, max: 24.0, step: 1.5, unit: 'V', defaultValue: 12.0 },
      { key: 'resistance', label: 'Hambatan Resistor (R)', type: 'slider', min: 2.0, max: 20.0, step: 1.0, unit: 'Ω', defaultValue: 6.0 },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Hukum Ohm & Rangkaian Arus Searah (DC)',
      topic: 'Listrik Dinamis',
      concept:
        'Hukum Ohm menyatakan bahwa kuat arus listrik (I) yang mengalir melalui suatu penghantar berbanding lurus dengan beda potensial (V) antara ujung-ujung penghantar dan berbanding terbalik dengan hambatannya (R): I = V/R. Elektron mengalir dari kutub negatif ke kutub positif (berlawanan dengan arah arus konvensional). Daya listrik yang diserap resistor/lampu diubah menjadi panas dan cahaya dengan P = V·I = I²·R.',
      formulas: [
        { name: 'Hukum Ohm', formula: 'I = \\frac{V}{R}', description: 'Kuat arus yang mengalir dalam rangkaian tertutup' },
        { name: 'Daya Listrik', formula: 'P = V \\cdot I = I^2 R = \\frac{V^2}{R}', description: 'Energi listrik yang dikonversi per detik' },
        { name: 'Hambatan Seri', formula: 'R_{total} = R_1 + R_2', description: 'Arus sama di setiap komponen' },
        { name: 'Hambatan Paralel', formula: '\\frac{1}{R_{total}} = \\frac{1}{R_1} + \\frac{1}{R_2}', description: 'Tegangan sama di setiap cabang paralel' },
      ],
      realWorldApplication: 'Instalasi listrik rumah tangga (paralel), regulator daya adaptor laptop, lampu hias LED, dan pembatas arus sekring MCB.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 8, 16);

    // 1. 3D Battery Model (Cylinder with positive brass terminal and label)
    const battCylGeo = new THREE.CylinderGeometry(0.6, 0.6, 2.4, 24);
    battCylGeo.rotateZ(Math.PI / 2);
    const battMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 });
    const battBody = new THREE.Mesh(battCylGeo, battMat);
    this.batteryGroup.add(battBody);

    // Terminal nipple (+)
    const capGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.3, 16);
    capGeo.rotateZ(Math.PI / 2);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.1 });
    const posCap = new THREE.Mesh(capGeo, capMat);
    posCap.position.x = 1.35;
    this.batteryGroup.add(posCap);

    this.batteryGroup.position.set(0, 1.0, 4.0);
    this.rootGroup.add(this.batteryGroup);

    // 2. 3D Incandescent Light Bulb (Glass bulb + filament + screw base)
    const bulbGroup = new THREE.Group();
    const bulbGlassGeo = new THREE.SphereGeometry(0.7, 24, 24);
    const bulbGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xfffbeb,
      transparent: true,
      opacity: 0.6,
      roughness: 0.1,
      metalness: 0.1,
      emissive: 0xfef08a,
      emissiveIntensity: 0.8,
    });
    this.bulbMesh = new THREE.Mesh(bulbGlassGeo, bulbGlassMat);
    this.bulbMesh.position.y = 0.6;
    bulbGroup.add(this.bulbMesh);

    // Outer glow halo
    const haloGeo = new THREE.SphereGeometry(1.2, 16, 16);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.25,
      side: THREE.BackSide,
    });
    this.bulbGlowMesh = new THREE.Mesh(haloGeo, haloMat);
    this.bulbGlowMesh.position.y = 0.6;
    bulbGroup.add(this.bulbGlowMesh);

    // Screw base
    const baseGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.5, 16);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
    const screwBase = new THREE.Mesh(baseGeo, baseMat);
    screwBase.position.y = -0.1;
    bulbGroup.add(screwBase);

    // PointLight emitted by bulb
    this.bulbLight = new THREE.PointLight(0xfef08a, 2.0, 15);
    this.bulbLight.position.y = 0.6;
    bulbGroup.add(this.bulbLight);

    bulbGroup.position.set(4.0, 1.2, -1.0);
    this.rootGroup.add(bulbGroup);

    // 3. Ceramic Resistor (Cylinder with color code bands)
    const resGeo = new THREE.CylinderGeometry(0.3, 0.3, 1.6, 20);
    resGeo.rotateZ(Math.PI / 2);
    const resMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.6 });
    this.resistorMesh = new THREE.Mesh(resGeo, resMat);
    this.resistorMesh.position.set(-4.0, 1.2, -1.0);

    // Color bands on resistor
    const bandMat1 = new THREE.MeshBasicMaterial({ color: 0x991b1b }); // Brown
    const bandMat2 = new THREE.MeshBasicMaterial({ color: 0x1e293b }); // Black
    const bandMat3 = new THREE.MeshBasicMaterial({ color: 0xd97706 }); // Orange
    const bGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.12, 16);
    bGeo.rotateZ(Math.PI / 2);
    const b1 = new THREE.Mesh(bGeo, bandMat1); b1.position.x = -0.4;
    const b2 = new THREE.Mesh(bGeo, bandMat2); b2.position.x = -0.1;
    const b3 = new THREE.Mesh(bGeo, bandMat3); b3.position.x = 0.2;
    this.resistorMesh.add(b1, b2, b3);
    this.rootGroup.add(this.resistorMesh);

    // 4. Closed Circuit Wire Loop (Rectangular tube path)
    this.wirePathPoints = [
      new THREE.Vector3(1.35, 1.0, 4.0), // from battery (+)
      new THREE.Vector3(5.5, 1.0, 4.0),
      new THREE.Vector3(5.5, 1.0, -1.0),
      new THREE.Vector3(4.0, 1.0, -1.0), // through bulb
      new THREE.Vector3(0.0, 1.0, -1.0),
      new THREE.Vector3(-4.0, 1.0, -1.0), // through resistor
      new THREE.Vector3(-5.5, 1.0, -1.0),
      new THREE.Vector3(-5.5, 1.0, 4.0),
      new THREE.Vector3(-1.35, 1.0, 4.0), // to battery (-)
    ];

    const wireCurve = new THREE.CatmullRomCurve3(this.wirePathPoints, true);
    const wireGeo = new THREE.TubeGeometry(wireCurve, 80, 0.08, 8, true);
    const wireMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      roughness: 0.2,
      metalness: 0.1,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    this.wireLinesGroup.add(wireMesh);
    this.rootGroup.add(this.wireLinesGroup);

    // 5. Flowing Electron Particles
    const elGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const elMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    this.electronsMesh = new THREE.InstancedMesh(elGeo, elMat, this.numElectrons);
    this.electronsMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.rootGroup.add(this.electronsMesh);

    for (let i = 0; i < this.numElectrons; i++) {
      this.electronProgress.push(i / this.numElectrons);
    }

    this.reset(this.getDefaultParams());
  }

  public reset(_params: Record<string, any>): void {
    //
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    const V = params.voltage ?? 12.0;
    const R = params.resistance ?? 6.0;
    const mode = params.circuitType === 'paralel' ? 'paralel' : 'seri';

    // R1 = resistor, R2 = bulb internal resistance (approx 4 ohms)
    const R_bulb = 4.0;
    const { Req, I, P } = calcCircuit(V, R, R_bulb, mode);

    // Bulb brightness scales with electrical power P
    const powerRatio = Math.min(2.5, P / 20.0);
    this.bulbLight.intensity = powerRatio * 3.0;
    const bulbMat = this.bulbMesh.material as THREE.MeshPhysicalMaterial;
    bulbMat.emissiveIntensity = 0.2 + powerRatio * 1.5;
    this.bulbGlowMesh.scale.setScalar(0.8 + powerRatio * 0.4);

    // Electron drift velocity is proportional to current I
    const driftSpeed = I * 0.15;
    const wireCurve = new THREE.CatmullRomCurve3(this.wirePathPoints, true);
    const dummy = new THREE.Object3D();

    if (isRunning) {
      for (let i = 0; i < this.numElectrons; i++) {
        // Electrons flow from negative to positive terminal (clockwise progress)
        this.electronProgress[i] = (this.electronProgress[i] + driftSpeed * delta) % 1.0;
        const pt = wireCurve.getPointAt(this.electronProgress[i]);
        dummy.position.copy(pt);
        dummy.updateMatrix();
        this.electronsMesh.setMatrixAt(i, dummy.matrix);
      }
      this.electronsMesh.instanceMatrix.needsUpdate = true;
    }

    return {
      'Tegangan Sumber (V)': `${V.toFixed(1)} Volt`,
      'Hambatan Total (Req)': `${Req.toFixed(2)} Ω`,
      'Kuat Arus Listrik (I)': `${I.toFixed(2)} Ampere`,
      'Daya Lampu Pijar (P)': `${P.toFixed(2)} Watt`,
      'Kecepatan Hanyut Elektron': `${(driftSpeed * 10).toFixed(1)} mm/s (Visual)`,
      'Status Lampu': P > 15 ? 'Menyala Sangat Terang' : P > 5 ? 'Menyala Sedang' : 'Meredup Lemah',
      'Hukum Joule (Kalor)': `${(I * I * R).toFixed(1)} J/s disipasi panas di resistor`,
    };
  }

  public dispose(): void {
    disposeHierarchy(this.rootGroup);
  }
}
