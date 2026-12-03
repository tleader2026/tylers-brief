import { adapters } from './feed-collectors.bundle.mjs';
import { randomUUID, createHash } from 'node:crypto';
import { writeFile, appendFile } from 'node:fs/promises';

if (!crypto.DigestStream) {
 Object.defineProperty(crypto,'DigestStream',{value:class extends WritableStream{
  digest;
  constructor(){
   const hash=createHash('sha256');let resolve;
   const digest=new Promise(done=>{resolve=done;});
   super({write(chunk){hash.update(chunk);},close(){resolve(new Uint8Array(hash.digest()).buffer);}});
   this.digest=digest;
  }
 }});
}
const origin = 'https://tyler-signal-command-center.tylerfischella.chatgpt.site';
const key = process.env.DAILY_REFRESH_KEY;
if (!key) throw Error('DAILY_REFRESH_KEY is missing');
const started = new Date().toISOString();
const runId = randomUUID();
const outcomes = [];
const selected=process.env.DAILY_REFRESH_PROVIDERS?.split(',').filter(Boolean);
if(selected?.some(provider=>!adapters.some(([id])=>id===provider)))throw Error('Unknown requested public source');
const queue=[...adapters].filter(([provider])=>!selected||selected.includes(provider));

async function request(provider, body) {
  let failure;
  for (let attempt=0; attempt<2; attempt++) {
    try {
      const response = await fetch(origin + '/api/daily-refresh?provider=' + encodeURIComponent(provider), {
        method: 'POST', redirect: 'error',
        headers: {Authorization:'Bearer '+key, 'Content-Type':'application/json'},
        body: JSON.stringify(body), signal: AbortSignal.timeout(110000),
      });
      const result = await response.json();
      if (!response.ok) throw Error('Source write HTTP '+response.status+': '+result.error);
      return result.health;
    } catch(error) { failure=error; }
  }
  throw failure;
}

function batches(records) {
  const result=[]; let batch=[], size=0;
  for(const row of records) {
    const length=JSON.stringify(row).length;
    if(length>2500000)throw Error('Source record exceeds writer size limit');
    if(batch.length && (batch.length>=35 || size+length>2500000)) {
      result.push(batch); batch=[]; size=0;
    }
    batch.push(row); size+=length;
  }
  if(batch.length)result.push(batch);
  return result;
}

async function collect(provider, adapter) {
  const begin=Date.now();
  const source=await adapter();
  const records=source.filter(r=>! /SNAPSHOT/i.test(r.status) && Date.parse(r.retrieved)>=begin-300000);
  if(!records.length)throw Error('Source returned no freshly collected observations');
  if(new Set(records.map(r=>r.id)).size!==records.length)throw Error('Source returned duplicate record identifiers');
  const warnings=[...(source.warnings||[])];
  if(records.length!==source.length)warnings.push('Some source requests failed. Older fallback records retained without updating their verification date.');
  const chunks=batches(records);
  let health;
  for(let i=0;i<chunks.length;i++) {
    health=await request(provider,{action:'ingest',runId,started,records:chunks[i],warnings,complete:i===chunks.length-1,count:records.length});
  }
  if(health?.count!==records.length || health?.collection?.id!==runId || !health.collection.complete) {
    throw Error('Source completion readback failed');
  }
  return {provider,status:health.status,count:health.count,warnings,message:health.message};
}

async function worker() {
  while(queue.length) {
    const [provider,adapter]=queue.shift();
    let result;
    try { result=await collect(provider,adapter); }
    catch(error) {
      const message=String(error.message).slice(0,1500);
      try {await request(provider,{action:'failure',runId,started,message});}
      catch(writeError) {console.error(provider+': could not persist failure state: '+writeError.message);}
      result={provider,status:'error',message};
    }
    outcomes.push(result);
    console.log(JSON.stringify(result));
  }
}
await Promise.all([worker(),worker(),worker()]);
const counts=Object.fromEntries(Object.entries(Object.groupBy(outcomes,r=>r.status)).map(([k,v])=>[k,v.length]));
await writeFile('daily-refresh-report.json',JSON.stringify({started,finished:new Date().toISOString(),counts,sources:outcomes},null,2));
const summary=Object.entries(counts).map(([k,v])=>k+': '+v).join(', ');
console.log('Daily refresh: '+summary);
if(process.env.GITHUB_STEP_SUMMARY) {
  const problems=outcomes.filter(r=>r.status!=='connected').map(r=>'- '+r.provider+' - '+r.status+'. '+(r.message||'')+' '+(r.warnings||[]).join(' '));
  await appendFile(process.env.GITHUB_STEP_SUMMARY,'## Daily public-source collection\n\n'+summary+'\n\n'+problems.join('\n')+'\n');
}
if(counts.error)process.exitCode=1;

