export const VERSION = 1;
export const DEFAULT_GOALS = { assessment: 2, promo: 5, lesson: 1, training: 3, english: 5 };
export const DEFAULT_WORKDAYS = [0, 1, 2, 3, 4];
export const CATEGORIES = {
  assessment: { label: '望望测评', icon: 'clipboard', color: 'sage' },
  promo: { label: '内容推广', icon: 'megaphone', color: 'peach' },
  lesson: { label: 'AI课堂', icon: 'laptop', color: 'blue' },
  english: { label: '英语口语', icon: 'book', color: 'gold' },
  training: { label: '健身', icon: 'dumbbell', color: 'purple' },
  custom: { label: '自定义', icon: 'pencil', color: 'sage' }
};
export const FURNITURE = [
  { id: 'plants', title: '窗边花架', price: 80, sprite: 0, category: '绿植', desc: '让阳光有个落脚的地方。', x: 17, y: 43, size: 18 },
  { id: 'lamp', title: '温暖落地灯', price: 60, sprite: 1, category: '家具', desc: '给晚归的灵感，留一盏灯。', x: 83, y: 53, size: 15 },
  { id: 'desk', title: '双人书桌', price: 180, sprite: 2, category: '家具', desc: '并肩努力，也并肩发呆。', x: 38, y: 89, size: 27 },
  { id: 'rug', title: '柔软小地毯', price: 90, sprite: 3, category: '家具', desc: '坐下来，慢慢聊今天。', x: 70, y: 91, size: 24 },
  { id: 'records', title: '书与唱片架', price: 150, sprite: 4, category: '家具', desc: '把喜欢的故事和旋律收藏起来。', x: 89, y: 82, size: 21 },
  { id: 'garden', title: '阳台花园', price: 300, sprite: 5, category: '绿植', desc: '属于你们的，一小片春天。', x: 83, y: 27, size: 24 }
];
export const DATES = [
  { id: 'stars', title: '一起看星星', price: 50, icon: 'star', description: '忙完今天，陪你在阳台数星星。', text: '你看，今天又往我们喜欢的生活靠近了一点。', theme: 'stars' },
  { id: 'tea', title: '两杯奶茶的午后', price: 80, icon: 'cup', description: '给认真生活的我们，加一点甜。', text: '今天辛苦啦。你的那杯，我记得要少冰。', theme: 'tea' },
  { id: 'sea', title: '去海边吹吹风', price: 120, icon: 'sun', description: '把待办留在岸上，听一会儿海。', text: '不用着急，把日子一点点过成喜欢的样子。', theme: 'sea' }
];
const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export function clock(now = new Date()) {
  const p = Object.fromEntries(formatter.formatToParts(now).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), minute: Number(p.minute), iso: now.toISOString() };
}
export function addDays(key, count) {
  const d = new Date(`${key}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + count); return d.toISOString().slice(0, 10);
}
export function monday(key) {
  const day = new Date(`${key}T12:00:00Z`).getUTCDay(); return addDays(key, -((day + 6) % 7));
}
export function datesFor(key) { return Array.from({ length: 7 }, (_, i) => addDays(key, i)); }
export function dayDeadline(key) { return Date.parse(`${key}T22:00:00+08:00`); }
function stamp(now) { return now.toISOString(); }
function validDate(value) { return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && addDays(value, 0) === value; }
function clamp(n, low, high) { return Math.min(high, Math.max(low, Number(n) || 0)); }
export function normalizeGoals(input = {}) {
  return Object.fromEntries(Object.keys(DEFAULT_GOALS).map(k => [k, Math.trunc(clamp(input[k] ?? DEFAULT_GOALS[k], 0, k === 'promo' ? 14 : k === 'english' ? 5 : 7))]));
}
function dayState(kind) { return { kind, settled: false, bonus: false, unlocked: kind === 'rest', review: '', missed: 0 }; }
function ledger(state, amount, label, now, meta = {}) {
  state.balance += amount;
  const entry = { id: `l${state.sequence++}`, at: stamp(now), amount, balance: state.balance, label, ...meta };
  state.ledger.push(entry); return entry;
}
export function createState(now = new Date()) {
  const c = clock(now);
  const state = { version: VERSION, weekendDefaults: true, name: '望望和晓晓的成长小家', startDate: c.date, createdAt: c.iso, balance: 0, xp: 0, sequence: 1, preferences: { goals: { ...DEFAULT_GOALS }, workdays: [...DEFAULT_WORKDAYS] }, weeks: {}, ledger: [], owned: [], placements: {}, memories: [], roomPaused: false, lastSaved: c.iso };
  ensureWeek(state, monday(c.date), now); reconcile(state, now); return state;
}
export function ensureWeek(state, key, now = new Date()) {
  if (state.weeks[key]) return state.weeks[key];
  const today = clock(now).date;
  const week = { key, goals: { ...state.preferences.goals }, workdays: [...state.preferences.workdays], days: {}, tasks: [], backlog: [] };
  datesFor(key).forEach((date, index) => { week.days[date] = dayState(week.workdays.includes(index) ? 'work' : 'rest'); });
  state.weeks[key] = week;
  const afterDeadline = now.getTime() >= dayDeadline(today) && today >= key && today <= addDays(key,6);
  if (afterDeadline) { week.days[today] = dayState('rest'); week.days[today].note = '首次排程已过截止时间，从明天开始。'; }
  generateTasks(week, afterDeadline ? addDays(today,1) : today > key ? today : key);
  return week;
}
function templateTasks(week) {
  const list = [];
  function push(category, group, stage, title, reward, minutes, last = false) {
    list.push({ id: `${week.key}:${category}:${group}:${stage}`, category, group: `${category}:${group}`, stage, title, reward, minutes, final: last, custom: false, done: false });
  }
  for (let i = 1; i <= week.goals.assessment; i++) {
    push('assessment', i, 0, `测评 ${i} · 题目与评分定稿`, 20, 75);
    push('assessment', i, 1, `测评 ${i} · 结果文案与配图`, 20, 90);
    push('assessment', i, 2, `测评 ${i} · 上线检查与发布`, 10, 30, true);
  }
  for (let i = 1; i <= week.goals.promo; i++) push('promo', i, 0, `发布第 ${i} 篇推广图文`, 10, 45, true);
  for (let i = 1; i <= week.goals.lesson; i++) {
    push('lesson', i, 0, `AI教程 ${i} · 选题与实操`, 20, 75);
    push('lesson', i, 1, `AI教程 ${i} · 脚本与录制`, 20, 90);
    push('lesson', i, 2, `AI教程 ${i} · 剪辑与发布`, 20, 90, true);
  }
  for (let i = 1; i <= week.goals.training; i++) push('training', i, 0, `完成第 ${i} 次训练`, 10, 45, true);
  return list;
}
function distribute(items, available) {
  items.forEach((t, i) => { t.date = available[items.length <= 1 ? 0 : Math.round(i * (available.length - 1) / (items.length - 1))]; });
}
function generateTasks(week, earliest) {
  const dates = datesFor(week.key);
  const eligible = dates.filter((d, i) => d >= earliest && week.workdays.includes(i) && week.days[d].kind === 'work' && !week.days[d].settled);
  const existing = new Set(week.tasks.map(t => t.id));
  const templates = templateTasks(week).filter(t => !existing.has(t.id));
  week.backlog = [];
  if (!eligible.length) week.backlog = templates;
  else {
    for (const category of ['assessment', 'promo', 'lesson', 'training']) distribute(templates.filter(t => t.category === category), eligible);
    for (const t of templates) { t.required = week.days[t.date].kind === 'work' && !week.days[t.date].unlocked; week.tasks.push(t); }
  }
  const english = week.tasks.filter(t => t.category === 'english' && !t.custom);
  const remaining = Math.max(0, (week.goals.english ?? DEFAULT_GOALS.english) - english.length);
  const occupied = new Set(english.map(t => t.date));
  const slots = eligible.filter(date => !occupied.has(date));
  const sessions = Array.from({ length: remaining }, () => ({
    category: 'english', title: '英语口语 20 分钟', reward: 10, minutes: 20,
    done: false, custom: false, final: true
  }));
  const scheduled = sessions.slice(0, slots.length);
  distribute(scheduled, slots);
  for (const task of scheduled) {
    const base = `${week.key}:english:${task.date}`;
    task.id = base;
    for (let suffix = 2; existing.has(task.id); suffix++) task.id = `${base}:${suffix}`;
    task.required = !week.days[task.date].unlocked;
    week.tasks.push(task);
  }
  week.backlog.push(...sessions.slice(slots.length));
  week.tasks.sort((a, b) => (a.date || '').localeCompare(b.date || '') || Object.keys(CATEGORIES).indexOf(a.category) - Object.keys(CATEGORIES).indexOf(b.category));
}
export function replan(state, key, goals, workdays, now = new Date()) {
  reconcile(state, now);
  const today = clock(now).date;
  if (addDays(key, 6) < today) throw new Error('过去的计划已经归档，不能重新排程。');
  const week = ensureWeek(state, key, now);
  const selected = [...new Set(workdays.filter(n => Number.isInteger(n) && n >= 0 && n < 7))].sort();
  if (selected.length !== 5) throw new Error('请选5个工作日和2个休息日；临时休息时，把另一个未结算的休息日换成工作日。');
  datesFor(key).forEach((date, i) => {
    if ((date < today || week.days[date].settled) && selected.includes(i) !== week.workdays.includes(i)) throw new Error('已结算或过去的日期不能调休，请调换今天尚未结算及之后的日期。');
  });
  week.goals = normalizeGoals(goals); week.workdays = selected; week.manualSchedule = false;
  const movable = t => t.date >= today && !week.days[t.date].settled && !t.done && !t.recovered;
  const custom = week.tasks.filter(t => movable(t) && t.custom && !selected.includes(datesFor(key).indexOf(t.date))).map(t => ({ task: t, required: t.required }));
  week.tasks = week.tasks.filter(t => !movable(t) || t.custom);
  datesFor(key).forEach((date, i) => {
    const day = week.days[date];
    if (date >= today && !day.settled && !day.leave) {
      const wasRest = day.kind === 'rest';
      day.kind = selected.includes(i) ? 'work' : 'rest';
      if (day.kind === 'rest') day.unlocked = true;
      else if (wasRest) day.unlocked = Boolean(day.bonus);
      if (day.kind === 'rest') for (const task of tasksFor(week, date)) task.required = false;
    }
  });
  const eligible = datesFor(key).filter(d => d >= today && !week.days[d].settled && week.days[d].kind === 'work');
  for (const { task, required } of custom) {
    const target = eligible.find(d => d >= task.date) || eligible[0];
    if (target) { task.date = target; task.required = Boolean(required && !week.days[target].unlocked); }
    else task.required = false;
  }
  generateTasks(week, today > key ? today : key);
  state.preferences = { goals: { ...week.goals }, workdays: [...DEFAULT_WORKDAYS] };
  ledger(state, 0, '调整本周工作日与休息日，未完成任务重新排程', now, { date: today, type: 'replan' });
  state.lastSaved = stamp(now);
  return week;
}
export function moveTask(state, weekKey, taskId, targetDate, now = new Date()) {
  reconcile(state, now);
  const week = state.weeks[weekKey], task = week?.tasks.find(t => t.id === taskId);
  if (!task) throw new Error('没有找到这项任务。');
  if (!validDate(targetDate) || monday(targetDate) !== weekKey) throw new Error('请选择同一周的日期。');
  const today = clock(now).date, source = week.days[task.date], target = week.days[targetDate];
  if (task.done || task.recovered) throw new Error('已完成任务保留原记录，不需要移动。');
  if (source.settled || task.date < today || task.makeupOf) throw new Error('历史任务请直接补勾完成，原结算记录保留。');
  if (targetDate < today || target.settled || now.getTime() >= dayDeadline(targetDate)) throw new Error('请选择今天或之后尚未结算的日期。');
  if (task.date === targetDate) return task;
  const from = task.date;
  task.date = targetDate;
  if (target.kind === 'rest' || target.leave) {
    task.requiredBeforeRest ??= task.required;
    task.required = false;
  } else {
    task.required = Boolean((task.requiredBeforeRest ?? task.required) && !target.unlocked);
    delete task.requiredBeforeRest;
  }
  task.manualDate = true; week.manualSchedule = true;
  ledger(state, 0, `移动任务：${task.title}（${from} → ${targetDate}）`, now, { date: today, taskId, type: 'move-task' });
  state.lastSaved = stamp(now);
  return task;
}
export function tasksFor(week, date) { return week?.tasks.filter(t => t.date === date) || []; }
export function requiredFor(week, date) { return tasksFor(week, date).filter(t => t.required); }
function grantDay(state, week, date, now) {
  const day = week.days[date];
  const required = requiredFor(week, date);
  if (day.kind !== 'work' || day.settled || !required.length || !required.every(t => t.done)) return;
  day.unlocked = true;
  if (!day.bonus) { ledger(state, 20, '今日必做全部完成 · 全勤奖励', now, { date, type: 'bonus' }); day.bonus = true; }
  state.roomPaused = false;
}
export function reconcile(state, now = new Date()) {
  const c = clock(now);
  if (!state.weekendDefaults) {
    state.preferences.workdays = [...DEFAULT_WORKDAYS];
    for (const week of Object.values(state.weeks)) {
      // Only migrate the former default; preserve deliberately adjusted weeks.
      if (addDays(week.key,6) < c.date || [...week.workdays].sort().join(',') !== '0,1,2,4,5') continue;
      const dates = datesFor(week.key);
      const editable = date => date >= c.date && !week.days[date].settled && now.getTime() < dayDeadline(date);
      const shifted = new Map([[dates[4],dates[3]],[dates[5],dates[4]]]);
      week.workdays = [...DEFAULT_WORKDAYS];
      for (const [i,date] of dates.entries()) {
        const day = week.days[date];
        if (!editable(date) || day.leave) continue;
        const wasRest = day.kind === 'rest';
        day.kind = i < 5 ? 'work' : 'rest';
        if (day.kind === 'rest') day.unlocked = true;
        else if (wasRest) day.unlocked = Boolean(day.bonus);
      }
      week.tasks = week.tasks.filter(t => !(t.category === 'english' && !t.custom && !t.done && !t.recovered && editable(t.date)));
      for (const task of week.tasks) {
        const target = shifted.get(task.date);
        if (!target || task.done || task.recovered || !editable(task.date) || !editable(target) || week.days[target].leave) continue;
        task.date = target;
        task.required = Boolean(task.required && !week.days[target].unlocked);
      }
      for (const task of week.tasks) if (week.days[task.date].kind === 'rest') task.required = false;
      generateTasks(week, now.getTime() >= dayDeadline(c.date) ? addDays(c.date,1) : c.date > week.key ? c.date : week.key);
    }
    state.weekendDefaults = true;
  }
  ensureWeek(state, monday(c.date), now);
  for (const week of Object.values(state.weeks)) {
    week.tasks = week.tasks.filter(t => !(t.category === 'english' && !t.custom && !t.done && !t.recovered && !t.manualDate && week.days[t.date].kind === 'rest' && t.date >= c.date));
    for (const t of week.tasks) if (t.makeupOf && !t.done) t.required = false;
  }
  for (const week of Object.values(state.weeks).sort((a, b) => a.key.localeCompare(b.key))) {
    for (const date of datesFor(week.key)) {
      if (date < state.startDate || date > c.date) continue;
      const day = week.days[date];
      if (day.settled) continue;
      if (now.getTime() < dayDeadline(date)) { if (date === c.date) grantDay(state, week, date, now); continue; }
      const required = requiredFor(week, date);
      const missing = required.filter(t => !t.done);
      if (day.kind === 'work' && missing.length) {
        for (const task of missing) ledger(state, -10, `未完成：${task.title}`, new Date(dayDeadline(date)), { date, type: 'penalty', taskId: task.id });
        day.missed = missing.length; day.unlocked = false; state.roomPaused = true;
      } else if (day.kind === 'work' && required.length) {
        if (!day.bonus) { ledger(state, 20, '全勤奖励', new Date(dayDeadline(date)), { date, type: 'bonus' }); day.bonus = true; }
        day.unlocked = true; state.roomPaused = false;
      }
      day.settled = true; day.settledAt = new Date(dayDeadline(date)).toISOString();
      day.closingBalance = state.balance;
    }
  }
  state.lastSaved = stamp(now);
  return state;
}
export function toggleTask(state, weekKey, taskId, now = new Date()) {
  reconcile(state, now);
  const week = state.weeks[weekKey], task = week?.tasks.find(t => t.id === taskId);
  if (!task) throw new Error('没有找到这项任务。');
  const day = week.days[task.date], today = clock(now).date;
  if (task.makeupOf || day.settled || task.date < today) return completeLateTask(state, weekKey, taskId, now);
  if (task.done && task.group && week.tasks.some(t => t.group === task.group && t.stage > task.stage && t.done && week.days[t.date].settled)) throw new Error('后续阶段已归档，不能撤销前置任务。');
  const sourceWeek = task.makeupOf ? state.weeks[task.makeupOf.week] : week;
  const sourceTask = task.makeupOf ? sourceWeek?.tasks.find(t => t.id === task.makeupOf.id) : task;
  if (task.makeupOf && !sourceTask) throw new Error('找不到原来的补做任务。');
  if (task.done && task.makeupOf && sourceWeek.tasks.some(t => t.group === sourceTask.group && t.stage > sourceTask.stage && (t.done || t.recovered))) throw new Error('后续阶段已经完成，请先撤销后续阶段，再撤销这次补做。');
  if (!task.done && task.category !== 'english' && task.category !== 'training' && !task.custom && task.stage > 0) {
    const prev = week.tasks.filter(t => t.group === task.group && t.stage < task.stage);
    if (prev.some(t => !t.done && !t.recovered)) throw new Error('请先完成前置阶段；错过截止的阶段，可到成长记录点击「补做」。');
  }
  if (!task.done && task.makeupOf && sourceTask.stage > 0 && sourceWeek.tasks.some(t => t.group === sourceTask.group && t.stage < sourceTask.stage && !t.done && !t.recovered)) throw new Error('先补做同一作品更早的阶段，再完成这一项。');
  task.done = !task.done;
  if (task.done) { task.doneAt = stamp(now); ledger(state, task.reward, task.title, now, { date: today, taskDate: task.date, taskId, type: 'task' }); state.xp += task.reward; }
  else {
    delete task.doneAt; ledger(state, -task.reward, `撤销完成：${task.title}`, now, { date: today, taskDate: task.date, taskId, type: 'undo' }); state.xp = Math.max(0, state.xp - task.reward);
    // Undo dependent stages too, so an unfinished draft cannot still count as a published product.
    if (task.group) {
      for (const child of week.tasks.filter(t => t.group === task.group && t.stage > task.stage && t.done)) {
        if (week.days[child.date].settled) throw new Error('后续阶段已归档，不能撤销前置任务。');
        child.done = false; delete child.doneAt; ledger(state, -child.reward, `同步撤销：${child.title}`, now, { date: today, taskId: child.id, type: 'undo' }); state.xp = Math.max(0, state.xp - child.reward);
      }
    }
    if (day.bonus && task.required) { ledger(state, -20, '撤销全勤奖励', now, { date: today, type: 'undo-bonus' }); day.bonus = false; day.unlocked = false; }
  }
  if (task.makeupOf) { sourceTask.recovered = task.done; sourceTask.recoveredAt = task.done ? stamp(now) : null; }
  if (task.date === today) grantDay(state, week, today, now);
  state.lastSaved = stamp(now); return task;
}
function completeLateTask(state, weekKey, taskId, now) {
  const selected = state.weeks[weekKey]?.tasks.find(t => t.id === taskId);
  if (!selected) throw new Error('没有找到这项任务。');
  const ref = selected.makeupOf || { week: weekKey, id: taskId };
  const week = state.weeks[ref.week], root = week?.tasks.find(t => t.id === ref.id);
  if (!root) throw new Error('找不到原来的任务。');
  if (root.done || root.recovered) throw new Error('这项任务已经完成，不能重复补做或退分。');
  if (root.group && week.tasks.some(t => t.group === root.group && t.stage < root.stage && !t.done && !t.recovered)) throw new Error('请先补做前置阶段。');
  const related = Object.values(state.weeks).flatMap(w => w.tasks).filter(t => t.id === root.id || (t.makeupOf?.week === ref.week && t.makeupOf?.id === ref.id));
  const ids = new Set(related.map(t => t.id));
  const charged = -state.ledger.filter(l => ids.has(l.taskId) && l.type === 'penalty').reduce((sum,l) => sum+l.amount,0);
  const returned = state.ledger.filter(l => ids.has(l.taskId) && l.type === 'penalty-refund').reduce((sum,l) => sum+l.amount,0);
  root.done = true; root.recovered = true; root.lateCompleted = true; root.doneAt = stamp(now); root.recoveredAt = stamp(now);
  for (const t of related) if (t !== root) { t.done = true; t.recovered = true; t.lateCompleted = true; t.doneAt = stamp(now); t.required = false; }
  const refund = Math.max(0, charged-returned);
  ledger(state, refund, `补做完成：${root.title} · 仅退扣分，不发奖励`, now, { date: clock(now).date, taskDate: root.date, taskId: root.id, type: 'penalty-refund' });
  root.refundAmount = refund;
  state.lastSaved = stamp(now);
  return root;
}
export function recoverTask(state, weekKey, taskId, now = new Date()) {
  reconcile(state, now);
  const task = state.weeks[weekKey]?.tasks.find(t => t.id === taskId);
  if (!task || !state.weeks[weekKey].days[task.date].settled) throw new Error('任务尚未结算，请直接勾选。');
  return completeLateTask(state, weekKey, taskId, now);
}
export function addTask(state, input, now = new Date()) {
  reconcile(state, now);
  const today = clock(now).date;
  const title = String(input.title || '').trim().slice(0, 100);
  if (!title) throw new Error('先给任务起个名字吧。');
  if (!validDate(input.date) || input.date < today) throw new Error('请选择今天或之后的日期。');
  const week = ensureWeek(state, monday(input.date), now), day = week.days[input.date];
  if (day.settled) throw new Error('这一天已到截止时间，请安排到之后的日期。');
  if (input.required && day.unlocked) throw new Error('这天已解锁自由时间，请添加为额外加分任务。');
  const t = { id: `custom:${state.sequence++}`, title, date: input.date, category: Object.hasOwn(CATEGORIES, input.category) ? input.category : 'custom', reward: Number(input.reward) === 20 ? 20 : 10, minutes: Math.trunc(clamp(input.minutes || 30, 5, 240)), required: Boolean(input.required), custom: true, final: false, done: false };
  week.tasks.push(t); state.lastSaved = stamp(now); return t;
}
export function deleteExtraTask(state, weekKey, id, now = new Date()) {
  reconcile(state, now);
  const week = state.weeks[weekKey], t = week?.tasks.find(t => t.id === id);
  if (!t || !t.custom || t.required || t.done || week.days[t.date].settled) throw new Error('只有尚未完成的自定义加分任务可以删除。');
  week.tasks = week.tasks.filter(t => t.id !== id); state.lastSaved = stamp(now);
}
export function buyFurniture(state, id, now = new Date()) {
  reconcile(state, now);
  const item = FURNITURE.find(i => i.id === id);
  if (!item) throw new Error('没有找到这件家具。');
  if (state.owned.includes(id)) throw new Error('这件家具已经在你们家了。');
  if (state.roomPaused) throw new Error('小家建设暂停中。按时完成今天必做后再来布置吧。');
  if (state.balance < item.price) throw new Error(`还差 ${item.price - state.balance} 金币，完成任务再来吧。`);
  ledger(state, -item.price, `解锁家具：${item.title}`, now, { date: clock(now).date, type: 'purchase' });
  state.owned.push(id); state.placements[id] = { x: item.x, y: item.y, flip: false, visible: true }; state.lastSaved = stamp(now); return item;
}
export function moveFurniture(state, id, patch, now = new Date()) {
  if (!state.owned.includes(id)) throw new Error('请先解锁这件家具。');
  const old = state.placements[id];
  state.placements[id] = { x: patch.x == null ? old.x : clamp(patch.x, 5, 95), y: patch.y == null ? old.y : clamp(patch.y, 10, 96), flip: patch.flip ?? old.flip, visible: patch.visible ?? old.visible };
  state.lastSaved = stamp(now);
}
export function unlockDate(state, id, now = new Date()) {
  reconcile(state, now);
  const item = DATES.find(i => i.id === id), c = clock(now), week = state.weeks[monday(c.date)];
  if (!item) throw new Error('没有找到这个约会场景。');
  if (!week.days[c.date].unlocked) throw new Error('先完成今天的必做任务，再一起约会吧。');
  if (state.memories.some(m => m.id === id)) return item;
  if (state.balance < item.price || state.roomPaused) throw new Error('先攒够金币、恢复小家建设，再来解锁这段回忆。');
  ledger(state, -item.price, `约会回忆：${item.title}`, now, { date: c.date, type: 'date' });
  state.memories.push({ id, at: stamp(now) }); state.lastSaved = stamp(now); return item;
}
export function takeLeave(state, date, reason, now = new Date()) {
  reconcile(state, now);
  const today = clock(now).date;
  if (!validDate(date) || date < today) throw new Error('已归档的日期不能补请假。');
  if (!String(reason).trim()) throw new Error('请写下调整原因，方便以后回顾。');
  const week = ensureWeek(state, monday(date), now), day = week.days[date];
  if (day.settled) throw new Error('这一天已经结算。');
  day.leave = String(reason).trim().slice(0, 200); day.kind = 'rest'; day.unlocked = true;
  for (const t of tasksFor(week, date)) t.required = false;
  ledger(state, 0, `请假：${day.leave}`, now, { date, type: 'leave' }); state.lastSaved = stamp(now);
}
export function setReview(state, date, text, now = new Date()) {
  const day = state.weeks[monday(date)]?.days[date];
  if (!day) throw new Error('没有找到这一天。');
  day.review = String(text).slice(0, 1000); state.lastSaved = stamp(now);
}
export function weeklyProgress(week) {
  const progress = { assessment: 0, promo: 0, lesson: 0, training: 0 };
  if (!week) return progress;
  for (const t of week.tasks.filter(t => (t.done || t.recovered) && t.final && !t.custom && t.category in progress)) {
    if (t.group && week.tasks.some(x => x.group === t.group && !x.done && !x.recovered)) continue;
    progress[t.category]++;
  }
  return progress;
}
export function daySummary(state, date) {
  const week = state.weeks[monday(date)], day = week?.days[date];
  const tasks = tasksFor(week, date), required = tasks.filter(t => t.required);
  return { day, week, tasks, required, completed: tasks.filter(t => t.done).length, requiredDone: required.filter(t => t.done).length, minutes: tasks.filter(t => !t.done).reduce((a, t) => a + t.minutes, 0) };
}
export function importState(raw) {
  if (!raw || raw.version !== VERSION || !validDate(raw.startDate) || !Number.isFinite(raw.balance) || Math.abs(raw.balance) > 1e9 || !Number.isFinite(raw.xp) || raw.xp < 0 || !Number.isInteger(raw.sequence) || raw.sequence < 1 || !raw.weeks || !Array.isArray(raw.ledger) || !Array.isArray(raw.owned) || !Array.isArray(raw.memories)) throw new Error('这不是有效的成长小家备份。');
  const allowedFurniture = new Set(FURNITURE.map(i => i.id));
  if (raw.owned.some(id => !allowedFurniture.has(id)) || new Set(raw.owned).size !== raw.owned.length || !raw.placements || !raw.preferences || !Array.isArray(raw.preferences.workdays) || raw.preferences.workdays.some(i => !Number.isInteger(i) || i < 0 || i > 6)) throw new Error('备份里的家具或计划数据不完整。');
  for (const id of raw.owned) {
    const p = raw.placements[id];
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || p.x < 5 || p.x > 95 || p.y < 10 || p.y > 96 || typeof p.flip !== 'boolean' || typeof p.visible !== 'boolean') throw new Error('备份里的家具位置不正确。');
  }
  if (raw.memories.some(m => !DATES.some(d => d.id === m.id) || !Number.isFinite(Date.parse(m.at)))) throw new Error('备份里的约会记录不正确。');
  if (Object.keys(raw.weeks).length > 1000 || raw.ledger.length > 100000) throw new Error('备份过大，暂时无法导入。');
  const allIds = new Set();
  for (const [key, week] of Object.entries(raw.weeks)) {
    if (!validDate(key) || monday(key) !== key || week.key !== key || !week.days || !Array.isArray(week.tasks) || week.tasks.length > 1000 || !Array.isArray(week.workdays) || !week.goals) throw new Error('备份里的周计划格式不正确。');
    for (const d of datesFor(key)) if (!week.days[d] || !['work', 'rest'].includes(week.days[d].kind) || typeof week.days[d].settled !== 'boolean' || typeof week.days[d].review !== 'string') throw new Error('备份缺少日期记录。');
    for (const task of week.tasks) {
      if (!task.id || allIds.has(task.id) || !validDate(task.date) || monday(task.date) !== key || !week.days[task.date] || !Object.hasOwn(CATEGORIES, task.category) || ![10, 20].includes(task.reward) || typeof task.title !== 'string' || typeof task.done !== 'boolean' || typeof task.required !== 'boolean' || !Number.isFinite(task.minutes) || (task.doneAt && !Number.isFinite(Date.parse(task.doneAt)))) throw new Error('备份里的任务数据不正确。');
      allIds.add(task.id);
    }
  }
  let expected = 0;
  const ledgerIds = new Set();
  for (const l of raw.ledger) {
    if (ledgerIds.has(l.id) || !Number.isFinite(l.amount) || !Number.isFinite(l.balance) || typeof l.label !== 'string' || !Number.isFinite(Date.parse(l.at))) throw new Error('金币流水格式不正确。');
    expected += l.amount; if (expected !== l.balance) throw new Error('金币流水与余额不一致。'); ledgerIds.add(l.id);
  }
  if (expected !== raw.balance) throw new Error('备份的金币余额与流水不一致。');
  const result = JSON.parse(JSON.stringify(raw));
  result.preferences.goals = normalizeGoals(raw.preferences.goals);
  result.name = String(raw.name || '望望和晓晓的成长小家').slice(0, 40);
  return result;
}
