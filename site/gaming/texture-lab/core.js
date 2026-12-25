(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.TextureLab=api})(typeof globalThis==="object"?globalThis:this,function(){
"use strict";
const W=8,H=8;
const pal={".":[28,44,58,0],a:[35,59,80,255],b:[81,126,150,255],c:[162,197,196,255],d:[245,224,142,255],e:[234,127,82,255],f:[92,84,131,160],g:[103,176,126,255]};
const pattern=["..aabb..",".abccc..","abccddba","acddedba","acdeegba","abeggfba",".abbffa.","..aaa..."];
function source(){return {w:W,h:H,p:pattern.flatMap(row=>[...row].flatMap(k=>pal[k]))}}
function integer(x,min,max){if(!Number.isInteger(x)||x<min||x>max)throw Error("Invalid integer");return x}
function rgb(hex){if(typeof hex!=="string"||!/^#[0-9a-f]{6}$/i.test(hex))throw Error("Use #RRGGBB");return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}
function opString(op){switch(op.name){
 case "multiply":case "screen":rgb(op.value);return "["+op.name+":"+op.value.toUpperCase();
 case "opacity":return "[opacity:"+integer(op.value,0,255);
 case "invert":if(!["rgb","r","g","b","a"].includes(op.value))throw Error("Unknown channel");return "[invert:"+op.value;
 case "noalpha":return "[noalpha";
 case "makealpha":return "[makealpha:"+rgb(op.value).join(",");
 case "transform":if(!["R90","R180","R270","FX","FY"].includes(op.value))throw Error("Invalid transform");return "[transform"+op.value;
 default:throw Error("Unsupported operation");
}}
function expression(filename,ops){if(typeof filename!=="string"||!(/^[a-zA-Z0-9_.-]+\.png$/i).test(filename)||filename.length>100||filename.startsWith("."))throw Error("Use a simple PNG filename");if(!Array.isArray(ops)||ops.length>8)throw Error("Maximum eight steps");return [filename,...ops.map(opString)].join("^")}
function rotate(img,how){let {w,h,p}=img;let outW=(how==="R90"||how==="R270")?h:w,outH=(how==="R90"||how==="R270")?w:h;let out=new Array(p.length);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let nx=x,ny=y;switch(how){case"R90":nx=y;ny=w-1-x;break;case"R180":nx=w-1-x;ny=h-1-y;break;case"R270":nx=h-1-y;ny=x;break;case"FX":nx=w-1-x;break;case"FY":ny=h-1-y;break;}for(let c=0;c<4;c++)out[(ny*outW+nx)*4+c]=p[(y*w+x)*4+c]}return {w:outW,h:outH,p:out}}
function apply(img,op){opString(op);if(op.name==="transform")return rotate(img,op.value);let out={w:img.w,h:img.h,p:img.p.slice()},p=out.p;let color=["multiply","screen","makealpha"].includes(op.name)?rgb(op.value):null;for(let i=0;i<p.length;i+=4){switch(op.name){case "multiply":for(let c=0;c<3;c++)p[i+c]=Math.round(p[i+c]*color[c]/255);break;case"screen":for(let c=0;c<3;c++)p[i+c]=255-Math.round((255-p[i+c])*(255-color[c])/255);break;case"opacity":p[i+3]=Math.round(p[i+3]*op.value/255);break;case"noalpha":p[i+3]=255;break;case"invert":for(let c=0;c<4;c++)if(op.value.includes("rgba"[c]))p[i+c]=255-p[i+c];break;case"makealpha":if(color.every((v,c)=>p[i+c]===v))p[i+3]=0;break;}}return out}
function stages(ops){if(!Array.isArray(ops)||ops.length>8)throw Error("Maximum eight steps");const result=[source()];for(const op of ops)result.push(apply(result[result.length-1],op));return result}
return {source,apply,stages,expression,opString};
});
