// Correlate read-only V8 counters with physical footprint; no GC or workload changes.
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
const root = path.resolve(process.argv[2]);
const folder = root + '/network-1800';
const read = async name => JSON.parse(await readFile(folder + '/' + name, 'utf8'));
const heap = await read('default-continuous-heap.json');
const samples = await read('default-continuous-samples.json');
const result = await read('default-continuous-result.json');
const manifest = await read('manifest.json');
assert.equal(result.status, 'PASS', 'A failed continuity run cannot establish a heap result');
assert.equal(result.gcProbe.status, 'NOT_REQUESTED');
assert.equal(result.config.reloadMs, 0);
const live = (await readFile(folder + '/default-continuous-heap.jsonl', 'utf8')).trim().split('\n').map(JSON.parse);
assert.deepEqual(heap, live, 'Heap checkpoint/final mismatch');
const readTrace = async name => (await readFile(folder + '/' + name, 'utf8')).trim().split('\n').filter(Boolean).map(JSON.parse);
assert.deepEqual(samples, await readTrace('default-continuous-live-samples.jsonl'), 'Resource checkpoint/final mismatch');
assert.deepEqual(await read('default-continuous-checks.json'), await readTrace('default-continuous-live-checks.jsonl'), 'Progress checkpoint/final mismatch');
assert(heap.length > 2, 'Missing heap telemetry');
assert(heap[0].at <= samples[0].at + 10000 && heap.at(-1).at >= samples.at(-1).at - 10000, 'Heap coverage');
for (let i = 0; i < heap.length; i++) {
  for (const key of ['usedSize', 'totalSize', 'embedderHeapUsedSize', 'backingStorageSize']) assert(Number.isFinite(heap[i][key]) && heap[i][key] >= 0, 'Invalid heap statistic: ' + key);
  assert(heap[i].usedSize <= heap[i].totalSize);
  if (i) assert(heap[i].monotonicMs > heap[i - 1].monotonicMs && heap[i].monotonicMs - heap[i - 1].monotonicMs <= 10000, 'Heap observation gap');
}
const mib = value => value / 2 ** 20;
const median = values => [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) / 2)];
const closest = time => samples.reduce((best, sample) => Math.abs(sample.monotonicMs - time) < Math.abs(best.monotonicMs - time) ? sample : best);
const pairs = heap.map(entry => {
  const sample = closest(entry.monotonicMs);
  assert(Math.abs(sample.monotonicMs - entry.monotonicMs) <= 3000, 'Heap/footprint alignment');
  return {seconds: (entry.monotonicMs - samples[0].monotonicMs) / 1000, footprintMiB: mib(sample.workers.footprintBytes),
    usedMiB: mib(entry.usedSize), totalMiB: mib(entry.totalSize), embedderMiB: mib(entry.embedderHeapUsedSize), backingMiB: mib(entry.backingStorageSize)};
});
const ranges = {};
for (const key of ['footprintMiB', 'usedMiB', 'totalMiB', 'embedderMiB', 'backingMiB']) {
  const values = pairs.map(pair => pair[key]);
  ranges[key] = {first: values[0], last: values.at(-1), min: Math.min(...values), max: Math.max(...values),
    first120Median: median(pairs.filter(pair => pair.seconds <= 120).map(pair => pair[key])),
    last120Median: median(pairs.filter(pair => pair.seconds >= result.seconds - 120).map(pair => pair[key]))};
}
const reclamations = [];
for (let i = 1; i < pairs.length; i++) if (pairs[i].usedMiB - pairs[i - 1].usedMiB <= -1) {
  reclamations.push({seconds: pairs[i].seconds, usedDeltaMiB: pairs[i].usedMiB - pairs[i - 1].usedMiB,
    totalDeltaMiB: pairs[i].totalMiB - pairs[i - 1].totalMiB, footprintDeltaMiB: pairs[i].footprintMiB - pairs[i - 1].footprintMiB});
}
const output = {status: 'PASS', analyzedAt: new Date().toISOString(), binarySha256: manifest.binary.sha256, observations: heap.length,
  ranges, reclamations, pairs, interpretation: 'Heap decreases demonstrate reclamation without forced GC. Correlation does not attribute every native allocation. V8 totalSize is heap capacity, not physical memory; footprint minus usedSize is not a native-live-byte counter. No generic DOM GC or universal memory bound is established.'};
await writeFile(root + '/heap-analysis.json', JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify({...output, pairs: undefined}, null, 2));
