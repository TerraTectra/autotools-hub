import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanRecords } from '../src/core.js';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
const A={name:'DEMO-A',email:'a@example.test',phone:'+00000000001'},B={name:'DEMO-B',email:'b@example.test',phone:'+00000000002'},C={name:'DEMO-C',email:'a@example.test',phone:'+00000000002'};
const cases=['ABC','ACB','BAC','BCA','CAB','CBA'];const rows={A,B,C};
const input=(records)=>records.map((record,i)=>({record,source:`SYNTH-${i}`}));
for(const order of cases) test(`bridge ${order} blocked without writing`,()=>{
 const fixture=input([...order].map(k=>rows[k]));
 assert.throws(()=>cleanRecords(fixture),/Manual review required: 1 ambiguous contact group\(s\), 3 input row\(s\)/);
 const dir=mkdtempSync(join(tmpdir(),'crm-guard-'));
 try {
  const csv=join(dir,'in.csv'),out=join(dir,'out.csv'),rep=join(dir,'report.json');
  writeFileSync(csv,'name,email,phone\n'+[...order].map(k=>[rows[k].name,rows[k].email,rows[k].phone].join(',')).join('\n')+'\n');
  writeFileSync(out,'OLD-CSV');writeFileSync(rep,'OLD-JSON');
  const cli=spawnSync(process.execPath,['src/index.js','--input',csv,'--output',out,'--report',rep],{encoding:'utf8'});
  assert.notEqual(cli.status,0);assert.match(cli.stderr,/Manual review required/);assert.doesNotMatch(cli.stderr+cli.stdout,/@example\.test|\+0000000000|DEMO-[ABC]/);
  assert.equal(readFileSync(out,'utf8'),'OLD-CSV');assert.equal(readFileSync(rep,'utf8'),'OLD-JSON');
  const newPath=join(dir,'new.csv'),newReport=join(dir,'new.json');
  const fresh=spawnSync(process.execPath,['src/index.js','--input',csv,'--output',newPath,'--report',newReport],{encoding:'utf8'});assert.notEqual(fresh.status,0);assert.equal(existsSync(newPath),false);assert.equal(existsSync(newReport),false);
 } finally {rmSync(dir,{recursive:true,force:true});}
});
test('safe direct, added nonempty key, separate, no-contact and invalid rows unchanged',()=>{
 const fixture=input([{name:'DEMO-D',email:'D@EXAMPLE.TEST',phone:''},{name:'DEMO-D',email:'d@example.test',phone:'+00000000003',company:'DEMO-COMPANY'},{name:'DEMO-D',email:'',phone:'+00000000003'},{name:'DEMO-E',email:'e@example.test',phone:''},{name:'DEMO-F',email:'',phone:''},{name:'DEMO-G',email:'bad@@example.test',phone:'invalid'}]);
 const result=cleanRecords(fixture); assert.equal(result.records.length,4); assert.deepEqual(result.report,{inputRows:6,outputRows:4,duplicatesMerged:2,invalidEmails:1,invalidPhones:1,rowsWithoutContact:2,uniqueEmails:2,uniquePhones:1}); assert.equal(result.records[0].email,'d@example.test'); assert.equal(result.records[0].phone,'+00000000003'); assert.equal(result.records[0].company,'DEMO-COMPANY'); assert.equal(result.records[0].source_files,'SYNTH-0; SYNTH-1; SYNTH-2'); assert.equal(result.records[0].merged_duplicates,'2'); assert.deepEqual(result.records.slice(1).map(r=>r.name),['DEMO-E','DEMO-F','DEMO-G']);
});
test('one shared phone with two emails blocked',()=>assert.throws(()=>cleanRecords(input([{...A},{...B,phone:A.phone}])),/1 ambiguous contact group\(s\), 2 input row\(s\)/));
test('one shared email with two phones blocked',()=>assert.throws(()=>cleanRecords(input([{...A},{...B,email:A.email}])),/1 ambiguous contact group\(s\), 2 input row\(s\)/));
test('two disconnected conflicts counted, no raw contacts in error',()=>{
 const second=[A,B,C].map(r=>({...r,email:r.email.replace('@','2@'),phone:r.phone+'9'}));
 assert.throws(()=>cleanRecords(input([A,B,C,...second])),e=>/2 ambiguous contact group\(s\), 6 input row\(s\)/.test(e.message)&&!e.message.includes('@'));
});
test('10,000 rows safe outputs match expected accounting; separate names and blank contacts retained',()=>{
 const fixture=input(Array.from({length:10000},(_,i)=>({name:`DEMO-${i}`,email:i%10===0?'':`demo-${Math.floor(i/2)}@example.test`,phone:''})));
 const candidate=cleanRecords(fixture); assert.deepEqual(candidate.report,{inputRows:10000,outputRows:6000,duplicatesMerged:4000,invalidEmails:0,invalidPhones:0,rowsWithoutContact:1000,uniqueEmails:5000,uniquePhones:0}); assert.equal(candidate.records.length,6000); assert.equal(candidate.records.filter(r=>!r.email && !r.phone).length,1000); assert.equal(candidate.records.reduce((n,r)=>n+Number(r.merged_duplicates),0),4000);
});
