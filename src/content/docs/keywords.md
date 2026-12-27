---
title: Keywords
description: See each lucash keyword, the form that it adds to bash, and how --posix-bash turns the keywords off.
order: 1.8
---

## When lucash syntax starts

A few keywords turn on lucash syntax. All other text is bash. Plain bash stays valid lucash, so you add types to one function at a time.

| Keyword | What it adds to bash | Example |
|---|---|---|
| `function name(…): type` | Named parameters with types, and a return type | `function check(host: string, port: number = 80): boolean { … }` |
| `const`, `var` | Declared values with types: strings, numbers, integers, booleans, arrays, and records | `const hosts: string[] = ["web1", "web2"]` |
| `local name: type` | A type on a bash variable. Each later assignment checks it, also from `read` | `local count: number = 0` |
| `type` | Named types | `type Service = { host: string, port: number }` |
| `for (const … of …)` | A loop over a typed value | `for (const host of hosts) { … }` |
| `if (…)`, `while (…)` | Conditions with lucash expressions | `if (replicas > 2) { … } else { … }` |
| A declared name | Methods on a value that `const` or `var` declared | `web.each { \|h\| ./deploy.sh "$h" }`, or `do \|h\| … done` over several lines |
| `import`, `export` | Modules, each with its own names | `import { check } from "./hosts.lsh"` |
| A call with a block | The function gets the block and decides when it runs. The name is an import, or a typed function of the file whose last parameter is a `block` | `retry 3 do … done`, or `retry 3 { ./deploy.sh web1 }` on one line |
| `requires`, `ensures` | A contract: conditions on the arguments and on the outcome of a typed function | `requires replicas >= 1` |
| `needs` | A command that the script needs, in a range of versions. Lucash checks it before the first line runs | `needs jq ">=1.7"` |

If a bash script uses a keyword such as `const` as a command name, lucash can interpret it as a declaration. The [getting started page](/docs/getting-started/#posix-bash) shows `--posix-bash`.

## POSIX bash

`lucash --posix-bash` turns the keywords and the gate off, so the shell reads each program as bash. Put the flag before the script name or `-c`. After the script name, it is an argument of the script. With the flag, `const x = 1` runs a command named `const`.

The [language spec](https://github.com/lucash-org/lucash/blob/main/docs/lucash/language.md#3-keywords-and-entry-points) lists each entry point.
