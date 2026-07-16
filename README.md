# prompt-locale

A small TypeScript CLI I wrote to spot prompt files that accidentally mix writing systems. It scans text files, counts letters per Unicode script, and prints the lines where no single script reaches the requested share.

## What it does

- Walks a directory recursively and reads `.txt`, `.md`, `.prompt`, and `.json` files.
- Counts letters for Latin, Cyrillic, Greek, Arabic, Hebrew, Han, Hiragana, Katakana, Hangul, Devanagari, and Thai.
- Marks a line as mixed when at least two scripts each meet `--min-ratio`.
- Prints the line number, script shares, and a short preview.
- Leaves numbers, punctuation, and whitespace out of the ratio.

## Usage

Run the CLI directly with Node 22:

```sh
node --experimental-strip-types src/cli.ts prompts/ --min-ratio 0.2
```

A line like `hello привет` is reported when the threshold is `0.2`, because Latin and Cyrillic both clear the bar. Raising the threshold to `0.6` hides it.

Use `--json` when another script needs the report:

```sh
node --experimental-strip-types src/cli.ts prompts/ --min-ratio 0.2 --json
```

Exit codes: `0` means no mixed lines, `1` means mixed lines were found, and `2` means the arguments or a file were bad.

## Notes and limits

- This is a script detector, not a language detector. It cannot tell English from Spanish.
- Emoji and symbols are ignored because they are not letters.
- The scanner follows folders but skips `.git`, `node_modules`, and `dist`.
- JSON prompt files are treated as plain text for now.
- `--min-ratio` must be between `0` and `1`.

## Tests

```sh
npm test
```

The tests use the built-in `node:test` runner and cover threshold boundaries, empty lines, and extension filtering.
