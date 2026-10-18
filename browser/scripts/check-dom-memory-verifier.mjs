// Deliberately damage copies of accepted evidence; the original is never edited.
import assert from 'node:assert/strict';
import {mkdtemp, cp, readFile, writeFile, rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import os from 'node:os';
import path from 'node:path';
import {groupMetrics} from '../src/resources.mjs';
const root = path.resolve(process.argv[2]), baseline = path.resolve(process.argv[3]);
const verifier = fileURLToPath(new URL('verify-dom-memory.mjs', import.meta.url));
const temp = await mkdtemp(path.join(os.tmpdir(), 'dom-memory-verifier-'));
const read = async p => JSON.parse(await readFile(p, 'utf8'));
const write = (p, v) => writeFile(p, JSON.stringify(v) + '\n');
const median = xs => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)];
const receipts = [];
const mutations = [
  {name: 'failed-progress', expected: 'Progress failure', change: ({checks}) => { checks[10].passed = false; }},
  {name: 'frozen-progress-flag-still-true', expected: 'Monotonic tab progress', change: ({checks}) => { checks[10].state.tick = checks[0].state.tick; checks[10].state.fetches = checks[0].state.fetches; }},
  {name: 'sample-gap', expected: 'Observation gap', change: ({samples, result}) => {
    for (let i = 100; i < samples.length; i++) { samples[i].monotonicMs += 4000; samples[i].at += 4000; }
    samples[100].elapsedMs += 4000; result.seconds += 4;
  }},
  {name: 'worker-peak', expected: 'Worker peak memory regression', change: ({samples, result}) => {
    samples[100].raw.processes[result.workerPid].footprintBytes = 200 * 2 ** 20;
  }},
  {name: 'slow-linear-drift', expected: 'Post-warmup memory slope', change: ({samples, result}) => {
    const base = median(samples.filter(v => v.at <= samples[0].at + 30000).map(v => v.workers.footprintBytes));
    for (const sample of samples) {
      const minutes = (sample.monotonicMs - samples[0].monotonicMs) / 60000 - 5;
      if (minutes >= 0) sample.raw.processes[result.workerPid].footprintBytes = base + Math.round(minutes * .2 * 2 ** 20);
    }
  }},
  {name: 'raw-summary-mismatch', expected: 'Raw/group mismatch', change: () => {}, postChange: ({samples}) => { samples[100].workers.footprintBytes += 1; }},
  {name: 'leftover-worker', expected: 'AssertionError', change: ({result}) => { result.leakedWorkerPids = [result.workerPid]; }},
];
try {
  for (const mutation of mutations) {
    const copy = path.join(temp, mutation.name); await cp(root, copy, {recursive: true});
    await rm(copy + '/verification.json', {force: true});
    const folder = copy + '/network-1800';
    const result = await read(folder + '/default-continuous-result.json');
    const samples = await read(folder + '/default-continuous-samples.json');
    const checks = await read(folder + '/default-continuous-checks.json');
    const manifest = await read(folder + '/manifest.json');
    mutation.change({samples, result, checks});
    // Keep aggregates internally consistent, so a real acceptance gate rejects it.
    for (let i = 0; i < samples.length; i++) for (const group of ['workers', 'driver', 'product', 'fixture']) {
      samples[i][group] = groupMetrics(samples[i].raw.processes, samples[i - 1]?.raw.processes,
        samples[i][group].pids, samples[i].elapsedMs, manifest.machine.logicalCores);
    }
    mutation.postChange?.({samples, result, checks});
    const steady = samples.slice(1);
    result.workerFootprint.lastBytes = samples.at(-1).workers.footprintBytes;
    result.workerFootprint.maxBytes = Math.max(...samples.map(v => v.workers.footprintBytes));
    result.workerFootprint.firstWindowMedianBytes = median(steady.filter(v => v.at <= steady[0].at + 30000).map(v => v.workers.footprintBytes));
    result.workerFootprint.lastWindowMedianBytes = median(steady.filter(v => v.at >= steady.at(-1).at - 30000).map(v => v.workers.footprintBytes));
    result.workerCpuTimeWeightedPercent = steady.reduce((n, v) => n + v.workers.cpuOneCorePercent * v.elapsedMs, 0) / steady.reduce((n, v) => n + v.elapsedMs, 0);
    await write(folder + '/default-continuous-result.json', result);
    await write(folder + '/default-continuous-samples.json', samples);
    await write(folder + '/default-continuous-checks.json', checks);
    const run = spawnSync(process.execPath, [verifier, copy, baseline], {encoding: 'utf8'});
    assert.notEqual(run.status, 0, mutation.name + ' was accepted');
    assert.ok((run.stderr + run.stdout).includes(mutation.expected), mutation.name + ': wrong rejection: ' + run.stderr);
    receipts.push({name: mutation.name, expected: mutation.expected, rejected: true, exitCode: run.status,
      samplesSha256: createHash('sha256').update(await readFile(folder + '/default-continuous-samples.json')).digest('hex')});
  }
  const output = {status: 'PASS', checkedAt: new Date().toISOString(), cases: receipts, note: 'Only temporary evidence copies were mutated; original data and protocol unchanged.'};
  await writeFile(root + '/verifier-rejection.json', JSON.stringify(output, null, 2) + '\n');
  console.log(JSON.stringify(output, null, 2));
} finally { await rm(temp, {recursive: true, force: true}); }
