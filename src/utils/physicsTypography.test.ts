import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import { tokenizePhysicsText } from './physicsTypography';
import { PHYSICS_SYMBOLS } from '../data/physicsSymbols';

test('tokenizePhysicsText formats underscore physics subscripts cleanly', () => {
  const tokens = tokenizePhysicsText('Kecepatan Efektif (v_rms) & Massa Jenis (ρ_b)');
  assert.ok(tokens.some((t) => t.type === 'sub' && t.value === 'rms'));
  assert.ok(tokens.some((t) => t.type === 'sub' && t.value === 'b'));
  assert.equal(tokens.map((t) => t.value).join(''), 'Kecepatan Efektif (vrms) & Massa Jenis (ρb)');
});

test('tokenizePhysicsText upgrades common ASCII physics symbols to Unicode', () => {
  const tokens = tokenizePhysicsText('Kecepatan vx, vy, Ek, Ep, dan M_sun');
  const joined = tokens.map((t) => t.value).join('');
  assert.ok(joined.includes('vₓ'));
  assert.ok(joined.includes('vᵧ'));
  assert.ok(joined.includes('Eₖ'));
  assert.ok(joined.includes('Eₚ'));
  assert.ok(joined.includes('M☉'));
});

test('all Kamus Simbol Fisika LaTeX examples compile cleanly with KaTeX', () => {
  assert.ok(PHYSICS_SYMBOLS.length >= 25);
  for (const entry of PHYSICS_SYMBOLS) {
    const html = katex.renderToString(entry.exampleLatex, { throwOnError: true, displayMode: false });
    assert.ok(html.includes('katex'));
  }
});
