import * as Core from './core.mjs';
const { clock, monday, addDays, datesFor, tasksFor, requiredFor, weeklyProgress, daySummary, CATEGORIES, FURNITURE, DATES } = Core;
const KEY = 'laibr-growth-web-v1';
const desktopStorage = {
  getItem() { const r=window.growthDesktop.readState(); if(!r.ok) throw new Error(r.error); return r.value; },
  setItem(_key,value) { const r=window.growthDesktop.writeState(value); if(!r.ok) throw new Error(r.error); }
};
const app = document.getElementById('app');
const dialog = document.getElementById('dialog');
const paths = {
  home:'<path d="M3 11 12 3l9 8M5 10v11h14V10M9 21v-8h6v8"/>',
  calendar:'<path d="M4 5h16v16H4zM4 10h16M8 3v5M16 3v5M8 14h2M14 14h2M8 18h2"/>',
  book:'<path d="M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Zm0 0v15M5 8h4M15 8h4M5 11h4M15 11h4"/>',
  coin:'<path d="M7 2h10l5 5v10l-5 5H7l-5-5V7zM8 6h8l2 3v6l-2 3H8l-2-3V9z"/>',
  settings:'<path d="M9 3h6l1 4 4 1v8l-4 1-1 4H9l-1-4-4-1V8l4-1z"/><path d="M9 9h6v6H9z"/>',
  clipboard:'<path d="M8 4H4v18h16V4h-4M8 2h8v5H8zM8 11h8M8 15h5M8 18h3"/>',
  megaphone:'<path d="m4 9 15-5v16L4 15zM4 9H2v6h2M7 16v6h4l-2-5M22 8v8"/>',
  laptop:'<path d="M5 3h14v13H5zM3 19h18l1 3H2zM8 19h8"/>',
  dumbbell:'<path d="M1 8h3v8H1zM4 5h4v14H4zM8 10h8v4H8zM16 5h4v14h-4zM20 8h3v8h-3z"/>',
  pencil:'<path d="m4 16 12-12 4 4L8 20l-5 1zM13 7l4 4M4 16l4 4"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  clock:'<path d="M5 3h14l3 3v12l-3 3H5l-3-3V6zM12 6v7h5"/>',
  star:'<path d="m12 2 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',
  arrow:'<path d="m9 5 7 7-7 7"/>',
  left:'<path d="m15 5-7 7 7 7"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',
  sprout:'<path d="M12 22V12M12 12C3 13 2 7 3 3c7-1 10 2 9 9ZM12 14c0-8 5-10 10-8 0 6-3 9-10 8Z"/>',
  sofa:'<path d="M3 12V7h18v5M5 12h14v6H5zM1 11h4v10H1zM19 11h4v10h-4zM5 18h14M5 21h2M17 21h2"/>',
  chat:'<path d="M3 3h18v14H10l-5 5v-5H3zM7 8h10M7 12h6"/>',
  lock:'<path d="M7 10V6l3-4h4l3 4v4M4 10h16v12H4zM12 14v4"/>',
  target:'<path d="M6 2h12l4 4v12l-4 4H6l-4-4V6zM8 7h9v10H7V8M12 12l9-9M17 2h5v5"/>',
  cup:'<path d="M3 5h13v12l-3 3H6l-3-3zM16 7h5v8h-5M2 23h17M7 1v2M12 1v2"/>',
  heart:'<path d="M12 21 2 11V6l3-3h4l3 4 3-4h4l3 3v5z"/>',
  briefcase:'<path d="M8 6V2h8v4M2 6h20v15H2zM2 12h20M10 10h4v5h-4z"/>',
  download:'<path d="M12 2v13m-5-5 5 5 5-5M3 16v6h18v-6"/>',
  upload:'<path d="M12 16V3m-5 5 5-5 5 5M3 16v6h18v-6"/>',
  pause:'<path d="M6 3h4v18H6zM14 3h4v18h-4z"/>',
  save:'<path d="M3 2h15l4 4v16H3zM7 2v7h10V2M7 15h11v7H7z"/>',
  trash:'<path d="M3 5h18M8 5V2h8v3M5 5v17h14V5M9 9v9M15 9v9"/>',
  move:'<path d="M12 2v20M2 12h20m-10-10-3 3m3-3 3 3m-3 17-3-3m3 3 3-3M2 12l3-3m-3 3 3 3m17-3-3-3m3 3-3 3"/>',
  rotate:'<path d="M20 10a8 8 0 1 0-2 9M20 3v7h-7"/>',
  box:'<path d="M3 7h18v15H3zM2 2h20v5H2zM9 11h6"/>',
  sun:'<path d="M9 7h6l3 3v5l-3 3H9l-3-3v-5zM12 1v3M12 21v3M1 12h3M21 12h3M3 3l3 3M18 18l3 3M3 21l3-3M18 6l3-3"/>',
  leaf:'<path d="M4 21C1 3 12 1 22 2c0 15-9 20-18 19ZM4 21 17 8M9 16v-6M9 16h6"/>',
  flag:'<path d="M4 23V2h16l-3 5 3 5H4"/>',
  cat:'<path d="M4 9V2l6 5h4l6-5v7l2 4v6l-5 3H7l-5-3v-6zM7 12h2M15 12h2M11 16h2m-1 0v3M5 16H1M19 16h4"/>'
};
function icon(name, cls='') { return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${paths[name] || paths.star}</svg>`; }
function sprite(index, cls='') { return `<span class="sprite sprite-${index} ${cls}" aria-hidden="true"></span>`; }
function esc(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function pretty(key) { const [y,m,d] = key.split('-'); return `${Number(m)}月${Number(d)}日`; }
const weekdays = ['周一','周二','周三','周四','周五','周六','周日'];
function shortDate(key) { return `${pretty(key)} · ${weekdays[datesFor(monday(key)).indexOf(key)]}`; }
function dayDiff(a,b){return Math.round((Date.parse(`${a}T12:00:00Z`)-Date.parse(`${b}T12:00:00Z`))/86400000);}
let today = clock().date;
let state, storageIssue = '', corruptedRaw = '', isFirst = false;
try {
  const raw = desktopStorage.getItem(KEY);
  if (raw) { try { state = Core.importState(JSON.parse(raw)); } catch(e) { corruptedRaw = raw; throw e; } }
  else { state = Core.createState(); isFirst = true; }
} catch(e) { state = Core.createState(); storageIssue = corruptedRaw ? '现有存档未能读取。为保护数据，暂未覆盖；请先导出原始存档。' : '本地存档不可用，请检查浏览器存储设置，并及时导出备份。'; }
Core.reconcile(state);
if (!storageIssue) { try { desktopStorage.setItem(KEY, JSON.stringify(state)); } catch(e) { storageIssue='本地存档未能写入，请检查浏览器存储空间与设置。'; } }
let view = ['home','week','shop','history'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
let weekKey = monday(today), historyDate = today, selectedItem = 'plants', shopTab = '家具', editingItem = null, moving = false;
let plannerDraft = null, lastAutoCheck = 0, talkIndex = 0, toastTimer;
let historyLimit = 25;
const talks = [
  '先把今天的事做好，晚上一起看星星。',
  '不用一下做完所有事，我们先从下一项开始。',
  '我在这里陪着你。做完这一项，起来喝口水吧。',
  '今天的努力，会慢慢变成我们的小家。',
  '你认真做事的样子，也很可爱。',
  '下一件想添什么家具？我们一起攒金币。'
];
function currentWeek(){ return state.weeks[monday(today)]; }
function currentSummary(){ return daySummary(state,today); }
function toast(message,error=false){ const el=document.getElementById('toast');el.textContent=message;el.className=`show${error?' error':''}`;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.className='',4500); }
function persist(next){
  if(corruptedRaw)throw new Error('请先在设置中导出原始存档，再选择恢复备份或创建新存档。');
  try{desktopStorage.setItem(KEY,JSON.stringify(next));storageIssue='';}catch(e){storageIssue='进度保存失败。请检查浏览器存储空间与设置，并导出备份。';throw new Error(storageIssue);}
  state=next;
}
function mutate(action, { renderPage=true }={}){
  try{
    const latest=desktopStorage.getItem(KEY);
    const next=latest&&!corruptedRaw?Core.importState(JSON.parse(latest)):structuredClone(state);
    Core.reconcile(next);
    const result=action(next);
    Core.reconcile(next); persist(next);
    today=clock().date;
    if(renderPage) render();
    return {ok:true,result};
  }catch(e){toast(e.message||'没有完成这次操作，请重试。',true);return {ok:false};}
}
function navigate(next){view=next;location.hash=next;editingItem=null;moving=false;plannerDraft=null;if(view==='week'&&!state.weeks[weekKey]){mutate(s=>Core.ensureWeek(s,weekKey),{renderPage:false});}render();window.scrollTo({top:0,behavior:'smooth'});}
function celebration(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const el=document.createElement('div');el.className='celebration';for(let i=0;i<36;i++){const c=document.createElement('i');c.className='confetti';c.style=`--x:${Math.random()*100}%;--c:${['#e8bd68','#8eaf87','#e7ae92','#f6e2af'][i%4]};--t:${2+Math.random()*2}s;--delay:${Math.random()*.6}s`;el.appendChild(c);}document.body.appendChild(el);setTimeout(()=>el.remove(),5000);}
function header(){const c=clock();return `<header class="topbar"><button class="brand" data-action="nav" data-view="home" aria-label="返回我的小家"><img src="./assets/favicon.svg" alt=""><span><strong>${esc(state.name)}</strong><small>把日子过成喜欢的样子</small></span></button><nav class="nav" aria-label="主导航">${[['home','home','我的小家'],['week','calendar','每周计划'],['history','book','成长记录']].map(([v,i,t])=>`<button data-action="nav" data-view="${v}" class="${view===v||(v==='home'&&view==='shop')?'active':''}" ${view===v?'aria-current="page"':''}>${icon(i)}${t}</button>`).join('')}</nav><div class="top-info"><span class="top-date">${shortDate(c.date)}</span><span class="coin-balance ${state.balance<0?'negative':''}" title="游戏金币，与真实货币无关">${icon('coin')}<span>金币 <strong>${state.balance}</strong></span></span>${sprite(6,'top-avatar')}<button class="icon-btn" data-action="settings" aria-label="设置与数据备份" title="设置与备份">${icon('settings')}</button></div></header>`;}
function footer(){return `<footer class="footer"><span class="save-indicator">${storageIssue?'保存异常，请及时备份':'进度已保存在这台电脑'}</span><span>北京时间 22:00 结算 · 完成后自由娱乐</span><span class="inline-links"><button class="text-btn" data-action="leave">请假 / 调整</button><button class="text-btn" data-action="export">${icon('download')}备份</button><button class="text-btn" data-action="rules">${icon('clipboard')}奖惩规则</button></span></footer>`;}
function bar(done,total){return `<div class="progress-track"><span class="progress-fill" style="width:${Math.min(100,total?done/total*100:100)}%"></span></div>`;}
function taskCheck(task,wk,mini=false){const closed=state.weeks[wk]?.days[task.date]?.settled||task.date<today;return `<button class="check" data-action="toggle" data-week="${wk}" data-id="${esc(task.id)}" role="checkbox" aria-checked="${task.done}" aria-label="${closed?'补做完成':task.done?'撤销完成':'完成'}：${esc(task.title)}" ${(closed&&(task.done||task.recovered))||task.recovered?'disabled':''}>${task.done?icon('check'):''}</button>`;}
function taskRow(task,wk){const cat=CATEGORIES[task.category];return `<div class="task ${task.done?'done':''}"><span class="category-icon ${cat.color}">${icon(cat.icon)}</span><div class="task-body"><div class="task-title">${esc(task.title)}</div><div class="task-meta"><span>${cat.label}</span><span>约${task.minutes}分钟</span>${!task.required?'<span>额外加分</span>':''}${task.doneAt&&clock(new Date(task.doneAt)).date<task.date?'<span>提前完成</span>':''}${task.custom&&!task.required&&!task.done&&!state.weeks[wk].days[task.date].settled?`<button class="delete-extra" data-action="delete-extra" data-week="${wk}" data-id="${esc(task.id)}">删除</button>`:''}</div></div><span class="task-reward">${task.lateCompleted?'已退 '+(task.refundAmount||0):state.weeks[wk].days[task.date].settled||task.makeupOf?'补做仅退扣分':icon('coin')+'+'+task.reward}</span>${taskCheck(task,wk)}</div>`;}
function room({shop=false,history=false}={}){
  const historicalDay=history?state.weeks[monday(historyDate)]?.days[historyDate]:null;
  const cold=history?Boolean(historicalDay?.missed):state.roomPaused;
  const night=history||clock().hour>=19||clock().hour<6;
  const dayNumber=Math.max(1,dayDiff(today,state.startDate)+1);
  const locked=!state.owned.includes('garden');
  let dialogue=cold?'今天先到这里，明天我们再一起往前走。':currentSummary().day?.unlocked?'今天的必做完成啦！去做点喜欢的事吧。':talks[talkIndex%talks.length];
  if(shop)dialogue='一点点，装满我们的家。你想把它放在哪里？';
  const item=FURNITURE.find(i=>i.id===selectedItem);
  const layers=state.owned.map(id=>{const f=FURNITURE.find(i=>i.id===id),p=state.placements[id];if(!p||!p.visible)return '';return `<button class="room-furniture ${editingItem===id?'selected':''}" data-action="select-owned" data-id="${id}" aria-label="${f.title}，点击布置" style="left:${p.x}%;top:${p.y}%;width:${f.size}%"><span class="sprite sprite-${f.sprite}" style="transform:scaleX(${p.flip?-1:1})"></span></button>`;}).join('');
  const preview=shop&&item&&!state.owned.includes(item.id)&&!cold?`<div class="room-furniture preview" style="left:${item.x}%;top:${item.y}%;width:${item.size}%">${sprite(item.sprite)}</div>`:'';
  return `<div class="room-shell frame"><div class="room ${cold?'cold':''} ${night?'night':''} ${moving?'editing':''}" id="room-canvas"><img class="room-base" src="./assets/home.png" alt="戴圆框眼镜的望望在书桌前工作，戴草帽的晓晓站在沙发旁，窗外洒进暖暖阳光。">${layers}${preview}<div class="room-label">${cold?`${icon('pause')}小家建设暂停`:`我们的第 <strong>${dayNumber}</strong> 天`}</div>${locked?`<button class="room-lock" data-action="garden" aria-label="解锁阳台花园">${icon('lock')}<span>阳台花园 · 待解锁</span></button>`:''}${!history?`<button class="hotspot chat" data-action="talk" title="和晓晓聊聊" aria-label="和晓晓聊聊">${icon('chat')}</button><button class="hotspot cat" data-action="cat" title="摸摸小猫" aria-label="摸摸小猫">${icon('cat')}</button>`:''}${moving?'<div class="room-hint">点击小家中的位置，摆放选中的家具</div>':''}${shop&&editingItem?`<div class="placement-toolbar"><button class="btn" data-action="move">${icon('move')}${moving?'取消移动':'移动'}</button><button class="btn" data-action="flip">${icon('rotate')}转向</button><button class="btn" data-action="hide">${icon('box')}收起</button><button class="btn" data-action="deselect">完成</button></div>`:''}<div class="level-pill">${icon('sprout')} 成长 Lv.${Math.floor(state.xp/100)+1} · ${state.xp%100}/100 经验</div><div class="scene-bottom"><div class="dialogue" data-action="talk" tabindex="0" role="button" aria-label="与晓晓互动">${sprite(6,'portrait')}<div><strong>晓晓</strong><p id="dialogue-text">${dialogue}</p></div></div><div class="scene-actions">${history?'<button class="btn" data-action="nav" data-view="home">回到小家</button>':`<button class="btn" data-action="nav" data-view="${shop?'home':'shop'}">${icon(shop?'home':'sofa')}${shop?'回到任务':'布置小家'}</button><button class="btn" data-action="${shop?'dates':'talk'}">${icon(shop?'heart':'chat')}${shop?'约会回忆':'和晓晓聊聊'}</button>`}</div></div></div></div>`;
}
function weekStrip(){const w=currentWeek(),p=weeklyProgress(w);return `<section class="week-strip frame" aria-label="本周目标"><h3>${icon('target')}本周目标</h3>${[['assessment','新测评','套'],['promo','推广图文','篇'],['lesson','AI教程','条'],['training','训练','次']].map(([k,title,unit])=>`<div class="goal-mini"><div class="goal-label">${icon(CATEGORIES[k].icon)}${title}</div><div class="goal-bar">${bar(p[k],w.goals[k])}<span>${p[k]} / ${w.goals[k]}</span></div></div>`).join('')}<button class="text-btn" data-action="nav" data-view="week">查看周计划 ${icon('arrow')}</button></section>`;}
function homePage(){
  const s=currentSummary(),nextItem=FURNITURE.find(i=>!state.owned.includes(i.id));
  const required=s.required.length,done=s.requiredDone,open=s.day.unlocked;
  return `<div class="workspace"><div class="room-column">${room()}<div class="below-room frame">${nextItem?sprite(nextItem.sprite):icon('heart')}<div class="grow"><small>${nextItem?'下一件心愿家具':'我们的家，越来越完整了'}</small><h3>${nextItem?nextItem.title:'去解锁一段约会回忆吧'}</h3><span class="coin">${nextItem?`${nextItem.price} 金币`:'把努力变成共同的回忆'}</span></div><button class="btn small" data-action="${nextItem?'shop-item':'dates'}" data-id="${nextItem?.id||''}">${nextItem?'去看看':'去约会'}${icon('arrow')}</button></div></div><section class="task-panel frame"><div><div class="panel-title"><h1>今日任务</h1><span class="chip">${icon('clock')}${s.day.settled?'已结算':'22:00 结算'}</span></div><p class="subtitle">${s.day.leave?'今天已请假，给自己一点调整的空间。':s.day.kind==='rest'?'今天好好休息，不安排英语或其他必做任务。':'一步一步，把日子过成喜欢的样子。'}</p></div><div><div class="progress-line"><strong>必做完成 ${done} / ${required}</strong><small>${s.minutes?`剩余约 ${s.minutes} 分钟`:'今天做得很棒'}</small></div>${bar(done,required)}</div>${s.day.leave?`<div class="alert">调整原因：${esc(s.day.leave)}</div>`:''}<div class="task-list">${s.tasks.length?s.tasks.map(t=>taskRow(t,monday(today))).join(''):'<div class="empty">今天没有待办。去周计划安排一下，或安心休息。</div>'}</div>${!s.day.settled?`<button class="add-button" data-action="add-task">${icon('plus')} 添加${open?'加分':''}任务</button>`:'<div class="read-only">今天已结算，未完成任务仍可打勾补做；只退扣分，不发完成奖励。</div>'}<div class="reward-card ${open?'unlocked':''}">${icon(open?'heart':'star')}<div><p>${open?'自由时间已开启':'完成必做，开启自由时间'}</p><small>${open?(s.day.kind==='rest'?'休息日，安心做点喜欢的事。':'今日全勤奖励 +20 金币，已到账。'):`${s.day.settled?'今天没有获得全勤奖励':`还差 ${required-done} 项 · 全勤奖励 +20 金币`}`}</small></div>${open?'<button class="text-btn" data-action="dates">去约会 →</button>':''}</div>${s.day.settled?'<button class="btn wide" data-action="today-history">查看今日结算</button>':''}</section></div>${lateTasksPanel()}${weekStrip()}`;
}
function lateTasksPanel(){
  const pending=Object.values(state.weeks).flatMap(w=>w.tasks.filter(t=>w.days[t.date].settled&&!t.done&&!t.recovered&&!t.makeupOf).map(t=>({w,t})));
  return pending.length?`<section class="history-list frame"><h2>待补做 · ${pending.length} 项</h2><p class="subtitle">完成后直接打勾，只退此前扣分，不增加任务金币、经验或全勤奖。</p>${pending.map(({w,t})=>`<small>${pretty(t.date)}</small>${taskRow(t,w.key)}`).join('')}</section>`:'';
}
function miniTask(t,key){const movable=!t.done&&!t.recovered&&!t.makeupOf&&t.date>=today&&!state.weeks[key].days[t.date].settled;return `<div draggable="${movable}" data-drag-week="${key}" data-drag-task="${esc(t.id)}" title="${movable?'拖到本周其他日期，松手立即保存':'历史未完成任务可直接补勾'}" class="mini-task ${t.done?'done':''}"><p>${esc(t.title)}<small>${t.doneAt&&clock(new Date(t.doneAt)).date<t.date?'提前完成':t.lateCompleted?'补做完成 · 仅退扣分':state.weeks[key].days[t.date].settled?'可补做 · 仅退扣分':`${t.minutes}分钟 · +${t.reward}`}</small></p>${movable?`<button class="text-btn" style="font-size:10px;flex-shrink:0" data-action="move-task" data-week="${key}" data-id="${esc(t.id)}" aria-label="移动任务：${esc(t.title)}">移动</button>`:''}${taskCheck(t,key,true)}</div>`;}
function goalsFields(goals){return `<div class="goal-fields">${[['assessment','新测评','套',7],['promo','推广图文','篇',14],['lesson','AI教程','条',7],['training','训练','次',7],['english','英语口语','次',5]].map(([k,label,unit,max])=>`<div class="goal-editor"><label for="goal-${k}">${icon(CATEGORIES[k].icon)}${label}</label><div class="stepper"><button type="button" data-action="step" data-key="${k}" data-delta="-1" aria-label="减少${label}">−</button><input id="goal-${k}" name="${k}" type="number" min="0" max="${max}" value="${goals[k]}" aria-label="每周${label}${unit}"><button type="button" data-action="step" data-key="${k}" data-delta="1" aria-label="增加${label}">＋</button></div></div>`).join('')}</div>`;}
function weekPage(){
  const w=state.weeks[weekKey];
  if(!w)return `<div class="content-intro"><h1>每周计划</h1>${weekPicker()}</div><div class="empty frame">${icon('calendar')}<p>这一周没有排过计划，也没有产生奖惩。</p><button class="btn" data-action="week-current">回到本周</button></div>`;
  const draft=plannerDraft?.key===weekKey?plannerDraft:{key:weekKey,goals:Core.normalizeGoals(w.goals),workdays:[...w.workdays]};
  const isPast=addDays(weekKey,6)<today;
  return `<div class="week-layout"><section class="planner-frame frame"><div class="content-intro"><div class="page-title">${icon('calendar')}<div><h1>把一周，安排成喜欢的样子</h1><p class="subtitle">拖动任务或点击“移动”可改日期。放到休息日的任务为自愿加做。</p></div></div>${weekPicker()}</div><div class="planner">${datesFor(weekKey).map((date,i)=>{const day=w.days[date],isRest=day.kind==='rest',selected=draft.workdays.includes(i),all=tasksFor(w,date);const work=all.filter(t=>!['english','training'].includes(t.category));const basic=all.filter(t=>['english','training'].includes(t.category));return `<div data-drop-date="${date}" data-drop-week="${weekKey}" class="day-column ${isRest?'rest':''} ${date===today?'today':''} ${date<today?'past':''}"><div class="day-head"><strong>${pretty(date)}</strong><small>${weekdays[i]}</small>${date===today?'<div><span class="today-label">今日</span></div>':''}<div><button class="day-kind" data-action="workday" data-index="${i}" aria-pressed="${selected}" title="${date<today||day.settled?'过去或已结算日期保留':'点击调换；每周保留两个休息日'}" ${date<today||day.settled?'disabled':''}>${icon(selected?'briefcase':'sprout')}${selected?'工作日':'休息日'}${selected!==!isRest?' *':''}</button></div></div><div class="day-tasks">${day.leave?`<div class="rest-art">${icon('leaf')}<span>已请假</span></div>`:isRest&&all.length?'<p class="modal-note">自愿加做 · 完成有奖励</p>':isRest?`<div class="rest-art">${icon(i%2?'cup':'sprout')}<span>好好休息<br>给自己充充电</span></div>`:''}${work.map(t=>miniTask(t,weekKey)).join('')}<div class="daily-basics">${basic.map(t=>miniTask(t,weekKey)).join('')}</div></div></div>`;}).join('')}</div><div class="planner-note"><span>${icon('clock')} 每天 22:00 验收</span><span>${isPast?'本周已归档':'拖动只移动这一项，不重排其他任务；已结算任务可直接补勾。'}</span></div>${w.backlog?.length?`<div class="alert rust" style="margin-top:12px">还有 ${w.backlog.length} 个阶段未排入日程，请增加未来工作日，或调整本周目标。未排入的任务不会扣分。</div>`:''}</section><aside class="sidebar frame"><h2>本周目标 ${icon('sprout')}</h2><form id="goals-form">${goalsFields(draft.goals)}<p class="modal-note">英语口语每次 20 分钟。</p><div class="couple-row">${sprite(7)}${sprite(6)}</div><button class="btn primary wide" type="submit" ${isPast?'disabled':''}>${icon('calendar')}重新自动排程</button><p class="modal-note" style="margin-top:12px;text-align:center">默认周一至周五工作、周六周日休息；本周仍可灵活调休。</p></form><button class="btn wide" data-action="add-task">${icon('plus')}添加自定义任务</button><div class="alert">完成的成果会抵扣周目标；课题按阶段推进，先做完前一步，再验收下一步。</div></aside></div>`;
}
function weekPicker(){return `<div class="week-picker"><button class="icon-btn" data-action="week-prev" aria-label="上一周">${icon('left')}</button><strong>${pretty(weekKey)} — ${pretty(addDays(weekKey,6))}</strong><button class="icon-btn" data-action="week-next" aria-label="下一周">${icon('arrow')}</button></div>`;}
function shopPage(){const item=FURNITURE.find(i=>i.id===selectedItem)||FURNITURE[0],owned=state.owned.includes(item.id);const items=FURNITURE.filter(i=>shopTab==='绿植'?i.category==='绿植':true);return `<div class="breadcrumb"><button data-action="nav" data-view="home">我的小家</button><span>/</span><strong>布置小家</strong></div><div class="workspace"><div class="room-column">${room({shop:true})}<div class="below-room frame"><div class="grow"><h3>已经拥有 ${state.owned.length} 件新家具</h3><small>选中已拥有的家具，可以移动、转向或收起。</small></div><div class="owned-strip">${state.owned.map(id=>{const f=FURNITURE.find(i=>i.id===id);return `<button class="owned-mini ${editingItem===id?'active':''}" data-action="select-owned" data-id="${id}" aria-label="布置${f.title}" title="${f.title}">${sprite(f.sprite)}</button>`;}).join('')}</div></div></div><section class="shop-panel frame"><div><h1>一点点，装满我们的家</h1><p class="subtitle">完成任务赚金币，解锁喜欢的角落。</p></div><div class="tabs" role="tablist" aria-label="小家商店分类">${[['家具','sofa'],['绿植','sprout'],['约会','heart']].map(([name,i])=>`<button role="tab" aria-selected="${shopTab===name}" class="${shopTab===name?'active':''}" data-action="shop-tab" data-tab="${name}">${icon(i)}${name}</button>`).join('')}</div>${state.roomPaused?'<div class="alert rust">小家建设暂停中。按时完成下一天的必做任务，即可恢复建设。</div>':''}${shopTab==='约会'?DATES.map(d=>dateCard(d)).join(''):`<div class="shop-grid">${items.map(f=>`<button class="shop-item ${selectedItem===f.id?'selected':''} ${state.owned.includes(f.id)?'owned':''} ${state.balance<f.price?'insufficient':''}" data-action="shop-select" data-id="${f.id}" aria-pressed="${selectedItem===f.id}">${sprite(f.sprite)}<span class="shop-item-bottom"><strong>${f.title}</strong><span class="coin">${state.owned.includes(f.id)?'已拥有':`${f.price} 金币`}</span></span></button>`).join('')}</div><div class="selected-detail">${sprite(item.sprite)}<div class="info"><h3>${item.title}</h3><small>${item.desc}</small><span class="coin">${owned?'已经属于你们的小家':`${item.price} 金币`}</span></div><div><button class="btn primary" data-action="${owned?'place':'buy'}" data-id="${item.id}" ${!owned&&(state.balance<item.price||state.roomPaused)?'disabled':''}>${owned?'摆放 / 移动':'解锁并摆放'}</button><small style="text-align:right;margin-top:6px">${owned?'随时可以重新布置':state.balance<item.price?`还差 ${item.price-state.balance} 金币`:`解锁后余额 ${state.balance-item.price} 金币`}</small></div></div>`}</section></div>`;}
function dateCard(d){const owned=state.memories.some(m=>m.id===d.id);return `<div class="date-card">${icon(d.icon)}<div class="grow"><h3>${d.title}</h3><p>${d.description}</p><small>${owned?'已收藏 · 可再次体验':`${d.price} 金币 · 完成当日必做后解锁`}</small></div><button class="btn small ${owned?'':'primary'}" data-action="date" data-id="${d.id}">${owned?'再去一次':'解锁约会'}</button></div>`;}
function historyPage(){const s=daySummary(state,historyDate);const archived=Object.values(state.weeks).flatMap(w=>Object.values(w.days)).filter(d=>d.settled&&d.kind==='work');const completed=Object.values(state.weeks).flatMap(w=>w.tasks).filter(t=>t.done).length;const successes=archived.filter(d=>d.missed===0).length;const entries=state.ledger.filter(l=>l.date===historyDate);const rewards=entries.filter(l=>l.type==='task'||l.type==='undo').reduce((a,l)=>a+l.amount,0);const penalties=entries.filter(l=>l.type==='penalty').reduce((a,l)=>a+l.amount,0);const dayBalance=s.day?.settled?s.day.closingBalance:state.balance;return `<div class="stats-row"><div class="stat frame">${icon('sprout')}<div><strong>Lv.${Math.floor(state.xp/100)+1}</strong><small>成长等级 · ${state.xp} 经验</small></div></div><div class="stat frame">${icon('check')}<div><strong>${completed}</strong><small>累计完成任务</small></div></div><div class="stat frame">${icon('star')}<div><strong>${successes}</strong><small>按时完成的工作日</small></div></div><div class="stat frame">${icon('heart')}<div><strong>${state.memories.length}</strong><small>已收藏约会回忆</small></div></div></div><div class="history-toolbar"><div><h1>每一小步，都算数</h1><p class="subtitle">这里记录努力、调整，也记录重新开始。</p></div><div class="date-control"><button class="icon-btn" data-action="history-prev" aria-label="前一天">${icon('left')}</button><input id="history-date" type="date" value="${historyDate}" min="${state.startDate}" max="${today}" aria-label="查看结算日期"><button class="icon-btn" data-action="history-next" aria-label="后一天" ${historyDate>=today?'disabled':''}>${icon('arrow')}</button></div></div><div class="history-layout"><div class="room-column">${room({history:true})}<div class="below-room frame">${icon('heart')}<div class="grow"><h3>已经获得的家具与回忆都会保留</h3><small>画面展示当前家具收藏；右侧是所选日期的结算记录。</small></div></div>${state.memories.length?`<div class="history-list frame"><h3 style="margin-bottom:12px">我们的约会回忆</h3><div class="memory-grid">${state.memories.map(m=>{const d=DATES.find(d=>d.id===m.id);return d?`<button class="memory" data-action="date" data-id="${d.id}">${icon(d.icon)}${d.title}<small style="display:block">${pretty(clock(new Date(m.at)).date)}</small></button>`:'';}).join('')}</div></div>`:''}</div><section class="settlement frame"><div class="panel-title"><div><h2>${historyDate===today?'今天的结算':`${pretty(historyDate)}的结算`}</h2><p class="subtitle">${s.day?.settled?'22:00 已归档':'22:00 结算'}</p></div><span class="chip ${dayBalance<0?'rust':'green'}">${!s.day?'未排程':dayBalance<0?'欠债中':s.day.settled?'已结算':'进行中'}</span></div>${!s.day?'<div class="empty">这一天没有计划和结算记录。</div>':`<div><div class="progress-line"><strong>必做完成 ${s.requiredDone} / ${s.required.length}</strong><small>${s.day.kind==='rest'?'休息日':'工作日'}</small></div>${bar(s.requiredDone,s.required.length)}</div><div>${s.tasks.map(t=>`<div class="settlement-task ${s.day.settled&&t.required&&!t.done?'missed':''}">${icon(CATEGORIES[t.category].icon)}<span class="name">${esc(t.title)}</span><span class="status">${t.lateCompleted?'逾期已补做':t.done?'已完成':t.recovered?'逾期已补做':s.day.settled&&t.required?'未完成':s.day.settled?'未完成 / 加分项':'待完成'}</span>${s.day.settled&&!t.done&&!t.recovered?`<button class="text-btn" data-action="recover-task" data-week="${monday(historyDate)}" data-id="${esc(t.id)}">补做完成</button>`:''}<span class="amount">${t.lateCompleted?'仅退扣分':t.done?`+${t.reward}`:s.day.settled&&t.required?'−10':'—'} 金币</span></div>`).join('')}</div><div><div class="account-row"><span>当天任务净奖励</span><span>${rewards>=0?'+':''}${rewards} 金币</span></div><div class="account-row"><span>未完成扣除</span><span>${penalties} 金币</span></div><div class="account-row"><span>全勤奖励</span><span>${s.day.bonus?'+20':'未获得'}</span></div><div class="account-row account-total"><span>${s.day.settled?'结算时余额':'当前余额'}</span><strong class="${dayBalance<0?'negative':''}">${dayBalance} 金币</strong></div><p class="storage-description">余额包含历史结余、购买与提前完成收入，补做退分计入实际补做当天，历史结算余额保持不变；完整账目见下方流水。</p></div>${s.day.missed?'<div class="alert"><strong>下一步怎么恢复</strong><p style="margin-top:5px">赚取金币，优先偿还欠债。按时完成下一天必做，小家恢复生气。</p></div>':''}<div class="chip ${s.day.unlocked?'green':''}">${icon(s.day.unlocked?'heart':'lock')}${s.day.unlocked?'自由时间已开启':'自由时间未解锁'}</div><label class="field"><span>写一句复盘</span><textarea id="review-text" class="review-area" maxlength="1000" placeholder="今天卡在哪里？明天先做哪一步……">${esc(s.day.review)}</textarea></label><div style="display:flex;gap:9px"><button class="btn primary" data-action="save-review">${icon('save')}保存复盘</button><button class="btn" data-action="nav" data-view="week">看看之后的计划</button></div>`}</section></div><section class="history-list frame"><div class="history-list-head"><h2>金币流水</h2><button class="text-btn" data-action="export">${icon('download')}导出完整备份</button></div><div class="ledger-caption">按发生顺序排列 · 所有金币均为游戏数值</div>${state.ledger.length?`<div class="ledger-row ledger-caption"><span>时间</span><span>事项</span><span style="text-align:right">变动</span><span style="text-align:right">余额</span></div>${state.ledger.slice(-historyLimit).reverse().map(l=>`<div class="ledger-row"><small>${pretty(clock(new Date(l.at)).date)} ${new Date(l.at).toLocaleTimeString('zh-CN',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hour12:false})}</small><span>${esc(l.label)}</span><span class="amount ${l.amount<0?'negative':''}">${l.amount>0?'+':''}${l.amount}</span><span class="balance">${l.balance}</span></div>`).join('')}${state.ledger.length>historyLimit?'<button class="text-btn" data-action="more-ledger" style="margin-top:12px">再看更早的记录</button>':''}`:'<div class="empty">第一笔金币，从完成一个小任务开始。</div>'}</section>`;}
function render(){
  const content=view==='week'?weekPage():view==='shop'?shopPage():view==='history'?historyPage():homePage();
  app.innerHTML=`${storageIssue?`<div class="save-warning">${esc(storageIssue)} <button class="text-btn" data-action="settings">查看设置</button></div>`:''}${header()}<main class="main">${content}${footer()}</main>`;
  document.title=`${view==='week'?'每周计划':view==='shop'?'布置小家':view==='history'?'成长记录':'我的小家'} · ${state.name}`;
}
function modal(title,body){dialog.innerHTML=`<div class="modal-head"><h2 id="dialog-title">${title}</h2><button class="icon-btn" data-action="close-modal" aria-label="关闭">${icon('close')}</button></div><div class="modal-body">${body}</div>`;if(!dialog.open)dialog.showModal();}
function formError(form,message){const el=form.querySelector('.form-error');if(el){el.textContent=message;el.classList.add('show');}else toast(message,true);}
function addTaskModal(){const eligible=currentSummary().day?.unlocked||currentSummary().day?.settled;const date=currentSummary().day?.settled?addDays(today,1):today;modal('给今天加一点进展',`<form id="add-form"><div class="field"><label for="task-title">要完成什么？</label><input id="task-title" name="title" required maxlength="100" placeholder="例如：整理下周的 5 个选题" autofocus></div><div class="field-row" style="margin-top:15px"><div class="field"><label for="task-date">安排到哪一天</label><input id="task-date" name="date" type="date" value="${date}" min="${today}" required></div><div class="field"><label for="task-category">所属方向</label><select id="task-category" name="category">${Object.entries(CATEGORIES).map(([k,c])=>`<option value="${k}" ${k==='custom'?'selected':''}>${c.label}</option>`).join('')}</select></div></div><div class="field-row" style="margin-top:15px"><div class="field"><label for="task-reward">任务奖励</label><select id="task-reward" name="reward"><option value="10">普通任务 · 10金币</option><option value="20">较大任务 · 20金币</option></select></div><div class="field"><label for="task-minutes">预计分钟数</label><input id="task-minutes" name="minutes" type="number" min="5" max="240" value="30"></div></div><label class="checkbox-field" style="margin-top:18px"><input type="checkbox" name="required" ${eligible?'':'checked'}>设为必做，未完成扣10金币</label><p class="modal-note" style="margin-top:10px">已解锁自由时间的日期，只能增加加分任务。自定义任务计入日常打卡，不抵扣固定作品的周目标。</p><div class="form-error" role="alert"></div><div class="modal-actions"><button class="btn" type="button" data-action="close-modal">取消</button><button class="btn primary" type="submit">添加任务</button></div></form>`);}
function rulesModal(){modal('小家的奖惩约定',`<div class="rules"><p><strong>先完成，再安心娱乐。</strong><br>工作日全部必做完成，即刻开启自由时间，不限制娱乐分钟数；休息日默认自由。</p><ul><li>普通任务 +10，较大任务 +20 金币，同时获得等量成长经验。</li><li>工作日必做全部完成，再得 +20 金币全勤奖。</li><li>每天北京时间22:00结算，每项未完成必做 −10 金币；金币允许欠债。</li><li>未完成时暂停小家建设；下一次按时完成当天必做，恢复建设。欠债优先偿还，余额足够才可购买家具。</li><li>自动排程将英语安排在工作日。手动移到休息日的任务为自愿加做，按时完成有金币，未完成不扣分。</li><li>提前完成只奖励一次，已完成作品抵扣其所属周的目标。</li><li>逾期任务可在首页待补做、周计划或成长记录直接勾选。补做只退该项扣分，不发任务金币、经验或全勤奖，成果仍计入原周目标。</li><li>按时完成的任务撤销时收回相应奖励；逾期补做确认后不能重复勾选或反复退分。</li></ul><p>网页关闭后，下次打开会补结算<strong>已排程</strong>的日期。尚未建立计划的周不追溯扣分。</p><p>娱乐资格由你按约定遵守，网页不会拦截手机应用。角色不会因为任务失败生病或死亡，家具与回忆保留。</p></div><button class="btn primary wide" data-action="close-modal">记住了，慢慢来</button>`);}
function downloadText(text,filename){const blob=new Blob([text],{type:'application/json;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}
function exportData(){downloadText(JSON.stringify(state,null,2),`成长小家备份-${today}.json`);toast('备份已导出，请妥善保管。');}
function settingsModal(){modal('小家设置与备份',`<form id="name-form" class="field"><label for="home-name">小家的名字</label><div style="display:flex;gap:9px"><input id="home-name" name="name" maxlength="40" value="${esc(state.name)}" required><button class="btn primary" type="submit">保存</button></div></form><div class="alert"><strong>存档保存在这台电脑的应用数据目录</strong><p style="margin-top:5px">关闭或更新程序会保留存档，程序也会自动保留最近7天的每日备份。换电脑时请导出、导入备份。</p></div>${corruptedRaw?'<button class="btn danger" data-action="export-corrupt">导出未能读取的原始存档</button>':''}<div class="settings-actions"><button class="btn" data-action="export">${icon('download')}导出备份</button><button class="btn" data-action="import">${icon('upload')}导入备份</button></div><button class="btn" data-action="rules">${icon('clipboard')}查看奖惩规则</button><div style="border-top:1px solid var(--line);padding-top:15px"><button class="text-btn" data-action="reset">重新开始新存档</button><p class="modal-note" style="margin-top:6px">重新开始会清空当前任务、金币和收藏，请先备份。</p></div>`);}
function leaveModal(){modal('给计划留一点弹性',`<form id="leave-form"><div class="field"><label for="leave-date">需要调整哪一天？</label><input id="leave-date" type="date" name="date" value="${today}" min="${today}" required></div><div class="field" style="margin-top:15px"><label for="leave-reason">写下原因</label><textarea id="leave-reason" name="reason" maxlength="200" placeholder="例如：搬家、身体不舒服、临时有重要安排" required></textarea></div><p class="modal-note" style="margin-top:12px">请假当天改为休息日，任务可自愿完成，不产生未完成扣分；已经获得的金币保留。过去已结算的日期不能补请假。调整会留在金币流水里。</p><div class="form-error" role="alert"></div><div class="modal-actions"><button class="btn" type="button" data-action="close-modal">取消</button><button class="btn primary" type="submit">确认调整</button></div></form>`);}
function datesModal(){modal('忙完之后，一起去约会',`${DATES.map(d=>dateCard(d)).join('')}<p class="modal-note">当日自由时间开启后即可体验；首次解锁消耗金币，收藏后可以重复体验。</p>`);}
function experience(id){const result=mutate(s=>Core.unlockDate(s,id));if(!result.ok)return;const d=result.result;const stars=Array.from({length:20},(_,i)=>`<span class="star-dot" style="left:${5+(i*41)%90}%;top:${3+(i*17)%50}%;animation-delay:${i*.13}s"></span>`).join('');modal(d.title,`<div class="date-experience ${d.theme}">${d.theme==='stars'?stars:''}<div class="couple-row">${sprite(7)}${sprite(6)}</div><h3>${d.title}</h3><p>${d.text}</p><span style="font-size:10px;opacity:.7">这段回忆，已经收藏在小家里。</span></div><button class="btn primary wide" data-action="close-modal">把这份好心情带回今天</button>`);}
function welcome(){modal('欢迎回到我们的小家',`<div class="welcome-art">${sprite(7)}${sprite(6)}</div><div style="text-align:center"><h3 style="font-size:20px;margin-bottom:8px">今天，就是第 1 天。</h3><p class="modal-note">完成现实里的小任务，慢慢把这里变成喜欢的家。<br>从零金币开始，每一件新家具都来自你的努力。</p></div><div class="alert">已按每周 2 套测评、5 篇推广、1 条 AI教程、3 次训练建立起步计划。英语口语默认每周 5 次，每次 20 分钟，可以在周计划中调整。工作日可以在周计划中调整。</div><div class="modal-note">今天尚未结算时也可调换休息日；已完成成果和历史记录保留。</div><div class="modal-actions"><button class="btn" data-action="welcome-plan">先看看周计划</button><button class="btn primary" data-action="close-modal">从今天开始</button></div>`);}
function captureDraft(){const w=state.weeks[weekKey];if(!w)return;const goals=Core.normalizeGoals(w.goals);for(const k of Object.keys(goals)){const input=document.querySelector(`#goal-${k}`);if(input)goals[k]=Number(input.value);}plannerDraft={key:weekKey,goals:Core.normalizeGoals(goals),workdays:plannerDraft?.key===weekKey?[...plannerDraft.workdays]:[...w.workdays]};}
function selectWeek(delta){captureDraft();weekKey=addDays(weekKey,delta);plannerDraft=null;if(weekKey>=monday(today))mutate(s=>Core.ensureWeek(s,weekKey),{renderPage:false});render();}
async function handleAction(el){
  const action=el.dataset.action;
  if(action==='nav')return navigate(el.dataset.view);
  if(action==='close-modal'){dialog.close();return;}
  if(action==='rules')return rulesModal();
  if(action==='settings')return settingsModal();
  if(action==='add-task')return addTaskModal();
  if(action==='leave')return leaveModal();
  if(action==='export')return exportData();
  if(action==='import'){document.getElementById('import-file').click();return;}
  if(action==='export-corrupt'){downloadText(corruptedRaw,`成长小家原始存档-${today}.json`);return;}
  if(action==='welcome-plan'){dialog.close();navigate('week');return;}
  if(action==='move-task'){if(plannerDraft){toast('请先保存工作日或目标调整，再移动任务。',true);return;}return moveTaskModal(el.dataset.week,el.dataset.id);}
  if(action==='toggle'){
    const before=currentSummary().day.unlocked;
    const wasDone=state.weeks[el.dataset.week]?.tasks.find(t=>t.id===el.dataset.id)?.done;
    const result=mutate(s=>Core.toggleTask(s,el.dataset.week,el.dataset.id));
    if(result.ok){toast(result.result.lateCompleted?`补做完成，退回 ${result.result.refundAmount||0} 金币扣分；不另发奖励。`:wasDone?'已撤销，相应金币与经验已收回。':`完成一小步！+${result.result.reward} 金币`);if(!before&&currentSummary().day.unlocked){celebration();toast('今天的必做全部完成！自由时间开启，全勤奖 +20。');}}
    return;
  }
  if(action==='recover-task'){
    const r=mutate(s=>Core.recoverTask(s,el.dataset.week,el.dataset.id));
    if(r.ok)toast(`补做完成，退回 ${r.result.refundAmount||0} 金币扣分；不另发奖励。`);return;
  }
  if(action==='delete-extra'){const r=mutate(s=>Core.deleteExtraTask(s,el.dataset.week,el.dataset.id));if(r.ok)toast('加分任务已删除。');return;}
  if(action==='talk'){
    talkIndex++;
    const text=document.getElementById('dialogue-text');
    if(text)text.textContent=state.roomPaused?['今天没做完也已经记录了，我们先看明天的第一步。','小家暂时停一下，等你按时完成下一天，我们就继续布置。'][talkIndex%2]:currentSummary().day.unlocked?['今天很认真啦。现在可以安心去做喜欢的事了。','要不要用今天攒的金币，给小家添点新东西？'][talkIndex%2]:talks[talkIndex%talks.length];return;
  }
  if(action==='cat'){toast('小猫蹭了蹭你的手：喵～ 起来伸个懒腰吧。');return;}
  if(action==='garden'){selectedItem='garden';shopTab='绿植';navigate('shop');return;}
  if(action==='shop-item'){selectedItem=el.dataset.id;shopTab='家具';navigate('shop');return;}
  if(action==='shop-tab'){shopTab=el.dataset.tab;if(shopTab==='绿植'&&FURNITURE.find(i=>i.id===selectedItem)?.category!=='绿植')selectedItem='plants';render();return;}
  if(action==='shop-select'){selectedItem=el.dataset.id;editingItem=null;moving=false;render();return;}
  if(action==='buy'){
    const r=mutate(s=>Core.buyFurniture(s,el.dataset.id));
    if(r.ok){editingItem=el.dataset.id;render();celebration();toast(`解锁了${r.result.title}，小家又丰富了一点！`);}return;
  }
  if(action==='place'||action==='select-owned'){
    const id=el.dataset.id;if(!state.owned.includes(id))return;
    selectedItem=id;editingItem=id;moving=false;
    const r=mutate(s=>Core.moveFurniture(s,id,{visible:true}),{renderPage:false});
    if(!r.ok)return;
    if(view!=='shop')navigate('shop');editingItem=id;render();return;
  }
  if(action==='move'){moving=!moving;render();return;}
  if(action==='flip'){if(editingItem)mutate(s=>Core.moveFurniture(s,editingItem,{flip:!s.placements[editingItem].flip}));return;}
  if(action==='hide'){if(editingItem){const id=editingItem;editingItem=null;moving=false;mutate(s=>Core.moveFurniture(s,id,{visible:false}));toast('已收进收藏，随时可以重新摆放。');}return;}
  if(action==='deselect'){editingItem=null;moving=false;render();return;}
  if(action==='dates')return datesModal();
  if(action==='date')return experience(el.dataset.id);
  if(action==='week-prev')return selectWeek(-7);
  if(action==='week-next')return selectWeek(7);
  if(action==='week-current'){weekKey=monday(today);plannerDraft=null;render();return;}
  if(action==='workday'){captureDraft();const n=Number(el.dataset.index);plannerDraft.workdays=plannerDraft.workdays.includes(n)?plannerDraft.workdays.filter(i=>i!==n):[...plannerDraft.workdays,n].sort();render();return;}
  if(action==='step'){const input=document.getElementById(`goal-${el.dataset.key}`);input.value=String(Math.min(Number(input.max),Math.max(0,Number(input.value)+Number(el.dataset.delta))));captureDraft();return;}
  if(action==='today-history'){historyDate=today;navigate('history');return;}
  if(action==='history-prev'){historyDate=addDays(historyDate,-1);if(historyDate<state.startDate)historyDate=state.startDate;render();return;}
  if(action==='history-next'){if(historyDate<today)historyDate=addDays(historyDate,1);render();return;}
  if(action==='save-review'){const text=document.getElementById('review-text').value;const r=mutate(s=>Core.setReview(s,historyDate,text));if(r.ok)toast('这一句复盘，也被认真记下了。');return;}
  if(action==='more-ledger'){historyLimit+=30;render();return;}
  if(action==='reset'){
    modal('重新开始之前',`<p class="modal-note">这会替换当前存档，清空任务、金币、家具和回忆。建议先导出备份。</p><button class="btn" data-action="${corruptedRaw?'export-corrupt':'export'}">先导出${corruptedRaw?'原始存档':'备份'}</button><form id="reset-form"><div class="field"><label for="reset-confirm">输入「重新开始」确认</label><input id="reset-confirm" name="confirm" autocomplete="off" required></div><div class="form-error" role="alert"></div><div class="modal-actions"><button type="button" class="btn" data-action="settings">返回设置</button><button type="submit" class="btn danger">清空并重新开始</button></div></form>`);return;
  }
}
function moveTaskModal(key,id){
  const w=state.weeks[key],t=w?.tasks.find(t=>t.id===id);if(!t)return;
  const options=datesFor(key).filter(d=>d>=today&&!w.days[d].settled);
  modal('移动任务',`<p class="modal-note">${esc(t.title)}。只移动这一项，其他任务保持原安排。</p><form id="move-task-form" data-week="${key}" data-id="${esc(id)}"><label class="field">移到哪一天<select name="date">${options.map(d=>`<option value="${d}" ${t.date===d?'selected':''}>${pretty(d)} · ${weekdays[datesFor(key).indexOf(d)]}${w.days[d].kind==='rest'?'（休息日 · 自愿加做）':''}</option>`).join('')}</select></label><div class="modal-actions"><button class="btn" type="button" data-action="close-modal">取消</button><button class="btn primary" type="submit">保存移动</button></div></form>`);
}
let draggedTask=null;
document.addEventListener('dragstart',e=>{
  const card=e.target.closest('[data-drag-task][draggable="true"]');if(!card)return;
  if(plannerDraft){e.preventDefault();toast('请先保存工作日或目标调整，再拖动任务。',true);return;}
  draggedTask={week:card.dataset.dragWeek,id:card.dataset.dragTask};
  e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',JSON.stringify(draggedTask));card.style.opacity='0.45';
});
document.addEventListener('dragover',e=>{
  const col=e.target.closest('[data-drop-date]');if(!col||!draggedTask)return;
  e.preventDefault();e.dataTransfer.dropEffect='move';col.style.outline='2px dashed #578575';
});
document.addEventListener('dragleave',e=>{const col=e.target.closest('[data-drop-date]');if(col&&!col.contains(e.relatedTarget))col.style.outline='';});
function clearDrag(){draggedTask=null;document.querySelectorAll('[data-drop-date]').forEach(c=>c.style.outline='');document.querySelectorAll('[data-drag-task]').forEach(c=>c.style.opacity='');}
document.addEventListener('dragend',clearDrag);
document.addEventListener('drop',e=>{
  const col=e.target.closest('[data-drop-date]');if(!col||!draggedTask)return;
  e.preventDefault();const item=draggedTask,date=col.dataset.dropDate;clearDrag();
  if(col.dataset.dropWeek!==item.week){toast('请拖到同一周尚未结算的日期。',true);return;}
  const r=mutate(s=>Core.moveTask(s,item.week,item.id,date));if(r.ok)toast(`任务已移到${pretty(date)}，已保存。`);
});
document.addEventListener('click',event=>{
  const el=event.target.closest('[data-action]');
  if(el&&!el.disabled){event.preventDefault();handleAction(el);return;}
  const canvas=event.target.closest('#room-canvas');
  if(canvas&&moving&&editingItem){const box=canvas.getBoundingClientRect();const x=(event.clientX-box.left)/box.width*100,y=(event.clientY-box.top)/box.height*100;const id=editingItem;moving=false;mutate(s=>Core.moveFurniture(s,id,{x,y}));toast('家具位置已保存。');}
});
document.addEventListener('keydown',e=>{const el=e.target.closest('[role="button"][data-action]');if(el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();handleAction(el);}});
document.addEventListener('change',e=>{
  if(e.target.id==='history-date'){const value=e.target.value;if(value>=state.startDate&&value<=today){historyDate=value;render();}}
  if(e.target.id?.startsWith('goal-'))captureDraft();
});
document.addEventListener('submit',e=>{
  const form=e.target;e.preventDefault();
  if(form.id==='move-task-form'){
    const r=mutate(s=>Core.moveTask(s,form.dataset.week,form.dataset.id,new FormData(form).get('date')));
    if(r.ok){dialog.close();toast('任务日期已保存。');}return;
  }
  if(form.id==='add-form'){
    const data=Object.fromEntries(new FormData(form));data.required=new FormData(form).has('required');
    const r=mutate(s=>Core.addTask(s,data));if(r.ok){dialog.close();toast('任务已加入计划。');}else formError(form,'请检查任务日期，以及该日期是否已经开启自由时间。');
  }
  if(form.id==='goals-form'){
    if(state.weeks[weekKey]?.manualSchedule&&!window.confirm('重新自动排程会覆盖本周手动拖动的未完成任务安排。确定继续？'))return;
    captureDraft();const draft=structuredClone(plannerDraft);
    const r=mutate(s=>Core.replan(s,weekKey,draft.goals,draft.workdays));if(r.ok){plannerDraft=null;render();toast('周计划已保存，未完成任务已重新安排。');}
  }
  if(form.id==='leave-form'){
    const data=Object.fromEntries(new FormData(form));const r=mutate(s=>Core.takeLeave(s,data.date,data.reason));if(r.ok){dialog.close();toast('计划已调整，这一天不产生未完成扣分。');}else formError(form,'请确认选择了尚未结算的日期，并填写原因。');
  }
  if(form.id==='name-form'){
    const name=String(new FormData(form).get('name')).trim();if(!name)return;
    const r=mutate(s=>s.name=name.slice(0,40));if(r.ok){toast('小家的名字已保存。');dialog.close();}
  }
  if(form.id==='reset-form'){
    if(new FormData(form).get('confirm')!=='重新开始'){formError(form,'请输入「重新开始」。');return;}
    try{const next=Core.createState();desktopStorage.setItem(KEY,JSON.stringify(next));state=next;corruptedRaw='';storageIssue='';today=clock().date;weekKey=monday(today);historyDate=today;view='home';dialog.close();render();welcome();}catch(err){formError(form,'没有成功创建新存档，现有记录未被替换。');}
  }
});
document.getElementById('import-file').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{
    if(file.size>10*1024*1024)throw new Error('文件超过10MB，请选择正常的备份文件。');
    const imported=Core.importState(JSON.parse(await file.text()));
    // Reject future-starting archives which could otherwise disable all daily penalties.
    if(imported.startDate>clock().date)throw new Error('备份的开始日期在未来，请检查文件或电脑日期。');
    modal('恢复这份备份？',`<p class="modal-note">备份开始于 ${pretty(imported.startDate)}，金币余额 ${imported.balance}，拥有 ${imported.owned.length} 件新家具。恢复会替换这台电脑的应用存档，并补结算其中已排程的日期。</p><button class="btn" data-action="${corruptedRaw?'export-corrupt':'export'}">先备份当前数据</button><div class="modal-actions"><button class="btn" data-action="close-modal">取消</button><button class="btn primary" id="confirm-import">确认恢复</button></div>`);
    document.getElementById('confirm-import').addEventListener('click',()=>{
      try{Core.reconcile(imported);desktopStorage.setItem(KEY,JSON.stringify(imported));state=imported;corruptedRaw='';storageIssue='';today=clock().date;weekKey=monday(today);historyDate=today;plannerDraft=null;dialog.close();render();toast('备份已恢复。');}catch(err){toast(err.message||'恢复失败，当前存档没有改变。',true);}
    });
  }catch(err){toast(err.message||'没有读懂这份文件，请选择成长小家的 JSON 备份。',true);}
});
window.addEventListener('hashchange',()=>{const v=location.hash.slice(1);if(['home','week','shop','history'].includes(v)&&v!==view){view=v;plannerDraft=null;render();}});
window.addEventListener('storage',e=>{
  if(e.key===KEY&&e.newValue){try{state=Core.importState(JSON.parse(e.newValue));Core.reconcile(state);plannerDraft=null;render();toast('已同步另一个页面的最新进度。');}catch(err){toast('另一个页面的存档未能读取，请先备份。',true);}}
});
function autoCheck(){
  if(Date.now()-lastAutoCheck<12000||document.hidden||dialog.open||corruptedRaw)return;lastAutoCheck=Date.now();
  const c=clock();const dayChanged=c.date!==today;const due=Object.values(state.weeks).some(w=>Object.entries(w.days).some(([date,d])=>date>=state.startDate&&!d.settled&&date<=c.date&&Date.now()>=Core.dayDeadline(date)));
  if(dayChanged||due){const r=mutate(s=>Core.reconcile(s));if(r.ok){today=c.date;if(dayChanged){weekKey=monday(today);historyDate=today;}plannerDraft=null;render();toast(dayChanged?'新的一天开始了，昨天的计划已结算。':'22:00 已到，今天的任务已经结算。');}}
}
setInterval(autoCheck,15000);document.addEventListener('visibilitychange',autoCheck);window.addEventListener('focus',autoCheck);
render();if(isFirst&&!storageIssue)setTimeout(welcome,500);
