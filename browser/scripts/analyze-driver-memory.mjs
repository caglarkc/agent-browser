// Numeric attribution of the auxiliary driver run; never accepts a native memory gate.
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
const folder = path.resolve(process.argv[2]);
const read = async name => JSON.parse(await readFile(folder + '/' + name, 'utf8'));
const result = await read('default-continuous-result.json');
const manifest = await read('manifest.json');
const samples = await read('default-continuous-samples.json');
const checks = await read('default-continuous-checks.json');
const trace = (await readFile(folder + '/default-continuous-driver.jsonl', 'utf8')).trim().split('\n').map(JSON.parse);
assert.equal(result.status, 'PASS');assert.deepEqual(result.errors, []);assert.deepEqual(result.leakedWorkerPids, []);
assert.equal(result.config.reloadMs, 0);assert(checks.every(c => c.passed));
assert(result.seconds >= manifest.seconds && result.seconds <= manifest.seconds + 5);
assert(samples.slice(1).every(s => s.elapsedMs > 0 && s.elapsedMs <= 3000));
assert(result.network.requests >= manifest.seconds * 38);
assert(trace.length >= 2 && trace[0].at <= samples[0].at + 10000 && trace.at(-1).at >= samples.at(-1).at - 10000);
const mib = n => n / 2 ** 20;
const metrics = ['rss', 'heapUsed', 'heapTotal', 'external', 'arrayBuffers'];
for (let i = 0; i < trace.length; i++) {
 assert.equal(trace[i].pid, samples[0].driver.pids[0]);
 for (const key of metrics) assert(Number.isFinite(trace[i].memory[key]) && trace[i].memory[key] >= 0);
 if (i) {
  assert(trace[i].monotonicMs > trace[i-1].monotonicMs && trace[i].monotonicMs-trace[i-1].monotonicMs <= 10000);
  for (const key of ['request','requestfinished','requestfailed']) assert(trace[i].networkEvents[key] >= trace[i-1].networkEvents[key]);
 }
}
const ranges = Object.fromEntries(metrics.map(key => {
 const xs=trace.map(row=>mib(row.memory[key]));return [key+'MiB',{first:xs[0],last:xs.at(-1),min:Math.min(...xs),max:Math.max(...xs)}];
}));
const pending = trace.map(row=>row.networkEvents.request-row.networkEvents.requestfinished-row.networkEvents.requestfailed);
const heapDrops = [];
for (let i=1;i<trace.length;i++) if(trace[i].memory.heapUsed-trace[i-1].memory.heapUsed<=-(2**20)) heapDrops.push({at:trace[i].at,deltaMiB:mib(trace[i].memory.heapUsed-trace[i-1].memory.heapUsed)});
const gc=result.driverPostMeasuredGc;
assert(gc && gc.status==='RECORDED' && gc.targetPid===samples[0].driver.pids[0] && gc.targetPid!==gc.workerPid);
assert(gc.startedAt>=samples.at(-1).at && gc.lastMeasuredAt===samples.at(-1).at,'GC entered measured interval');
const output={status:'OBSERVATIONS_VALIDATED',analyzedAt:new Date().toISOString(),seconds:result.seconds,observations:trace.length,binary:manifest.binary,ranges,
 driverFootprintPeakMiB:Math.max(...samples.map(s=>s.driver.footprintBytes))/2**20,
 pendingRequests:{first:pending[0],last:pending.at(-1),max:Math.max(...pending),fixtureMaximumPending:20,exceedsFixtureMaximum:Math.max(...pending)>20},
 spontaneousHeapDrops:heapDrops,
 postMeasuredNodeGc:{beforeHeapUsedMiB:mib(gc.before.memory.heapUsed),afterHeapUsedMiB:mib(gc.after.memory.heapUsed),reclaimedHeapMiB:mib(gc.before.memory.heapUsed-gc.after.memory.heapUsed),beforeFootprintMiB:mib(gc.before.resources.driver.footprintBytes),afterFootprintMiB:mib(gc.after.resources.driver.footprintBytes),beforePending:gc.before.networkEvents.request-gc.before.networkEvents.requestfinished-gc.before.networkEvents.requestfailed,afterPending:gc.after.networkEvents.request-gc.after.networkEvents.requestfinished-gc.after.networkEvents.requestfailed},
 note:'Separate auxiliary observer; does not accept native memory gates. Node-only GC occurs after the last measured sample while browser stays live. A heap decrease identifies collectible garbage, not proof that every byte or possible leak is attributed. RSS/footprint and V8 capacity/used memory are distinct.'};
await writeFile(folder+'/driver-analysis.json',JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify(output,null,2));
