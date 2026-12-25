/**
 * Core mathematical and physical equations for the Indonesian High School (SMA) Physics Curriculum
 * Pure functions: perfectly testable and decoupled from Three.js rendering.
 */

// Universal Physical Constants
export const CONSTANTS = {
  g_earth: 9.80665, // m/s^2 standard gravity
  G: 6.6743e-11, // N m^2 / kg^2
  R_gas: 8.314, // J/(mol·K)
  k_coulomb: 8.98755e9, // N·m²/C²
  h_planck: 6.62607e-34, // J·s
  h_planck_eV: 4.135667e-15, // eV·s
  c_light: 3e8, // m/s
  e_charge: 1.602e-19, // C
  v_sound: 343, // m/s in air at 20°C
};

/**
 * 1. Gerak Parabola
 */
export function calcProjectileTrajectory(v0: number, angleDeg: number, g = CONSTANTS.g_earth) {
  const rad = (angleDeg * Math.PI) / 180;
  const vx0 = v0 * Math.cos(rad);
  const vy0 = v0 * Math.sin(rad);
  const t_flight = (2 * vy0) / g;
  const h_max = (vy0 * vy0) / (2 * g);
  const x_max = vx0 * t_flight;
  return { vx0, vy0, t_flight, h_max, x_max };
}

/**
 * 2. Gerak Melingkar & Gaya Sentripetal
 */
export function calcCircularMotion(r: number, omega: number, mass: number) {
  const v = omega * r; // tangensial velocity (m/s)
  const a_s = (v * v) / r; // sentripetal acceleration (m/s^2)
  const F_s = mass * a_s; // sentripetal force (N)
  const T_period = (2 * Math.PI) / (omega || 0.001); // period (s)
  return { v, a_s, F_s, T_period };
}

/**
 * 3. Hukum Newton: Bidang Miring & Katrol
 * m1: balok di bidang miring, m2: beban gantung
 */
export function calcInclinePulley(
  angleDeg: number,
  m1: number,
  m2: number,
  mu_k: number,
  g = CONSTANTS.g_earth
) {
  const theta = (angleDeg * Math.PI) / 180;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  // Normal force on m1
  const N = m1 * g * cosT;
  const f_friction = mu_k * N;

  // Driving force: m2 tries to pull down (m2*g), m1 opposes with component along incline (m1*g*sinT)
  const netGravityDrive = m2 * g - m1 * g * sinT;

  let a = 0;
  let tension = 0;

  if (Math.abs(netGravityDrive) > f_friction) {
    const dir = Math.sign(netGravityDrive);
    a = (netGravityDrive - dir * f_friction) / (m1 + m2);
    tension = m2 * (g - a);
  } else {
    // Static friction holds the system
    a = 0;
    tension = m2 * g;
  }

  return { a, tension, N, f_friction };
}

/**
 * 4. Usaha & Kekekalan Energi Mekanik
 */
export function calcWorkEnergy(m: number, h: number, v: number, g = CONSTANTS.g_earth) {
  const Ep = m * g * h;
  const Ek = 0.5 * m * v * v;
  const Em = Ep + Ek;
  return { Ep, Ek, Em };
}

/**
 * 5. Momentum, Impuls & Tumbukan 1D
 * e: koefisien restitusi (0 = plastis sempurna, 1 = lenting sempurna)
 */
export function calc1DCollision(m1: number, m2: number, v1: number, v2: number, e: number) {
  const p_total_before = m1 * v1 + m2 * v2;
  const Ek_before = 0.5 * m1 * v1 * v1 + 0.5 * m2 * v2 * v2;

  // v1' - v2' = -e (v1 - v2) => v1' = v2' - e(v1 - v2)
  // m1 v1' + m2 v2' = p_total
  // m1 (v2' - e(v1 - v2)) + m2 v2' = p_total
  // v2' (m1 + m2) = p_total + m1 e (v1 - v2)
  const rel_v = v1 - v2;
  const v2_prime = (p_total_before + m1 * e * rel_v) / (m1 + m2);
  const v1_prime = v2_prime - e * rel_v;

  const p_total_after = m1 * v1_prime + m2 * v2_prime;
  const Ek_after = 0.5 * m1 * v1_prime * v1_prime + 0.5 * m2 * v2_prime * v2_prime;

  return { v1_prime, v2_prime, p_total_before, p_total_after, Ek_before, Ek_after };
}

/**
 * 6. Gravitasi & Orbit Planet (Kepler)
 */
export function calcGravitationalOrbit(mSun: number, mPlanet: number, r: number) {
  const G = 1.0; // Scaled G for simulation visualization
  const Fg = (G * mSun * mPlanet) / (r * r);
  const v_circular = Math.sqrt((G * mSun) / r);
  const period = (2 * Math.PI * r) / v_circular;
  return { Fg, v_circular, period };
}

/**
 * 7. Dinamika Rotasi & Menggelinding
 * I_factor: Bola Pejal = 2/5 (0.4), Silinder Pejal = 1/2 (0.5), Cincin = 1.0
 */
export function calcRollingMotion(angleDeg: number, iFactor: number, g = CONSTANTS.g_earth) {
  const theta = (angleDeg * Math.PI) / 180;
  // a = (g sin theta) / (1 + k)
  const a = (g * Math.sin(theta)) / (1 + iFactor);
  return { a, theta };
}

/**
 * 8. Kesetimbangan Benda Tegar & Torsi
 */
export function calcTorqueEquilibrium(
  mLeft: number,
  dLeft: number,
  mRight: number,
  dRight: number,
  g = CONSTANTS.g_earth
) {
  const tauLeft = mLeft * g * dLeft; // counter-clockwise (+)
  const tauRight = mRight * g * dRight; // clockwise (-)
  const tauNet = tauLeft - tauRight;
  const isBalanced = Math.abs(tauNet) < 0.05;
  return { tauLeft, tauRight, tauNet, isBalanced };
}

/**
 * 9. Fluida Statis (Archimedes) & Dinamis (Venturi)
 */
export function calcArchimedes(
  rhoFluid: number,
  rhoObject: number,
  volumeTotal: number,
  g = CONSTANTS.g_earth
) {
  const massObject = rhoObject * volumeTotal;
  const weightObject = massObject * g;

  let submergedVolume = volumeTotal;
  let buoyantForce = 0;
  let state: 'Terapung' | 'Melayang' | 'Tenggelam' = 'Melayang';

  if (rhoObject < rhoFluid) {
    state = 'Terapung';
    submergedVolume = (rhoObject / rhoFluid) * volumeTotal;
    buoyantForce = rhoFluid * g * submergedVolume; // equals weight
  } else if (Math.abs(rhoObject - rhoFluid) < 0.01) {
    state = 'Melayang';
    submergedVolume = volumeTotal;
    buoyantForce = rhoFluid * g * submergedVolume;
  } else {
    state = 'Tenggelam';
    submergedVolume = volumeTotal;
    buoyantForce = rhoFluid * g * submergedVolume;
  }

  const netForce = buoyantForce - weightObject;
  return { buoyantForce, weightObject, netForce, submergedVolume, state };
}

/**
 * 10. Suhu, Kalor & Pemuaian Termal
 */
export function calcThermalExpansion(
  L0: number,
  alpha: number,
  deltaT: number,
  m: number,
  c_specific: number
) {
  const deltaL = L0 * alpha * deltaT;
  const finalL = L0 + deltaL;
  const Q = m * c_specific * deltaT; // Joule
  return { deltaL, finalL, Q };
}

/**
 * 11. Teori Kinetik Gas Ideal
 */
export function calcIdealGas(N_particles: number, T_kelvin: number, volume_m3: number) {
  // P = N * k_B * T / V
  const kB = 1.380649e-23;
  const P = (N_particles * kB * T_kelvin) / Math.max(0.001, volume_m3);
  // v_rms = sqrt(3 k_B T / m_molecule)
  const m_molecule = 4.65e-26; // approx N2 molecule
  const v_rms = Math.sqrt((3 * kB * T_kelvin) / m_molecule);
  const Ek_avg = 1.5 * kB * T_kelvin;
  return { P, v_rms, Ek_avg };
}

/**
 * 12. Getaran Harmonik Sederhana (Bandul & Pegas)
 */
export function calcHarmonicMotion(
  L_pendulum: number,
  k_spring: number,
  m_spring: number,
  g = CONSTANTS.g_earth
) {
  const T_pendulum = 2 * Math.PI * Math.sqrt(Math.max(0.01, L_pendulum) / g);
  const f_pendulum = 1 / T_pendulum;
  const T_spring = 2 * Math.PI * Math.sqrt(Math.max(0.01, m_spring) / Math.max(0.1, k_spring));
  const f_spring = 1 / T_spring;
  return { T_pendulum, f_pendulum, T_spring, f_spring };
}

/**
 * 13. Gelombang & Efek Doppler
 */
export function calcDopplerEffect(
  f0: number,
  vSource: number,
  vObserver: number,
  vSound = CONSTANTS.v_sound
) {
  // f' = f0 * (v +/- v_o) / (v -/+ v_s)
  // Observer at rest, source approaching (+) or moving away (-)
  const f_approach = f0 * (vSound / (vSound - vSource));
  const f_recede = f0 * (vSound / (vSound + vSource));
  return { f_approach, f_recede };
}

/**
 * 14. Optika Geometri: Hukum Snellius
 */
export function calcSnellRefraction(n1: number, n2: number, theta1Deg: number) {
  const theta1Rad = (theta1Deg * Math.PI) / 180;
  const sinTheta2 = (n1 / n2) * Math.sin(theta1Rad);

  if (Math.abs(sinTheta2) > 1.0) {
    return { isTotalInternalReflection: true, theta2Deg: 90 };
  }
  const theta2Rad = Math.asin(sinTheta2);
  const theta2Deg = (theta2Rad * 180) / Math.PI;
  return { isTotalInternalReflection: false, theta2Deg };
}

/**
 * 15. Listrik Statis: Hukum Coulomb & Medan Listrik
 */
export function calcCoulombForce(q1_uC: number, q2_uC: number, distance_m: number) {
  const q1 = q1_uC * 1e-6;
  const q2 = q2_uC * 1e-6;
  const r = Math.max(0.01, distance_m);
  const F = (CONSTANTS.k_coulomb * Math.abs(q1 * q2)) / (r * r);
  const isAttractive = q1 * q2 < 0;
  return { F, isAttractive };
}

/**
 * 16. Rangkaian Listrik Dinamis: Hukum Ohm & Daya
 */
export function calcCircuit(V: number, R1: number, R2: number, mode: 'seri' | 'paralel') {
  let Req = 0;
  if (mode === 'seri') {
    Req = R1 + R2;
  } else {
    Req = (R1 * R2) / Math.max(0.001, R1 + R2);
  }
  const I = V / Math.max(0.001, Req);
  const P = V * I;
  return { Req, I, P };
}

/**
 * 17. Medan Magnet: Gaya Lorentz & Induksi Faraday
 */
export function calcLorentzFaraday(
  q_C: number,
  v_ms: number,
  B_Tesla: number,
  N_turns: number,
  dPhi_dt: number
) {
  // F = q * v * B (perpendicular)
  const F_lorentz = Math.abs(q_C * v_ms * B_Tesla);
  // Emf = -N * dPhi/dt
  const Emf = Math.abs(N_turns * dPhi_dt);
  return { F_lorentz, Emf };
}

/**
 * 18. Fisika Modern: Efek Fotolistrik & Waktu Paruh
 */
export function calcModernPhysics(
  wavelength_nm: number,
  workFunction_eV: number,
  N0: number,
  t_seconds: number,
  halfLife_seconds: number
) {
  // E_photon = hc / lambda
  const lambda_m = wavelength_nm * 1e-9;
  const E_photon_J = (CONSTANTS.h_planck * CONSTANTS.c_light) / Math.max(1e-12, lambda_m);
  const E_photon_eV = E_photon_J / CONSTANTS.e_charge;
  const Ek_electron_eV = Math.max(0, E_photon_eV - workFunction_eV);
  const canEmitElectrons = E_photon_eV > workFunction_eV;

  // Radioactive decay: N(t) = N0 * (0.5)^(t / t_half)
  const remainingFraction = Math.pow(0.5, t_seconds / Math.max(0.1, halfLife_seconds));
  const remainingNuclei = Math.round(N0 * remainingFraction);

  return { E_photon_eV, Ek_electron_eV, canEmitElectrons, remainingNuclei, remainingFraction };
}
