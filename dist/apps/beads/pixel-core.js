(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BeadsPixelCore=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
function rgbToLab(r,g,b){
 const linear=v=>{v/=255;return v>.04045?Math.pow((v+.055)/1.055,2.4):v/12.92;};
 r=linear(r);g=linear(g);b=linear(b);
 // RGB and the XYZ matrix are on the 0..1 scale; D65 must use the same scale.
 const x=(r*.4124+g*.3576+b*.1804)/.95047;
 const y=r*.2126+g*.7152+b*.0722;
 const z=(r*.0193+g*.1192+b*.9505)/1.08883;
 const f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
 return [116*f(y)-16,500*(f(x)-f(y)),200*(f(y)-f(z))];
}
function hexToRgb(hex){const m=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);return m?[parseInt(m[1],16),parseInt(m[2],16),parseInt(m[3],16)]:[0,0,0];}
function quantize(data,sourceWidth,sourceHeight,width,height,palette,options={}){
 if(![sourceWidth,sourceHeight,width,height].every(n=>Number.isInteger(n)&&n>0)||data.length!==sourceWidth*sourceHeight*4||!palette.length)throw new Error('图片、尺寸或色卡无效');
 const prepared=palette.map(c=>({id:c.id,lab:rgbToLab(...hexToRgb(c.hex))}));
 const cache=new Map();
 function nearest(r,g,b){r=Math.round(r);g=Math.round(g);b=Math.round(b);const key=(r<<16)|(g<<8)|b;if(cache.has(key))return cache.get(key);const lab=rgbToLab(r,g,b);let best=prepared[0].id,distance=Infinity;for(const c of prepared){const d=(lab[0]-c.lab[0])**2+(lab[1]-c.lab[1])**2+(lab[2]-c.lab[2])**2;if(d<distance){distance=d;best=c.id;}}cache.set(key,best);return best;}
 const result=[];
 for(let y=0;y<height;y++){
  const row=[];const sy=Math.min(sourceHeight-1,Math.floor(y*sourceHeight/height));const ey=Math.min(sourceHeight,Math.max(sy+1,Math.floor((y+1)*sourceHeight/height)));
  for(let x=0;x<width;x++){
   const sx=Math.min(sourceWidth-1,Math.floor(x*sourceWidth/width));const ex=Math.min(sourceWidth,Math.max(sx+1,Math.floor((x+1)*sourceWidth/width)));
   let count=0,r=0,g=0,b=0,ink=0,ir=0,ig=0,ib=0;
   for(let yy=sy;yy<ey;yy++)for(let xx=sx;xx<ex;xx++){
    const i=(yy*sourceWidth+xx)*4;if(data[i+3]<128)continue;
    const cr=data[i],cg=data[i+1],cb=data[i+2];count++;r+=cr;g+=cg;b+=cb;
    if(options.mode==='lineart'&&Math.max(cr,cg,cb)<115&&Math.max(cr,cg,cb)-Math.min(cr,cg,cb)<45){ink++;ir+=cr;ig+=cg;ib+=cb;}
   }
   if(!count){row.push(null);continue;}
   // Preserve visible neutral outlines in drawings; photos keep their averaged colours.
   if(ink>=Math.max(1,Math.ceil(count*.18))){r=ir/ink;g=ig/ink;b=ib/ink;}else{r/=count;g/=count;b/=count;}
   row.push(nearest(r,g,b));
  }
  result.push(row);
 }
 return result;
}
function simplifyPalette(grid,palette,options={}){
 if(!Array.isArray(grid)||grid.some(row=>!Array.isArray(row)))throw new Error('图纸格式无效');
 const counts=new Map();for(const row of grid)for(const id of row)if(id!=null)counts.set(id,(counts.get(id)||0)+1);
 const library=new Map(palette.map(c=>[c.id,c]));
 const clusters=Array.from(counts,([id,weight])=>{const color=library.get(id);if(!color)throw new Error('图纸存在当前色卡中找不到的色号');const lab=rgbToLab(...hexToRgb(color.hex));return {members:[{id,weight,lab}],weight,lab,id};});
 const beforeCount=clusters.length;
 const maxColors=Number.isInteger(options.maxColors)&&options.maxColors>0?options.maxColors:0;
 const mergeDistance=Number.isFinite(options.mergeDistance)?Math.max(0,options.mergeDistance):9;
 const distance=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
 function join(i,j){
  const a=clusters[i],b=clusters[j],weight=a.weight+b.weight;
  const lab=a.lab.map((v,k)=>(v*a.weight+b.lab[k]*b.weight)/weight);
  const members=a.members.concat(b.members);let best=members[0],cost=Infinity;
  for(const member of members){const d=distance(member.lab,lab);if(d<cost||(d===cost&&member.weight>best.weight)){best=member;cost=d;}}
  clusters[i]={members,weight,lab,id:best.id};clusters.splice(j,1);
 }
 // First coalesce visually close colours, weighted by their area in this pattern.
 while(mergeDistance>0&&clusters.length>1){
  let pair=null,best=mergeDistance**2;
  for(let i=0;i<clusters.length;i++)for(let j=i+1;j<clusters.length;j++){
   const d=distance(clusters[i].lab,clusters[j].lab);if(d<=best){best=d;pair=[i,j];}
  }
  if(!pair)break;join(...pair);
 }
 // Then meet the requested cap with the smallest weighted increase in colour error.
 while(maxColors&&clusters.length>maxColors){
  let pair=null,best=Infinity;
  for(let i=0;i<clusters.length;i++)for(let j=i+1;j<clusters.length;j++){
   const a=clusters[i],b=clusters[j],score=distance(a.lab,b.lab)*a.weight*b.weight/(a.weight+b.weight);
   if(score<best){best=score;pair=[i,j];}
  }
  join(...pair);
 }
 const mapping=new Map();for(const cluster of clusters)for(const member of cluster.members)mapping.set(member.id,cluster.id);
 const pixels=grid.map(row=>row.map(id=>id==null?null:mapping.get(id)));
 return {grid:pixels,beforeCount,afterCount:clusters.length,mapping:Object.fromEntries(mapping)};
}
return {rgbToLab,hexToRgb,quantize,simplifyPalette};
});
