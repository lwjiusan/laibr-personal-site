'use strict';
const $ = selector => document.querySelector(selector);

const onlineTools = [
  {
    name: '准点',
    description: '找到适合你的无畏契约灵敏度。',
    href: 'https://wa.laiborui.top/',
    art: `<div class="work-aim" aria-hidden="true">
      <svg class="work-crosshair" viewBox="0 0 110 110"><path d="M55 7v28m0 40v28M7 55h29m38 0h29"/><circle cx="55" cy="55" r="6"/></svg>
      <svg class="aim-curve" viewBox="0 0 164 87"><path d="M10 74C59 69 126 64 153 9"/><circle cx="10" cy="74" r="4.6"/><circle cx="51" cy="69" r="4.6"/><circle cx="87" cy="61" r="4.6"/><circle cx="120" cy="43" r="4.6"/><circle cx="153" cy="9" r="4.6"/></svg>
    </div>`,
  },
  {
    name: '拼豆工具',
    description: '把照片变成可导出的拼豆图纸。',
    href: 'apps/beads/',
    intro: 'works/beads/',
    image: 'assets/studio/works-beads.webp',
  },
  {
    name: '成长小家',
    description: '把待办清单变成养成游戏。',
    href: 'apps/growth/',
    intro: 'works/growth/',
    image: 'assets/studio/works-growth.webp',
  },
];

const miniPrograms = [
  { name:'望望测评', description:'恋爱、社交和日常趣味测评。', href:'works/quiz/', image:'assets/studio/works-quiz.webp' },
  { name:'咔位', description:'按旅行场景找拍照姿势。', href:'works/pose/', image:'assets/studio/works-pose.webp' },
];

const workRays = '<svg class="work-rays" aria-hidden="true"><use href="#sketch-rays"/></svg>';

$('#project-grid').innerHTML = onlineTools.map(tool => `
  <article class="work-card">
    <a class="work-art" href="${tool.intro || tool.href}" aria-label="${tool.intro ? `了解${tool.name}详情` : `体验${tool.name}`}">${tool.art ?? `<img src="${tool.image}" loading="lazy" decoding="async" alt="">`}</a>
    <div class="work-copy">
      <h3>${workRays}${tool.name}</h3><p>${tool.description}</p>
    </div>
    <a class="home-button" href="${tool.href}" aria-label="立即体验${tool.name}">立即体验</a>
  </article>
`).join('');

$('#mini-programs').innerHTML = miniPrograms.map(app => `
  <a class="work-mini-card" href="${app.href}">
    <img src="${app.image}" loading="lazy" decoding="async" alt="">
    <div class="work-mini-copy"><h3>${workRays}${app.name}</h3><p>${app.description}</p></div>
    <span class="work-mini-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></span>
  </a>
`).join('');

let toastTimer;
function toast(text) {
  const notice = $('#toast');
  notice.textContent = text;
  notice.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => notice.classList.remove('show'), 2400);
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('已复制：' + text);
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.style.position = 'fixed';
    field.style.left = '-9999px';
    document.body.append(field);
    field.select();
    const ok = document.execCommand('copy');
    field.remove();
    toast(ok ? '已复制：' + text : '请手动复制：' + text);
  }
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-copy]');
  if (button) copy(button.dataset.copy);
});
// Homepage anchors scroll within the long page. Full pages keep their original hash links.
const homeSections=['home','featured','stories'];
const pageTitles=new Map([
  ['works','工具与作品'], ['resources','Skill 与资源'], ['skill-preview','短视频分镜 Skill'],
  ['videos','我的视频'], ['travel','旅行足迹'], ['music','听听说唱'], ['about','关于我'], ['contact','商务合作'],
]);
function showView(event){
  const hash=location.hash.slice(1);
  const requested=hash==='now'?'videos':hash;
  const view=pageTitles.has(requested)?requested:'home';
  const previous=document.body.dataset.view;
  if(previous==='music'&&view!=='music')window.dispatchEvent(new Event('site:pause-music'));

  for(const id of homeSections) document.getElementById(id).hidden=view!=='home';
  for(const id of pageTitles.keys()) document.getElementById(id).hidden=id!==view;
  document.body.dataset.view=view;
  document.title=view==='home'?'laibr 的手绘小天地':`${pageTitles.get(view)} · laibr 的小天地`;

  const activeHash={featured:'#works','skill-preview':'#resources'}[requested]??location.hash;
  for(const link of document.querySelectorAll('nav a, .header-contact')){
    const active=link.hash===activeHash;
    link.classList.toggle('active',active);
    if(active) link.setAttribute('aria-current',view==='home'?'location':'page');
    else link.removeAttribute('aria-current');
  }

  if(view!=='home'){
    window.scrollTo({top:0,behavior:'instant'});
    document.getElementById(view).focus({preventScroll:true});
  }else if(homeSections.includes(requested)||requested==='room'){
    const section=requested==='room'?$('.room-computer'):document.getElementById(requested);
    const smooth=event&&previous==='home'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.scrollIntoView({behavior:smooth?'smooth':'instant',block:requested==='room'?'center':'start'});
    if(requested==='room'||section.hasAttribute('tabindex')) section.focus({preventScroll:true});
  }else if(previous&&previous!=='home'&&requested!=='main'){
    window.scrollTo({top:0,behavior:'instant'});
  }
}
window.addEventListener('hashchange',showView);
showView();
