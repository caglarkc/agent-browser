// DOM lifetime follow-up: same workload as memory1; predeclared 30 minute gates.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {groupMetrics} from '../src/resources.mjs';
const root=path.resolve(process.argv[2]);
const baseline=path.resolve(process.argv[3]);
const json=async p=>JSON.parse(await readFile(p,'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const protocol=await json(root+'/protocol.json'),g=protocol.gates;
const baseManifest=await json(baseline+'/manifest.json');
assert.equal(baseManifest.binary.sha256,'4a4faeb1048f36c53e961b6bfd2cf4612e1bd4ae3c6f568b932ce751db747f40','Expected memory1 baseline');
assert.equal(protocol.schedule.length,1);assert.equal(protocol.schedule[0].seconds,1800);
assert.deepEqual(protocol.schedule[0].cases,['default-continuous']);
const median=a=>{a=[...a].sort((x,y)=>x-y);assert(a.length>0,'Empty measurement window');return a[Math.floor((a.length-1)/2)];};
const sameWorkload=['scripts/resource-fixture.mjs','src/resources.mjs','src/engine.mjs','src/errors.mjs','native/resource-probe.c','package.json','package-lock.json'];
const sumDelta=(samples,key)=>samples.every(v=>Number.isFinite(v.workers[key]))?samples.reduce((n,v)=>n+v.workers[key],0):null;
const rows=[];let measuredEngine;
for(const batch of protocol.schedule){
 const dir=path.join(root,batch.directory),manifest=await json(dir+'/manifest.json');
 assert(Date.parse(protocol.recordedAt)<Date.parse(manifest.startedAt),'Protocol was not recorded before measurement');
 assert(Date.parse(protocol.updatedBeforeMeasurementsAt)<Date.parse(manifest.startedAt),'Protocol update after measurement');
 assert.equal(manifest.smoke,false,'Smoke is not acceptance');assert.equal(manifest.seconds,batch.seconds);
 assert.deepEqual(manifest.schedule.map(c=>c.name),batch.cases);
 assert.equal(manifest.probeSha256,baseManifest.probeSha256,'Different resource probe');
 assert.equal(manifest.machine.platform,baseManifest.machine.platform);assert.equal(manifest.machine.arch,baseManifest.machine.arch);
 assert.equal(manifest.machine.node,baseManifest.machine.node);assert.equal(manifest.machine.logicalCores,baseManifest.machine.logicalCores);
 assert.equal(manifest.machine.cpu,baseManifest.machine.cpu);assert.equal(manifest.machine.ramBytes,baseManifest.machine.ramBytes);
 for(const [name,expected]of Object.entries(manifest.sources))assert.equal(hash(await readFile(dir+'/sources/'+name)),expected,'Snapshot hash: '+name);
 for(const name of sameWorkload)assert.equal(manifest.sources[name],baseManifest.sources[name],'Workload changed: '+name);
 const engine=await json(dir+'/sources/engine/manifest.json');
 const spec=await json(dir+'/sources/engine/source.json');
 assert.equal(engine.version,protocol.expectedEngineVersion??'1.1.0-agent-a1-memory3+44e378d');
 if(protocol.expectedBinarySha256)assert.equal(manifest.binary.sha256,protocol.expectedBinarySha256,'Protocol engine binary');
 assert.equal(manifest.binary.sha256,engine.binarySha256);
 if(measuredEngine)assert.equal(engine.binarySha256,measuredEngine);else measuredEngine=engine.binarySha256;
 assert.equal(engine.patchSha256,spec.patchSha256);assert.equal(engine.sourceTreeSha256,spec.sourceTreeSha256);
 assert.equal(hash(await readFile(dir+'/sources/engine/multitab.patch')),spec.patchSha256);
 const summary=await json(dir+'/summary.json');assert.equal(summary.status,'PASS');
 for(const name of batch.cases){
  const r=await json(dir+'/'+name+'-result.json'),s=await json(dir+'/'+name+'-samples.json'),checks=await json(dir+'/'+name+'-checks.json');
  assert.deepEqual(r.config,manifest.schedule.find(c=>c.name===name));
  assert.equal(r.status,'PASS');assert.deepEqual(r.errors,[]);assert.deepEqual(r.leakedWorkerPids,[]);
  assert(r.seconds>=batch.seconds&&r.seconds<=batch.seconds+g.durationOverrunMaxSeconds,'Invalid measured duration');
  assert.equal(r.checks,checks.length);assert(checks.every(c=>c.passed),'Progress failure');
  const labels=new Set(checks.map(c=>c.state.label));assert.equal(labels.size,10,'Missing tab');
  assert.deepEqual([...labels].sort(),Array.from({length:10},(_,i)=>'t'+i),'Wrong tab labels');
  // The producer waits 5 s AFTER each observation batch; it is fixed-delay,
  // not a 5 s fixed-rate clock. Verify temporal coverage instead of 1200 ticks.
  for(const label of labels){
   const events=checks.filter(c=>c.state.label===label);
   assert(events.length>=2,'Missing progress coverage');
   assert(events.every(e=>Number.isInteger(e.state.tick)&&e.state.tick>=0&&Number.isInteger(e.state.fetches)&&e.state.fetches>=0),'Invalid progress counters');
   for(let i=1;i<events.length;i++)assert(events[i].state.tick>events[i-1].state.tick&&events[i].state.fetches>events[i-1].state.fetches,'Monotonic tab progress');
   assert(events[0].at<=s[0].at+10000&&events.at(-1).at>=s.at(-1).at-10000,'Progress coverage does not span run');
   for(let i=1;i<events.length;i++)assert(events[i].at>events[i-1].at&&events[i].at-events[i-1].at<=10000,'Progress observation gap');
  }
  assert(s.length>=2,'Missing samples');
  // Busy sampler ticks can be skipped; full duration plus every <=3 s gap
  // proves coverage without inventing an exact 1 Hz sample count.
  assert(Math.abs((s.at(-1).monotonicMs-s[0].monotonicMs)/1000-r.seconds)<2,'Sample duration differs');
  const steady=s.slice(1);
  for(let i=0;i<s.length;i++){
   assert(Number.isFinite(s[i].workers.footprintBytes)&&s[i].workers.footprintBytes>0);
   assert.equal(s[i].workers.processes,1);
   assert.deepEqual(s[i].workers.pids,[r.workerPid]);
   for(const group of ['workers','driver','product','fixture']){
    assert.deepEqual(s[i][group],groupMetrics(s[i].raw.processes,s[i-1]?.raw.processes,s[i][group].pids,s[i].elapsedMs,manifest.machine.logicalCores),'Raw/group mismatch: '+group);
   }
   if(i)assert.equal(s[i].elapsedMs,s[i].monotonicMs-s[i-1].monotonicMs,'Elapsed clock mismatch');
   if(i){assert(s[i].elapsedMs>0&&s[i].elapsedMs<=g.sampleGapMaxMs,'Observation gap');assert(s[i].monotonicMs>s[i-1].monotonicMs);assert(Number.isFinite(s[i].workers.cpuOneCorePercent));}
  }
  const first=median(steady.filter(v=>v.at<=steady[0].at+30000).map(v=>v.workers.footprintBytes));
  const last=median(steady.filter(v=>v.at>=steady.at(-1).at-30000).map(v=>v.workers.footprintBytes));
  const peak=Math.max(...s.map(v=>v.workers.footprintBytes));
  assert.equal(first,r.workerFootprint.firstWindowMedianBytes);assert.equal(last,r.workerFootprint.lastWindowMedianBytes);assert.equal(peak,r.workerFootprint.maxBytes);assert.equal(s.at(-1).workers.footprintBytes,r.workerFootprint.lastBytes);
  assert(peak<=g.workerPeakMaxMiB*2**20,'Worker peak memory regression');
  assert(last-first<=g.lastMinusFirst30SecondMedianMaxMiB*2**20,'Window growth regression');
  assert(r.network.requests>=batch.seconds*38,'Insufficient offered network work');
  assert(r.network.responseBodyBytes>=r.network.requests*63*1024,'Missing response payload');
  const cpu=steady.reduce((n,v)=>n+v.workers.cpuOneCorePercent*v.elapsedMs,0)/steady.reduce((n,v)=>n+v.elapsedMs,0);
  assert(Math.abs(cpu-r.workerCpuTimeWeightedPercent)<1e-9,'CPU aggregate differs');
  const old=await json(baseline+'/'+name+'-result.json');
  const row={batch:batch.directory,name,seconds:r.seconds,checks:checks.length,requests:r.network.requests,responseBodyMiB:r.network.responseBodyBytes/2**20,
   firstMiB:first/2**20,lastMiB:last/2**20,peakMiB:peak/2**20,baselinePeakMiB:old.workerFootprint.maxBytes/2**20,baselineSeconds:old.seconds,
   cpuOneCorePercent:r.workerCpuTimeWeightedPercent,rssPeakMiB:Math.max(...s.map(v=>v.workers.rssBytes))/2**20,lifetimePeakMiB:Math.max(...s.map(v=>v.workers.lifetimePeakBytes))/2**20,fdPeak:Math.max(...s.map(v=>v.workers.fds)),threadPeak:Math.max(...s.map(v=>v.workers.threads)),sampleGapMaxMs:Math.max(...steady.map(v=>v.elapsedMs)),
   diskReadBytes:sumDelta(steady,'diskReadBytesDelta'),diskWriteBytes:sumDelta(steady,'diskWriteBytesDelta'),gcProbe:r.gcProbe};
  if(batch.seconds>=600){
   const end=steady.at(-1).at;
   const previous=median(steady.filter(v=>v.at>=end-240000&&v.at<end-120000).map(v=>v.workers.footprintBytes));
   const final=median(steady.filter(v=>v.at>=end-120000).map(v=>v.workers.footprintBytes));
   row.previous120MiB=previous/2**20;row.last120MiB=final/2**20;
   assert(final-previous<=g.longRunLastMinusPrevious120SecondMedianMaxMiB*2**20,'Late long-run growth');
  }
  const trend=steady.filter(v=>v.monotonicMs>=s[0].monotonicMs+protocol.slopeWarmupSeconds*1000);
  assert(trend.length>=2,'Missing post-warmup samples');
  assert(trend[0].monotonicMs<=s[0].monotonicMs+protocol.slopeWarmupSeconds*1000+g.sampleGapMaxMs,'Missing post-warmup start');
  const xs=trend.map(v=>(v.monotonicMs-s[0].monotonicMs)/60000),ys=trend.map(v=>v.workers.footprintBytes/2**20);
  const mean=a=>a.reduce((n,v)=>n+v,0)/a.length,mx=mean(xs),my=mean(ys);
  row.postWarmupSlopeMiBPerMinute=xs.reduce((n,x,i)=>n+(x-mx)*(ys[i]-my),0)/xs.reduce((n,x)=>n+(x-mx)**2,0);
  assert(Number.isFinite(row.postWarmupSlopeMiBPerMinute));
  assert(row.postWarmupSlopeMiBPerMinute<=g.postWarmupSlopeMaxMiBPerMinute,'Post-warmup memory slope');
  row.driverPeakMiB=Math.max(...s.map(v=>v.driver.footprintBytes))/2**20;
  row.productPeakMiB=Math.max(...s.map(v=>v.product.footprintBytes))/2**20;
  row.socketPeak=Math.max(...s.map(v=>v.workers.sockets));
  for(const key of ['logicalWriteBytes','pageins','faults','contextSwitches','idleWakeups','interruptWakeups'])row[key]=sumDelta(steady,key+'Delta');
  const first600=s.filter(v=>v.monotonicMs<=s[0].monotonicMs+600000);
  const first600end=first600.at(-1).at;
  row.first600={peakMiB:Math.max(...first600.map(v=>v.workers.footprintBytes))/2**20,
   last30MedianMiB:median(first600.filter(v=>v.at>=first600end-30000).map(v=>v.workers.footprintBytes))/2**20};
  row.baselineFirstMiB=old.workerFootprint.firstWindowMedianBytes/2**20;
  row.baselineLastMiB=old.workerFootprint.lastWindowMedianBytes/2**20;
  rows.push(row);
 }
}
const result={status:'PASS',verifiedAt:new Date().toISOString(),protocolSha256:hash(await readFile(root+'/protocol.json')),baseline:path.relative(root,baseline),rows,
 note:'Same local workload/probe/dependencies; memory1 baseline is 600 s, the measured revision is 1800 s. first600 reports a comparable time interval; whole-run peaks have different durations. Single repetitions. This is a regression guard, not a whole-process cap or A7 acceptance.'};
await writeFile(root+'/verification.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
