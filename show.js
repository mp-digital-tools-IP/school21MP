'use strict';
const pages = Array.from(document.querySelectorAll('main section'));
const byId = name => document.getElementById(name);
const rows = window.CAMPUS_FINANCE.rows;
const sum = items => items.reduce((total,row) => total + Math.round(row.rub * 100), 0);
const amount = value => (value / 100000000).toLocaleString('ru-RU', {minimumFractionDigits:2, maximumFractionDigits:2});
const total = sum(rows);
const tech = rows.filter(row => row.group === 'cap' && row.direction === 'it');
const annual = sum(rows.filter(row => row.group === 'annual'));
const amounts = {total, annual, once: total - annual, hardware: sum(tech)};
for (const node of document.querySelectorAll('[data-cost]')) node.textContent = amount(amounts[node.dataset.cost]);

function label(tag, text) {
  const item = document.createElement(tag);
  item.textContent = text;
  return item;
}

function drawCosts() {
  const drawing = document.querySelector('#cascade svg');
  const tones = ['#007864','#346c9e','#7551a0','#a65d26'];
  const branches = [...document.querySelectorAll('[data-branch]')];
  let position = 104;
  for (const [i, node] of branches.entries()) {
    const value = sum(rows.filter(row => row.direction === node.dataset.branch));
    const thickness = 192 * value / total;
    const end = 50 + 100 * i - thickness / 2;
    const base = position + thickness;
    const bottom = end + thickness;
    node.querySelector('strong').textContent = amount(value);
    node.style.setProperty('--tone',tones[i]);
    const path = document.createElementNS(drawing.namespaceURI,'path');
    path.setAttribute('d', 'M 7 '+position+' C 114 '+position+' 121 '+end+' 232 '+end+' V '+bottom+' C 121 '+bottom+' 114 '+base+' 7 '+base+' Z');
    path.setAttribute('fill',tones[i]);
    path.setAttribute('fill-opacity','.56');
    const destination = document.createElementNS(drawing.namespaceURI,'rect');
    for (const [key,val] of Object.entries({x:232,y:end,width:8,height:thickness,fill:tones[i]})) destination.setAttribute(key,val);
    drawing.append(path,destination);
    position = base;
  }
  const rail = document.createElementNS(drawing.namespaceURI,'rect');
  for (const [key,val] of Object.entries({x:0,y:104,width:7,height:192,fill:'#163e37'})) rail.setAttribute(key,val);
  drawing.append(rail);
}

function drawWorks() {
  const parts = rows.find(row => row.var === 'repair').parts;
  const names = ['Санузел','Турникеты','Пять переговорных кабин','13 дверей','Покрытия пола','Стеклянная перегородка','ЭОМ и освещение','Кабельная система (СКС)','Строительные работы'];
  const price = new Map();
  for (const [i,part] of parts.entries()) {
    const key = i < 4 ? i : Math.max(4,i - 2);
    price.set(names[key],(price.get(names[key]) || 0) + part.rub);
  }
  const peak = Math.max(...price.values());
  for (const [name,value] of [...price].sort((a,b) => b[1] - a[1])) {
    const item = document.createElement('div');
    item.className = 'work-row';
    const bar = document.createElement('i');
    bar.style.setProperty('--w',100 * value / peak + '%');
    item.append(label('span',name),bar,label('b',value.toLocaleString('ru-RU')));
    byId('works').append(item);
  }
  for(const row of tech) {
    const line = document.createElement('div');
    line.className = 'equipment-row';
    line.append(label('span',row.name),label('b',amount(sum([row]))+' млн ₽'));
    byId('equipment-list').append(line);
  }
}

drawCosts();
drawWorks();
for (const group of ['cap','launch','annual']) {
  const part = document.createElement('i');
  part.style.width = 100 * sum(rows.filter(row => row.group === group)) / total + '%';
  byId('types').append(part);
}
const links = pages.map(page => {
  const link = label('a',page.dataset.nav);
  link.href = '#' + page.id;
  byId('chapters').append(link);
  return link;
});
let index = 0;
function select() {
  index = Math.max(0,pages.findIndex(page => '#'+page.id === location.hash));
  for (const [i,page] of pages.entries()) {
    page.classList.toggle('active',i === index);
    if(i === index) links[i].setAttribute('aria-current','page');
    else links[i].removeAttribute('aria-current');
  }
  byId('counter').textContent = (index+1)+' / '+pages.length;
  byId('prev').disabled = index === 0;
  byId('next').disabled = index === pages.length-1;
  const chapters = byId('chapters');
  chapters.scrollLeft += links[index].getBoundingClientRect().left - chapters.getBoundingClientRect().left - (chapters.clientWidth-links[index].offsetWidth)/2;
  window.scrollTo(0,0);
}
function move(step) {
  const target=pages[index+step];
  if (target) location.hash=target.id;
}
byId('next').onclick=()=>move(1);
byId('prev').onclick=()=>move(-1);
window.addEventListener('hashchange',select);
document.addEventListener('keydown',e=>{
  if(e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  if(e.key==='ArrowRight' || e.key==='PageDown') move(1);
  else if(e.key==='ArrowLeft' || e.key==='PageUp') move(-1);
  else if(e.key==='Home') location.hash=pages[0].id;
  else if(e.key==='End') location.hash=pages.at(-1).id;
  else return;
  e.preventDefault();
});
const full = byId('expand');
full.hidden = !document.fullscreenEnabled;
full.onclick = async () => {
  if(document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
};
document.addEventListener('fullscreenchange',()=>full.textContent=document.fullscreenElement?'Свернуть':'Во весь экран');
select();
