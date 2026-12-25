/* Original, offline planning utility. Inputs are ordered, truly distinct grid components. */
(function(root){
  'use strict';
  const LIMIT=64, MAX_SIZE=100000;
  function validate(sizes){
    if(!Array.isArray(sizes)||sizes.length<1||sizes.length>LIMIT||sizes.some(v=>!Number.isSafeInteger(v)||v<1||v>MAX_SIZE)) throw new RangeError('1–64 positive integer component sizes, each ≤100000');
    return sizes.slice();
  }
  function parse(input){
    if(typeof input!=='string'||input.length>1024||!/^\s*\d+(?:(?:\s*,\s*|\s+)\d+)*\s*$/.test(input))throw new RangeError('Enter integer sizes separated by commas or spaces.');
    return validate(input.trim().split(/[,\s]+/).map(Number));
  }
  function materials(mult){
    if(!Number.isSafeInteger(mult)||mult<0||mult>LIMIT*LIMIT*MAX_SIZE)throw new RangeError('Invalid multiplier');
    return {pipe:2*mult,hose:mult,welder:20*mult,toolset:30*mult,oxyTorch:4*mult};
  }
  function optimize(input){
    const a=validate(input),n=a.length,p=[0];for(const v of a)p.push(p[p.length-1]+v);
    const costs=Array.from({length:n},()=>Array(n).fill(0)), splits=Array.from({length:n},()=>Array(n).fill(-1));
    for(let width=2;width<=n;width++)for(let i=0;i+width<=n;i++){
      const j=i+width-1,s=p[j+1]-p[i];let best=Infinity;
      for(let k=i;k<j;k++){const v=costs[i][k]+costs[k+1][j]+s;if(v<best){best=v;splits[i][j]=k;}}
      costs[i][j]=best;
    }
    let steps=[];function visit(i,j){if(i===j)return;const k=splits[i][j];visit(i,k);visit(k+1,j);steps.push({left:[i+1,k+1],right:[k+2,j+1],leftSize:p[k+1]-p[i],rightSize:p[j+1]-p[k+1],mult:p[j+1]-p[i]});}
    visit(0,n-1);let sequential=0;for(let i=2;i<=n;i++)sequential+=p[i];let best=costs[0][n-1];
    return {best,sequential,saved:sequential-best,steps,materials:materials(best),sequentialMaterials:materials(sequential)};
  }
  const api=Object.freeze({parse,validate,materials,optimize});if(typeof module==='object'&&module.exports)module.exports=api;else root.FluidGridPlanner=api;
})(typeof globalThis==='undefined'?this:globalThis);
