import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { disposeHierarchy } from '../utils/PhysicsHelpers';
import { calcDopplerEffect } from '../physics/calculations';

interface WaveRing {
  center: THREE.Vector3;
  birthTime: number;
}

export class WaveDopplerModule implements SimulationModule {
  public id = '13_waves';
  public number = 13;
  public title = 'Gelombang Mekanik: Interferensi & Efek Doppler 3D';
  public subtitle = 'Superposisi Muka Gelombang Air & Pergeseran Frekuensi Doppler';
  public grade = 'XI' as const;
  public category = 'Getaran & Gelombang';
  public description = 'Visualisasi interferensi dua sumber getar pada permukaan air 3D dan pergeseran muka gelombang akibat sumber bergerak (Efek Doppler).';

  private rootGroup = new THREE.Group();
  private interferenceGroup = new THREE.Group();
  private dopplerGroup = new THREE.Group();

  // Mode 1: Water ripple interference mesh
  private waterGridMesh!: THREE.Mesh;
  private waterGeo!: THREE.PlaneGeometry;
  private readonly gridRes = 60;

  // Mode 2: Doppler moving emitter and wave rings
  private emitterMesh!: THREE.Mesh;
  private ringsGroup = new THREE.Group();
  private rings: { mesh: THREE.Line; birthTime: number; center: THREE.Vector3 }[] = [];
  private emitterX = -7.0;
  private simTime = 0;
  private lastEmitTime = 0;

  public getDefaultParams(): Record<string, any> {
    return {
      mode: 'interference',
      frequency: 2.0, // Hz
      sourceDistance: 4.0, // m between dual sources
      sourceSpeed: 3.5, // m/s for doppler
      waveSpeed: 5.0, // m/s
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      {
        key: 'mode',
        label: 'Mode Gelombang',
        type: 'select',
        defaultValue: 'interference',
        options: [
          { label: 'Interferensi Gelombang Permukaan Air (2 Sumber)', value: 'interference' },
          { label: 'Efek Doppler (Sumber Bergerak)', value: 'doppler' },
        ],
      },
      { key: 'frequency', label: 'Frekuensi Sumber (f₀)', type: 'slider', min: 0.5, max: 4.0, step: 0.25, unit: 'Hz', defaultValue: 2.0 },
      { key: 'sourceDistance', label: 'Jarak Antar Sumber (d)', type: 'slider', min: 1.5, max: 6.0, step: 0.5, unit: 'm', defaultValue: 4.0 },
      { key: 'sourceSpeed', label: 'Kecepatan Sumber Doppler (v_s)', type: 'slider', min: 0.5, max: 6.0, step: 0.25, unit: 'm/s', defaultValue: 3.5 },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Interferensi Gelombang & Efek Doppler',
      topic: 'Gelombang Mekanik & Bunyi',
      concept:
        'Interferensi adalah perpaduan dua atau lebih gelombang koheren (frekuensi dan fase sama). Daerah interferensi konstruktif (garis terang/puncak) terjadi jika beda lintasan Δr = n·λ, sedangkan interferensi destruktif (garis gelap/nodal) terjadi jika Δr = (n + 1/2)·λ. Efek Doppler adalah perubahan frekuensi yang teramati oleh pendengar akibat gerak relatif sumber gelombang: muka gelombang merapat di depan sumber (frekuensi terdengar lebih tinggi) dan merenggang di belakang (frekuensi lebih rendah).',
      formulas: [
        { name: 'Superposisi Gelombang', formula: 'y = A \\sin(kr_1 - \\omega t) + A \\sin(kr_2 - \\omega t)', description: 'Hasil interferensi dua gelombang koheren' },
        { name: 'Interferensi Konstruktif', formula: '\\Delta r = |r_1 - r_2| = n \\lambda, \\quad n = 0, 1, 2, \\dots', description: 'Kondisi saling menguatkan (amplitudo maksimum)' },
        { name: 'Efek Doppler Sumber Mendekat', formula: 'f_p = f_s \\left( \\frac{v}{v - v_s} \\right)', description: 'Frekuensi terdengar lebih tinggi saat mendekat' },
        { name: 'Efek Doppler Sumber Menjauh', formula: 'f_p = f_s \\left( \\frac{v}{v + v_s} \\right)', description: 'Frekuensi terdengar lebih rendah saat menjauh' },
      ],
      realWorldApplication: 'Sonar kapal laut, radar kecepatan polisi, USG Doppler vaskular janin, dan sirine ambulans jalan raya.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 14, 14);

    // ================= A. INTERFERENCE WATER PLANE =================
    this.rootGroup.add(this.interferenceGroup);
    this.waterGeo = new THREE.PlaneGeometry(16, 16, this.gridRes, this.gridRes);
    this.waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      metalness: 0.8,
      roughness: 0.2,
      wireframe: false,
      side: THREE.DoubleSide,
    });
    this.waterGridMesh = new THREE.Mesh(this.waterGeo, waterMat);
    this.waterGridMesh.position.y = 1.0;
    this.waterGridMesh.receiveShadow = true;
    this.interferenceGroup.add(this.waterGridMesh);

    // Source dip poles
    const poleGeo = new THREE.CylinderGeometry(0.12, 0.12, 2.0, 12);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });
    const p1 = new THREE.Mesh(poleGeo, poleMat); p1.position.set(-2, 2, 0);
    const p2 = new THREE.Mesh(poleGeo, poleMat); p2.position.set(2, 2, 0);
    p1.name = 'pole1'; p2.name = 'pole2';
    this.interferenceGroup.add(p1, p2);

    // ================= B. DOPPLER WAVE RINGS =================
    this.rootGroup.add(this.dopplerGroup);
    this.dopplerGroup.add(this.ringsGroup);

    // Emitter vehicle (3D jet / emergency vehicle representation)
    const emGeo = new THREE.ConeGeometry(0.4, 1.2, 16);
    emGeo.rotateZ(-Math.PI / 2);
    const emMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.2 });
    this.emitterMesh = new THREE.Mesh(emGeo, emMat);
    this.emitterMesh.position.set(0, 1.0, 0);
    this.emitterMesh.castShadow = true;
    this.dopplerGroup.add(this.emitterMesh);

    this.reset(this.getDefaultParams());
  }

  public reset(_params: Record<string, any>): void {
    this.simTime = 0;
    this.emitterX = -8.0;
    this.lastEmitTime = 0;

    // Clear doppler rings
    for (const r of this.rings) {
      this.ringsGroup.remove(r.mesh);
      r.mesh.geometry.dispose();
    }
    this.rings = [];
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    const isInterference = params.mode === 'interference';
    this.interferenceGroup.visible = isInterference;
    this.dopplerGroup.visible = !isInterference;

    const f0 = params.frequency ?? 2.0;
    const v_wave = params.waveSpeed ?? 5.0;
    const lambda = v_wave / f0;
    const k = (2 * Math.PI) / lambda;
    const omega = 2 * Math.PI * f0;

    if (isRunning) {
      this.simTime += delta;
    }

    if (isInterference) {
      const d = params.sourceDistance ?? 4.0;
      const s1 = new THREE.Vector2(-d / 2, 0);
      const s2 = new THREE.Vector2(d / 2, 0);

      // Reposition poles
      const p1 = this.interferenceGroup.getObjectByName('pole1');
      const p2 = this.interferenceGroup.getObjectByName('pole2');
      if (p1) p1.position.x = -d / 2;
      if (p2) p2.position.x = d / 2;

      // Deform water plane vertices dynamically
      const posAttr = this.waterGeo.getAttribute('position') as THREE.BufferAttribute;
      const count = posAttr.count;

      const A = 0.35;
      for (let i = 0; i < count; i++) {
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);

        const r1 = Math.hypot(x - s1.x, z - s1.y);
        const r2 = Math.hypot(x - s2.x, z - s2.y);

        // Superposition: y = A sin(k r1 - wt) + A sin(k r2 - wt)
        const y1 = A * Math.sin(k * r1 - omega * this.simTime);
        const y2 = A * Math.sin(k * r2 - omega * this.simTime);
        posAttr.setY(i, y1 + y2);
      }
      posAttr.needsUpdate = true;
      this.waterGeo.computeVertexNormals();

      return {
        'Panjang Gelombang (λ)': `${lambda.toFixed(2)} m`,
        'Frekuensi (f)': `${f0.toFixed(2)} Hz`,
        'Kecepatan Rambat (v)': `${v_wave.toFixed(1)} m/s`,
        'Jarak 2 Sumber (d)': `${d.toFixed(2)} m`,
        'Pola Garis Nodal': 'Garis simetris peredaman gelombang destruktif',
      };
    } else {
      // Doppler mode
      const vs = params.sourceSpeed ?? 3.5;

      if (isRunning) {
        this.emitterX += vs * delta;
        if (this.emitterX > 8.0) {
          this.emitterX = -8.0;
          this.reset(params);
        }

        // Spawn new wave ring every period T = 1 / f0
        if (this.simTime - this.lastEmitTime >= 1 / f0) {
          this.lastEmitTime = this.simTime;

          const ringPoints: THREE.Vector3[] = [];
          const segs = 48;
          for (let i = 0; i <= segs; i++) {
            const th = (i / segs) * Math.PI * 2;
            ringPoints.push(new THREE.Vector3(Math.cos(th), 0, Math.sin(th)));
          }
          const ringGeo = new THREE.BufferGeometry().setFromPoints(ringPoints);
          const ringMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8 });
          const ringLine = new THREE.Line(ringGeo, ringMat);
          const birthPos = new THREE.Vector3(this.emitterX, 0.5, 0);
          ringLine.position.copy(birthPos);

          this.ringsGroup.add(ringLine);
          this.rings.push({ mesh: ringLine, birthTime: this.simTime, center: birthPos });
        }

        // Expand existing wave rings at wave speed
        for (let i = this.rings.length - 1; i >= 0; i--) {
          const r = this.rings[i];
          const age = this.simTime - r.birthTime;
          const currentRadius = v_wave * age;

          r.mesh.scale.set(currentRadius, 1, currentRadius);
          const mat = r.mesh.material as THREE.LineBasicMaterial;
          mat.opacity = Math.max(0, 1.0 - currentRadius / 15.0);

          if (currentRadius > 16.0) {
            this.ringsGroup.remove(r.mesh);
            r.mesh.geometry.dispose();
            this.rings.splice(i, 1);
          }
        }
      }

      this.emitterMesh.position.set(this.emitterX, 0.6, 0);

      // Doppler frequency shift calculations
      const { f_approach, f_recede } = calcDopplerEffect(f0, vs, 0, v_wave);
      const machNumber = vs / v_wave;

      return {
        'Frekuensi Sumber (f₀)': `${f0.toFixed(2)} Hz`,
        'Kecepatan Sumber (v_s)': `${vs.toFixed(2)} m/s`,
        'Kecepatan Gelombang (v)': `${v_wave.toFixed(2)} m/s`,
        'Frekuensi Mendekat (f_depan)': `${f_approach > 0 ? f_approach.toFixed(2) + ' Hz (Merapat)' : 'Ledakan Sonik (Mach ≥ 1)'}`,
        'Frekuensi Menjauh (f_belakang)': `${f_recede.toFixed(2)} Hz (Merenggang)`,
        'Bilangan Mach': `${machNumber.toFixed(2)} ${machNumber >= 1 ? '(Gelombang Kejut / Mach Cone)' : '(Subsonik)'}`,
      };
    }
  }

  public dispose(): void {
    for (const r of this.rings) {
      r.mesh.geometry.dispose();
    }
    this.waterGeo.dispose();
    disposeHierarchy(this.rootGroup);
  }
}
