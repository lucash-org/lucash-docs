---
title: Standard library
description: Import std:cli, std:prof, std:terms, and std:wasm from the modules that ship inside lucash.
order: 9.5
---

## Import a standard module

The standard library ships inside lucash. Its version is the version of lucash, and it needs no network. A script imports a module with `std:`.

```bash
import { run-cli } from "std:cli"
```

- A name has lowercase letters, digits, and `-`. It takes no version range and no path.
- An unknown name stops the script. `lsc` reports it at the import.
- Each module is `# typed: strong`, so a [strong file](/docs/levels/) can import it.
- `std:wasm` is on the [modules page](/docs/modules/#run-a-webassembly-program-with-stdwasm).

The [language spec](https://github.com/lucash-org/lucash/blob/main/docs/lucash/language.md#12-standard-library) tells more.

## Turn a command line into a typed call with `std:cli`

`std:cli` turns a command line into a call of a typed function, so the signature is the command-line interface:

```bash
#!/usr/bin/env lucash
# typed: strong
# deploy.lsh
import { run-cli } from "std:cli"

function main(host: string, replicas: number = 3, dry_run?: boolean): boolean {
  ./deploy.sh "$host" "$replicas"
}

run-cli main "$@"
```

```console
$ ./deploy.lsh web1 --replicas 5 --dry-run
deployed web1 with 5 replicas
$ ./deploy.lsh web1 --replicas three
deploy.lsh: --replicas must be a number, but "three" is not a number
usage: deploy.lsh HOST [--replicas NUMBER] [--dry-run]
$ ./deploy.lsh --help
usage: deploy.lsh HOST [--replicas NUMBER] [--dry-run]

options:
  --replicas NUMBER  default: 3
  --dry-run
  -h, --help
```

- A required parameter is a positional argument, in order.
- A parameter with a default value, or with `?`, is the option `--name VALUE`. A `_` in the name becomes `-`.
- A `boolean` option is a flag: `--dry-run` gives `true`, and `--no-dry-run` gives `false`.
- `-h` and `--help` print the usage and each option with its default value.

## Time parts of a script with `std:prof`

Use `time` to time a whole command. Use `std:prof` to see which parts of a script take the most time.

```bash
#!/usr/bin/env lucash
# typed: strong
# counts.lsh
import { profile, measure } from "std:prof"

const files: string[] = ["README.md", "CONTRIBUTING.md"]
profile do
  measure batch do
    for (const file of files) {
      measure count { grep -c '^#' "$file" }
    }
  done
done
```

The counts of lines that start with `#` go to stdout. The profile report goes to stderr. `profile` writes a tab-separated table after its block returns. Rows are ordered by decreasing self time.

## Rewrite terms with `std:terms`

`std:terms` is experimental. It gives a bounded, typed arena for tools that construct and structurally rewrite expression trees in the current shell:

```bash
# typed: strong
# terms.lsh
import * as terms from "std:terms"
terms.open 10000
const x = terms.variable(0)
const atom = terms.opaque(42)
const result: terms.RewriteResult = terms.substitute(x, atom, 100)
const row = terms.read(result.term)
const value = row.left
echo "$value" # 42
terms.close
```

These are structural rewrites, not a proof checker. The [terms module in the spec](https://github.com/lucash-org/lucash/blob/main/docs/lucash/language.md#123-stdterms-experimental) describes its fuel, capacity, recursion limits, and single-shell lifetime.
