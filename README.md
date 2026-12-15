# dotted-csv-flattener

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/c/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/oxrhein/dotted-csv-flattener/rank.svg)](https://make.fun/c/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/oxrhein/dotted-csv-flattener/reward.svg)](https://make.fun/c/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Fastest nested JSON flattener to dotted CSV. One `JSON.parse`, then two
walks over a null-prototype path trie that interns every dotted column
name: pass one discovers columns, names are sorted once in default
UTF-16 order and each leaf node is stamped with its final position,
pass two writes cells straight into a reused dense row array and joins
it into comma runs. Dotted keys and nested paths share one column via
a flat name map; arrays stay compact JSON; quoting is RFC 4180 with LF
line ends. The code lives in `main.mjs` behind a one-line `main.ts`
(Node's type stripping costs more CPU than the flattening).
