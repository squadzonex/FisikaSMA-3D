import * as THREE from 'three';
import { SimulationModule, ParamDefinition, TheoryInfo } from '../types/physics';
import { VectorArrow, TrailLine, disposeHierarchy } from '../utils/PhysicsHelpers';

export class CircularMotionModule implements SimulationModule {
  public id = '02_circular';
  public number = 2;
  public title = 'Gerak Melingkar & Gaya Sentripetal';
  public subtitle = 'Kinematika & Dinamika Rotasi Partikel';
  public grade = 'X' as const;
  public category = 'Kinematika & Dinamika';
  public description = 'Visualisasi beban berputar pada lintasan lingkaran dengan dekomposisi vektor kecepatan tangensial, percepatan sentripetal, dan tegangan tali.';

  private rootGroup = new THREE.Group();
  private centerPost!: THREE.Mesh;
  private turntableMesh!: THREE.Mesh;
  private bobMesh!: THREE.Mesh;
  private stringLine!: THREE.Line;
  private vArrow!: VectorArrow;
  private asArrow!: VectorArrow;
  private tensionArrow!: VectorArrow;
  private trail!: TrailLine;

  private currentAngle = 0;

  public getDefaultParams(): Record<string, any> {
    return {
      radius: 4.0,
      omega: 2.5,
      mass: 1.5,
      plane: 'horizontal',
    };
  }

  public getParamDefinitions(): ParamDefinition[] {
    return [
      { key: 'radius', label: 'Jari-jari Lintasan (R)', type: 'slider', min: 1.5, max: 7.0, step: 0.1, unit: 'm', defaultValue: 4.0 },
      { key: 'omega', label: 'Kecepatan Sudut (ω)', type: 'slider', min: 0.5, max: 6.0, step: 0.1, unit: 'rad/s', defaultValue: 2.5 },
      { key: 'mass', label: 'Massa Beban (m)', type: 'slider', min: 0.5, max: 5.0, step: 0.1, unit: 'kg', defaultValue: 1.5 },
      {
        key: 'plane',
        label: 'Bidang Putaran',
        type: 'select',
        defaultValue: 'horizontal',
        options: [
          { label: 'Horizontal (Meja Putar)', value: 'horizontal' },
          { label: 'Vertikal (Lingkaran Tegak)', value: 'vertical' },
        ],
      },
    ];
  }

  public getTheory(): TheoryInfo {
    return {
      title: 'Gerak Melingkar Beraturan (GMB) & Dinamika Sentripetal',
      topic: 'Kinematika & Dinamika Melingkar',
      concept:
        'Benda yang bergerak melingkar beraturan mengalami perubahan arah kecepatan setiap saat, menghasilkan percepatan sentripetal yang selalu mengarah ke pusat putaran. Gaya sentripetal bukanlah gaya baru tersendiri, melainkan resultan gaya (seperti tegangan tali, gravitasi, atau gesekan) yang menjaga lintasan tetap melingkar.',
      formulas: [
        { name: 'Kecepatan Tangensial', formula: 'v = \\omega R', description: 'Kecepatan linier partikel menyinggung lintasan lingkaran' },
        { name: 'Percepatan Sentripetal', formula: 'a_s = \\frac{v^2}{R} = \\omega^2 R', description: 'Percepatan menuju titik pusat rotasi' },
        { name: 'Gaya Sentripetal', formula: 'F_s = m a_s = m \\omega^2 R', description: 'Resultan gaya penarik ke pusat lingkaran' },
        { name: 'Tegangan Tali (Vertikal)', formula: 'T_{bawah} = F_s + mg, \\quad T_{atas} = F_s - mg', description: 'Variasi tegangan tali pada putaran vertikal akibat gravitasi' },
      ],
      realWorldApplication: 'Putaran roda kendaraan, satelit pengorbit bumi, tikungan miring sirkuit balap, dan roller coaster loop.',
    };
  }

  public init(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    scene.add(this.rootGroup);
    camera.position.set(0, 10, 16);

    // Center pivot post
    const postGeo = new THREE.CylinderGeometry(0.2, 0.35, 3.5, 24);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
    this.centerPost = new THREE.Mesh(postGeo, postMat);
    this.centerPost.position.y = 1.75;
    this.rootGroup.add(this.centerPost);

    // Horizontal turntable ring
    const ringGeo = new THREE.RingGeometry(1.4, 7.1, 48);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.6,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.4,
    });
    this.turntableMesh = new THREE.Mesh(ringGeo, ringMat);
    this.turntableMesh.rotation.x = -Math.PI / 2;
    this.turntableMesh.position.y = 0.05;
    this.rootGroup.add(this.turntableMesh);

    // Rotating bob (metallic sphere with accent bands)
    const bobGeo = new THREE.SphereGeometry(0.4, 24, 24);
    const bobMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.7,
      roughness: 0.2,
      emissive: 0x0284c7,
      emissiveIntensity: 0.3,
    });
    this.bobMesh = new THREE.Mesh(bobGeo, bobMat);
    this.bobMesh.castShadow = true;
    this.rootGroup.add(this.bobMesh);

    // String connection
    const stringGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 2, 0),
      new THREE.Vector3(4, 2, 0),
    ]);
    const stringMat = new THREE.LineBasicMaterial({ color: 0x475569, linewidth: 2 });
    this.stringLine = new THREE.Line(stringGeo, stringMat);
    this.rootGroup.add(this.stringLine);

    // Trail
    this.trail = new TrailLine(200, 0x06b6d4);
    this.rootGroup.add(this.trail.line);

    // Arrows: Green for velocity (tangential), Red for as (centripetal), Yellow for string tension
    this.vArrow = new VectorArrow(0x10b981, 0.035);
    this.asArrow = new VectorArrow(0xef4444, 0.035);
    this.tensionArrow = new VectorArrow(0xf59e0b, 0.03);
    this.rootGroup.add(this.vArrow.group, this.asArrow.group, this.tensionArrow.group);

    this.reset(this.getDefaultParams());
  }

  public reset(_params: Record<string, any>): void {
    this.currentAngle = 0;
    this.trail.clear();
  }

  public update(delta: number, params: Record<string, any>, isRunning: boolean): Record<string, any> {
    const R = params.radius || 4.0;
    const omega = params.omega || 2.5;
    const m = params.mass || 1.5;
    const isVertical = params.plane === 'vertical';

    if (isRunning) {
      this.currentAngle += omega * delta;
      if (this.currentAngle > Math.PI * 200) this.currentAngle %= Math.PI * 2;
    }

    const pivot = isVertical ? new THREE.Vector3(0, 5, 0) : new THREE.Vector3(0, 2, 0);
    this.centerPost.position.y = isVertical ? 3.5 : 1.75;
    this.centerPost.scale.set(1, isVertical ? 2 : 1, 1);
    this.turntableMesh.visible = !isVertical;

    let posX = 0;
    let posY = 0;
    let posZ = 0;
    let tanDir = new THREE.Vector3();
    let centripetalDir = new THREE.Vector3();

    if (isVertical) {
      // Rotation in XY plane
      posX = pivot.x + R * Math.cos(this.currentAngle);
      posY = pivot.y + R * Math.sin(this.currentAngle);
      posZ = pivot.z;

      tanDir.set(-Math.sin(this.currentAngle), Math.cos(this.currentAngle), 0).normalize();
      centripetalDir.set(-Math.cos(this.currentAngle), -Math.sin(this.currentAngle), 0).normalize();
    } else {
      // Horizontal rotation in XZ plane
      posX = pivot.x + R * Math.cos(this.currentAngle);
      posY = pivot.y;
      posZ = pivot.z + R * Math.sin(this.currentAngle);

      tanDir.set(-Math.sin(this.currentAngle), 0, Math.cos(this.currentAngle)).normalize();
      centripetalDir.set(-Math.cos(this.currentAngle), 0, -Math.sin(this.currentAngle)).normalize();
    }

    const bobPos = new THREE.Vector3(posX, posY, posZ);
    this.bobMesh.position.copy(bobPos);

    // Update string
    const stringPosAttr = this.stringLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = stringPosAttr.array as Float32Array;
    arr[0] = pivot.x;
    arr[1] = pivot.y;
    arr[2] = pivot.z;
    arr[3] = posX;
    arr[4] = posY;
    arr[5] = posZ;
    stringPosAttr.needsUpdate = true;

    if (isRunning) {
      this.trail.addPoint(bobPos);
    }

    // Kinematics calculations
    const v_lin = omega * R;
    const a_s = omega * omega * R;
    const F_s = m * a_s;
    const g = 9.8;
    const period = (2 * Math.PI) / omega;
    const freq = omega / (2 * Math.PI);

    let tension = F_s;
    if (isVertical) {
      // T + mg sin(angle) or along radius: at bottom (sin=-1) T = Fs + mg
      const sinTheta = Math.sin(this.currentAngle);
      tension = Math.max(0, F_s + m * g * sinTheta);
    }

    // Arrows
    const vArrowLength = Math.min(3.5, v_lin * 0.2);
    const asArrowLength = Math.min(3.5, a_s * 0.08);
    const tensionLength = Math.min(3.5, tension * 0.08);

    this.vArrow.set(bobPos, tanDir, vArrowLength);
    this.asArrow.set(bobPos, centripetalDir, asArrowLength);
    this.tensionArrow.set(bobPos, centripetalDir, tensionLength);

    return {
      'Kecepatan Sudut (ω)': `${omega.toFixed(2)} rad/s`,
      'Kecepatan Tangensial (v)': `${v_lin.toFixed(2)} m/s`,
      'Percepatan Sentripetal (as)': `${a_s.toFixed(2)} m/s²`,
      'Gaya Sentripetal (Fs)': `${F_s.toFixed(2)} N`,
      'Tegangan Tali (T)': `${tension.toFixed(2)} N`,
      'Periode Putaran (T)': `${period.toFixed(2)} s`,
      'Frekuensi (f)': `${freq.toFixed(2)} Hz`,
      'Posisi Sudut (θ)': `${((this.currentAngle * 180) / Math.PI % 360).toFixed(0)}°`,
    };
  }

  public dispose(): void {
    this.vArrow.dispose();
    this.asArrow.dispose();
    this.tensionArrow.dispose();
    this.trail.dispose();
    disposeHierarchy(this.rootGroup);
  }
}
