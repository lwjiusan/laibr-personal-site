import {visitedCities,capitals,nationalCallouts} from './travel-data.mjs';
import {WIDTH,HEIGHT,polygons,mainPolygons,createProjection,clampPan,zoomAt} from './travel-geometry.mjs';

const $=id=>document.getElementById(id),svg=$('footprint-map');
const NS='http://www.w3.org/2000/svg';
function node(tag,attrs={},parent=svg){const el=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))el.setAttribute(k,v);parent.append(el);return el;}
function write(parent,attrs,content){const el=node('text',attrs,parent);el.textContent=content;return el;}
const visitedNames=new Set(visitedCities.map(c=>c[0]));
const capitalNames=new Set(Object.values(capitals));
const short=name=>name.replace(/维吾尔自治区|壮族自治区|回族自治区|特别行政区|自治区|省|市/g,'');
const controls={province:$('map-provinces'),capital:$('map-capitals'),cities:$('map-cities'),cityLabels:$('map-city-labels')};
let state={zoom:1,x:0,y:0},world,sea,project,drag=null,suppressUntil=0;
let regions=[],pins=[],selected=-1;
const context=document.createElement('canvas').getContext('2d');
const measure=(str,size,bold=false)=>{context.font=`${bold?'600':'400'} ${size}px sans-serif`;return context.measureText(str).width;};
const setStatus=str=>{$('map-tooltip').textContent=str;};
if(matchMedia('(max-width:850px)').matches)setStatus('点＋放大，按住地图拖动');
const list=$('city-list'),directory=$('travel-directory'),featured=$('travel-featured-cities');
function cityButton(city,index){
  const button=document.createElement('button');
  button.type='button';button.textContent=city[0];button.dataset.city=index;
  button.setAttribute('aria-pressed','false');
  return button;
}
$('city-count').textContent=visitedCities.length;
svg.setAttribute('aria-label',`中国旅行足迹地图，已去过 ${visitedCities.length} 座城市。可用加减按钮缩放，放大后拖动，或用方向键平移。`);
for(const name of ['北京','青岛','上海','武汉','重庆','大理','深圳','万宁']){
  const index=visitedCities.findIndex(city=>city[0]===name);
  if(index!==-1)featured.append(cityButton(visitedCities[index],index));
}
for(const group of ['华北','华东','华中与西南','华南']){
  const row=document.createElement('div');row.className='travel-city-group';
  const title=document.createElement('h4');title.textContent=group;
  const buttons=document.createElement('div');buttons.className='travel-city-buttons';
  visitedCities.forEach((city,i)=>{if(city[4]===group)buttons.append(cityButton(city,i));});
  row.append(title,buttons);list.append(row);
}
directory.addEventListener('click',e=>{const b=e.target.closest('[data-city]');if(b)selectCity(Number(b.dataset.city),true);});
function selectCity(index,center=false){
  selected=index;const city=visitedCities[index];
  if(!controls.cities.checked)controls.cities.checked=true;
  directory.querySelectorAll('[data-city]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.city)===index)));
  pins.forEach((p,i)=>{p.group.classList.toggle('is-selected',i===index);p.label.classList.toggle('is-selected',i===index);p.group.setAttribute('aria-pressed',String(i===index));});
  setStatus(`${city[0]} · ${city[3]} · 已点亮的旅行足迹`);
  if(center&&project&&state.zoom>1){const [x,y]=project(city[1],city[2]);const [px,py]=clampPan(WIDTH/2-x*state.zoom,HEIGHT/2-y*state.zoom,state.zoom);state={...state,x:px,y:py};}
  update();
}
function localPoint(e){const matrix=svg.getScreenCTM();if(!matrix)return {x:WIDTH/2,y:HEIGHT/2};const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(matrix.inverse());}
function zoom(next,point){state=zoomAt(state,next,point?.x,point?.y);update();}
function reset(){state={zoom:1,x:0,y:0};update();}
$('map-in').addEventListener('click',()=>zoom(state.zoom*1.35));
$('map-out').addEventListener('click',()=>zoom(state.zoom/1.35));
$('map-reset').addEventListener('click',reset);
Object.values(controls).forEach(el=>el.addEventListener('change',update));
svg.addEventListener('wheel',e=>{if(!world)return;e.preventDefault();zoom(state.zoom*Math.exp(-Math.max(-100,Math.min(100,e.deltaY))*.003),localPoint(e));},{passive:false});
svg.addEventListener('pointerdown',e=>{
  if(e.button!==0||state.zoom<=1)return;
  const p=localPoint(e),marker=e.target.closest('[data-city-index]');drag={id:e.pointerId,start:p,x:state.x,y:state.y,moved:false,city:marker?Number(marker.dataset.cityIndex):null};svg.setPointerCapture(e.pointerId);svg.classList.add('is-dragging');
});
svg.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const p=localPoint(e),dx=p.x-drag.start.x,dy=p.y-drag.start.y;
  if(Math.hypot(dx,dy)>5)drag.moved=true;
  const [x,y]=clampPan(drag.x+dx,drag.y+dy,state.zoom);state={...state,x,y};update();
});
function endDrag(e){
  if(!drag||drag.id!==e.pointerId)return;
  const gesture=drag;drag=null;
  if(gesture.moved)suppressUntil=performance.now()+350;
  else if(gesture.city!==null){selectCity(gesture.city);suppressUntil=performance.now()+80;}
  svg.classList.remove('is-dragging');if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);
}
svg.addEventListener('pointerup',endDrag);svg.addEventListener('pointercancel',endDrag);
svg.addEventListener('lostpointercapture',()=>{drag=null;svg.classList.remove('is-dragging');});
svg.addEventListener('click',e=>{if(performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
svg.addEventListener('keydown',e=>{
  if(['+','=','-','0','Home'].includes(e.key)){e.preventDefault();if(e.key==='0'||e.key==='Home')reset();else zoom(state.zoom*(e.key==='-'?1/1.35:1.35));}
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();const step=WIDTH*.06;const [x,y]=clampPan(state.x+(e.key==='ArrowLeft'?step:e.key==='ArrowRight'?-step:0),state.y+(e.key==='ArrowUp'?step:e.key==='ArrowDown'?-step:0),state.zoom);state={...state,x,y};update();
  }
});
function pathFor(poly,projection){return poly.map(ring=>ring.map((p,i)=>{const [x,y]=projection(...p);return `${i?'L':'M'}${x.toFixed(2)},${y.toFixed(2)}`;}).join('')+'Z').join('');}
const anchors={
  '河北':[114.6,39.2],'山西':[111.7,37.9],'内蒙古':[112.4,44.2],'甘肃':[99.7,39.7],
  '宁夏':[106.1,37.8],'陕西':[108.6,35.5],'河南':[112.3,33.4],'湖北':[110.8,31.1],
  '安徽':[116.8,30.5],'江苏':[120.1,33.1],'山东':[116,35.35],'浙江':[120.15,28.6],
  '广西':[108,24],'广东':[113.5,24.25],'吉林':[126.5,44.3],'辽宁':[123.3,41.5],
  '青海':[95.5,35.8],'云南':[101.7,24],'海南':[109.3,19.25],'台湾':[121,23.8]
};
function overlaps(a,b){return a[0]<b[2]+4&&a[2]>b[0]-4&&a[1]<b[3]+4&&a[3]>b[1]-4;}
function cityLabel(p,size){
  const caption=(controls.capital.checked&&capitalNames.has(p.city[0])?'★ ':'')+p.city[0];
  p.text.textContent=caption;p.text.setAttribute('font-size',size);return measure(caption,size,true)+12/Math.sqrt(state.zoom);
}
function update(){
  $('map-percentage').textContent=`${Math.round(state.zoom*100)}%`;
  $('map-out').disabled=state.zoom<=1;$('map-in').disabled=state.zoom>=6;
  $('map-canvas').classList.toggle('is-zoomed',state.zoom>1);
  if(!world)return;
  world.setAttribute('transform',`translate(${state.x} ${state.y}) scale(${state.zoom})`);
  sea.hidden=state.zoom>1.1;sea.style.display=state.zoom>1.1?'none':'';
  const q=Math.sqrt(state.zoom),occupied=[];
  const showCities=controls.cities.checked;
  for(const r of regions){
    const isCityProvince=['北京','天津','上海','重庆','香港','澳门'].includes(r.name);
    const hasName=controls.province.checked&&!(showCities&&visitedNames.has(r.name)&&isCityProvince);
    const hasCapital=controls.capital.checked&&!isCityProvince&&!(showCities&&visitedNames.has(r.capital));
    r.group.style.display=hasName||hasCapital?'':'none';
    r.nameText.style.display=hasName?'':'none';r.capText.style.display=hasCapital?'':'none';
    const size=21/q,capSize=14/q,width=Math.max(hasName?measure(r.name,size,true):0,hasCapital?measure(r.sub,capSize):0)+12/q;
    const h=(hasName&&hasCapital?48:29)/q;
    r.bg.setAttribute('x',-width/2);r.bg.setAttribute('y',-h/2);r.bg.setAttribute('width',width);r.bg.setAttribute('height',h);
    r.nameText.setAttribute('font-size',size);r.nameText.setAttribute('y',(hasCapital?-6:1)/q);
    r.capText.setAttribute('font-size',capSize);r.capText.setAttribute('y',(hasName?16:1)/q);
    let [x,y]=r.point;
    if(state.zoom<=1.4&&r.name==='香港')[x,y]=[1046,804];
    if(state.zoom<=1.4&&r.name==='澳门')[x,y]=[786,773];
    r.group.setAttribute('transform',`translate(${x} ${y})`);
    r.line.setAttribute('d',`M${r.point[0]} ${r.point[1]}L${x} ${y}`);r.line.style.display=(hasName||hasCapital)&&isCityProvince?'':'none';
    if(hasName||hasCapital)occupied.push([x-width/2,y-h/2,x+width/2,y+h/2]);
  }
  const left=-state.x/state.zoom,top=-state.y/state.zoom,right=left+WIDTH/state.zoom,bottom=top+HEIGHT/state.zoom;
  const showAllLabels=controls.cityLabels.checked;
  for(const [index,p] of pins.entries()){
    const showLabel=showCities&&(showAllLabels||index===selected);
    p.group.style.display=showCities?'':'none';
    p.ring.setAttribute('r',14/q);p.dot.setAttribute('r',(index===selected?10:p.isCapital?8.7:7.2)/q);
    p.label.style.display=showLabel?'':'none';p.line.style.display=showLabel?'':'none';
    if(!showLabel)continue;
    const size=19/q,width=cityLabel(p,size),h=29/q;let [lx,ly]=nationalCallouts[p.city[0]].map((v,i)=>v-(i?280:32));
    if(!showAllLabels||state.zoom>1.4){
      const [x,y]=p.point;
      if(x<left||x>right||y<top||y>bottom){p.label.style.display='none';p.line.style.display='none';continue;}
      let best=null;
      for(const distance of [12,35,62,100])for(const side of [1,-1])for(const dy of [-h/2,-h-15/q,12/q]){
        const a=x+(side===1?distance/q:-distance/q-width),b=y+dy,box=[a,b,a+width,b+h];
        const outside=Math.max(0,left-a)+Math.max(0,a+width-right)+Math.max(0,top-b)+Math.max(0,b+h-bottom);
        const score=occupied.filter(o=>overlaps(box,o)).length*1e6+outside*10000+distance*distance+dy*dy;
        if(!best||score<best.score)best={score,a,b,box};
      }
      lx=best.a;ly=best.b;occupied.push(best.box);
    }
    p.label.setAttribute('transform',`translate(${lx} ${ly})`);
    p.bg.setAttribute('width',width);p.bg.setAttribute('height',h);p.bg.setAttribute('rx',5/q);
    p.text.setAttribute('x',6/q);p.text.setAttribute('y',h/2);
    const [x,y]=p.point,tx=lx>x?lx:lx+width,ty=ly+h/2;
    p.line.setAttribute('d',`M${x} ${y}L${(x+tx)/2} ${y}L${tx} ${ty}`);
  }
}
async function draw(){
  try{
    const response=await fetch(new URL('./assets/china.json',import.meta.url));if(!response.ok)throw Error('map');
    const data=await response.json(),features=data.features.filter(f=>f.properties.name);
    project=createProjection(features);world=node('g',{'data-map-world':''});
    const outlines=node('g',{'aria-hidden':'true',filter:'url(#travel-land-edge)'},world),regionLayer=node('g',{'data-province-labels':''},world),leaders=node('g',{},world),dots=node('g',{},world),labels=node('g',{},world);
    for(const f of features){
      for(const poly of mainPolygons(f)){const p=node('path',{d:pathFor(poly,project),class:'travel-province','data-province':f.properties.name},outlines);node('title',{},p).textContent=f.properties.name;}
      const name=short(f.properties.name),capital=capitals[f.properties.name];
      const point=project(...(anchors[name]||f.properties.centroid||f.properties.center));
      const line=node('path',{class:'region-leader'},regionLayer),group=node('g',{class:'region-label','data-region-label':name},regionLayer);
      const bg=node('rect',{rx:4,fill:'#f6f8ef','fill-opacity':'.92'},group);
      const sub=(f.properties.name.endsWith('自治区')?'首府 ':'省会 ')+capital;
      const nameText=write(group,{'text-anchor':'middle','dominant-baseline':'middle',class:'region-name'},name);
      const capText=write(group,{'text-anchor':'middle','dominant-baseline':'middle',class:'region-capital'},sub);
      regions.push({name,capital,point,group,bg,nameText,capText,sub,line});
    }
    visitedCities.forEach((city,i)=>{
      const point=project(city[1],city[2]),line=node('path',{class:'visited-leader'},leaders);
      const isCapital=capitalNames.has(city[0]);
      const group=node('g',{class:isCapital?'city-pin is-capital':'city-pin','data-city-index':i,transform:`translate(${point[0]} ${point[1]})`,tabindex:0,role:'button','aria-label':`${city[0]}，${city[3]}，已去过`,'aria-pressed':'false'},dots);
      const ring=node('circle',{r:9,class:'pin-ring'},group),dot=node('circle',{r:5.2,class:'pin-dot'},group);
      const label=node('g',{class:'visited-label','data-city-index':i,'data-visited-label':city[0]},labels),bg=node('rect',{height:29,rx:5},label);
      const text=write(label,{'dominant-baseline':'middle',x:6,y:14.5},city[0]);
      const select=()=>{if(performance.now()>=suppressUntil)selectCity(i);};
      group.addEventListener('click',select);label.addEventListener('click',select);
      group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectCity(i);}});
      pins.push({city,isCapital,point,line,group,ring,dot,label,bg,text});
    });
    sea=node('g',{'data-south-china-sea':''});node('rect',{x:1292,y:671,width:104,height:184,rx:3,fill:'#fafbf6',stroke:'#b8c49f','stroke-width':1},sea);
    const seaProject=(lon,lat)=>[1298+(lon-105)*5.1,677+(25-lat)*7];
    for(const f of data.features)for(const poly of polygons(f)){
      if(Math.max(...poly[0].map(v=>v[1]))>=25||Math.min(...poly[0].map(v=>v[0]))<=105)continue;
      const points=poly[0].map(v=>seaProject(...v));
      if(points.every(([x,y])=>x>=1292&&x<=1396&&y>=671&&y<=835))node('path',{d:pathFor(poly,seaProject),fill:'none',stroke:'#9dae82','stroke-width':.8},sea);
    }
    write(sea,{x:1305,y:841,fill:'#8a967c','font-size':13},'南海诸岛');
    if(selected>=0)selectCity(selected);else update();
  }catch(error){setStatus('地图暂未加载，右侧仍可查看全部城市。请刷新页面重试。');}
}
update();draw();
