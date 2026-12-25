'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),core=require('./checker-core.js');
class Element{
 constructor(){this.listeners={};this.hidden=false;this.disabled=false;this.checked=false;this.value='';this.textContent='';this.children=[];this.classList={toggle(){}}}
 addEventListener(n,f){this.listeners[n]=f}
 trigger(n){return this.listeners[n]?.({target:this})}
 replaceChildren(){this.children=[]}
 append(...n){this.children.push(...n)}
 click(){this.trigger('click')}
}
const nodes=new Map();
const get=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id)};
const radio=[new Element(),new Element()];radio[0].value='translation';radio[1].value='release-update';radio[0].checked=true;
let blob=null;
const document={getElementById:get,querySelector:()=>radio.find(x=>x.checked),querySelectorAll:()=>radio,createElement:()=>new Element(),createTextNode:s=>s};
const context={document,TerraLocalization:core,URL:{createObjectURL:x=>{blob=x;return 'blob:test'},revokeObjectURL(){}},Blob,setTimeout:()=>{},console};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'checker-ui.js'),'utf8'),context);
let n=0;
function check(name,callback){callback();n++;console.log('PASS '+name)}
get('source').value=JSON.stringify({a:'%player_name% joined the village.'});get('translation').value=JSON.stringify({a:'%player_name% присоединяется к деревне.'});
check('default generic, report active after check',()=>{get('check').click();assert.match(get('counts').textContent,/Ошибок: 1/);assert.match(get('counts').textContent,/общий/);assert.equal(get('report').disabled,false)});
check('checkbox resets result and report',()=>{get('papi-mode').checked=true;get('papi-mode').trigger('change');assert.equal(get('result').hidden,true);assert.equal(get('report').disabled,true)});
check('opt-in comparison truly passed to core',()=>{get('check').click();assert.match(get('counts').textContent,/Ошибок: 0/);assert.match(get('counts').textContent,/простые PlaceholderAPI/);assert.equal(get('result').hidden,false)});
check('switch update mode resets and propagates opt-in',()=>{radio[0].checked=false;radio[1].checked=true;radio[1].trigger('change');assert.equal(get('report').disabled,true);get('previous').value=JSON.stringify({a:'Welcome %player_name%'});get('check').click();assert.match(get('counts').textContent,/Ошибок: 0/);assert.match(get('update-counts').textContent,/Изменённых: 1/);assert.equal(get('update-result').hidden,false)});
check('report export contains selected mode',()=>{get('report').click();assert(blob instanceof Blob)});
(async()=>{let parsed=JSON.parse(await blob.text());check('report metadata',()=>{assert.equal(parsed.placeholderMode,'papi-simple');assert.equal(parsed.version,'1.2');assert.equal(parsed.mode,'release-update');assert.equal(parsed.errors,0);assert.equal(parsed.changed.length,1)});check('opt-in sample includes PAPI and works in release mode',()=>{get('sample').click();assert.match(get('source').value,/%player_name%/);get('check').click();assert.match(get('counts').textContent,/Ошибок: 0/);assert.match(get('update-counts').textContent,/Изменённых: 1/)});console.log('Passed '+n+' mock UI scenarios')})().catch(err=>{console.error(err);process.exitCode=1});
