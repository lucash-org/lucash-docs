---
title: Tests
description: Write lucash tests with lest, import the package, and run each *.test.lsh file with lvx.
order: 9.7
---

## Write a test with lest

[lest](https://github.com/lucash-org/lest) is the test framework for lucash. Import it with `gh:lucash-org/lest@^0`:

```bash
#!/usr/bin/env lucash
# typed: strong
# math.test.lsh
import { describe, it, expect } from "gh:lucash-org/lest@^0"

describe "math" do
  it "adds two numbers" do
    expect "$((2 + 3))" to-be 5
  done
done
```

```console
$ lucash math.test.lsh
✓ math > adds two numbers

1 passed, 0 failed, 0 skipped
```

The first run fetches the package into the cache. Later runs use the cache. The [packages page](/docs/packages/) tells how `gh:` imports work.

## Run each test file

`lvx gh:lucash-org/lest@^0` runs each `*.test.lsh` file in the current folder:

```console
$ lvx gh:lucash-org/lest@^0
 ✓ math.test.lsh (1 tests) 608ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Duration  638ms
```

The duration depends on the machine. See the [lest README](https://github.com/lucash-org/lest) for the rest of the API.
