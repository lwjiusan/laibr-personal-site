import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {visitedCities,capitals,nationalCallouts} from '../dist/travel-data.mjs';
import {WIDTH,HEIGHT,createProjection,clampPan,zoomAt,polygons} from '../dist/travel-geometry.mjs';
const data=JSON.parse(await readFile(new URL('../dist/assets/china.json',import.meta.url),'utf8'));
const named=data.features.filter(f=>f.properties.name);
function insideRing([x,y],ring){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [xi,yi]=ring[i],[xj,yj]=ring[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;}return inside;}
function inside(name,point){return polygons(named.find(f=>f.properties.name===name)).some(p=>insideRing(point,p[0])&&!p.slice(1).some(h=>insideRing(point,h)));}
test('the corrected inventory contains Bengbu, excludes Sanya, and has 23 unique labels',()=>{
  const names=visitedCities.map(c=>c[0]);assert.equal(names.length,23);assert.equal(new Set(names).size,23);assert.ok(names.includes('蚌埠'));assert.ok(!names.includes('三亚'));
  assert.deepEqual(Object.keys(nationalCallouts).sort(),[...names].sort());
});
test('Henan, Hubei and Bengbu coordinates fall in their actual province polygons',()=>{
  for(const [province,name]of [['河南省','郑州'],['湖北省','武汉'],['湖北省','孝感'],['安徽省','蚌埠']]){
    const city=visitedCities.find(c=>c[0]===name);assert.ok(inside(province,city.slice(1,3)),`${name} in ${province}`);
  }
  assert.ok(inside('河南省',[114.091,32.147]),'Xinyang stays on the Henan side');
  assert.ok(!inside('湖北省',[114.091,32.147]));
});
test('all 34 region names have capital data and city projections are finite',()=>{
  assert.equal(named.length,34);const project=createProjection(named);
  for(const f of named)assert.ok(capitals[f.properties.name],f.properties.name);
  for(const [,lon,lat] of visitedCities){const [x,y]=project(lon,lat);assert.ok(Number.isFinite(x)&&Number.isFinite(y));assert.ok(x>=0&&x<=WIDTH&&y>=0&&y<=HEIGHT);}
});
test('zoom keeps the pointer anchored and pan limits allow returning to the whole map',()=>{
  const before={zoom:1,x:0,y:0},after=zoomAt(before,2,300,250);
  assert.equal(after.x+300*after.zoom,300);assert.equal(after.y+250*after.zoom,250);
  assert.deepEqual(clampPan(-99999,99999,2),[-WIDTH,0]);
  assert.deepEqual(zoomAt(after,1,300,250),before);
  assert.equal(zoomAt(before,99).zoom,6);assert.equal(zoomAt(before,.1).zoom,1);
});
