import { statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import type { FileReport } from './detector.ts';
import { analyzeDirectory, analyzeFile, isPromptFile } from './detector.ts';

interface CliOptions {
  root: string;
  minRatio: number;
  json: boolean;
  help: boolean;
}

const USAGE = `Usage: plocale <file-or-directory> [options]

Scan prompt files for lines that mix Unicode scripts.

Options:
  --min-ratio <number>  Minimum share for a script to count (default: 0.2)
  --json                Print machine-readable JSON
  --help                Show this help

Exit codes:
  0 no mixed-script lines
  1 mixed-script lines found
  2 invalid arguments or read error
`;

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { root: '', minRatio: 0.2, json: false, help: false };
  const positional: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--json') {
      options.json = true;
    } else if (arg === '--min-ratio') {
      const raw = argv[index + 1];
      if (raw === undefined) {
        throw new Error('--min-ratio needs a number');
      }
      options.minRatio = Number(raw);
      index += 1;
    } else if (arg.startsWith('--')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  if (!Number.isFinite(options.minRatio) || options.minRatio < 0 || options.minRatio > 1) {
    throw new Error('--min-ratio must be between 0 and 1');
  }
  if (!options.help) {
    if (positional.length !== 1) {
      throw new Error('Expected exactly one file or directory');
    }
    options.root = positional[0];
  }
  return options;
}

function collectReports(options: CliOptions): FileReport[] {
  const stats = statSync(options.root);
  if (stats.isDirectory()) {
    return analyzeDirectory(options.root, options.minRatio);
  }
  if (!isPromptFile(options.root)) {
    throw new Error('Target file must end with .txt, .md, .prompt, or .json');
  }
  return [analyzeFile(options.root, options.minRatio)];
}

function printText(reports: FileReport[]): number {
  let mixedCount = 0;
  for (const report of reports) {
    const hits = report.lines.filter((line) => line.mixed);
    if (hits.length === 0) {
      continue;
    }
    mixedCount += hits.length;
    console.log(`${report.path}: ${hits.length} mixed line(s)`);
    for (const line of hits) {
      const parts = line.mixedScripts.map((script) => {
        const ratio = line.counts[script] / line.totalLetters;
        return `${script}=${ratio.toFixed(2)}`;
      });
      const preview = line.text.trim().slice(0, 80);
      console.log(`  ${line.line}: ${parts.join(' ')} | ${preview}`);
    }
  }
  if (mixedCount === 0) {
    console.log('No mixed-script lines found.');
  }
  return mixedCount > 0 ? 1 : 0;
}

function printJson(reports: FileReport[], minRatio: number): number {
  const files = reports
    .map((report) => ({
      path: report.path,
      mixedLines: report.mixedLines,
      lines: report.lines.filter((line) => line.mixed),
    }))
    .filter((file) => file.mixedLines > 0);
  console.log(JSON.stringify({ minRatio, files }, null, 2));
  return files.length > 0 ? 1 : 0;
}

export function main(argv: string[] = process.argv.slice(2)): number {
  try {
    const options = parseArgs(argv);
    if (options.help) {
      console.log(USAGE);
      return 0;
    }
    const reports = collectReports(options);
    return options.json ? printJson(reports, options.minRatio) : printText(reports);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`plocale: ${message}`);
    console.error('Try --help for usage.');
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
