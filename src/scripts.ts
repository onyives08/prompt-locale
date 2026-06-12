export const SCRIPT_NAMES = [
  'Latin',
  'Cyrillic',
  'Greek',
  'Arabic',
  'Hebrew',
  'Han',
  'Hiragana',
  'Katakana',
  'Hangul',
  'Devanagari',
  'Thai',
] as const;

export type ScriptName = (typeof SCRIPT_NAMES)[number];

const SCRIPT_PATTERNS: Record<ScriptName, RegExp> = {
  Latin: /\p{Script=Latin}/gu,
  Cyrillic: /\p{Script=Cyrillic}/gu,
  Greek: /\p{Script=Greek}/gu,
  Arabic: /\p{Script=Arabic}/gu,
  Hebrew: /\p{Script=Hebrew}/gu,
  Han: /\p{Script=Han}/gu,
  Hiragana: /\p{Script=Hiragana}/gu,
  Katakana: /\p{Script=Katakana}/gu,
  Hangul: /\p{Script=Hangul}/gu,
  Devanagari: /\p{Script=Devanagari}/gu,
  Thai: /\p{Script=Thai}/gu,
};

export type ScriptCounts = Record<ScriptName, number>;

export function emptyCounts(): ScriptCounts {
  const counts = {} as ScriptCounts;
  for (const name of SCRIPT_NAMES) {
    counts[name] = 0;
  }
  return counts;
}

export function countScripts(text: string): ScriptCounts {
  const counts = emptyCounts();
  for (const name of SCRIPT_NAMES) {
    const matches = text.match(SCRIPT_PATTERNS[name]);
    counts[name] = matches ? matches.length : 0;
  }
  return counts;
}

export function totalLetters(counts: ScriptCounts): number {
  let total = 0;
  for (const name of SCRIPT_NAMES) {
    total += counts[name];
  }
  return total;
}

export interface ScriptRatio {
  script: ScriptName;
  count: number;
  ratio: number;
}

export function scriptRatios(counts: ScriptCounts): ScriptRatio[] {
  const total = totalLetters(counts);
  if (total === 0) {
    return [];
  }
  const ratios: ScriptRatio[] = [];
  for (const name of SCRIPT_NAMES) {
    const count = counts[name];
    if (count > 0) {
      ratios.push({ script: name, count, ratio: count / total });
    }
  }
  ratios.sort((a, b) => b.count - a.count || a.script.localeCompare(b.script));
  return ratios;
}

export function dominantScript(counts: ScriptCounts): ScriptName | null {
  const ratios = scriptRatios(counts);
  return ratios.length > 0 ? ratios[0].script : null;
}

export function mixedScripts(counts: ScriptCounts, minRatio: number): ScriptName[] {
  return scriptRatios(counts)
    .filter((entry) => entry.ratio >= minRatio)
    .map((entry) => entry.script);
}
