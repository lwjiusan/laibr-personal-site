const test=require('node:test');
const assert=require('node:assert/strict');
const core=require('../dist/apps/beads/pixel-core.js');
const palette=[{id:'W',hex:'#ffffff'},{id:'K',hex:'#000000'},{id:'O',hex:'#fa8c4f'}];
test('Lab white, black and red use consistent XYZ units',()=>{
 assert.ok(Math.abs(core.rgbToLab(255,255,255)[0]-100)<.01);
 assert.ok(Math.abs(core.rgbToLab(0,0,0)[0])<.01);
 const red=core.rgbToLab(255,0,0);assert.ok(Math.abs(red[0]-53.23)<.1&&Math.abs(red[1]-80.1)<.2&&Math.abs(red[2]-67.2)<.2);
});
test('drawing mode retains a visible outline while photo mode averages it',()=>{
 const data=new Uint8ClampedArray(8*8*4).fill(255);
 for(let x=0;x<16;x++)data[x*4]=data[x*4+1]=data[x*4+2]=0;
 const original=Buffer.from(data);
 assert.equal(core.quantize(data,8,8,1,1,palette,{mode:'photo'})[0][0],'W');
 assert.equal(core.quantize(data,8,8,1,1,palette,{mode:'lineart'})[0][0],'K');
 assert.ok(original.equals(Buffer.from(data)));
});
test('a single noisy dark pixel does not turn a white drawing cell black',()=>{
 const data=new Uint8ClampedArray(8*8*4).fill(255);data[0]=data[1]=data[2]=0;
 assert.equal(core.quantize(data,8,8,1,1,palette,{mode:'lineart'})[0][0],'W');
});
test('transparent cells and exact palette colours retain their identities',()=>{
 assert.deepEqual(core.quantize(new Uint8ClampedArray(4),1,1,1,1,palette),[[null]]);
 assert.deepEqual(core.quantize(new Uint8ClampedArray([250,140,79,255]),1,1,1,1,palette),[['O']]);
});
test('output dimensions also work when a small source is enlarged',()=>{
 const grid=core.quantize(new Uint8ClampedArray([0,0,0,255]),1,1,3,2,palette);
 assert.deepEqual(grid,[['K','K','K'],['K','K','K']]);
 assert.throws(()=>core.quantize([],0,1,1,1,palette));
 assert.throws(()=>core.quantize(new Uint8ClampedArray(4),1,1,1,1,[]));
});
test('close whites merge while black and orange remain distinct',()=>{
 const colors=[{id:'W1',hex:'#ffffff'},{id:'W2',hex:'#f8f7f4'},{id:'K',hex:'#000000'},{id:'O',hex:'#fa8c4f'}];
 const grid=[['W1','W1','W2','K','O',null]],original=JSON.stringify(grid);
 const out=core.simplifyPalette(grid,colors,{maxColors:0,mergeDistance:5});
 assert.equal(out.beforeCount,4);assert.equal(out.afterCount,3);
 assert.equal(out.grid[0][0],out.grid[0][2]);assert.equal(out.grid[0][3],'K');assert.equal(out.grid[0][4],'O');assert.equal(out.grid[0][5],null);
 assert.equal(JSON.stringify(grid),original);assert.ok(out.grid[0].every(id=>id===null||colors.some(c=>c.id===id)));
});
test('colour cap preserves shape, bead count and real palette identities',()=>{
 const colors=Array.from({length:40},(_,i)=>({id:'C'+i,hex:'#'+[i*6,255-i*5,80+i*3].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')}));
 const grid=[colors.map(c=>c.id),[null,...colors.map(c=>c.id),null]];
 const out=core.simplifyPalette(grid,colors,{maxColors:8,mergeDistance:0});
 const used=new Set(out.grid.flat().filter(x=>x!==null));assert.ok(used.size<=8);assert.equal(out.afterCount,used.size);
 assert.deepEqual(out.grid.map(r=>r.length),grid.map(r=>r.length));assert.equal(out.grid.flat().filter(x=>x!==null).length,80);
 assert.equal(out.grid[1][0],null);assert.equal(out.grid[1].at(-1),null);for(const id of used)assert.ok(colors.some(c=>c.id===id));
 assert.deepEqual(core.simplifyPalette(grid,colors,{maxColors:8,mergeDistance:0}),out);
});
test('disabled reduction retains every colour and invalid colour IDs fail clearly',()=>{
 const grid=[['W','K','O',null]];
 assert.deepEqual(core.simplifyPalette(grid,palette,{maxColors:0,mergeDistance:0}).grid,grid);
 assert.throws(()=>core.simplifyPalette([['missing']],palette),/色号/);
 assert.deepEqual(core.simplifyPalette([],palette).grid,[]);
});
