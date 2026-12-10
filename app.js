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
  url.searchParams.delete('offer');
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
const namedOffer = piece => source.packs.find(pack=>pack.refs.includes(piece.source));
const amountOf = pieces => pieces.reduce((n,x)=>n+x.kopecks,0);
function positionNode(piece, compact=false) {
  const box=element('div','sku-piece');
  const offer=namedOffer(piece);
  const title=element('span','sku-name',compact?piece.name.split(' · ').slice(1).join(' · '):piece.name);
  box.append(title,element('strong','sku-sum',formatRub(piece.kopecks)));
  const unit=piece.qty ? piece.qty+' '+piece.unit+(piece.qty>1?' × '+(piece.kopecks%piece.qty?'≈ ':'')+formatRub(piece.kopecks/piece.qty):'')+'  ·  ' : '';
  box.append(element('small','sku-source',unit+piece.source));
  if(offer) {
    box.classList.add('sku-offer');
    const link=element('a','sku-link','Предлагаем Сберу ↗');link.href='#support';
    link.onclick=()=>{if(byId('sheet-dialog').open) byId('sheet-dialog').close()};
    box.append(link);
  }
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
      const pieces=linesOf(row), match=pieces.filter(namedOffer);
      if(match.length){
        part.classList.add('in-offer');
        const tag=element('a','sku-tag','Сбер · '+formatRub(amountOf(match))+' из этой статьи ↗');
        tag.href='#support';part.append(tag);
      }
      part.append(element('p','',row.note));
      pieceGroup(part,row);
      box.append(part);
    }
    lines.append(box);
  }
  const inOffer=flow.items.flatMap(linesOf).filter(namedOffer);
  if(inOffer.length) {
    const a=element('a','branch-offer','Предлагаем Сберу · '+toMillions(amountOf(inOffer))+' млн ₽ ↗');a.href='#support';lines.prepend(a);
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
      const subset=linesOf(row).filter(x=>words.every(w=>(row.name+' '+x.name+' '+x.source+' '+(namedOffer(x)?'предложение сбер':'')).toLowerCase().includes(w)));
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
  paintPacks();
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

let deskCount=55, custom=false;
const packs=source.packs;
const packValues=()=>packs.map((pack,i)=>i===0?pack.kopecks/55*deskCount:pack.kopecks);
const picked=()=>packs.map((_,i)=>byId('pick-'+i).checked?packValues()[i]:0);
function paintPacks(){
  const {mode,value,limit,valid}=getSupport();
  const options=mode==='open'?packs.map(x=>x.kopecks):picked();
  const proposal=mode==='open'?options.reduce((a,b)=>a+b):value;
  byId('pack-caption').textContent=mode==='open'?'Предлагаем обсудить':custom?'Свой вариант':'Возможный вклад Сбера';
  byId('pack-amount').textContent=valid?formatRub(proposal).replace(',00 ₽',' ₽'):'—';
  byId('pack-share').textContent=valid?percent.format(proposal/limit)+' от стоимости оборудования · '+toMillions(limit)+' млн ₽':'Проверьте сумму';
  document.querySelectorAll('.pack-rail i').forEach((el,i)=>el.style.width=(valid?(custom?(i===0?proposal:0):options[i])/limit*100:0)+'%');
  byId('pick-name-0').textContent=deskCount===55?'55 учебных комплектов':'25 комплектов для одного класса';
  byId('pick-amount-0').textContent=toMillions(packValues()[0])+' млн ₽';
}
function syncPacks(){
  custom=false;
  const amount=picked().reduce((a,b)=>a+b);
  const mode=byId('form-of-support');
  if(mode.value==='open' && amount>0)mode.value='goods';
  if(!amount){mode.value='open';deskCount=55;}
  byId('aid-sum').value=wholeRubles.format(amount/100);
  renderSupport();
}
function choosePacks(count,rooms){
  deskCount=count||55;byId('pick-0').checked=!!count;byId('pick-1').checked=rooms;syncPacks();
}
packs.forEach((pack,i)=>{
  const box=element('div','pack-box');
  const label=element('label','pack-choice');
  const check=element('input');check.type='checkbox';check.id='pick-'+i;
  check.onchange=syncPacks;
  const name=element('b','',pack.name); name.id='pick-name-'+i;
  const amount=element('strong','',toMillions(pack.kopecks)+' млн ₽');amount.id='pick-amount-'+i;
  label.append(check,name,amount);
  const detail=element('details','pack-lines');
  detail.append(element('summary','',pack.hint));
  const pieces=source.rows.flatMap(row=>row.lines).filter(p=>pack.refs.includes(p.source));
  for (const piece of pieces) detail.append(element('p','',piece.name+' · '+(i===0?'224 421,60 ₽ за комплект':formatRub(piece.kopecks))+' · '+piece.source));
  box.append(label,detail);byId('pack-choices').append(box);
});
byId('both-packs').onclick=()=>choosePacks(55,true);
byId('one-class').onclick=()=>choosePacks(25,false);
byId('no-packs').onclick=()=>choosePacks(0,false);
byId('form-of-support').onchange=()=>{
  if(byId('form-of-support').value==='open')choosePacks(0,false);
  else if(!custom && !picked().some(Boolean))choosePacks(55,true);
  else renderSupport();
};
byId('aid-sum').oninput=()=>{
  custom=true;
  packs.forEach((_,i)=>byId('pick-'+i).checked=false);
  renderSupport();
};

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
  custom=false;deskCount=55;packs.forEach((_,i)=>byId('pick-'+i).checked=false);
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
  if(support.mode!=='open'&&!custom) picked().forEach((value,i)=>{ if(value)rows.push(['В составе возможного вклада',byId('pick-name-'+i).textContent,rub(value)]) });
  rows.push([],['Детализация учтённых статей. Не прибавлять к итогу.'],['Статья','Позиция','Количество','Единица','Руб. за единицу, округлено','Сумма, руб.','Основание','Обсуждение со Сбером']);
  for(const item of items)for(const piece of linesOf(item)) rows.push([item.name,piece.name,piece.qty,piece.unit,piece.qty?rub(piece.kopecks/piece.qty):'',rub(piece.kopecks),piece.source,namedOffer(piece)?.name||'']);
  const escapeCsv = v => '"'+String(v??'').replaceAll('"','""')+'"';
  const content = '\uFEFF'+rows.map(r=>r.map(escapeCsv).join(';')).join('\r\n');
  const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='Школа 21 — расчёт затрат.csv';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
});
renderBudget();
if(params.get('offer')==='both')choosePacks(55,true);
if(params.get('offer')==='desks')choosePacks(55,false);
if(params.get('offer')==='rooms')choosePacks(0,true);
if(params.get('offer')==='class')choosePacks(25,false);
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


;(() => {
  const section = document.getElementById('roadmap');
  if (!section) return;
  const board = section.querySelector('#rm-board');
  const calendar = section.querySelector('#rm-calendar');
  const info = section.querySelector('#rm-info');
  const viewButtons = [...section.querySelectorAll('[data-rm-view]')];
  const mobile = matchMedia('(max-width: 860px)');
  const poly = 'Московский Политех';
  const joint = 'Политех и «Школа 21»';
  const plan = [
    {
      key: 'budget', title: 'Бюджет', dates: ['2026-12-10', '2026-12-31'], check: true,
      when: '10 и 31 декабря 2026', source: 'Пункты 3–4 и повестка встречи',
      owner: joint, action: 'Сверить общую смету и источники средств. Обсудить со Сбером финансирование закупки или поставку оборудования.',
      needs: 'Уточнить состав техники, границы работ подрядчиков и источник оплаты пожарной сигнализации.',
      events: ['10.12 · Обсудить условия партнёрства', '31.12 · Подтвердить выделение средств']
    },
    {
      key: 'law', title: 'Договоры', dates: ['2027-02-01', '2027-06-15'], check: true,
      when: '1 февраля и 15 июня 2027', source: 'Пункт 5',
      owner: joint, action: 'Согласовать договор о сотрудничестве и условия доступа к платформе. Уточнить, к какому документу относится каждая из двух дат.',
      needs: 'Выбрать договорную модель, определить плательщика и проверить требования к лицензированию обучения.',
      events: ['01.02 и 15.06 · Сроки из проекта карты']
    },
    {
      key: 'design', title: 'Проектирование', dates: ['2027-02-01','2027-02-15','2027-03-15','2027-04-15'],
      when: 'Февраль — апрель 2027', source: 'Пункты 6–8',
      owner: 'Политех. Помещение согласуют обе стороны.', action: 'Утвердить границы этажа, входы и число мест. В смете 50 учебных мест, на плане 51 позиция.',
      needs: 'Сверить требования школы к помещению и инженерным сетям.',
      events: ['01.02 · Согласовать помещение','15.02 · Утвердить планировку','15.03 · Завершить дизайн-проект','15.04 · Подготовить рабочую документацию']
    },
    {
      key: 'team', title: 'Директор и команда', dates: ['2027-03-01','2027-06-01'],
      when: '1 марта и 1 июня 2027', source: 'Пункты 17–18',
      owner: joint, action: 'Согласовать порядок отбора руководителя и дату передачи резюме. После найма «Школа 21» обучает сотрудников.',
      needs: 'Подтвердить штат и бюджет. Все кандидаты проходят отбор с кадровой службой школы.',
      events: ['01.03 · Принять директора','01.06 · Нанять ИТ-специалистов и команду по работе с участниками']
    },
    {
      key: 'supplies', title: 'Закупки', dates: ['2027-04-01','2027-05-01','2027-05-15'],
      when: 'Апрель — май 2027', source: 'Пункты 10–12',
      owner: 'Политех. Перечень согласует «Школа 21».', action: 'Разделить позиции для закупки вузом и возможной поставки Сбером. Закрепить сроки доставки и монтажа.',
      needs: 'Уточнить состав оборудования и условия поддержки Сбера.',
      events: ['01.04 · Согласовать перечень техники','01.05 · Заключить договоры на оборудование','15.05 · Заключить договоры на мебель']
    },
    {
      key: 'build', title: 'Строительные работы', span: ['2027-04-18','2027-07-18'], check: true,
      when: '18 апреля — 18 июля 2027', source: 'Пункты 9 и 13',
      owner: poly, action: 'Подтвердить со стройблоком дату начала работ и подготовить этаж к установке мебели к 18 июля.',
      needs: 'Рабочая документация намечена на 15 апреля. До старта уточнить серверное решение и границы работ по сетям и электрике.',
      events: ['18.04 · Уточнить старт стройки','18.07 · Завершить работы на этаже']
    },
    {
      key: 'furniture', title: 'Монтаж мебели', span: ['2027-07-19','2027-08-01'],
      when: '19 июля — 1 августа 2027', source: 'Пункт 14',
      owner: poly, action: 'Установить мебель по согласованному плану. Сверить число столов, проходы и точки подключения перед монтажом ИТ.',
      needs: 'Стройблок передаёт готовый этаж. Поставщик доставляет мебель по договору, который планируется заключить к 15 мая.',
      events: ['14 дней · Сборка и расстановка мебели','02.08 · Старт монтажа ИТ']
    },
    {
      key: 'it', title: 'Монтаж ИТ', span: ['2027-08-02','2027-08-15'],
      when: '2–15 августа 2027', source: 'Пункт 15',
      owner: 'Политех и поставщик оборудования', action: 'Смонтировать сеть, компьютеры и мультимедиа. Проверить подключение рабочих мест перед передачей «Школе 21».',
      needs: 'К 1 августа мебель должна стоять на местах, оборудование — поступить по согласованному перечню.',
      events: ['14 дней · Монтаж и проверка техники','16.08 · Передача на настройку']
    },
    {
      key: 'test', title: 'Пусконаладка', span: ['2027-08-16','2027-09-05'],
      when: '16 августа — 5 сентября 2027', source: 'Пункт 16',
      owner: '«Школа 21»', action: 'Настроить оборудование по плану рабочих мест. Предлагаем вместе пройти путь студента от входа в систему до отправки задания.',
      needs: 'Поставщик завершает монтаж к 15 августа. Стороны согласуют доступ к платформе и критерии приёмки.',
      events: ['21 день · Настройка инфраструктуры','06.09 · Плановый старт интенсива']
    },
    {
      key: 'start', title: 'Первый отбор', dates: ['2027-09-06'],
      when: 'Понедельник, 6 сентября 2027', source: 'Пункты 19–21',
      owner: joint, action: 'Подтвердить дату интенсива, квоту и порядок зачисления. По правилам школы отбор начинается в понедельник.',
      needs: 'Проверить платформу, обучить команду и завершить приём заявок. В пункте 19 дата набора требует исправления.',
      events: ['06.09 · Отбор в кампусе Политеха','Церемония открытия · Дата по согласованию']
    }
  ];
  const msDay = 86400000;
  const day = iso => Date.parse(iso + 'T00:00:00Z') / msDay;
  const short = iso => iso.slice(8) + '.' + iso.slice(5, 7);
  const months = ['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'];
  let lastWeeks = false;
  let active = plan[0];
  const el = (tag, cls, content) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (content !== undefined) node.textContent = content;
    return node;
  };
  function details(stage) {
    active = stage;
    const chosen = calendar.querySelector('[data-rm-key="' + stage.key + '"]');
    for (const button of calendar.querySelectorAll('[data-rm-key]')) {
      button.setAttribute('aria-pressed', String(button === chosen));
    }
    const title = el('h3', 'rm-name', stage.title);
    title.id = 'rm-stage';
    const list = el('ul', 'rm-outcomes');
    for (const event of stage.events) list.append(el('li', '', event));
    info.replaceChildren(
      el('p', 'rm-date', stage.when), title,
      el('p', 'rm-owner', stage.owner), list,
      el('strong', 'rm-sub', 'Что сделать'), el('p', '', stage.action),
      el('strong', 'rm-sub', 'От чего зависит'), el('p', '', stage.needs),
      el('p', 'rm-source', stage.source)
    );
    if (mobile.matches) chosen.after(info);
    else if (info.parentNode === calendar) calendar.after(info);
  }

  function render() {
    // ISO calendar dates, both endpoints included. A deadline has no inferred start.
    const left = day(lastWeeks ? '2027-07-18' : '2026-12-01');
    const end = day(lastWeeks ? '2027-09-07' : '2027-10-01');
    const pct = n => (n - left) * 100 / (end - left);
    const rows = lastWeeks ? plan.slice(-5) : plan;
    const axis = el('div', 'rm-axis');
    axis.setAttribute('aria-hidden', 'true');
    const boundaries = [];
    for (let cursor = left; cursor < end;) {
      const current = new Date(cursor * msDay);
      const month = current.getUTCMonth();
      const next = Math.min(end, Date.UTC(current.getUTCFullYear(), month + 1, 1) / msDay);
      const name = lastWeeks ? ['18–31 июля', 'Август', '1–6 сен.'][month-6] : months[month];
      const label = el('span', '', name);
      label.style.width = (pct(next) - pct(cursor)) + '%';
      boundaries.push(pct(cursor));
      axis.append(label);
      cursor = next;
    }
    const head = el('div', 'rm-head');
    head.append(el('span', '', lastWeeks ? '2027 год' : 'Дек. 2026 — сен. 2027'), axis);
    calendar.classList.toggle('rm-zoom', lastWeeks);
    calendar.replaceChildren(head);
    for (const stage of rows) {
      const row = el('button', 'rm-row');
      row.type = 'button';
      row.dataset.rmKey = stage.key;
      row.setAttribute('aria-controls', info.id);
      row.setAttribute('aria-label', stage.title + '. ' + stage.when + '. ' + stage.events.join('. '));
      const track = el('span', 'rm-track');
      track.setAttribute('aria-hidden','true');
      for (const pos of boundaries) {
        const rule = el('i', 'rm-rule');
        rule.style.left = pos + '%';
        track.append(rule);
      }
      const finishOnly = lastWeeks && stage.key === 'build';
      const dates = finishOnly ? [stage.span[1]] : stage.dates;
      let caption, anchor, before;
      if (dates) {
        for (const date of dates) {
          const dot = el('i', 'rm-tick' + (stage.check && !finishOnly ? ' rm-pending' : ''));
          dot.style.left = pct(day(date) + .5) + '%';
          track.append(dot);
        }
        anchor = pct(day(dates.at(-1)) + .5);
        before = anchor > 75;
        caption = short(dates.at(-1));
        if (dates.length > 1) caption = 'до ' + caption;
      } else {
        const [start, finish] = stage.span;
        const x1 = pct(day(start));
        const x2 = pct(day(finish)+1);
        const block = el('i', 'rm-block');
        block.style.left = x1 + '%';
        block.style.width = (x2-x1) + '%';
        track.append(block);
        if (stage.check) {
          const dot = el('i', 'rm-tick rm-pending');
          dot.style.left = x1 + '%';
          track.append(dot);
        }
        before = x2 > 75;
        anchor = before ? x1 : x2;
        caption = short(start) + ' – ' + short(finish);
      }
      const tag = el('span', 'rm-tag' + (before ? ' rm-before' : ''), caption);
      tag.style.left = anchor + '%';
      track.append(tag);
      row.append(el('span', 'rm-label', finishOnly ? 'Завершение стройки' : stage.title), track, el('span', 'rm-compact', caption));
      row.addEventListener('click', () => {
        details(stage);
        if (mobile.matches) row.scrollIntoView({block:'start'});
      });
      calendar.append(row);
    }
    details(rows.includes(active) ? active : rows[0]);
    for (const button of viewButtons) button.setAttribute('aria-pressed', String((button.dataset.rmView === 'last') === lastWeeks));
  }
  for (const button of viewButtons) {
    button.addEventListener('click', () => {
      lastWeeks = button.dataset.rmView === 'last';
      active = lastWeeks ? plan.find(s => s.key === 'furniture') : plan[0];
      render();
    });
  }
  mobile.addEventListener('change', () => details(active));
  render();
  board.hidden = false;
})();

if (location.hash==='#roadmap' && ['test','it','furniture'].includes(params.get('stage'))) {
  document.querySelector('[data-rm-view="last"]').click();
  document.querySelector('[data-rm-key="'+params.get('stage')+'"]')?.click();
}
