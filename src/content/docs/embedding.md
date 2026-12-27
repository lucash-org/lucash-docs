---
title: Build with the engine
description: Embed the bash engine of lucash in a program, run shell text, and see which crate provides each part.
order: 12
---

## Embed the shell

A program, such as an agent runtime, can embed the bash engine of lucash, run shell text, and inspect the result. The embeddable API is `brush_core::Shell`. The `lucash` binary is the `lucash-shell` crate: it turns on lucash keywords, types, and packages, then starts that engine.

```rust
let mut shell = brush_core::Shell::builder().build().await?;

let result = shell
    .run_string(
        r#"greet() { echo "Hello, $1!"; }; greet world"#,
        &brush_core::SourceInfo::default(),
        &shell.default_exec_params(),
    )
    .await?;

assert!(result.is_success());
```

The same snippet is in the [repository README](https://github.com/lucash-org/lucash/blob/main/README.md) and in `brush-core/examples/readme.rs`. A test keeps those two copies the same.

## Crates

| Crate | What it provides |
|---|---|
| `lucash-shell` | The `lucash` binary. `lv` and `lvx` are other names of that binary. |
| `lsc` | The lucash type checker. |
| `lucash-syntax` | Translates lucash forms into bash before the parser reads the text. |
| `lucash-runtime` | Runtime type checks and the lucash builtins. |
| `lucash-lv` | Package imports, the cache, `lucash.lock`, and the `lv` commands. |
| `brush-core` | The shell runtime: expansion, execution, jobs, and the `Shell` API. |
| `brush-parser` | Tokenizer and parser for bash and lucash syntax. |
| `brush-builtins` | The standard builtins. |
| `brush-interactive` | Line editing, highlighting, suggestions, and completion. |
| `brush-shell` | The shell entry point that `lucash-shell` starts. |

The bash engine comes from [brush](https://github.com/reubeno/brush). Lucash is a separate project. Read [lucash/AGENTS.md](https://github.com/lucash-org/lucash/blob/main/lucash/AGENTS.md) before you change the code.
