'use strict';
const byId = id => document.getElementById(id);
const escapeText = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shelf = byId('library'), detail = byId('detail'), practice = byId('practice');
const groups = {linux: 'Linux', psql: 'PostgreSQL · psql', docker: 'Docker'};
const allCards = [...cards, ...toolCards];
const practiceCards = allCards.filter(card => card.answers?.length);
const practiceCatalog = new Map(practiceCards.map(card => [card.name, card]));
const catalog = new Map(allCards.map(c => [c.name, c]));
const cardRoutes = new Map(allCards.map(c => [encodeURIComponent(c.name), c]));
const store = 'linux-practice-v1';
const allLabs = [...labs, ...toolLabs];
const labCatalog = new Map(allLabs.map(task => [task.id, task]));
const preferenceKey = 'linux-practice-settings';
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let preferences = {};
try { preferences = JSON.parse(localStorage.getItem(preferenceKey)) || {}; } catch {}
const maxCount = Math.min(cards.length, labs.length);
if (!Number.isInteger(preferences.count) || preferences.count < 1 || preferences.count > maxCount) preferences.count = 5;
const themeMenu = byId('appTheme'), accentMenu = byId('appAccent'), countMenu = byId('taskCount');
for (let n = 1; n <= maxCount; n++) countMenu.add(new Option(String(n), String(n)));
themeMenu.value = ['light', 'dark'].includes(preferences.theme) ? preferences.theme : 'system';
accentMenu.value = ['blue', 'violet', 'amber'].includes(preferences.accent) ? preferences.accent : 'green';
countMenu.value = String(preferences.count);
function applyTheme() {
  const dark = themeMenu.value === 'dark' || (themeMenu.value === 'system' &&
    (window.Appearance ? window.Appearance.systemDark() : systemTheme.matches));
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.accent = accentMenu.value;
  const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (window.Appearance) window.Appearance.setBarTheme(dark, background);
}
function savePreferences() {
  preferences = {theme: themeMenu.value, accent: accentMenu.value, count: Number(countMenu.value)};
  try { localStorage.setItem(preferenceKey, JSON.stringify(preferences)); } catch {}
  applyTheme();
}
themeMenu.onchange = accentMenu.onchange = countMenu.onchange = savePreferences;
if (window.Updates) {
  const checkUpdate = byId('checkUpdate');
  checkUpdate.hidden = false;
  checkUpdate.onclick = () => window.Updates.check();
}
window.refreshTheme = applyTheme;
if (systemTheme.addEventListener) systemTheme.addEventListener('change', applyTheme);
applyTheme();

let activeGroup = 'linux', round, labRound;
const typingRounds = new Map(), labRounds = new Map();
const groupOf = item => item.group || 'linux';
const storeKey = (group, mode) => store + (mode === 'terminal' ? '-labs' : '') + (group === 'linux' ? '' : '-' + group);
function restoreRound(group, mode, pool) {
  try {
    const data = JSON.parse(localStorage.getItem(storeKey(group, mode)));
    if (data && Array.isArray(data.ids) && data.ids.length && Array.isArray(data.results) &&
      data.results.length <= data.ids.length &&
      data.ids.every(id => pool.has(id) && groupOf(pool.get(id)) === group)) return data;
  } catch {}
  return null;
}
for (const group of Object.keys(groups)) {
  typingRounds.set(group, restoreRound(group, 'typing', practiceCatalog));
  labRounds.set(group, restoreRound(group, 'terminal', labCatalog));
}
function persist(mode, data, rounds) {
  rounds.set(activeGroup, data);
  try { localStorage.setItem(storeKey(activeGroup, mode), JSON.stringify(data)); } catch {}
}
function save() { persist('typing', round, typingRounds); }
function saveLab() { persist('terminal', labRound, labRounds); }
function groupItems(items) { return items.filter(item => groupOf(item) === activeGroup); }
function cardLink(name) { return '#cmd/' + encodeURIComponent(name); }
function shuffle(items) {
  const result = items.slice();
  for (let i=result.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
function start(ids) {
  round={ids:ids || shuffle(groupItems(practiceCards)).slice(0,preferences.count).map(c=>c.name),results:[],draft:'',hint:false,solved:false,feedback:''};
  save(); drawPractice();
}
for(const topic of new Set(cards.map(c=>c.topic))) byId('theme').add(new Option(topic[0].toUpperCase()+topic.slice(1),topic));
function list() {
  const group = byId('libraryGroup').value;
  const q=byId('query').value.trim().toLowerCase(), topic=group==='linux' ? byId('theme').value : '';
  byId('theme').hidden = group !== 'linux';
  const found=allCards.filter(c=>groupOf(c)===group&&(!topic||topic===c.topic)&&[c.name,c.syntax,c.desc,c.note,c.topic].join(' ').toLowerCase().includes(q));
  byId('count').textContent=found.length?'Команд в списке · '+found.length:'Совпадений нет. Измените запрос или тему.';
  byId('list').innerHTML=found.map(c=>'<a class="row" href="'+cardLink(c.name)+'"><b>'+escapeText(c.name)+'</b><span>'+escapeText(c.desc)+'</span><i aria-hidden="true">›</i></a>').join('');
}
byId('query').oninput=list; byId('theme').onchange=list;
byId('libraryGroup').onchange=list;
function card(c) {
  byId('libraryGroup').value = groupOf(c);
  const options = c.opts.length ? '<dl>'+c.opts.map(([k,v])=>'<div><dt><code>'+escapeText(k)+'</code></dt><dd>'+escapeText(v)+'</dd></div>').join('')+'</dl>' : '<p>Без опций.</p>';
  detail.innerHTML='<a href="#library">← Все команды</a><article><small>'+escapeText(c.topic)+'</small><h2 class="cmd">'+escapeText(c.name)+'</h2><h3>Синтаксис команды</h3><code>'+escapeText(c.syntax).replace(/\n/g,'<br>')+'</code><h3>Описание</h3><p>'+escapeText(c.desc)+'</p><h3>Опции</h3>'+options+'<h3>Примеры</h3><pre><b aria-hidden="true">'+escapeText(c.prompt || '$')+' </b>'+escapeText(c.example)+'</pre><p>'+escapeText(c.note)+'</p></article>';
}
// Only parse the limited answer forms used in these exercises. Never invoke a shell.
function normalized(input) {
  const words=input.trim().replace(/^\$\s+/,'').match(/(?:'[^']*'|"[^"]*"|[^\s'"]+)+/g)||[];
  if(words.length===0 || /['"]/.test(input.replace(/'[^']*'|"[^"]*"/g,''))) return '';
  const name=words.shift();
  const shortFlags={ls:'al',sort:'nr',du:'sh',id:'un',grep:'n',df:'h',free:'h'};
  const flags=[],args=[];
  for(let word of words){
    if(/^(['"])[^$*`]*\1$/.test(word)) word=word.slice(1,-1);
    if(shortFlags[name] && /^-[a-z]+$/.test(word) && [...word.slice(1)].every(ch=>shortFlags[name].includes(ch))) flags.push(...word.slice(1));
    else args.push(word);
  }
  return JSON.stringify([name,flags.sort(),args]);
}
function drawPractice() {
  if(!round){practice.innerHTML='<article><a href="#practice">← Режимы практики</a><h2>Ввод команд · '+groups[activeGroup]+'</h2><p>Заданий за занятие · '+Math.min(preferences.count, groupItems(practiceCards).length)+'</p><button id="begin">Начать занятие</button></article>';byId('begin').onclick=()=>start();return;}
  const n=round.results.length, total=round.ids.length;
  if(n===total){
    const hard=round.ids.filter((id,i)=>round.results[i]!=='self');
    const labels={self:'Самостоятельно',help:'С подсказкой или после ошибки',skip:'Пропущено'};
    practice.innerHTML='<article><small>Итоги занятия</small><h2>Самостоятельно · '+(total-hard.length)+' из '+total+'</h2>'+round.ids.map((id,i)=>'<p><code>'+id+'</code> · '+labels[round.results[i]]+'</p>').join('')+'<div class="actions"><button id="again">Новое занятие</button>'+(hard.length?'<button class="secondary" id="retry">Повторить сложные</button>':'')+'<a class="button secondary" href="#practice">Режимы практики</a></div></article>';
    byId('again').onclick=()=>start();if(hard.length)byId('retry').onclick=()=>start(hard);return;
  }
  const c=catalog.get(round.ids[n]);
  practice.innerHTML='<article><a href="#practice">← Режимы практики</a><p class="settings-line"><small>Задание '+(n+1)+' из '+total+'</small></p><progress value="'+n+'" max="'+total+'"></progress><h2>'+escapeText(c.task)+'</h2><form id="form"><label>Ваша команда<input id="answer" class="answer" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Введите команду"></label><p id="feedback" aria-live="polite"></p><div class="actions">'+(round.solved?'<button type="button" id="next">'+(n+1===total?'Результаты':'Дальше')+'</button>':'<button>Проверить</button><button type="button" class="secondary" id="hint">Подсказка</button><button class="secondary" type="button" id="skip">Пропустить</button>')+'</div></form><div id="tip"></div></article>';
  const answer=byId('answer');answer.value=round.draft;answer.readOnly=round.solved;
  byId('feedback').textContent=round.feedback;
  function showHint(){byId('tip').innerHTML='<p>Пригодится <a href="'+cardLink(c.name)+'">карточка '+escapeText(c.name)+'</a>.</p>';}
  if(round.hint)showHint();
  answer.oninput=()=>{round.draft=answer.value;save();};
  function finish(mark){round.results.push(mark);Object.assign(round,{draft:'',hint:false,mistake:false,solved:false,feedback:''});save();drawPractice();}
  byId('form').onsubmit=e=>{
    e.preventDefault();if(round.solved)return;
    if(!answer.value.trim()){byId('feedback').textContent='Введите команду.';return;}
    round.draft=answer.value;
    round.solved=c.answers.some(a=>normalized(a)===normalized(answer.value));
    if(!round.solved)round.mistake=true;
    round.feedback=round.solved?'Верно.':'Этот вариант не распознан. Проверьте команду и аргументы или откройте подсказку.';
    save();drawPractice();
  };
  if(round.solved)byId('next').onclick=()=>finish(round.hint||round.mistake?'help':'self');
  else{byId('skip').onclick=()=>finish('skip');byId('hint').onclick=()=>{round.hint=true;save();showHint();};}
}
function startLab(ids) {
  labRound = {ids: ids || shuffle(groupItems(allLabs)).slice(0, preferences.count).map(task => task.id), results: [], hint: false, check: false};
  saveLab();
  drawLab();
}
function drawLab() {
  const back = '<a href="#practice">← Режимы практики</a>';
  if (!labRound) {
    practice.innerHTML = '<article>'+back+'<h2>В терминале · '+groups[activeGroup]+'</h2><p>Выполняйте задания в своём терминале и сверяйте результат.</p><p>Заданий за занятие · '+Math.min(preferences.count, groupItems(allLabs).length)+'</p><button id="labBegin">Начать занятие</button></article>';
    byId('labBegin').onclick = () => startLab();
    return;
  }
  const index = labRound.results.length;
  const total = labRound.ids.length;
  if (index === total) {
    const remaining = labRound.ids.filter((id, i) => !labRound.results[i]);
    practice.innerHTML = '<article>'+back+'<h2>Выполнено · '+(total-remaining.length)+' из '+total+'</h2><div class="actions"><button id="labBegin">Новое занятие</button>'+
      (remaining.length ? '<button id="labRetry" class="secondary">Повторить пропущенные</button>' : '')+'</div></article>';
    byId('labBegin').onclick = () => startLab();
    if (remaining.length) byId('labRetry').onclick = () => startLab(remaining);
    return;
  }
  const task = labCatalog.get(labRound.ids[index]);
  const setup = task.group ? task.setup : labSetup;
  const instructions = task.instructions || 'Вставьте блок целиком в терминал Linux. Он создаст новый каталог в домашней папке, перейдёт в него и подготовит файлы.';
  practice.innerHTML = '<article>'+back+'<p class="settings-line"><small>Задание '+(index+1)+' из '+total+'</small></p><progress value="'+index+'" max="'+total+'"></progress><h2>'+escapeText(task.task)+'</h2>'+
    '<details id="setup"><summary>Подготовка</summary><p>'+escapeText(instructions)+'</p>'+
    (setup ? '<pre>'+escapeText(setup)+'</pre>' : '')+'</details>'+
    '<details id="labHint"><summary>Подсказка</summary><p>'+escapeText(task.hint)+' <a href="'+cardLink(task.command)+'">Карточка '+escapeText(task.command)+'</a></p></details>'+
    '<details id="labCheck"><summary>Проверить себя</summary><pre><b aria-hidden="true">'+escapeText(task.prompt || '$')+' </b>'+escapeText(task.check)+'</pre><p>'+escapeText(task.expected)+'</p></details>'+
    (task.cleanup ? '<details><summary>После задания</summary><pre>'+escapeText(task.cleanup)+'</pre><p>'+
      (task.group === 'psql' ? 'Выход из psql завершит сеанс и удалит его временную таблицу.' : 'Остановите учебный контейнер. Docker автоматически удалит его.')+'</p></details>' : '')+
    '<div class="actions"><button id="labDone">Выполнено</button><button id="labSkip" class="secondary">Пропустить</button></div></article>';
  for (const [id, field] of [['setup', 'setup'], ['labHint', 'hint'], ['labCheck', 'check']]) {
    const disclosure = byId(id);
    disclosure.open = Boolean(labRound[field]);
    const activeRound = labRound;
    disclosure.ontoggle = () => {
      if (labRound !== activeRound || labRound.results.length !== index || byId(id) !== disclosure) return;
      labRound[field] = disclosure.open;
      saveLab();
    };
  }
  function finish(done) {
    labRound.results.push(done);
    Object.assign(labRound, {setup: false, hint: false, check: false});
    saveLab();
    drawLab();
  }
  byId('labDone').onclick = () => finish(true);
  byId('labSkip').onclick = () => finish(false);
}
const settingsButton = byId('settingsButton');
let openedSettings = false;
settingsButton.onclick = () => {
  if (location.hash !== '#settings') {
    openedSettings = true;
    location.hash = '#settings';
  } else if (openedSettings) {
    history.back();
  } else {
    location.hash = '#library';
  }
};
function route(){
  const hash = location.hash;
  const c = hash.startsWith('#cmd/') && cardRoutes.get(hash.slice(5));
  const practiceRoute = hash.match(/^#(typing|terminal)(?:\/(linux|psql|docker))?$/);
  const training = hash === '#practice' || Boolean(practiceRoute);
  const settings = hash === '#settings';
  detail.hidden = !c;
  practice.hidden = !training;
  byId('settings').hidden = !settings;
  shelf.hidden = !!c || training || settings;
  byId('bookTab').setAttribute('aria-current', training || settings ? 'false' : 'page');
  byId('practiceTab').setAttribute('aria-current', training ? 'page' : 'false');
  settingsButton.setAttribute('aria-label', settings ? 'Назад' : 'Настройки');
  byId('settingsIcon').hidden = settings;
  byId('settingsBack').hidden = !settings;
  if (!settings) openedSettings = false;
  if (c) card(c);
  else if (practiceRoute) {
    activeGroup = practiceRoute[2] || 'linux';
    round = typingRounds.get(activeGroup);
    labRound = labRounds.get(activeGroup);
    if (practiceRoute[1] === 'typing') drawPractice();
    else drawLab();
  }
  else if (training) practice.innerHTML = '<h2>Практика</h2>'+Object.entries(groups).map(([group, label]) =>
    '<article><h3>'+label+'</h3><div class="actions"><a class="button" href="#typing/'+group+
    '">Ввод команд</a><a class="button secondary" href="#terminal/'+group+'">В терминале</a></div></article>').join('');
  else if (!settings) list();
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);route();
