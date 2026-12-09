'use strict';
const byId = id => document.getElementById(id);
const money = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const wholeRubles = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping:false});
const toMillions = kopecks => money.format(kopecks / 100000000);
const source = window.CAMPUS_FINANCE;
const groups = [
  ['cap', 'CAPEX и подготовка площадки'],
  ['launch', 'Разовые услуги и запуск'],
  ['annual', 'Текущий OPEX']
];
let scenario = 'full';
let current;
function getEstimate() {
  const raw = byId('repair').value.trim().replace(',', '.');
  const valid = /^(?:\d{1,4})(?:\.\d{1,2})?$/.test(raw) && Number(raw) <= 1000;
  const repair = valid ? Math.round(Number(raw) * 100000000) : null;
  const quarters = Number(byId('quarters').value);
  const staff = Number(byId('staff').value);
  const sums = {cap: 0, launch: 0, annual: 0};
  const items = source.rows.filter(row => scenario === 'full' || !row.extra).map(row => {
    let value = Math.round(row.rub * 100);
    if (row.var === 'repair') value = repair;
    if (row.var === 'quarters') value = Math.round(value * quarters / 4);
    if (row.var === 'staff') value += (staff - 1) * Math.round(source.extraITyear * 100);
    sums[row.group] += value ?? 0;
    return {...row, value};
  });
  return {valid, repair, quarters, staff, items, sums,
    once: valid ? sums.cap + sums.launch : null,
    total: valid ? sums.cap + sums.launch + sums.annual : null};
}
function costCell(row, value, className = '') {
  const td = document.createElement('td');
  td.textContent = value;
  if (className) td.className = className;
  row.append(td);
  return td;
}
function renderRows(items) {
  const body = byId('cost-body'); body.replaceChildren();
  groups.forEach(([key, title]) => {
    const header = document.createElement('tr');header.className='group-row';
    const th=document.createElement('th');th.colSpan=3;th.scope='colgroup';th.textContent=title;header.append(th);body.append(header);
    items.filter(r => r.group === key).forEach(item => {
      const row=document.createElement('tr');
      const td=costCell(row,item.name);
      const citation=document.createElement('span');citation.className='basis';citation.textContent=item.source;td.append(citation);
      costCell(row,item.value===null?'—':toMillions(item.value),'amount');
      costCell(row,item.note);body.append(row);
    });
  });
}
function renderBudget() {
  current = getEstimate();
  const {valid, quarters, sums, total, once, items} = current;
  byId('input-error').hidden = valid;
  byId('repair').setAttribute('aria-invalid', String(!valid));
  byId('grand-total').textContent = valid ? toMillions(total) : '—';
  byId('one-off').textContent = valid ? toMillions(once)+' млн ₽' : 'Сумма уточняется';
  byId('oplabel').textContent = quarters === 4 ? 'млн ₽ за год' : 'млн ₽ за выбранные периоды';
  byId('scenario-description').textContent = (scenario === 'full' ? 'С командой и расходами вуза. ' : 'Основные статьи. ') +
    'Платформа — '+quarters+' кв., облако — 12 мес.' + (scenario === 'full' ? ' ФОТ — 12 мес.' : '');
  byId('staff').disabled = scenario !== 'full';
  byId('download-cost').disabled = !valid;
  document.querySelectorAll('[data-scenario]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.scenario===scenario)));
  groups.forEach(([key]) => {
    byId('num-'+key).textContent = !valid && key==='cap' ? '—' : toMillions(sums[key]);
    byId('bar-'+key).style.width = (valid && total ? sums[key]*100/total : 0)+'%';
  });
  renderRows(items);
}
document.querySelectorAll('[data-scenario]').forEach(button => {
  button.addEventListener('click', () => {scenario = button.dataset.scenario;renderBudget()});
});
byId('repair').addEventListener('input',renderBudget);
['quarters','staff'].forEach(id => byId(id).addEventListener('change',renderBudget));
byId('reset-cost').addEventListener('click',() => {
  scenario='full';byId('repair').value='35';byId('quarters').value='4';byId('staff').value='1';renderBudget();
});
byId('download-cost').addEventListener('click',() => {
  if (!current.valid) return;
  const {items,quarters,sums,once,total} = current;
  const rub = k => wholeRubles.format(k/100);
  const rows = [
    ['Школа 21 в Московском Политехе','Срез 09.12.2026'],
    ['Сценарий',scenario==='full'?'Расширенный':'Основные статьи'],
    ['Платформа, кварталы',quarters],['Облако, месяцы',12],
    ['ИТ-специалисты в модели ФОТ',scenario==='full'?current.staff:'ФОТ вынесен за пределы сценария'],
    [],['Группа','Статья','Сумма, руб.','Основание','Допущение']
  ];
  groups.forEach(([key,label]) => {
    items.filter(i=>i.group===key).forEach(i => rows.push([label,i.name,rub(i.value),i.source,i.note]));
    rows.push([label,'Подытог',rub(sums[key])]);
  });
  rows.push([],['Разовая потребность',rub(once)],['Учтённые статьи выбранного сценария',rub(total)],[],
    ['Без оценки','Изыскания, охрана, клининг, коммунальные расходы, связь, страхование, премии, полная эксплуатация и возможные пересечения работ.']);
  const escapeCsv = v => '"'+String(v??'').replaceAll('"','""')+'"';
  const content = '\uFEFF'+rows.map(r=>r.map(escapeCsv).join(';')).join('\r\n');
  const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='Школа 21 — расчёт затрат.csv';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
});
renderBudget();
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

