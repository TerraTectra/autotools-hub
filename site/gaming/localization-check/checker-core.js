(function(root){
 'use strict';
 const LIMIT=1024*1024, MAX_NODES=20000, MAX_DEPTH=40;
 function readJSON(text,label){
  if(new TextEncoder().encode(text).length>LIMIT)throw new Error(label+': файл больше 1 МБ.');
  let value;try{value=JSON.parse(text.replace(/^\uFEFF/,''));}catch{throw new Error(label+': некорректный JSON. Проверьте кавычки, запятые и скобки.');}
  if(value===null||typeof value!=='object')throw new Error(label+': нужен объект или массив JSON.');
  const leaves=new Map();let count=0;
  function walk(node,path,depth){
   if(++count>MAX_NODES)throw new Error(label+': слишком много элементов (лимит 20 000).');
   if(depth>MAX_DEPTH)throw new Error(label+': вложенность больше 40 уровней.');
   if(node!==null&&typeof node==='object'){
    for(const key of Object.keys(node))walk(node[key],path+'/'+key.replace(/~/g,'~0').replace(/\//g,'~1'),depth+1);
   }else leaves.set(path,node);
  }
  walk(value,'',0);return leaves;
 }
 const regexTokens={
  brace:/(?<!\{)\{[\p{L}\p{N}_]+(?:,[+-]?\d+)?(?::[^{}]+)?\}(?!\})/gu,
  printf:/%(?:\d+\$)?[-+ #0]*(?:\d+|\*)?(?:\.(?:\d+|\*))?(?:hh|ll|[hlLjzt])?[diuoxXfFeEgGaAcspn]/g,
  tag:/<\/?[A-Za-z][^<>\r\n]*>/g
 };
 function multiset(text,regex){return (text.match(regex)||[]).sort();}
 function tokens(text,kind){
  if(kind!=='printf')return multiset(text,regexTokens[kind]);
  const found=text.replace(/%%/g,'').match(regexTokens.printf)||[];
  return found.every(token=>/^%\d+\$/.test(token))?found.sort():found;
 }
 // Opt-in deliberately limited to simple PAPI identifiers, basic printf and %%.
 function scanSimplePercent(text){
  const papi=[],printf=[];let escaped=0,unsupported=false;
  const named=/%[A-Za-z][A-Za-z0-9_]{1,126}%/y;
  const basic=/%(?:[1-9][0-9]{0,5}\$)?[sdif](?![A-Za-z0-9_$])/y;
  let at=0;
  while((at=text.indexOf('%',at))!==-1){
   if(text[at+1]==='%'){escaped++;at+=2;continue;}
   named.lastIndex=at;const m=named.exec(text);
   if(m&&/^[^_]+_.+%$/.test(m[0])){papi.push(m[0]);at=named.lastIndex;continue;}
   basic.lastIndex=at;const f=basic.exec(text);
   if(f){printf.push(f[0]);at=basic.lastIndex;continue;}
   unsupported=true;at++;
  }
  const pos=printf.filter(t=>/^%\d+\$/.test(t)).length;
  if(pos&&pos!==printf.length)unsupported=true;
  if(pos===printf.length)printf.sort();
  return {papi:papi.sort(),printf,escaped,unsupported};
 }
 function same(a,b){return a.length===b.length&&a.every((v,i)=>v===b[i]);}
 function format(list){return list.length?list.join(', '):'нет';}
 function compare(sourceText,translationText,options={}){
  const simplePapi=options.papi===true;
  const source=readJSON(sourceText,'Оригинал'),translation=readJSON(translationText,'Перевод');const issues=[];
  let comparedStrings=0, sourceStrings=0;
  for(const [path,value]of source){
   if(typeof value!=='string')continue;sourceStrings++;
   if(!translation.has(path)){issues.push({path,type:'missing-key',severity:'error',message:'Нет ключа в переводе.'});continue;}
   const translated=translation.get(path);
   if(typeof translated!=='string'){issues.push({path,type:'value-type',severity:'error',message:'Ожидалась строка, получен другой тип значения.'});continue;}
   comparedStrings++;
   if(/\{\s*[\w]+\s*,\s*(?:plural|select|selectordinal)\s*,/.test(value+translated))issues.push({path,type:'unsupported-icu',severity:'warning',message:'Обнаружена ICU-конструкция. Для неё нужен отдельный разбор; эта проверка не подтверждает её корректность.'});
   if(value.trim()&&!translated.trim())issues.push({path,type:'empty',severity:'error',message:'Непустая строка стала пустой.'});
   for(const kind of (simplePapi?['brace','tag']:['brace','printf','tag'])){
    const before=tokens(value,kind),after=tokens(translated,kind);
    if(!same(before,after))issues.push({path,type:kind,severity:'error',message:(kind==='tag'?'Теги отличаются':'Подстановки отличаются')+': '+format(before)+' → '+format(after)});
   }
   if(simplePapi){
    const a=scanSimplePercent(value),b=scanSimplePercent(translated);
    if(a.unsupported||b.unsupported)issues.push({path,type:'unsupported-percent',severity:'warning',message:'Неподдерживаемый синтаксис процента: нужна ручная проверка всей строки; процентные подстановки не сравнивались.'});
    else{
     for(const kind of ['papi','printf'])if(!same(a[kind],b[kind]))issues.push({path,type:kind,severity:'error',message:'Подстановки отличаются: '+format(a[kind])+' → '+format(b[kind])});
     if(a.escaped!==b.escaped)issues.push({path,type:'escaped-percent',severity:'error',message:'Количество литералов %% отличается.'});
    }
   }
   if(value.trim()===translated.trim()&&/\p{L}/u.test(value))issues.push({path,type:'unchanged',severity:'warning',message:'Строка совпадает с оригиналом. Проверьте, требуется ли перевод.'});
  }
  for(const [path,value]of translation)if(typeof value==='string'&&!source.has(path))issues.push({path,type:'extra-key',severity:'warning',message:'Ключ отсутствует в оригинале. Проверьте, нужен ли он.'});
  const errors=issues.filter(i=>i.severity==='error').length;
  return {version:'1.2',mode:'translation',placeholderMode:simplePapi?'papi-simple':'generic',sourceStrings,comparedStrings,errors,warnings:issues.length-errors,issues};
 }
 function compareUpdate(previousText,sourceText,translationText,options={}){
  const previous=readJSON(previousText,'Предыдущий оригинал');
  const source=readJSON(sourceText,'Текущий оригинал'),translation=readJSON(translationText,'Перевод');
  const result=compare(sourceText,translationText,options),added=[],changed=[],removed=[];
  let previousStrings=0,unchangedStrings=0;
  // Compare exact text at an exact JSON Pointer. Array moves and renames are not inferred.
  for(const [path,value]of previous)if(typeof value==='string'){
   previousStrings++;
   if(typeof source.get(path)!=='string')removed.push({path,before:value,translation:typeof translation.get(path)==='string'?translation.get(path):null});
  }
  for(const [path,value]of source)if(typeof value==='string'){
   const translated=typeof translation.get(path)==='string'?translation.get(path):null;
   if(typeof previous.get(path)!=='string')added.push({path,after:value,translation:translated});
   else if(previous.get(path)!==value)changed.push({path,before:previous.get(path),after:value,translation:translated});
   else unchangedStrings++;
  }
  return {...result,mode:'release-update',previousStrings,unchangedStrings,added,changed,removed,
   reviewRequired:added.length+changed.length,
   reviewScope:'Changed source text requires manual review even if placeholders match. Translations are not automatically certified, replaced or deleted.'};
 }
 const api={compare,compareUpdate,readJSON,tokens,LIMIT};if(typeof module==='object'&&module.exports)module.exports=api;else root.TerraLocalization=api;
})(typeof globalThis==='object'?globalThis:this);
