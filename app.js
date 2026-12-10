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
  ['annual', 'Расходы первого года']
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
    cap: 'Проект рассчитан на 50 учебных мест. На плане 51 позиция, в ИТ-смете 55 учебных комплектов. Количество и резерв нужно согласовать.',
    launch: 'Вместе с оборудованием и подготовкой помещений запуск требует ' + toMillions(sums.cap + sums.launch) + ' млн ₽. Сверить работы поставщиков с техконсалтингом школы.',
    annual: 'Платформа рассчитана на ' + quarters + ' кв., облако — на 12 месяцев. ' + (scenario === 'full' ? 'В ПО первого года включена разовая лицензия на 470 тыс. ₽. ФОТ с налогами, без премий.' : 'Базовый сценарий учитывает только облако и платформу.')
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

// Item prices are expressed in kopecks, including the amount for the whole line.
const formatRub = k => money.format(k / 100) + ' ₽';
const linesOf = row => {
  if (row.var === 'repair' && row.value !== defaultRepair)
    return [{name:'Ремонт по параметрам сценария',source:'Состав работ требует новой оценки',kopecks:row.value}];
  if (row.var === 'quarters')
    return [{...row.lines[0],qty:current.quarters,unit:'кв.',kopecks:row.value}];
  if (row.var === 'staff' && current.staff === 2)
    return row.lines.map(x=>x.name==='ИТ-специалист'?{...x,name:'Два ИТ-специалиста',kopecks:x.kopecks+Math.round(source.extraITyear*100)}:x);
  return row.lines;
};
const amountOf = pieces => pieces.reduce((n,x)=>n+x.kopecks,0);
function positionNode(piece, compact=false) {
  const box=element('div','sku-piece');
  const title=element('span','sku-name',compact?piece.name.split(' · ').slice(1).join(' · '):piece.name);
  box.append(title,element('strong','sku-sum',formatRub(piece.kopecks)));
  const unit=piece.qty ? piece.qty+' '+piece.unit+(piece.qty>1?' × '+(piece.kopecks%piece.qty?'≈ ':'')+formatRub(piece.kopecks/piece.qty):'')+'  ·  ' : '';
  box.append(element('small','sku-source',unit+piece.source));
  return box;
}
function pieceGroup(box,row) {
  const pieces=linesOf(row);
  if(pieces.length>30) {
    const rooms=new Map();
    for(const entry of pieces) {
      const area=entry.name.split(' · ')[0];
      if(!rooms.has(area)) rooms.set(area,[]);
      rooms.get(area).push(entry);
    }
    for(const [area,part] of rooms) {
      const detail=element('details','room-sum'),summary=element('summary');
      summary.append(element('span','',area+' · '+part.length),element('strong','',formatRub(amountOf(part))));
      detail.append(summary,...part.map(piece=>positionNode(piece,true)));box.append(detail);
    }
  } else box.append(...pieces.map(piece=>positionNode(piece)));
}
function fillTree(flow,lines) {
  const parts=detailParts(flow.items);
  for(const [title,rows] of parts) {
    const box=element('details','line-detail'),summary=element('summary');
    const partSum=sumItems(rows);
    const caption=element('span','sku-label',title);
    const n=rows.flatMap(linesOf).length;
    caption.append(element('small','', 'Позиций · '+n));
    summary.append(caption,element('strong','',toMillions(partSum)));
    summary.style.setProperty('--share',(flow.amount?partSum/flow.amount*100:0)+'%');
    box.append(summary);
    for(const row of rows) {
      const nested=rows.length>1;
      const part=element(nested?'details':'div','line-source');
      const heading=element(nested?'summary':'div','sku-head');
      heading.append(element('b','',row.name),element('strong','',formatRub(row.value)));
      part.append(heading);
      if(!nested) heading.classList.add('single-head');
      part.append(element('p','',row.note));
      pieceGroup(part,row);
      box.append(part);
    }
    lines.append(box);
  }
}
function openLedger(activeOnly) {
  const dlg=byId('sheet-dialog');
  const flow=flowData().find(f=>f.id===selected);
  const query=byId('sheet-query');
  const items=activeOnly ? flow.items : current.items;
  byId('sheet-heading').textContent=activeOnly?flow.name:'Все позиции сметы';
  const refresh=()=>{
    const result=byId('sheet-list'); result.replaceChildren();
    const words=query.value.trim().toLowerCase().split(/\s+/);
    let qty=0,total=0;
    for(const row of items) {
      const subset=linesOf(row).filter(x=>words.every(w=>(row.name+' '+x.name+' '+x.source).toLowerCase().includes(w)));
      if(!subset.length) continue;
      const heading=element('h4','',row.name);
      heading.append(element('span','',formatRub(amountOf(subset))));
      result.append(heading,...subset.map(x=>positionNode(x)));
      qty+=subset.length;total+=amountOf(subset);
    }
    if(!qty)result.append(element('p','', 'Совпадений нет. Измените запрос.'));
    byId('sheet-result').textContent='Позиций · '+qty+'    /    '+formatRub(total);
    result.scrollTop=0;
  };
  query.value='';query.oninput=refresh;refresh();dlg.showModal();query.focus();
}
byId('all-lines').onclick=()=>openLedger(false);
byId('branch-lines').onclick=()=>openLedger(true);
byId('close-sheet').onclick=()=>byId('sheet-dialog').close();
byId('sheet-dialog').addEventListener('click',e=>{ if(e.target===byId('sheet-dialog')) byId('sheet-dialog').close() });

byId('sheet-query').addEventListener('keydown',e=>{ if(e.key==='Escape'){ e.preventDefault();byId('sheet-dialog').close(); } });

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
  fillTree(flow,lines);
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
  byId('annual-label').textContent = quarters === 4 ? 'Первый год работы' : 'Текущие расходы';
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
    byId('all-lines').textContent='Все позиции · '+items.flatMap(linesOf).length+' ↗';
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
  if (current.repair === defaultRepair) {
    rows.push([], ['Расшифровка капстроя, входит в сумму выше', 'Руб.', 'Условия']);
    for (const part of repairLine.parts) rows.push([part.name, rub(part.rub * 100), part.note]);
    rows.push(['Сумма без АПС', rub(defaultRepair)]);
  }
  rows.push([],['Детализация учтённых статей. Не прибавлять к итогу.'],['Статья','Позиция','Количество','Единица','Руб. за единицу, округлено','Сумма, руб.','Основание']);
  for(const item of items)for(const piece of linesOf(item)) rows.push([item.name,piece.name,piece.qty,piece.unit,piece.qty?rub(piece.kopecks/piece.qty):'',rub(piece.kopecks),piece.source]);
  const escapeCsv = v => '"'+String(v??'').replaceAll('"','""')+'"';
  const content = '\uFEFF'+rows.map(r=>r.map(escapeCsv).join(';')).join('\r\n');
  const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='Школа 21 — расчёт затрат.csv';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
});
renderBudget();
if (params.has('repair') || params.has('quarters') || params.has('staff')) openSettings(true);

function showLinkedDetails() {
  const target = byId(location.hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
}
window.addEventListener('hashchange', showLinkedDetails);
showLinkedDetails();
