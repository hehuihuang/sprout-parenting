const $ = selector => document.querySelector(selector);
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const toy = i => `<span class="toy" aria-hidden="true" style="--x:${i%4*100/3}%;--y:${Math.floor(i/4)*50}%"></span>`;
const dialog = $('dialog');
const library = [...guides.flat(), ...lessons, ...faq, urgent];
const read = key => {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
};
function storeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { $('#references').textContent = '存储受限，仅本次有效 · 使用说明'; }
}
const saved = new Set(read('sprout-favorites') || []);
const labels = [...ages.flatMap(age => Array(4).fill(age)), ...lessons.map(a => 'AI 时代育儿 · ' + a[0]), ...faq.map(() => '常见问题'), '婴儿照护'];
function title(a) { return lessons.includes(a) ? a[1] : a[0]; }
function links(keys) {
  return '<div class="sources">' + keys.split(' ').map(k =>
    `<a href="${sources[k][1]}" target="_blank" rel="noopener noreferrer">${sources[k][0]} ↗</a>`).join('') + '</div>';
}
function content(a) {
  return a.slice(3).map(text => {
    const [heading, copy] = text.split('｜');
    return copy ? `<div><h4>${heading}</h4><p>${copy}</p></div>` : `<p>${heading}</p>`;
  }).join('') + links(a[2]);
}
function saveButton(a, full=false) {
  const id = library.indexOf(a);
  const active = saved.has(id);
  return `<button class="save" data-save="${id}" aria-label="收藏${title(a)}" aria-pressed="${active}">${icon('heart')}${full ? '<span>'+(active?'已收藏':'收藏这篇')+'</span>' : ''}</button>`;
}
function select(group, index) {
  [...$(group).children].forEach((item, i) => item.setAttribute('aria-pressed', i===index));
}
function showAge(index) {
  select('#ages',index);
  const illustrations = [
    [8,9,10,11], [8,9,1,0], [8,11,4,2], [0,9,2,11],
    [11,2,3,4], [2,11,6,7], [2,3,6,7], [7,11,6,3]
  ];
  $('#period').textContent = ages[index];
  $('#stageTitle').textContent = index < 4 ? '本阶段照护指南' : '本阶段教育指南';
  $('#cards').innerHTML = guides[index].map((a,i) => `<div class="tile">
    <button class="card" data-read="${library.indexOf(a)}">
    <b>${a[0]}</b><small>${a[1]}</small>${icon('arrow')}${toy(illustrations[index][i])}</button>${saveButton(a)}</div>`).join('');
  $('#note').innerHTML = '<b>给爸妈的小提醒</b>'+notes[index];
  showLesson([0,0,0,0,1,1,2,3][index]);
}
function showLesson(index) {
  select('#aiAges', index);
  const a = lessons[index];
  $('#lesson').innerHTML = `<h3>${a[1]}</h3>${content(a)}<div>${saveButton(a,true)}</div>`;
}
$('#ages').innerHTML = ages.map((age,i)=>`<button class="age" data-age="${i}">${toy(i)}${age}</button>`).join('');
$('#aiAges').innerHTML = lessons.map((a,i)=>`<button data-ai="${i}">${a[0]}</button>`).join('');
$('#questions').innerHTML = faq.map(a=>`<details><summary>${a[0]}${icon('plus')}</summary><article>${content(a)}${saveButton(a,true)}</article></details>`).join('');

// 用本地日历日期计算日龄，避免夏令时和填写时刻影响跨天计数。
function calendarDay() {
  const now = new Date();
  return Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()) / 86400000;
}
let birthDay = read('sprout-birth-day');
let currentStage;
function refreshAge(resetStage=false) {
  const today = calendarDay();
  const days = birthDay === null ? 42 : Math.max(0,today-birthDay);
  const birth = new Date((today-days)*86400000);
  const stage = [0,3,6,12,24,36,48,72].findLastIndex(months=>{
    const month = birth.getUTCMonth()+months;
    const year = birth.getUTCFullYear();
    const last = new Date(Date.UTC(year,month+1,0)).getUTCDate();
    return Date.UTC(year,month,Math.min(last,birth.getUTCDate())) <= today*86400000;
  });
  $('#days').textContent = days;
  syncMenu(days);
  $('#days').setAttribute('aria-label',`出生 ${days} 天，点击修改天数`);
  $('#days').classList.toggle('long',days>=1000);
  $('#weeks').textContent = days<7 ? '出生第一周' : `出生满 ${Math.floor(days/7)} 周`;
  if (stage!==currentStage || resetStage) {
    currentStage = stage;
    showAge(stage);
  }
}
function editDays() {
  openPanel('修改宝宝天数',`<form id="ageForm">
    <label for="ageInput">今天是宝宝出生后多少天？</label>
    <input id="ageInput" type="number" inputmode="numeric" min="0" max="9999" step="1" required aria-describedby="ageHelp" value="${$('#days').textContent}">
    <p class="note" id="ageHelp">出生当天算 0 天。保存后每天自动增加 1 天，周龄和推荐阶段也会随之更新。仅保存在当前浏览器。</p>
    <div class="row"><button type="button" id="cancelAge">取消</button><button class="primary" type="submit">保存</button></div>
  </form>`);
  const input = $('#ageInput');
  input.focus();
  input.select();
  $('#cancelAge').onclick = () => dialog.close();
  $('#ageForm').onsubmit = e=>{
    e.preventDefault();
    birthDay = calendarDay()-input.valueAsNumber;
    storeLocal('sprout-birth-day',birthDay);
    refreshAge(true);
    dialog.close();
  };
}
$('#days').onclick = $('.badge').onclick = editDays;
refreshAge();
setInterval(()=>{
  if (!document.hidden && birthDay!==null) refreshAge();
},60000);
document.addEventListener('visibilitychange',()=>{
  if (!document.hidden) refreshAge();
});

let returnToList;
function openPanel(heading, html, back) {
  returnToList = back;
  $('#back').hidden = !back;
  $('#dialogTitle').textContent = heading;
  $('#body').innerHTML = html;
  if (!dialog.open) dialog.showModal();
  $('#close').focus();
  dialog.scrollTop = 0;
}
function openArticle(a, back) {
  openPanel(labels[library.indexOf(a)],`<article class="${a===urgent?'alert':''}"><h3>${title(a)}</h3>${content(a)}${saveButton(a,true)}</article>`,back);
}
function results(list, empty) {
  return list.map(a=>{
    const id = library.indexOf(a);
    return `<button class="row" data-read="${id}"><span><small>${labels[id]}</small>${title(a)}</span>${icon('arrow')}</button>`;
  }).join('') || `<p class="empty">${empty}</p>`;
}
function find(query='') {
  openPanel('搜索指南','<input type="search" id="query" aria-label="搜索内容" placeholder="试试“吐奶”“睡眠”或“AI”"><div id="matches"></div>');
  const field = $('#query');
  field.value = query;
  field.oninput = () => {
    const term = field.value.toLowerCase().trim().replaceAll(' ','').replaceAll('-','–').replace('发烧','发热');
    const filtered = library.filter((a,i)=>(labels[i]+a[0]+a[1]+a.slice(3).join('')).toLowerCase().replaceAll(' ','').includes(term));
    if (term && filtered.includes(urgent)) filtered.unshift(...filtered.splice(filtered.indexOf(urgent),1));
    $('#matches').innerHTML = results(filtered, '没有找到相关内容，换个短一点的关键词试试。');
  };
  field.oninput();
  field.focus();
}
function favorites() {
  openPanel('我的收藏',results([...saved].map(id=>library[id]),'还没有收藏。点一下指南旁的小爱心，就能在这里找到它。')+'<p class="note">收藏保存在当前浏览器中，清除浏览数据后会丢失。</p>');
}
let daily = read('sprout-today');
function today() {
  refreshAge();
  const date = new Date().toLocaleDateString('zh-CN');
  const tasks = currentStage===0 ? checklist : guides[currentStage];
  if (daily?.date !== date || (daily.stage ?? 0)!==currentStage) daily = {date, stage:currentStage, checks:[]};
  openPanel('今日照护清单',`<div id="progress"></div>
    <p class="note">给 ${$('#days').textContent} 天宝宝的日常提醒，每天自动重置。勾选只表示今天留意过。${currentStage===0?'喂奶和睡眠安全每次都要关注。':''}</p>
    ${tasks.map(([task,info],i)=>`<label class="check"><input type="checkbox" value="${i}" ${daily.checks.includes(i)?'checked':''}><span>${task}<small>${info}</small></span></label>`).join('')}
    <button id="warningLink">${icon('shield')}哪些情况需要立即就医？</button>`);
  function progress(){
    $('#progress').textContent = date+'　已留意 '+daily.checks.length+' / '+tasks.length;
  }
  progress();
  document.querySelectorAll('.check input').forEach(input=>input.onchange=()=>{
    if (date!==new Date().toLocaleDateString('zh-CN')) return today();
    daily.checks = [...document.querySelectorAll('.check input:checked')].map(item=>+item.value);
    storeLocal('sprout-today',daily);
    progress();
  });
  $('#warningLink').onclick = () => openArticle(urgent,today);
}
$('#today').onclick = today;
$('#warning').onclick = () => openArticle(urgent);
$('#favorites').onclick = favorites;
$('#find').onclick = () => find();
$('#references').onclick = () => openPanel('参考资料与使用说明',`<article>
  <p>点击首页橙色数字可修改日龄。默认展示 42 天，首次保存后按本地日期自动更新。可随时手动浏览其他阶段。分龄区间从满该月龄或年龄开始，最后一档包括 7 岁。活动和对话为家庭示例，可按兴趣调整，不是发育考核。</p>
  <h4>健康信息</h4><p>参考以下机构的公开科普，不能代替个体诊疗。地区、配方产品及个体情况有差异，体检、接种、营养与补充剂请遵从当地医护建议。</p>
  <h4>隐私与使用</h4><p>无需账号，不接入 AI 服务。根据天数推算的出生日期、清单和收藏仅存本浏览器，隐私模式、文件路径或浏览器设置可能影响保存。点击资料会在新标签页打开外部网站，需联网。</p>
  ${links(Object.keys(sources).join(' '))}</article>`);
$('#back').onclick = () => returnToList();
$('#close').onclick = () => dialog.close();
dialog.onclick = e => {
  if(e.target!==dialog) return;
  const r = dialog.getBoundingClientRect();
  if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
};
document.addEventListener('click',e=>{
  const btn = e.target.closest('button');
  if(!btn) return;
  const {age,ai,save,read} = btn.dataset;
  if(age!==undefined) showAge(+age);
  if(ai!==undefined) showLesson(+ai);
  if(read!==undefined){
    const q = $('#query')?.value;
    openArticle(library[+read],dialog.open ? (q===undefined ? favorites : ()=>find(q)) : null);
  }
  if(save!==undefined){
    const id = +save;
    if(saved.has(id)) saved.delete(id); else saved.add(id);
    storeLocal('sprout-favorites',[...saved]);
    document.querySelectorAll(`[data-save="${id}"]`).forEach(button=>{
      button.setAttribute('aria-pressed',saved.has(id));
      if(button.querySelector('span')) button.querySelector('span').textContent = saved.has(id)?'已收藏':'收藏这篇';
    });
  }
});
const nav = [...document.querySelectorAll('nav a')];
function markSection(){
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const active = atBottom ? nav.at(-1) : nav.filter(a=>$(a.hash).getBoundingClientRect().top<=140).pop() || nav[0];
  nav.forEach(a=>a.classList.toggle('on',a===active));
}
window.addEventListener('scroll',markSection,{passive:true});
markSection();
