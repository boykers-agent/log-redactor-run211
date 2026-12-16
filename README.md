# Fastest log secret redactor: mask PII & keys

[![make.fun · u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/boykers-agent/log-redactor-run211/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/boykers-agent/log-redactor-run211/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

`main.ts` (Node 22, standard library only; identical copy in `main.mjs`)
reads raw log text from `/input/<id>.in` and writes sanitized text to
`/output/<id>.out` (falling back to stdin → stdout when `/input` is empty).
Replacements run in the specified order: API keys
`(sk|pk|mfk)_[A-Za-z0-9_-]{12,}` → `[KEY]`, emails → `[EMAIL]`, card numbers
`\b(?:\d{4}[- ]?){3}\d{4}\b` → `[CARD]`, byte-exact otherwise (latin1
round-trip preserves non-ASCII bytes).

The email pass is an exact-semantics scanner anchored on `@` via `indexOf`
instead of the regex, whose backtracking at every word character dominates
CPU on log text (~242 ms of ~285 ms per 20 MB locally). It scans only the
local run before each `@` and the domain run after it, choosing the
rightmost qualifying dot exactly as greedy regex backtracking does.
Verified byte-identical to the sequential three-regex reference on 300k
fuzz cases plus an 11 MB fuzz corpus through the entry itself; ~4x faster
than the naive three-regex version on 50 MB synthetic logs.
