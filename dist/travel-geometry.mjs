export const WIDTH=1432, HEIGHT=900;
const rad=Math.PI/180;
const n=(Math.sin(25*rad)+Math.sin(47*rad))/2;
const c=Math.cos(25*rad)**2+2*n*Math.sin(25*rad);
const rho0=Math.sqrt(c)/n;
export function albers(lon,lat){
  const rho=Math.sqrt(c-2*n*Math.sin(lat*rad))/n,theta=n*(lon-105)*rad;
  return [rho*Math.sin(theta),-(rho0-rho*Math.cos(theta))];
}
export function polygons(feature){return feature.geometry.type==='MultiPolygon'?feature.geometry.coordinates:[feature.geometry.coordinates];}
export function mainPolygons(feature){return polygons(feature).filter(p=>Math.max(...p[0].map(v=>v[1]))>=18);}
export function createProjection(features){
  const points=features.flatMap(f=>mainPolygons(f).flatMap(p=>p[0].map(v=>albers(...v))));
  const xs=points.map(v=>v[0]),ys=points.map(v=>v[1]);
  const minX=Math.min(...xs),minY=Math.min(...ys),rangeX=Math.max(...xs)-minX,rangeY=Math.max(...ys)-minY;
  const k=Math.min(1344/rangeX,816/rangeY),ox=30+(1344-rangeX*k)/2,oy=20+(816-rangeY*k)/2;
  return (lon,lat)=>{const [x,y]=albers(lon,lat);return [ox+(x-minX)*k,oy+(y-minY)*k];};
}
export function clampPan(x,y,zoom){return [Math.min(0,Math.max(WIDTH*(1-zoom),x)),Math.min(0,Math.max(HEIGHT*(1-zoom),y))];}
export function zoomAt(state,next,x=WIDTH/2,y=HEIGHT/2){
  const zoom=Math.min(6,Math.max(1,next));
  const px=x-(x-state.x)*zoom/state.zoom,py=y-(y-state.y)*zoom/state.zoom;
  const [nx,ny]=clampPan(px,py,zoom);
  return {zoom,x:nx,y:ny};
}
