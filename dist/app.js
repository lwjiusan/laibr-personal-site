'use strict';
const projects = [
  {id:'quiz',introUrl:'works/quiz/',name:'望望测评',type:'微信小程序',icon:'quiz',short:'把恋爱、社交和日常里的小问题，做成轻松有趣的测评。',intro:'有时候，我们只是想换个有趣的角度认识自己。望望测评把恋爱、社交和生活里的好奇，做成一套套可以轻松完成的趣味测评。答完题，看看属于你的结果和解读。',features:['恋爱、社交与日常趣味主题','用题目和选择认识自己的不同面','结果解读与配套插画'],miniName:'望望测评'},
  {id:'pose',introUrl:'works/pose/',name:'咔位',fullName:'咔位旅拍姿势指南',type:'微信小程序',icon:'camera',short:'到了好看的地方，打开姿势参考，拍照的人和被拍的人都有思路。',intro:'到了景点，却不知道怎么站、手往哪里放？咔位把旅行里的拍照灵感整理成能随时翻看的姿势参考。按场景找成片，再看九宫格动作示范，让拍照现场少一点手足无措。',features:['按海边、花海、日落、山野等场景查找','成片参考与九宫格动作示范','点开图片查看动作细节'],miniName:'咔位旅拍姿势指南'},
  {id:'growth',introUrl:'works/growth/',name:'成长小家',type:'在线工具',icon:'house',url:'apps/growth/',short:'把待办清单变成养成游戏。完成任务，赚金币，慢慢布置自己的小家。',intro:'我把待办清单做成了一个养成游戏。把要做的事情排进一周，做完后打勾、获得金币，再用金币添家具、布置小家。让学习、工作和生活里的小目标，变成看得见的成长。',features:['今日待办、每周计划与专注计时','任务打卡、金币和小家布置','拖动任务改期、调整休息日与英语周目标','浏览器存档，支持导入与导出备份'],note:'在线体验的进度保存在当前浏览器中；桌面版存档可通过设置中的备份功能迁移。'},
  {id:'beads',introUrl:'works/beads/',name:'拼豆工具',type:'在线工具',icon:'beads',url:'apps/beads/',short:'把喜欢的照片变成拼豆图纸，选好颜色，算清用量，再动手做出来。',intro:'喜欢的照片，也可以变成亲手拼出来的小作品。上传图片，选一个合适的拼豆尺寸，生成带网格和色号的图纸。想调整细节，就直接点选改色；准备开工前，再看看每种颜色需要多少颗。',features:['上传照片，生成像素拼豆图纸','MARD 221 色匹配与颜色用量统计','网格、色号显示和点击改色','导出 PNG、PDF、购买清单与项目文件'],note:'图片处理在当前浏览器中完成。色卡显示为屏幕近似颜色，实物会因光线与批次产生差异。'},
  {name:'准点无畏契约灵敏度测试',type:'在线工具',icon:'crosshair',directUrl:'https://wa.laiborui.top/',short:'无畏契约二十分钟找到最适合自己的灵敏度！！'}
];
const socials={douyin:{name:'抖音',handle:'lww0418',label:'抖音号'},xiaohongshu:{name:'小红书',handle:'1110614691',label:'小红书号'}};
const $=s=>document.querySelector(s);
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let toastTimer;
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2400);}
async function copy(text){try{await navigator.clipboard.writeText(text);toast('已复制：'+text);}catch{const field=document.createElement('textarea');field.value=text;field.style.position='fixed';field.style.left='-9999px';document.body.append(field);field.select();const ok=document.execCommand('copy');field.remove();toast(ok?'已复制：'+text:'请手动复制：'+text);}}
$('#project-grid').innerHTML=projects.map(p=>{
  const art=`<svg aria-hidden="true"><use href="#${p.icon}"/></svg>`;
  const details=`<span class="project-category">${p.type}</span><h3>${p.name}</h3><p>${p.short}</p>`;
  if(p.directUrl){
    return `<a class="project" href="${p.directUrl}"><span class="project-art">${art}</span>${details}<span class="project-actions"><span class="project-visit">在线体验</span></span></a>`;
  }
  return `<article class="project">${p.introUrl?`<a class="project-art" href="${p.introUrl}" aria-label="查看${escapeHTML(p.fullName||p.name)}介绍">${art}</a>`:`<button class="project-art" data-project="${p.id}" aria-label="查看${escapeHTML(p.fullName||p.name)}介绍">${art}</button>`}${details}<div class="project-actions">${p.introUrl?`<a href="${p.introUrl}">看看介绍 ↗</a>`:`<button data-project="${p.id}">看看介绍 ↗</button>`}${p.url?(p.introUrl?'':`<a href="${p.url}" target="_blank" rel="noopener">在线体验 ↗</a>`):`<button data-entry="${p.id}">微信入口 ↗</button>`}</div></article>`;
}).join('');
const dialog=$('#project-dialog');
let focusBeforeDialog=null;
function showDialog(content){focusBeforeDialog=document.activeElement;$('#dialog-body').innerHTML=content;if(!dialog.open)dialog.showModal();dialog.scrollTop=0;}
function closeDialog(){dialog.close();focusBeforeDialog?.focus();}
function projectDialog(id,entry=false){const p=projects.find(p=>p.id===id);if(!p)return;if(p.introUrl){location.href=p.introUrl+(entry?'#try':'');return;}showDialog(`<span class="eyebrow">${p.type} / MADE WITH AI</span><h2>${escapeHTML(p.fullName||p.name)}</h2><p>${p.intro}</p><ul>${p.features.map(f=>`<li>${f}</li>`).join('')}</ul>${p.url?`<a class="button primary" href="${p.url}" target="_blank" rel="noopener">打开在线体验 ↗</a><p class="modal-note">${p.note}</p>`:`<div class="search-slip"><small>在微信「搜一搜」中搜索</small><strong>${escapeHTML(p.miniName)}</strong><button class="button primary" data-copy="${escapeHTML(p.miniName)}">复制小程序名称</button><small>打开微信 → 搜索完整名称 → 选择对应小程序。</small></div>`}`);}
document.addEventListener('click',e=>{const project=e.target.closest('[data-project]'),entry=e.target.closest('[data-entry]'),social=e.target.closest('[data-social]'),copyButton=e.target.closest('[data-copy]');if(project)projectDialog(project.dataset.project);if(entry)projectDialog(entry.dataset.entry,true);if(copyButton)copy(copyButton.dataset.copy);if(e.target.closest('[data-close]'))closeDialog();if(social){const p=socials[social.dataset.social];showDialog(`<span class="eyebrow">FIND ME ON ${p.name==='抖音'?'DOUYIN':'XIAOHONGSHU'}</span><h2>${p.name}上的 laibr</h2><p>记录我学习 AI、把点子做成小玩意的过程。打开${p.name}，搜索下面的账号就能找到我。</p><div class="search-slip"><small>${p.label}</small><strong>${p.handle}</strong><button class="button primary" data-copy="${p.handle}">复制${p.label}</button></div>`);}});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog();}});
$('#copy-email').addEventListener('click',()=>copy('clxsltcd@163.com'));
// The studio objects and the top navigation share the same hash-based views.
const viewIds=['home','works','now','travel','music','about','contact'];
function showView(){
  const requested=location.hash.slice(1),id=viewIds.includes(requested)?requested:'home';
  if(id!=='music')window.dispatchEvent(new Event('site:pause-music'));
  viewIds.forEach(name=>{document.getElementById(name).hidden=name!==id;});
  document.querySelectorAll('nav a').forEach(link=>{const active=link.hash==='#'+id;link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
  document.body.dataset.view=id;
  document.title=id==='home'?'laibr 的手绘小天地':({works:'AI 作品',now:'我在做什么',travel:'旅行足迹',music:'听听说唱',about:'关于我',contact:'找到我'}[id]+' · laibr 的小天地');
  window.scrollTo({top:0,behavior:'instant'});
  if(id!=='home')document.getElementById(id).focus({preventScroll:true});
}
window.addEventListener('hashchange',showView);
showView();
