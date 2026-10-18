// Separate numeric Node/Puppeteer diagnostic; canonical native acceptance is unchanged.
import {fork,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {readFile,writeFile,mkdir,appendFile,access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import os from 'node:os';
import v8 from 'node:v8';
import childProcess from 'node:child_process';
import {syncBuiltinESMExports} from 'node:module';
import {startWorker,binaryIdentity,workerEnvironment,DEFAULT_BINARY} from '../src/engine.mjs';
import {readResources,RESOURCE_PROBE} from '../src/resources.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const out=path.resolve(process.argv[2]);
try { await access(out); throw Error('Refusing to overwrite existing evidence'); } catch(e) { if(e.code!=='ENOENT')throw e; }
await mkdir(out,{recursive:true});
const smoke=process.argv.includes('--smoke');
const option=name=>process.argv.find(arg=>arg.startsWith(name+'='))?.slice(name.length+1);
const seconds=smoke?3:Number(option('--seconds')??120);
if(!Number.isInteger(seconds)||seconds<1||seconds>1800)throw Error('Invalid diagnostic duration');
const postDriverGc=process.argv.includes('--post-run-driver-gc');
if(postDriverGc&&typeof globalThis.gc!=='function')throw Error('Post-run driver GC requires node --expose-gc');
const only=option('--case');
const hash=b=>createHash('sha256').update(b).digest('hex');
const sources={};
for(const name of ['scripts/diagnose-driver-memory.mjs','scripts/resource-fixture.mjs','src/resources.mjs','src/engine.mjs','src/errors.mjs','native/resource-probe.c','engine/manifest.json','engine/source.json','engine/multitab.patch','package.json','package-lock.json']){
 const data=await readFile(path.join(root,name));sources[name]=hash(data);const dest=path.join(out,'sources',name);await mkdir(path.dirname(dest),{recursive:true});await writeFile(dest,data);
}
const cases=[{name:'default-reload',capture:'default',reloadMs:30000},{name:'default-continuous',capture:'default',reloadMs:0},{name:'zero-capture-continuous',capture:'zero',reloadMs:0}];
if(only&&!cases.some(c=>c.name===only))throw Error('Invalid diagnostic case');
const schedule=only?cases.filter(c=>c.name===only):cases;
await writeFile(out+'/manifest.json',JSON.stringify({startedAt:new Date().toISOString(),smoke,seconds,schedule,sources,machine:{platform:process.platform,arch:process.arch,node:process.version,cpu:os.cpus()[0]?.model,logicalCores:os.cpus().length,ramBytes:os.totalmem()},probeSha256:hash(await readFile(RESOURCE_PROBE)),binary:await binaryIdentity(),commit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),engineMetricsOverride:process.argv.includes('--engine-metrics'),driverTelemetry:'Numeric Node memoryUsage/getHeapStatistics plus request/finished/failed counters every 5 s. No heap snapshots, values or credentials. Optional --post-run-driver-gc targets only Node after the last measured resource sample while browser remains live; it is diagnostic, not production GC. Not the 1800 s acceptance run.',heapTelemetry:'Runtime.getHeapUsage every 5 s on first existing native Page; same worker Isolate. Observer overhead separate from workload. No GC/reload. Live JSONL checkpoints preserve evidence across interruption. Only latest observations retained in RAM during measurement; full arrays reconstructed after final sample and worker teardown.',methodology:'Separate post-matrix engine diagnostic: one fresh native worker and fixture per condition, ten native pages. Same verified engine, Puppeteer, fixture and resource sampler. Default vs zero Network capture budgets, with/without 30 s reload. No capture override in default cases; worker behavior is pinned by the recorded engine source/patch. Optional --seconds and --case select a longer run without changing workload logic. Shared diagnostic Node survives conditions; compare worker metrics, not driver memory as fresh-process equivalents.'},null,2)+'\n');
const metricsEnabled=process.argv.includes('--engine-metrics');
const startDiagnosticWorker=async()=>{
 if(!metricsEnabled)return startWorker();
 const original=childProcess.spawn;
 childProcess.spawn=(file,args,opts)=>original(file,file===DEFAULT_BINARY?args.filter(arg=>arg!=='--disable-metrics'):args,opts);
 syncBuiltinESMExports();
 try{return await startWorker();}finally{childProcess.spawn=original;syncBuiltinESMExports();}
};
const results=[];let stopping=false;
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>stopping=true);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
for(const config of schedule){
 if(stopping)break;
 console.log(JSON.stringify({starting:config.name,seconds}));
 const fixture=fork(root+'/scripts/resource-fixture.mjs',[],{env:workerEnvironment(),stdio:['ignore','ignore','inherit','ipc']});
 const fixtureExit=once(fixture,'exit');const [{origin}]=await once(fixture,'message');
 const stats=()=>new Promise((resolve,reject)=>{
   const id=String(Math.random()),timer=setTimeout(()=>{fixture.off('message',handler);reject(Error('fixture stats timeout'))},3000);
   const handler=m=>{if(m.id===id){clearTimeout(timer);fixture.off('message',handler);resolve(m)}};fixture.on('message',handler);fixture.send({method:'stats',id});
 });
 let worker,previous,busy=false,error;let samples=[],checks=[],heap=[];const result={config,status:'FAIL',errors:[]};
 const sample=async()=>{if(busy)return;busy=true;try{const s=await readResources(worker?[worker.pid]:[],fixture.pid,previous);previous=s;samples=[s];await appendFile(out+'/'+config.name+'-live-samples.jsonl',JSON.stringify(s)+'\n');if(s.elapsedMs>3000)throw Error('OBSERVATION_GAP');if(s.workers.footprintBytes===null||s.product.footprintBytes>2*1024**3||s.system.pressureLevel>=4)throw Error('RESOURCE_GUARD');}catch(e){error=e;}finally{busy=false;}};
 const networkEvents={request:0,requestfinished:0,requestfailed:0};
 let timer;
 try{
  worker=await startDiagnosticWorker();result.workerPid=worker.pid;
  const tabs=[];
  for(let i=0;i<10;i++){
   const page=await worker.browser.newPage();
   for(const name of Object.keys(networkEvents))page.on(name,()=>networkEvents[name]++);
   if(config.capture==='zero'){
    const cdp=await page.createCDPSession();await cdp.send('Network.enable',{maxTotalBufferSize:0,maxResourceBufferSize:0});
   }
   await page.goto(origin+'/?mode=network&label=t'+i,{waitUntil:'domcontentloaded'});tabs.push({page,label:'t'+i,lastTick:null,lastFetches:null});
  }
  const heapSession=await tabs[0].page.createCDPSession();
  await heapSession.send('Runtime.getHeapUsage'); // Fail early if unsupported; no GC or evaluator allocations.
  await wait(1500);await sample();const netStart=await stats();
  timer=setInterval(()=>void sample(),1000);
  const start=performance.now();let nextHeap=start,nextCheck=start,nextReload=start+config.reloadMs,nextLog=start;
  while(performance.now()-start<seconds*1000){
   if(stopping)throw Error('INTERRUPTED');if(error)throw error;
   if(performance.now()>=nextHeap){
    const entry={at:Date.now(),monotonicMs:performance.now(),...await heapSession.send('Runtime.getHeapUsage')};
    const driver={at:Date.now(),monotonicMs:performance.now(),pid:process.pid,memory:process.memoryUsage(),heapStatistics:v8.getHeapStatistics(),networkEvents:{...networkEvents}};
    await appendFile(out+'/'+config.name+'-driver.jsonl',JSON.stringify(driver)+'\n');
    if(metricsEnabled){
     const url=new URL(worker.browser.wsEndpoint());url.protocol='http:';url.pathname='/metrics';url.search='';
     const response=await fetch(url,{signal:AbortSignal.timeout(2000)});if(!response.ok)throw Error('Native metrics endpoint '+response.status);
     const metrics={};for(const line of (await response.text()).split('\n')){const match=line.match(/^(\S+)\s+(-?[\d.eE+]+)$/);if(match)metrics[match[1]]=Number(match[2]);}
     await appendFile(out+'/'+config.name+'-native-metrics.jsonl',JSON.stringify({at:Date.now(),monotonicMs:performance.now(),metrics})+'\n');
    }
    heap=[entry];await appendFile(out+'/'+config.name+'-heap.jsonl',JSON.stringify(entry)+'\n');nextHeap=performance.now()+5000;
   }
   if(performance.now()>=nextCheck){
    for(const tab of tabs){
     const state=await tab.page.evaluate(()=>JSON.parse(document.getElementById('state').textContent));
     const passed=state.label===tab.label&&(tab.lastTick===null||state.tick>tab.lastTick)&&(tab.lastFetches===null||state.fetches>tab.lastFetches);
     const check={at:Date.now(),passed,state};checks=[check];await appendFile(out+'/'+config.name+'-live-checks.jsonl',JSON.stringify(check)+'\n');if(!passed)throw Error('FIXTURE_PROGRESS');tab.lastTick=state.tick;tab.lastFetches=state.fetches;
    }
    nextCheck=performance.now()+5000;
   }
   if(config.reloadMs&&performance.now()>=nextReload){for(const tab of tabs){await tab.page.reload({waitUntil:'domcontentloaded'});tab.lastTick=null;tab.lastFetches=null;}nextReload=performance.now()+config.reloadMs;}
   if(performance.now()>=nextLog){console.log(JSON.stringify({name:config.name,seconds:Math.round((performance.now()-start)/1000),workerMiB:samples.at(-1).workers.footprintBytes/1024**2,heap:heap.at(-1)}));nextLog=performance.now()+30000;}
   await wait(Math.min(100,Math.max(1,seconds*1000-(performance.now()-start))));
  }
  result.seconds=(performance.now()-start)/1000;if(result.seconds>seconds+5)throw Error('DURATION_OVERRUN');const netEnd=await stats();result.network={requests:netEnd.requests-netStart.requests,responseBodyBytes:netEnd.responseBodyBytes-netStart.responseBodyBytes};result.status='PASS';
 }catch(e){result.errors.push({message:e.message,code:e.code});}
 finally{
  clearInterval(timer);while(busy)await wait(5);await sample();
  result.gcProbe={status:'NOT_REQUESTED',note:'No native GC; no forced GC during measurement. Optional Node-only post-window probe recorded separately.'};
  if(postDriverGc&&worker&&result.status==='PASS'){
   try {
   const before={at:Date.now(),memory:process.memoryUsage(),heapStatistics:v8.getHeapStatistics(),networkEvents:{...networkEvents},resources:await readResources([worker.pid],fixture.pid)};
   const startedAt=Date.now();globalThis.gc();await wait(250);
   const after={at:Date.now(),memory:process.memoryUsage(),heapStatistics:v8.getHeapStatistics(),networkEvents:{...networkEvents},resources:await readResources([worker.pid],fixture.pid)};
   result.driverPostMeasuredGc={status:'RECORDED',targetPid:process.pid,workerPid:worker.pid,startedAt,lastMeasuredAt:samples.at(-1).at,before,after,note:'Node-only GC after measured interval/final sample, before worker teardown; raw measurement and native GC policy unchanged. Numeric diagnosis, not production optimization.'};
   } catch(e) { result.status='FAIL';result.errors.push({message:'DRIVER_POST_PROBE: '+e.message}); }
  }
  if(process.argv.includes('--vm-summary')&&worker){
   try {
    const summary=execFileSync('/usr/bin/vmmap',['-summary','-forkCorpse',String(worker.pid)],{encoding:'utf8',timeout:30000,maxBuffer:2*1024**2});
    await writeFile(out+'/worker-vm-summary.txt',summary);
    result.vmSummary={status:'RECORDED',at:Date.now(),path:'worker-vm-summary.txt',note:'Post-window VM-region summary of native worker; after Node GC probe and before teardown. Not a measured resource sample.'};
   } catch(e) {
    await writeFile(out+'/worker-vm-summary-error.txt',String(e.stderr||e.message));
    result.vmSummary={status:'UNAVAILABLE',at:Date.now(),path:'worker-vm-summary-error.txt'};
   }
  }
  await worker?.stop();fixture.send('close');await fixtureExit;
  result.leakedWorkerPids=worker?[worker.pid].filter(pid=>{try{process.kill(pid,0);return true}catch{return false}}):[];
  if(error||result.leakedWorkerPids.length){result.status='FAIL';result.errors.push({message:error?.message||'WORKER_LEAK'});}
  // Reconstruct the archive only AFTER the measured interval and worker teardown.
  // Live observation holds only the latest sample/check/heap entry, not the full run.
  const trace=async suffix=>{
   try {return (await readFile(out+'/'+config.name+suffix,'utf8')).split('\n').filter(Boolean).map(JSON.parse);}
   catch(e){if(e.code==='ENOENT')return [];throw e;}
  };
  samples=await trace('-live-samples.jsonl');checks=await trace('-live-checks.jsonl');heap=await trace('-heap.jsonl');
  const steady=samples.slice(1),window=Math.min(30,seconds/2)*1000;
  const first=steady.filter(s=>s.at<=steady[0]?.at+window),last=steady.filter(s=>s.at>=steady.at(-1)?.at-window);
  const median=a=>{const v=a.map(s=>s.workers.footprintBytes).sort((a,b)=>a-b);return v[Math.floor((v.length-1)/2)]??null;};
  result.checks=checks.length;result.workerFootprint={firstWindowMedianBytes:median(first),lastWindowMedianBytes:median(last),lastBytes:samples.at(-1)?.workers.footprintBytes,maxBytes:Math.max(...samples.map(s=>s.workers.footprintBytes))};
  result.workerCpuTimeWeightedPercent=steady.length?steady.reduce((n,s)=>n+(s.workers.cpuOneCorePercent??0)*s.elapsedMs,0)/steady.reduce((n,s)=>n+s.elapsedMs,0):null;
  for(const [name,data]of Object.entries({result,samples,checks,heap}))await writeFile(path.join(out,config.name+'-'+name+'.json'),JSON.stringify(data,null,name==='result'?2:0)+'\n');
  results.push(result);await writeFile(out+'/results.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(result));
 }
 if(result.status!=='PASS')break;
}
const status=results.length===schedule.length&&results.every(r=>r.status==='PASS')?'PASS':'FAIL';
await writeFile(out+'/summary.json',JSON.stringify({status,smoke,completedAt:new Date().toISOString()},null,2)+'\n');
if(status!=='PASS')process.exitCode=2;
