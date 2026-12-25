import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcProjectileTrajectory,
  calcCircularMotion,
  calcInclinePulley,
  calcWorkEnergy,
  calc1DCollision,
  calcRollingMotion,
  calcTorqueEquilibrium,
  calcArchimedes,
  calcThermalExpansion,
  calcIdealGas,
  calcHarmonicMotion,
  calcDopplerEffect,
  calcSnellRefraction,
  calcCoulombForce,
  calcCircuit,
  calcLorentzFaraday,
  calcModernPhysics,
} from './calculations';

test('Projectile motion reaches correct apex and flight time', () => {
  const res = calcProjectileTrajectory(20, 30, 9.8);
  assert.ok(res.t_flight > 2.0 && res.t_flight < 2.1);
  assert.ok(res.h_max > 5.0 && res.h_max < 5.2);
});

test('Circular motion computes centripetal force accurately', () => {
  const res = calcCircularMotion(2, 4, 1.5);
  // v = 8, a_s = 64/2 = 32, F_s = 1.5 * 32 = 48
  assert.equal(res.v, 8);
  assert.equal(res.a_s, 32);
  assert.equal(res.F_s, 48);
});

test('Incline plane with pulley computes tension and friction', () => {
  const res = calcInclinePulley(30, 4, 2, 0.1, 10);
  // m1 * g * sin(30) = 4*10*0.5 = 20, m2*g = 20
  // Net gravity drive = 0, static friction holds it
  assert.equal(res.a, 0);
  assert.equal(res.tension, 20);
});

test('Work energy conservation maintains mechanical energy', () => {
  const res = calcWorkEnergy(2, 10, 5, 9.8);
  assert.equal(res.Ep, 196);
  assert.equal(res.Ek, 25);
  assert.equal(res.Em, 221);
});

test('1D Collision conserves momentum', () => {
  const res = calc1DCollision(2, 3, 5, -2, 1.0);
  assert.ok(Math.abs(res.p_total_before - res.p_total_after) < 1e-6);
  assert.ok(Math.abs(res.Ek_before - res.Ek_after) < 1e-6); // elastic collision
});

test('Rolling acceleration varies with moment of inertia factor', () => {
  const sphere = calcRollingMotion(30, 0.4, 9.8); // 2/5
  const cylinder = calcRollingMotion(30, 0.5, 9.8); // 1/2
  const hoop = calcRollingMotion(30, 1.0, 9.8); // 1
  assert.ok(sphere.a > cylinder.a);
  assert.ok(cylinder.a > hoop.a);
});

test('Torque equilibrium checks balance correctly', () => {
  const balanced = calcTorqueEquilibrium(4, 2, 2, 4, 9.8);
  assert.equal(balanced.isBalanced, true);
  const unbalanced = calcTorqueEquilibrium(5, 2, 2, 4, 9.8);
  assert.equal(unbalanced.isBalanced, false);
});

test('Archimedes buoyant force and floating state', () => {
  const wood = calcArchimedes(1000, 600, 0.05, 10);
  assert.equal(wood.state, 'Terapung');
  assert.equal(wood.submergedVolume, 0.03);

  const iron = calcArchimedes(1000, 7800, 0.01, 10);
  assert.equal(iron.state, 'Tenggelam');
});

test('Thermal expansion and heat capacity', () => {
  const res = calcThermalExpansion(2.0, 24e-6, 50, 1.5, 900);
  assert.equal(res.deltaL, 2.0 * 24e-6 * 50);
  assert.equal(res.Q, 1.5 * 900 * 50);
});

test('Harmonic oscillation periods', () => {
  const res = calcHarmonicMotion(1.0, 100, 1.0, 9.80665);
  assert.ok(Math.abs(res.T_pendulum - 2.006) < 0.05);
  assert.ok(Math.abs(res.T_spring - 0.628) < 0.05);
});

test('Optics Snell refraction and critical angle', () => {
  const airToGlass = calcSnellRefraction(1.0, 1.5, 30);
  assert.equal(airToGlass.isTotalInternalReflection, false);
  assert.ok(airToGlass.theta2Deg < 30);

  const glassToAir = calcSnellRefraction(1.5, 1.0, 60);
  assert.equal(glassToAir.isTotalInternalReflection, true);
});

test('Circuit Ohm law and power', () => {
  const seri = calcCircuit(12, 4, 2, 'seri');
  assert.equal(seri.Req, 6);
  assert.equal(seri.I, 2);
  assert.equal(seri.P, 24);
});

test('Modern physics photoelectric and radioactive decay', () => {
  const res = calcModernPhysics(300, 2.2, 100, 10, 5); // 2 half-lives
  assert.equal(res.canEmitElectrons, true);
  assert.equal(res.remainingNuclei, 25);
});
