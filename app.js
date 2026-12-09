'use strict';
const byId = id => document.getElementById(id);
const money = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const wholeRubles = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false});
const percent = new Intl.NumberFormat('ru-RU', {style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1});
const toMillions = kopecks => money.format(kopecks / 100000000);
const source = window.CAMPUS_FINANCE;
const repairLine = source.rows.find(row => row.var === 'repair');
const defaultRepair = Math.round(repairLine.rub * 100);
const groups = [
  ['cap', 'CAPEX и подготовка площадки'],
  ['launch', 'Разовые услуги и запуск'],
  ['annual', 'Текущие расходы (OPEX)']
];
const directions = [
  ['it', 'ИТ и мультимедиа'],
  ['premises', 'Помещения и мебель'],
  ['school', 'Услуги «Школы 21»'],
  ['university', 'Команда и другие расходы вуза']
];
const colors = {
  it: '#087862', premises: '#356aa4', school: '#7655a3', university: '#b06428',
  cap: '#087862', launch: '#a35f27', annual: '#356aa4'
};
const params = new URLSearchParams(location.search);
let scenario = params.get('scenario') === 'base' ? 'base' : 'full';
let view = params.get('view') === 'group' ? 'group' : 'direction';
let selected = params.get('item');
let current;

function parseRepair(raw) {
  const cleaned = raw.trim().replace(',', '.');
  const valid = /^\d{1,4}(?:\.\d{1,6})?$/.test(cleaned) && Number(cleaned) <= 1000;
  return valid ? Math.round(Number(cleaned) * 100000000) : null;
}

if (params.has('repair') && parseRepair(params.get('repair')) !== null) {
  byId('repair').value = params.get('repair').replace('.', ',');
}
for (const name of ['quarters', 'staff']) {
  const field = byId(name);
  if ([...field.options].some(option => option.value === params.get(name))) field.value = params.get(name);
}

function getEstimate() {
  const repair = parseRepair(byId('repair').value);
  const valid = repair !== null;
  const quarters = Number(byId('quarters').value);
  const staff = Number(byId('staff').value);
  const sums = {cap: 0, launch: 0, annual: 0};
  const items = source.rows.filter(row => scenario === 'full' || !row.extra).map(row => {
    let value = Math.round(row.rub * 100);
    let note = row.note;
    if (row.var === 'repair') {
      value = repair;
      if (value !== defaultRepair) note = 'Изменённый сценарий вместо исходных 50 323 240 ₽. АПС учтена отдельно.';
    }
    if (row.var === 'quarters') {
      value = Math.round(value * quarters / 4);
      note = 'Расчёт на ' + quarters + ' кв. по 4,65 млн ₽. Лицензия с поддержкой на 12 месяцев стоит 18,60 млн ₽.';
    }
    if (row.var === 'staff' && staff === 2) {
      value += Math.round(source.extraITyear * 100);
      note = 'Шесть сотрудников на 12 месяцев с налогами. Второй ИТ-специалист добавляет 1,68 млн ₽ в год. Премии уточняются.';
    }
    sums[row.group] += value ?? 0;
    const basis = row.var === 'repair' && repair !== defaultRepair ? 'Параметры сценария' : row.source;
    return {...row, value, note, source: basis};
  });
  const once = valid ? sums.cap + sums.launch : null;
  return {valid, repair, quarters, staff, items, sums, once, total: valid ? once + sums.annual : null};
}

function saveView() {
  if (!current.valid || !/^https?:$/.test(location.protocol)) return;
  const url = new URL(location.href);
  const settings = {
    view: view === 'group' ? view : null,
    item: selected !== (view === 'group' ? 'cap' : 'it') ? selected : null,
    scenario: scenario === 'base' ? scenario : null,
    repair: current.repair === defaultRepair ? null : current.repair / 100000000,
    quarters: current.quarters === 4 ? null : current.quarters,
    staff: current.staff === 1 || scenario === 'base' ? null : current.staff
  };
  for (const [name, value] of Object.entries(settings)) {
    if (value === null) url.searchParams.delete(name);
    else url.searchParams.set(name, value);
  }
  url.hash = 'budget';
  if (location.href !== url.href) history.replaceState(null, '', url);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const sumItems = items => items.reduce((sum, item) => sum + item.value, 0);

function flowData() {
  const entries = view === 'direction' ? directions : groups;
  return entries.map(([id, name]) => {
    const items = current.items.filter(row => row[view] === id);
    return {id, name, items, amount: sumItems(items)};
  }).filter(flow => flow.items.length);
}

function noteFor(id) {
  const {sums, items, quarters} = current;
  const sumFor = key => toMillions(sumItems(items.filter(row => row.var === key)));
  const technology = items.filter(row => row.direction === 'it');
  const cloud = sumItems(technology.filter(row => row.group === 'annual'));
  const purchase = sumItems(technology) - cloud;
  const notes = {
    it: 'Аренда облака уже входит в ИТ-смету. На оборудование и монтаж приходится ' + toMillions(purchase) + ' млн ₽, на год работы облака — ' + toMillions(cloud) + ' млн ₽.',
    premises: 'Капстрой — ' + sumFor('repair') + ' млн ₽. АПС — ещё 850 000 ₽ из другого источника. Проект, мебель и навигация добавляют 12,70 млн ₽.',
    school: 'Консалтинг и первые интенсивы оплачиваются разово. За платформу заложено ' + sumFor('quarters') + ' млн ₽ за ' + quarters + ' кв. с поддержкой.',
    university: 'Это дополнение к базовому сценарию. Вузу предстоит утвердить штат, формат открытия и расходы на продвижение.',
    cap: 'ИТ-комплект рассчитан на 50 мест с резервом 10%. На плане 51 позиция. Перед закупкой нужно согласовать число рабочих мест.',
    launch: 'Вместе с оборудованием и подготовкой помещений запуск требует ' + toMillions(sums.cap + sums.launch) + ' млн ₽. Сверить работы поставщиков с техконсалтингом школы.',
    annual: 'Платформа рассчитана на ' + quarters + ' кв., облако — на 12 месяцев. ' + (scenario === 'full' ? 'ФОТ учтён за полный год с налогами, без премий.' : 'Базовый сценарий учитывает только облако и платформу.')
  };
  return notes[id];
}

// The chart partitions the same rows twice. The detail panel only bundles rows
// within the active partition, so every expense appears exactly once.
function detailParts(items) {
  const parts = new Map();
  for (const row of items) {
    let name = row.name;
    if (row.direction === 'it' && row.group === 'cap') name = 'Оборудование и техника';
    if (row.direction === 'it' && row.group === 'launch') name = 'Монтаж и настройка';
    if (row.extra && row.group === 'launch') name = 'Открытие и продвижение';
    if (row.var === 'quarters') name = 'Лицензия и поддержка';
    if (!parts.has(name)) parts.set(name, []);
    parts.get(name).push(row);
  }
  return [...parts].sort((a, b) => sumItems(b[1]) - sumItems(a[1]));
}

function showBreakdown(flow) {
  selected = flow.id;
  for (const target of document.querySelectorAll('[data-flow]')) {
    const active = selected === target.dataset.flow;
    target.classList.toggle('is-current', active);
    if (target.tagName === 'BUTTON') target.setAttribute('aria-pressed', String(active));
  }
  byId('breakdown').style.setProperty('--branch', colors[selected]);
  byId('detail-heading').textContent = flow.name;
  byId('detail-value').textContent = toMillions(flow.amount) + ' млн ₽ · ' + percent.format(flow.amount / current.total) + ' от общей суммы';
  const lines = byId('detail-lines');
  lines.replaceChildren();
  for (const [label, rows] of detailParts(flow.items)) {
    const box = element('details', 'line-detail');
    const summary = element('summary');
    summary.append(element('span', '', label), element('strong', '', toMillions(sumItems(rows))));
    box.append(summary);
    for (const row of rows) {
      const part = element('div', 'line-source');
      part.append(element('b', '', row.name + ' · ' + money.format(row.value / 100) + ' ₽'),
        element('p', '', row.note), element('small', '', row.source));
      if (row.parts && row.value === defaultRepair) {
        for (const piece of row.parts) {
          part.append(element('p', '', piece.name + ' · ' + piece.rub.toLocaleString('ru-RU') + ' ₽'));
        }
      }
      box.append(part);
    }
    lines.append(box);
  }
  byId('detail-note').textContent = noteFor(selected).replaceAll(' млн ₽', '\u00a0млн\u00a0₽');
}

function svgElement(tag, attributes) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function highlightFlow(id, hover) {
  for (const target of document.querySelectorAll('[data-flow="' + id + '"]')) {
    target.classList.toggle('is-pointed', hover);
  }
}

function renderFlows() {
  const flows = flowData();
  const drawing = byId('flow-paths');
  const choices = byId('flow-choices');
  const byDirection = view === 'direction';
  const heading = byDirection ? 'Направления' : 'Виды затрат';
  byId('flow-heading').textContent = heading + ', млн ₽';
  byId('flow-total').textContent = toMillions(current.total);
  choices.setAttribute('aria-label', heading + ' в миллионах рублей');
  drawing.replaceChildren();
  choices.replaceChildren();
  // These gutters reserve the touch area for small amounts without inflating the bands.
  const height = 320;
  const streamHeight = 142;
  const gap = (height - streamHeight) / flows.length;
  let from = (height - streamHeight) / 2;
  let top = 0;
  const rail = svgElement('rect', {x: 0, y: from, width: 10, height: streamHeight, rx: 2, fill: '#163e37'});
  drawing.append(rail);
  const tracks = [];
  for (const flow of flows) {
    const thickness = flow.amount / current.total * streamHeight;
    const dest = top + gap / 2;
    const end = dest + thickness;
    const bottom = from + thickness;
    const segment = svgElement('g', {'data-flow': flow.id, fill: colors[flow.id]});
    const shape = 'M 10 ' + from + ' C 134 ' + from + ' 153 ' + dest + ' 290 ' + dest +
      ' V ' + end + ' C 153 ' + end + ' 134 ' + bottom + ' 10 ' + bottom + ' Z';
    segment.append(svgElement('path', {d: shape}), svgElement('rect', {x: 290, y: dest, width: 10, height: thickness, rx: 1.5}));
    const tip = svgElement('title', {});
    tip.textContent = flow.name + ' · ' + toMillions(flow.amount) + ' млн ₽';
    segment.append(tip);
    const button = element('button', 'flow-choice');
    button.dataset.flow = flow.id;
    button.style.setProperty('--branch', colors[flow.id]);
    button.setAttribute('aria-controls', 'breakdown');
    button.setAttribute('aria-label', tip.textContent + ', ' + percent.format(flow.amount / current.total));
    const label = element('span', 'flow-name', flow.name);
    const figures = element('span', 'flow-figures');
    figures.append(element('b', '', toMillions(flow.amount)), element('small', '', percent.format(flow.amount / current.total)));
    const arrow = element('i', 'flow-arrow');
    arrow.setAttribute('aria-hidden', 'true');
    button.append(label, figures, arrow);
    for (const target of [button, segment]) {
      target.addEventListener('click', () => {
        showBreakdown(flow);
        saveView();
        if (matchMedia('(max-width: 920px)').matches) {
          const panel = byId('breakdown');
          const overflow = panel.getBoundingClientRect().bottom - innerHeight;
          if (overflow > 0) panel.scrollIntoView({block: 'nearest'});
        }
      });
      target.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') highlightFlow(flow.id, true); });
      target.addEventListener('pointerleave', () => highlightFlow(flow.id, false));
    }
    choices.append(button);
    drawing.append(segment);
    tracks.push((thickness + gap) + 'fr');
    from = bottom;
    top += thickness + gap;
  }
  choices.style.gridTemplateRows = tracks.join(' ');
  showBreakdown(flows.find(flow => flow.id === selected) || flows[0]);
}

function renderRows(items) {
  const body = byId('cost-body');
  body.replaceChildren();
  for (const [key, title] of groups) {
    const group = items.filter(row => row.group === key);
    const row = element('tr', 'group-row');
    const heading = element('th', '', title);
    heading.scope = 'row';
    row.append(heading, element('td', 'amount', key === 'cap' && !current.valid ? '—' : toMillions(sumItems(group))), element('td'));
    body.append(row);
    for (const item of group) {
      const line = element('tr');
      const name = element('td', '', item.name);
      name.append(element('span', 'basis', item.source));
      line.append(name, element('td', 'amount', item.value === null ? '—' : toMillions(item.value)), element('td', '', item.note));
      body.append(line);
    }
  }
}

function getSupport() {
  const hardware = current.items.filter(row => row.direction === 'it' && row.group === 'cap');
  const limit = sumItems(hardware);
  const mode = byId('form-of-support').value;
  const raw = byId('aid-sum').value.replace(/\s/g, '').replace(',', '.');
  const value = mode === 'open' ? 0 : Math.round(Number(raw) * 100);
  const valid = mode === 'open' || (/^\d+(?:\.\d{1,2})?$/.test(raw) && value <= limit);
  return {mode, value, limit, valid};
}

function renderSupport() {
  const {mode, value, valid} = getSupport();
  byId('amount-input').hidden = mode === 'open';
  byId('aid-label').textContent = mode === 'goods' ? 'Стоимость замещаемых позиций, ₽' : 'Возможное финансирование, ₽';
  byId('aid-warning').hidden = valid;
  byId('aid-sum').setAttribute('aria-invalid', String(!valid));
  byId('balance').textContent = current.valid && valid ? money.format((current.total - value) / 100) + ' ₽' : '—';
  byId('support-status').textContent = mode === 'open' ?
    'Размер поддержки ещё не согласован. Вычетов нет.' :
    'Пример для переговоров. Общая стоимость проекта сохраняется. Вариант действует только в этой вкладке.';
  byId('download-cost').disabled = !(current.valid && valid);
}

byId('form-of-support').addEventListener('change', renderSupport);
byId('aid-sum').addEventListener('input', renderSupport);


function renderBudget() {
  current = getEstimate();
  const {valid, quarters, sums, total, once, items, staff} = current;
  byId('input-error').hidden = valid;
  byId('repair').setAttribute('aria-invalid', String(!valid));
  byId('grand-total').textContent = valid ? toMillions(total) : '—';
  byId('one-off').textContent = valid ? toMillions(once) : '—';
  byId('op-total').textContent = toMillions(sums.annual);
  byId('exact-total').textContent = valid ? money.format(total / 100) + ' ₽' : '';
  byId('exact-once').textContent = valid ? money.format(once / 100) + ' ₽' : '';
  byId('exact-annual').textContent = money.format(sums.annual / 100) + ' ₽';
  byId('total-label').textContent = quarters === 4 ? 'Запуск и год работы' : 'Всего по сценарию';
  byId('annual-label').textContent = quarters === 4 ? 'Текущие расходы за год' : 'Текущие расходы';
  byId('scenario-name').textContent = scenario === 'full' ? 'Расширенный сценарий' : 'Базовый сценарий';
  byId('staff').disabled = scenario !== 'full';
  byId('download-cost').disabled = !valid;
  byId('budget-body').hidden = !valid;
  for (const button of document.querySelectorAll('[data-scenario]')) {
    button.setAttribute('aria-pressed', String(button.dataset.scenario === scenario));
  }
  for (const button of document.querySelectorAll('[data-view]')) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
    button.disabled = !valid;
  }
  if (valid) {
    renderFlows();
    const it = sumItems(items.filter(item => item.direction === 'it'));
    const extra = sumItems(items.filter(item => item.extra));
    const team = staff === 1 ? 'одного ИТ-специалиста' : 'двух ИТ-специалистов';
    const scope = scenario === 'full'
      ? ' Из них ' + toMillions(extra) + ' млн ₽ добавляет расширенный сценарий. ФОТ включает ' + team + '.'
      : ' В базовую смету пока не входят ФОТ, ПО вуза, продвижение и церемония открытия.';
    byId('scenario-description').textContent = 'ИТ-смета — ' + toMillions(it) + ' млн ₽. Остальные статьи — ' +
      toMillions(total - it) + ' млн ₽.' + scope + ' Платформа — ' + quarters + ' кв., облако — 12 мес.';
  } else {
    byId('scenario-description').textContent = 'Для пересчёта укажите стоимость ремонта.';
  }
  renderRows(items);
  renderSupport();
}

function updateEstimate() {
  renderBudget();
  saveView();
}

function openSettings(open) {
  byId('budget-settings').hidden = !open;
  byId('settings-toggle').setAttribute('aria-expanded', String(open));
}
byId('settings-toggle').addEventListener('click', () => {
  if (!current.valid) return byId('repair').focus();
  openSettings(byId('budget-settings').hidden);
});
for (const button of document.querySelectorAll('[data-view]')) {
  button.addEventListener('click', () => {
    if (view === button.dataset.view) return;
    view = button.dataset.view;
    selected = null;
    updateEstimate();
  });
}
for (const button of document.querySelectorAll('[data-scenario]')) {
  button.addEventListener('click', () => {
    scenario = button.dataset.scenario;
    updateEstimate();
  });
}
byId('repair').addEventListener('input', updateEstimate);
for (const id of ['quarters', 'staff']) byId(id).addEventListener('change', updateEstimate);
byId('reset-cost').addEventListener('click', () => {
  scenario = 'full';
  byId('repair').value = byId('repair').defaultValue;
  byId('form-of-support').value = 'open';
  byId('aid-sum').value = '0';
  byId('quarters').value = '4';
  byId('staff').value = '1';
  updateEstimate();
});

byId('download-cost').addEventListener('click',() => {
  if (!current.valid) return;
  const {items,quarters,sums,once,total} = current;
  const rub = k => wholeRubles.format(k/100);
  const rows = [
    ['Школа 21 в Московском Политехе','Срез 10.12.2026'],
    ['Сценарий',scenario==='full'?'Расширенный':'Базовый'],
    ['Платформа, кварталы',quarters],['Облако, месяцы',12],
    ['ИТ-специалисты в модели ФОТ',scenario==='full'?current.staff:'ФОТ вынесен за пределы сценария'],
    [],['Группа','Статья','Сумма, руб.','Основание','Допущение','Направление']
  ];
  groups.forEach(([key,label]) => {
    items.filter(i=>i.group===key).forEach(i => rows.push([label,i.name,rub(i.value),i.source,i.note,directions.find(([key]) => key === i.direction)[1]]));
    rows.push([label,'Подытог',rub(sums[key])]);
  });
  rows.push([],['Разовая потребность',rub(once)],['Текущие расходы',rub(sums.annual)],['Учтённые статьи выбранного сценария',rub(total)],[],
    ['Без оценки','Изыскания, охрана, клининг, коммунальные расходы, связь, страхование, премии, полная эксплуатация и возможные пересечения работ.']);
  const support = getSupport();
  rows.push([], ['Обсуждение со Сбером', 'Финансирование закупки или передача оборудования. Объём и сроки не согласованы.'],
    ['Оборудование без монтажа и облака, руб.', rub(support.limit)],
    ['Вариант для расчёта', byId('form-of-support').selectedOptions[0].textContent],
    ['Условная стоимость вклада, руб.', rub(support.value)],
    ['Потребность из других источников по сценарию, руб.', rub(total - support.value)]);
  if (current.repair === defaultRepair) {
    rows.push([], ['Расшифровка капстроя, входит в сумму выше', 'Руб.', 'Условия']);
    for (const part of repairLine.parts) rows.push([part.name, rub(part.rub * 100), part.note]);
    rows.push(['Сумма без АПС', rub(defaultRepair)]);
  }
  const escapeCsv = v => '"'+String(v??'').replaceAll('"','""')+'"';
  const content = '\uFEFF'+rows.map(r=>r.map(escapeCsv).join(';')).join('\r\n');
  const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='Школа 21 — расчёт затрат.csv';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
});
renderBudget();
if (params.has('repair') || params.has('quarters') || params.has('staff')) openSettings(true);

const photos=[...document.querySelectorAll('.photo')];
const light=byId('lightbox');let imageIndex=0;
function selectImage(i){
  imageIndex=(i+photos.length)%photos.length;const button=photos[imageIndex];
  const img=button.querySelector('img');byId('light-image').src=img.src;byId('light-image').alt=img.alt;
  byId('dialog-title').textContent=button.closest('figure').querySelector('h3').textContent;
  byId('light-count').textContent=(imageIndex+1)+' / '+photos.length+' · Концепция интерьера';
}
photos.forEach((button,i)=>button.addEventListener('click',()=>{
  selectImage(i);if(typeof light.showModal==='function'){light.showModal();document.body.classList.add('light-open')}else window.open(button.querySelector('img').src,'_blank','noopener');
}));
byId('close-light').onclick=()=>light.close();
byId('prev').onclick=()=>selectImage(imageIndex-1);byId('next').onclick=()=>selectImage(imageIndex+1);
light.addEventListener('click',e=>{if(e.target===light){const r=light.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)light.close()}});
light.addEventListener('close',()=>document.body.classList.remove('light-open'));
light.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();selectImage(imageIndex+1)}if(e.key==='ArrowLeft'){e.preventDefault();selectImage(imageIndex-1)}});
const navLinks=[...document.querySelectorAll('.navin a')];
const sections=navLinks.map(a=>document.querySelector(a.hash));
let queued=false;
function setActiveNav(){
  queued=false;const boundary=document.querySelector('.nav').offsetHeight+90;
  let active=0;sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<=boundary)active=i});
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)active=sections.length-1;
  navLinks.forEach((a,i)=>{a.classList.toggle('active',i===active);if(i===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
window.addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(setActiveNav)}},{passive:true});setActiveNav();


function showLinkedDetails() {
  const target = byId(location.hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
}
window.addEventListener('hashchange', showLinkedDetails);
showLinkedDetails();
