# Memory3: continuous run, memory acceptance FAIL

The 1,800-second producer completed without interruption (71,671 requests, 3,560 progress checks, no remaining worker). Its `summary.json` PASS means workload/continuity only. **Overall memory acceptance is FAIL**: first/last 30 s medians 34.27→49.50 MiB and final/previous 120 s medians 48.58/31.33 MiB violate the unchanged gates. See `acceptance-status.json` and `rejected-verification.txt`. `heap-analysis.json` PASS means telemetry schema/coverage validation, not memory acceptance.

The October 16 interrupted run is separately classified by `previous-run-classification.json` and matching macOS clamshell-sleep events. Raw historical results were not rewritten. The consumed-fetch-body regression and memory4 follow-up are in `../a1-response-body-memory-2026-10-18/`; the development account is `../../../docs/A1_DOM_MEMORY_FIX.md`.
