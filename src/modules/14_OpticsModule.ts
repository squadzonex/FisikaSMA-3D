import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { disposeHierarchy } from '../utils/PhysicsHelpers';
import { calcSnellRefraction } from '../physics/calculations';

export class OpticsModule implements SimulationModule {
  public id = '14_optics';
  public number = 14;
  public title = 'Optika Geometri: Pembiasan Prisma & Lensa 3D';
  public subtitle = 'Hukum Snellius, Pemantulan Internal Total & Dispersi Cahaya';
  public grade = 'XI' as const;
  public category = 'Optika & Gelombang Cahaya';
  public description = 'Simulasi berkas sinar laser yang menembus prisma kaca dispersif atau lensa cembung 3D dengan kalkulasi sudut bias dan pembentukan spektrum warna.';

  private rootGroup = new THREE.Group();
  private laserEmitterMesh!: THREE.Group;
  private prismMesh!: THREE.Mesh;
  private lensMesh!: THREE.Mesh;
  private incidentRayLine!: THREE.Line;
  private refractedRaysGroup = new THREE.Group();

  public getDefaultParams(): Record<string, any> {
    return {
      opticalMode: 'prism',
      incidentAngle: 45, // degrees
      refractiveIndex: 1.52, // crown glass
      showDispersion: true,
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      {
        key: 'opticalMode',
        label: 'Komponen Optik',
        type: 'select',
        defaultValue: 'prism',
        options: [
          { label: 'Prisma Segitiga (Dispersi Newton)', value: 'prism' },
          { label: 'Lensa Cembung (Konvergen)', value: 'lens' },
        ],
      },
      { key: 'incidentAngle', label: 'Sudut Datang Sinar (θ₁)', type: 'slider', min: 10, max: 75, step: 1, unit: '°', defaultValue: 45 },
      { key: 'refractiveIndex', label: 'Indeks Bias Medium (n)', type: 'slider', min: 1.1, max: 2.4, step: 0.02, unit: '', defaultValue: 1.52 },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Hukum Snellius, Pembiasan Cahaya & Dispersi Prisma',
      topic: 'Optika Geometri',
      concept:
        'Ketika cahaya merambat dari suatu medium optik ke medium lain dengan kerapatan berbeda, laju cahaya berubah sehingga arah rambatnya dibelokkan (dibiaskan) sesuai Hukum Snellius: n₁ sin θ₁ = n₂ sin θ₂. Karena indeks bias medium bervariasi bergantung pada panjang gelombang λ (n_ungu > n_merah), cahaya polikromatik putih akan terurai menjadi spektrum warna pelangi saat melewati prisma (peristiwa dispersi). Jika sudut datang melebihi sudut kritis (θ₁ > θₖ), terjadi Pemantulan Internal Total.',
      formulas: [
        { name: 'Hukum Pembiasan Snellius', formula: 'n_1 \\sin\\theta_1 = n_2 \\sin\\theta_2', description: 'Hubungan sudut datang dan sudut bias' },
        { name: 'Sudut Kritis', formula: '\\sin\\theta_k = \\frac{n_2}{n_1} \\quad (n_1 > n_2)', description: 'Batas sudut terjadinya pemantulan internal total' },
        { name: 'Sudut Deviasi Prisma', formula: '\\delta = \\theta_1 + \\theta_2\' - \\beta', description: 'Penyimpangan total berkas sinar oleh prisma bersudut pembias β' },
        { name: 'Hukum Pembuat Lensa', formula: '\\frac{1}{f} = (n - 1)\\left( \\frac{1}{R_1} - \\frac{1}{R_2} \\right)', description: 'Penentuan jarak fokus lensa cembung/cekung' },
      ],
      realWorldApplication: 'Serat optik internet kecepatan tinggi (FTTH), teropong bintang, mikroskop biologi, lensa kacamata, dan fenomena pelangi alam.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 8, 16);

    // 1. Laser Emitter Device (3-part procedural model)
    this.laserEmitterMesh = new THREE.Group();
    const emitterHousingGeo = new THREE.CylinderGeometry(0.3, 0.35, 1.8, 24);
    emitterHousingGeo.rotateZ(Math.PI / 2);
    const emitterMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.2 });
    const housing = new THREE.Mesh(emitterHousingGeo, emitterMat);
    this.laserEmitterMesh.add(housing);

    const tipGeo = new THREE.CylinderGeometry(0.12, 0.2, 0.4, 16);
    tipGeo.rotateZ(Math.PI / 2);
    const tipMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.x = 1.0;
    this.laserEmitterMesh.add(tip);
    this.rootGroup.add(this.laserEmitterMesh);

    // 2. Triangular Prism (Equilateral triangle extruded)
    const prismShape = new THREE.Shape();
    const s = 3.0; // side length
    const h = (Math.sqrt(3) / 2) * s;
    prismShape.moveTo(-s / 2, -h / 3);
    prismShape.lineTo(s / 2, -h / 3);
    prismShape.lineTo(0, (2 * h) / 3);
    prismShape.closePath();

    const extrudeSettings = { depth: 4.0, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.08, bevelThickness: 0.08 };
    const prismGeo = new THREE.ExtrudeGeometry(prismShape, extrudeSettings);
    prismGeo.center();
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      metalness: 0.08,
      ior: 1.5,
      depthWrite: false,
    });
    this.prismMesh = new THREE.Mesh(prismGeo, glassMat);
    this.prismMesh.position.set(0, 3.0, 0);
    const prismEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(prismGeo, 25),
      new THREE.LineBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.65 })
    );
    this.prismMesh.add(prismEdges);
    this.rootGroup.add(this.prismMesh);

    // 3. Convex Lens (LatheGeometry biconvex profile)
    const lensPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 20; i++) {
      const y = -2.5 + (i / 20) * 5.0;
      const thickness = Math.max(0.1, 0.8 * (1 - (y * y) / (2.5 * 2.5)));
      lensPts.push(new THREE.Vector2(thickness, y));
    }
    const lensGeo = new THREE.LatheGeometry(lensPts, 32);
    this.lensMesh = new THREE.Mesh(lensGeo, glassMat);
    this.lensMesh.position.set(0, 3.0, 0);
    this.lensMesh.visible = false;
    this.rootGroup.add(this.lensMesh);

    // 4. Incident Laser Beam Line
    const incGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-8, 3, 0),
      new THREE.Vector3(0, 3, 0),
    ]);
    const incMat = new THREE.LineBasicMaterial({ color: 0x10b981, linewidth: 3 });
    this.incidentRayLine = new THREE.Line(incGeo, incMat);
    this.rootGroup.add(this.incidentRayLine);

    // 5. Refracted and Dispersed Rays Group
    this.rootGroup.add(this.refractedRaysGroup);

    this.reset(this.getDefaultParams());
  }

  public reset(_params: Record<string, any>): void {
    // Clear dynamic rays
    while (this.refractedRaysGroup.children.length > 0) {
      const child = this.refractedRaysGroup.children[0] as THREE.Line;
      this.refractedRaysGroup.remove(child);
      child.geometry.dispose();
    }
  }

  public update(_delta: number, params: Record<string, any>, _isRunning: boolean): Record<string, any> {
    const isPrism = params.opticalMode === 'prism';
    this.prismMesh.visible = isPrism;
    this.lensMesh.visible = !isPrism;

    const angleDeg = params.incidentAngle ?? 45;
    const n = params.refractiveIndex ?? 1.52;
    const angleRad = (angleDeg * Math.PI) / 180;

    // Laser emitter position
    const emitterDist = 8.0;
    const emitterX = -Math.cos(angleRad) * emitterDist;
    const emitterY = 3.0 - Math.sin(angleRad) * 2.5;
    this.laserEmitterMesh.position.set(emitterX, emitterY, 0);
    this.laserEmitterMesh.lookAt(new THREE.Vector3(0, 3.0, 0));

    // Update incident ray
    const hitPoint = new THREE.Vector3(-1.2, 3.0, 0);
    const incAttr = this.incidentRayLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    const incArr = incAttr.array as Float32Array;
    incArr[0] = emitterX; incArr[1] = emitterY; incArr[2] = 0;
    incArr[3] = hitPoint.x; incArr[4] = hitPoint.y; incArr[5] = 0;
    incAttr.needsUpdate = true;

    // Rebuild refracted lines
    this.reset(params);

    // Dispersion colors: Red, Yellow, Green, Cyan, Violet
    const dispersionColors = [
      { hex: 0xef4444, nOffset: -0.02, name: 'Merah' },
      { hex: 0xfacc15, nOffset: -0.01, name: 'Kuning' },
      { hex: 0x10b981, nOffset: 0.0, name: 'Hijau' },
      { hex: 0x06b6d4, nOffset: 0.015, name: 'Biru' },
      { hex: 0x8b5cf6, nOffset: 0.03, name: 'Ungu' },
    ];

    const { isTotalInternalReflection, theta2Deg } = calcSnellRefraction(1.0, n, angleDeg);

    if (isPrism) {
      for (const col of dispersionColors) {
        const nColor = n + col.nOffset;
        const refractedInternal = calcSnellRefraction(1.0, nColor, angleDeg);
        const thetaIntRad = (refractedInternal.theta2Deg * Math.PI) / 180;

        // Inside prism ray
        const exitPoint = new THREE.Vector3(1.2, 3.0 + Math.sin(thetaIntRad) * 0.8, 0);
        // Exiting ray
        const exitAngleRad = (angleDeg * 0.75 + col.nOffset * 100 * 0.4 * Math.PI) / 180;
        const farPoint = new THREE.Vector3(exitPoint.x + Math.cos(exitAngleRad) * 8, exitPoint.y - Math.sin(exitAngleRad) * 6, 0);

        const pts = [hitPoint, exitPoint, farPoint];
        const rayGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const rayMat = new THREE.LineBasicMaterial({ color: col.hex, linewidth: 2 });
        const rayLine = new THREE.Line(rayGeo, rayMat);
        this.refractedRaysGroup.add(rayLine);
      }
    } else {
      // Convex Lens: converge to focal point f = R / (2 * (n - 1))
      const R_lens = 3.5;
      const focalLength = R_lens / (2 * (n - 1));
      const focalPoint = new THREE.Vector3(focalLength, 3.0, 0);
      const afterFocal = new THREE.Vector3(focalLength + 5, 3.0 - (hitPoint.y - 3.0) * 0.8, 0);

      const pts = [hitPoint, new THREE.Vector3(0, 3.0, 0), focalPoint, afterFocal];
      const rayGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const rayMat = new THREE.LineBasicMaterial({ color: 0x10b981, linewidth: 3 });
      const rayLine = new THREE.Line(rayGeo, rayMat);
      this.refractedRaysGroup.add(rayLine);
    }

    // Critical angle for glass to air
    const criticalAngleDeg = (Math.asin(1.0 / n) * 180) / Math.PI;

    return {
      'Sudut Datang (θ₁)': `${angleDeg}°`,
      'Indeks Bias Medium (n)': `${n.toFixed(2)}`,
      'Sudut Bias di Kaca (θ₂)': `${theta2Deg.toFixed(2)}°`,
      'Sudut Kritis Kaca-Udara (θ_k)': `${criticalAngleDeg.toFixed(2)}°`,
      'Status Pembiasan': isTotalInternalReflection ? 'Pemantulan Internal Total' : 'Dibiaskan & Terdispersi',
      'Efek Dispersi': isPrism ? 'Sinar ungu paling banyak dibelokkan, merah paling sedikit' : `Fokus Lensa Cembung: f = ${(3.5 / (2 * (n - 1))).toFixed(2)} m`,
    };
  }

  public dispose(): void {
    this.reset({});
    disposeHierarchy(this.rootGroup);
  }
}
