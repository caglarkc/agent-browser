# A1 consumed fetched-body ownership follow-up

Final native source: `1.1.0-agent-a1-memory4+44e378d`, patch SHA-256 `ad74c7ff1da06b577d34613c03be7ecb0344afcf7ad78fd2b887a986130a24ba`, full source tree `bf0cc8cb59acf26061eaae2b16c2e7db66b0b57d190363a53d3cc89a76b4b3e8`. Release binary SHA-256 `495da1ec3cb1fe739b2f70c761df2e875a937b958cac0404f2190b72bb9867f9`.

- `native/`: before regression, failed reproducer setup attempts, semantic API baseline and observer guards. Response metadata/payload arena storage for 128 retained consumed responses: 12,663,404→36,124 bytes. Header arenas excluded equally; not a process-footprint metric.
- `native-final/`: final 377/377 native executions, source/patch pin, native source snippets and release build receipt.
- `integration/`: initial 49/49 product tests; includes six conversions with/without an exposed body stream and different-byte arena reuse.
- `integration-final/`: 48/50 from an unsupported File-getter assumption; retained. `integration-complete/`: corrected multipart ownership coverage, 50/50.
- `smoke/`: streaming observer replay smoke; not long-run acceptance.
- `iterations/`: superseded local source/build/test iterations, preserved rather than overwritten.
- `protocol.json`: same predeclared memory/continuity gates, pinned final binary. `network-1800/` completed but **memory acceptance FAIL** (+0.7035 MiB/min post-warmup slope); see `acceptance-status.json`. Producer PASS means continuity/workload only.

The measured workload/probe/dependencies are unchanged; the observer adds read-only V8 heap statistics and streams history to disk. Full arrays are reconstructed after the last resource sample and worker teardown. Driver observations and offline analysis memory are distinct. No forced GC/reload; A2/JEV not started. See `../../../docs/A1_DOM_MEMORY_FIX.md` and development history DEV-039 onward.
