export type SymbolCategory = 'Huruf Yunani' | 'Vektor & Operator' | 'Konstanta & Satuan';

export interface PhysicsSymbolEntry {
  symbol: string;
  name: string;
  meaning: string;
  exampleLatex: string;
  category: SymbolCategory;
}

export const PHYSICS_SYMBOLS: PhysicsSymbolEntry[] = [
  // Huruf Yunani (sering muncul di Fisika SMA)
  {
    symbol: 'α',
    name: 'Alfa (Alpha)',
    meaning: 'Percepatan sudut, koefisien muai panjang zat padat, atau partikel radiasi alfa.',
    exampleLatex: '\\Delta L = L_0 \\cdot \\alpha \\cdot \\Delta T',
    category: 'Huruf Yunani',
  },
  {
    symbol: 'β',
    name: 'Beta',
    meaning: 'Sudut pembias prisma, koefisien muai luas, atau radiasi beta (β⁻/β⁺).',
    exampleLatex: '\\delta = \\theta_1 + \\theta_2\' - \\beta',
    category: 'Huruf Yunani',
  },
  {
    symbol: 'γ',
    name: 'Gamma',
    meaning: 'Faktor Lorentz dalam relativitas, tetapan Laplace, atau sinar gamma.',
    exampleLatex: '\\gamma = \\frac{1}{\\sqrt{1 - v^2/c^2}}',
    category: 'Huruf Yunani',
  },
  {
    symbol: 'Δ',
    name: 'Delta (Besar)',
    meaning: 'Perubahan atau selisih suatu besaran fisika (akhir dikurangi awal).',
    exampleLatex: '\\vec{I} = \\vec{F} \\cdot \\Delta t = \\Delta \\vec{p}',
    category: 'Huruf Yunani',
  },
  {
    symbol: 'ε / ε₀',
    name: 'Epsilon',
    meaning: 'Permitivitas listrik vakum (ε₀) atau gaya gerak listrik (GGL) induksi.',
    exampleLatex: '\\mathcal{E} = -N \\frac{\\Delta \\Phi}{\\Delta t}',
    category: 'Huruf Yunani',
  },
  {
    symbol: 'η',
    name: 'Eta',
    meaning: 'Efisiensi mesin kalor atau transformator dalam persen (%).',
    exampleLatex: '\\eta = \\frac{W}{Q_1} \\times 100\\%',
    category: 'Huruf Yunani',
  },
  {
    symbol: 'θ',
    name: 'Theta',
    meaning: 'Sudut elevasi peluru, kemiringan bidang, simpangan bandul, atau sudut datang sinar.',
    exampleLatex: 'v_{0x} = v_0 \\cos\\theta',
    category: 'Huruf Yunani',
  },
  {
    symbol: 'λ',
    name: 'Lambda',
    meaning: 'Panjang gelombang (m), konstanta peluruhan inti (s⁻¹), atau kalor laten.',
    exampleLatex: 'v = \\lambda \\cdot f = \\frac{\\lambda}{T}',
    category: 'Huruf Yunani',
  },
  {
    symbol: 'μ / μ₀',
    name: 'Mu',
    meaning: 'Koefisien gesek statis/kinetis (μₛ, μₖ), awalan mikro (10⁻⁶), atau permeabilitas magnet (μ₀).',
    exampleLatex: 'f_k = \\mu_k \\cdot N',
    category: 'Huruf Yunani',
  },
  {
    symbol: 'ν',
    name: 'Nu',
    meaning: 'Frekuensi getaran atau gelombang elektromagnetik (sering juga ditulis f).',
    exampleLatex: 'E = h \\cdot \\nu = h \\cdot f',
    category: 'Huruf Yunani',
  },
  {
    symbol: 'π',
    name: 'Pi',
    meaning: 'Konstanta lingkaran bernilai ≈ 3,14159 pada gerak melingkar & osilasi.',
    exampleLatex: 'T = 2\\pi \\sqrt{\\frac{L}{g}}',
    category: 'Huruf Yunani',
  },
  {
    symbol: 'ρ',
    name: 'Rho',
    meaning: 'Massa jenis zat (kg/m³) pada fluida atau hambatan jenis kawat (Ω·m).',
    exampleLatex: 'F_A = \\rho_f \\cdot g \\cdot V_{celup}',
    category: 'Huruf Yunani',
  },
  {
    symbol: 'Σ / σ',
    name: 'Sigma',
    meaning: 'Σ (besar) menyatakan penjumlahan/resultan; σ (kecil) rapat muatan atau tegangan.',
    exampleLatex: '\\Sigma \\vec{F} = m \\cdot \\vec{a}',
    category: 'Huruf Yunani',
  },
  {
    symbol: 'τ',
    name: 'Tau',
    meaning: 'Momen gaya (torsi) yang menyebabkan benda tegar berotasi terhadap poros.',
    exampleLatex: '\\tau = r \\cdot F \\sin\\theta',
    category: 'Huruf Yunani',
  },
  {
    symbol: 'Φ / φ',
    name: 'Phi',
    meaning: 'Φ (besar) menyatakan fluks magnetik (Wb); φ (kecil) sudut fase gelombang.',
    exampleLatex: '\\Phi = B \\cdot A \\cos\\theta',
    category: 'Huruf Yunani',
  },
  {
    symbol: 'ω / Ω',
    name: 'Omega',
    meaning: 'ω (kecil) kecepatan sudut (rad/s); Ω (besar) satuan hambatan listrik Ohm.',
    exampleLatex: 'a_s = \\omega^2 R',
    category: 'Huruf Yunani',
  },

  // Vektor & Operator
  {
    symbol: 'v⃗ / F⃗',
    name: 'Notasi Vektor',
    meaning: 'Besaran yang memiliki nilai sekaligus arah (kecepatan, gaya, medan listrik/magnet).',
    exampleLatex: '\\vec{F} = q(\\vec{v} \\times \\vec{B})',
    category: 'Vektor & Operator',
  },
  {
    symbol: 'î, ĵ, k̂',
    name: 'Vektor Satuan',
    meaning: 'Vektor bernilai 1 yang menunjukkan arah sumbu X (î), Y (ĵ), dan Z (k̂) di ruang 3D.',
    exampleLatex: '\\vec{r} = x\\hat{i} + y\\hat{j} + z\\hat{k}',
    category: 'Vektor & Operator',
  },
  {
    symbol: '·',
    name: 'Perkalian Titik (Dot)',
    meaning: 'Perkalian skalar dua vektor yang menghasilkan besaran skalar (sebanding cos θ).',
    exampleLatex: 'W = \\vec{F} \\cdot \\vec{s} = F s \\cos\\theta',
    category: 'Vektor & Operator',
  },
  {
    symbol: '×',
    name: 'Perkalian Silang (Cross)',
    meaning: 'Perkalian vektor yang menghasilkan vektor baru tegak lurus (sebanding sin θ).',
    exampleLatex: '\\vec{\\tau} = \\vec{r} \\times \\vec{F}',
    category: 'Vektor & Operator',
  },
  {
    symbol: '⊥ / ∥',
    name: 'Tegak Lurus / Sejajar',
    meaning: 'Menunjukkan arah komponen gaya atau kecepatan yang tegak lurus (90°) atau sejajar.',
    exampleLatex: 'R = \\frac{m v_\\perp}{|q| B}',
    category: 'Vektor & Operator',
  },
  {
    symbol: '∫',
    name: 'Integral',
    meaning: 'Akumulasi atau luas di bawah kurva, misalnya menghitung impuls dari grafik F–t.',
    exampleLatex: 'I = \\int F \\, dt = \\Delta p',
    category: 'Vektor & Operator',
  },
  {
    symbol: '≈ / ∝',
    name: 'Hampir Sama / Sebanding',
    meaning: '≈ menyatakan pendekatan nilai; ∝ menyatakan perbandingan lurus antar besaran.',
    exampleLatex: 'P \\propto T \\quad (V \\text{ konstan})',
    category: 'Vektor & Operator',
  },
  {
    symbol: '± / √',
    name: 'Plus-Minus / Akar',
    meaning: '± menunjukkan ketidakpastian pengukuran atau dua arah; √ akar kuadrat.',
    exampleLatex: 'v_{rms} = \\sqrt{\\frac{3 k_B T}{m}}',
    category: 'Vektor & Operator',
  },

  // Konstanta & Satuan Penting
  {
    symbol: 'g',
    name: 'Percepatan Gravitasi',
    meaning: 'Percepatan jatuh bebas di permukaan Bumi ≈ 9,8 m/s² (sering dibulatkan 10 m/s²).',
    exampleLatex: 'E_p = m \\cdot g \\cdot h',
    category: 'Konstanta & Satuan',
  },
  {
    symbol: 'G',
    name: 'Konstanta Gravitasi Universal',
    meaning: 'Tetapan tarik-menarik dua massa: G = 6,67 × 10⁻¹¹ N·m²/kg².',
    exampleLatex: 'F_g = G \\frac{M \\cdot m}{r^2}',
    category: 'Konstanta & Satuan',
  },
  {
    symbol: 'k',
    name: 'Konstanta Coulomb / Pegas',
    meaning: 'Coulomb: 8,99 × 10⁹ N·m²/C²; Pegas: kekakuan pegas (N/m).',
    exampleLatex: 'F = k \\frac{|q_1 q_2|}{r^2}',
    category: 'Konstanta & Satuan',
  },
  {
    symbol: 'h / ħ',
    name: 'Konstanta Planck',
    meaning: 'Kuantum aksi fisika modern: h = 6,63 × 10⁻³⁴ J·s dan ħ = h / (2π).',
    exampleLatex: 'E = h f = \\frac{h c}{\\lambda}',
    category: 'Konstanta & Satuan',
  },
  {
    symbol: 'c',
    name: 'Laju Cahaya Vakum',
    meaning: 'Kecepatan maksimum gelombang elektromagnetik: c ≈ 3,0 × 10⁸ m/s.',
    exampleLatex: 'E_0 = m c^2',
    category: 'Konstanta & Satuan',
  },
  {
    symbol: 'kB',
    name: 'Konstanta Boltzmann',
    meaning: 'Penghubung suhu mutlak gas dengan energi kinetik partikel: 1,38 × 10⁻²³ J/K.',
    exampleLatex: '\\bar{E}_k = \\frac{3}{2} k_B T',
    category: 'Konstanta & Satuan',
  },
  {
    symbol: 'Nₐ / R',
    name: 'Bilangan Avogadro & Gas Ideal',
    meaning: 'Nₐ = 6,02 × 10²³ partikel/mol; tetapan gas umum R = 8,314 J/(mol·K).',
    exampleLatex: 'P V = n R T = N k_B T',
    category: 'Konstanta & Satuan',
  },
  {
    symbol: 'eV',
    name: 'Elektron-Volt',
    meaning: 'Satuan energi skala atom & kuantum: 1 eV = 1,602 × 10⁻¹⁹ J.',
    exampleLatex: 'E_{k,\\max} = h f - W_0',
    category: 'Konstanta & Satuan',
  },
];
