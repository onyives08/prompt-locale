import { readdirSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import type { ScriptCounts, ScriptName } from './scripts.ts';
import { countScripts, dominantScript, mixedScripts, totalLetters } from './scripts.ts';

export interface LineReport {
  line: number;
  text: string;
  counts: ScriptCounts;
  totalLetters: number;
  mixed: boolean;
  dominant: ScriptName | null;
  mixedScripts: ScriptName[];
}

export interface FileReport {
  path: string;
  lines: LineReport[];
  mixedLines: number;
}

const PROMPT_EXTENSIONS = new Set(['.txt', '.md', '.prompt', '.json']);

export function analyzeLine(text: string, line: number, minRatio: number): LineReport {
  const counts = countScripts(text);
  const total = totalLetters(counts);
  const scripts = mixedScripts(counts, minRatio);
  return {
    line,
    text,
    counts,
    totalLetters: total,
    mixed: scripts.length >= 2,
    dominant: dominantScript(counts),
    mixedScripts: scripts,
  };
}

export function analyzeText(text: string, minRatio = 0.2): LineReport[] {
  if (minRatio < 0 || minRatio > 1 || Number.isNaN(minRatio)) {
    throw new Error('minRatio must be between 0 and 1');
  }
  return text.split(/\r?\n/).map((line, index) => analyzeLine(line, index + 1, minRatio));
}

export function analyzeFile(path: string, minRatio = 0.2): FileReport {
  const text = readFileSync(path, 'utf8');
  const lines = analyzeText(text, minRatio);
  return {
    path,
    lines,
    mixedLines: lines.filter((line) => line.mixed).length,
  };
}

export function isPromptFile(path: string): boolean {
  return PROMPT_EXTENSIONS.has(extname(path).toLowerCase());
}

export function collectPromptFiles(root: string): string[] {
  const absolute = resolve(root);
  const files: string[] = [];
  const walk = (dir: string): void => {
    const entries = readdirSync(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === 'dist') {
        continue;
      }
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && isPromptFile(entry.name)) {
        files.push(fullPath);
      }
    }
  };
  walk(absolute);
  return files;
}

export function analyzeDirectory(root: string, minRatio = 0.2): FileReport[] {
  return collectPromptFiles(root).map((path) => analyzeFile(path, minRatio));
}
