export interface TextToken {
  type: 'text' | 'sub' | 'sup';
  value: string;
}

const KNOWN_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bM_sun\b/g, 'M☉'],
  [/\bEk\b/g, 'Eₖ'],
  [/\bEp\b/g, 'Eₚ'],
  [/\bEm\b/g, 'Eₘ'],
  [/\bvx\b/g, 'vₓ'],
  [/\bvy\b/g, 'vᵧ'],
  [/\bFa\b/g, 'Fₐ'],
  [/\bFs\b/g, 'Fₛ'],
  [/\bas\b(?=\))/g, 'aₛ'],
];

/**
 * Pure parser that upgrades plain physics text containing underscore subscripts
 * (e.g. `ρ_b`, `v_rms`, `θ_k`, `q_1`) or caret superscripts (`m^2`, `10^-19`)
 * into structured tokens so UI components can render crisp <sub>/<sup> markup.
 */
export function tokenizePhysicsText(input: string): TextToken[] {
  if (!input) return [];

  let normalized = input;
  for (const [pattern, replacement] of KNOWN_REPLACEMENTS) {
    normalized = normalized.replace(pattern, replacement);
  }

  const tokens: TextToken[] = [];
  const regex = /([A-Za-zΑ-Ωα-ωθωτλμνρσΔΣΦφπγδεηκ])_(\{[^}]+\}|[A-Za-z0-9]+)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: normalized.slice(lastIndex, match.index) });
    }
    tokens.push({ type: 'text', value: match[1] });
    const rawSub = match[2];
    const cleanSub = rawSub.startsWith('{') && rawSub.endsWith('}') ? rawSub.slice(1, -1) : rawSub;
    tokens.push({ type: 'sub', value: cleanSub });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < normalized.length) {
    tokens.push({ type: 'text', value: normalized.slice(lastIndex) });
  }

  return tokens;
}

/**
 * Maps module grade level to clean Indonesian label & physics symbol hint
 */
export function getGradeMeta(grade: 'X' | 'XI' | 'XII'): {
  label: string;
  focus: string;
} {
  switch (grade) {
    case 'X':
      return { label: 'Kelas X', focus: 'Mekanika & Gravitasi' };
    case 'XI':
      return { label: 'Kelas XI', focus: 'Rotasi, Fluida, Kalor & Gelombang' };
    case 'XII':
      return { label: 'Kelas XII', focus: 'Listrik, Magnet & Kuantum' };
  }
}
