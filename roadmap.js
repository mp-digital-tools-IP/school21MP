;(() => {
  const section = document.getElementById('roadmap');
  if (!section) return;
  const board = section.querySelector('#rm-board');
  const calendar = section.querySelector('#rm-calendar');
  const info = section.querySelector('#rm-info');
  const viewButtons = [...section.querySelectorAll('[data-rm-view]')];
  const mobile = matchMedia('(max-width: 860px)');
  const plan = [
  {
    "key": "budget",
    "title": "Финансирование",
    "ids": [
      4
    ],
    "check": false,
    "owner": "Политех и «Школа 21»",
    "events": [
      "31.12 · Выделение бюджета"
    ],
    "when": "31.12.2026",
    "dates": [
      "2026-12-31"
    ]
  },
  {
    "key": "law",
    "title": "Договоры",
    "ids": [
      5
    ],
    "check": true,
    "owner": "Политех и «Школа 21»",
    "events": [
      "Договор о сотрудничестве и договор SaaS",
      "В пункте указаны две даты — 1 февраля и 15 июня."
    ],
    "when": "01.02.2027 · 15.06.2027",
    "dates": [
      "2027-02-01",
      "2027-06-15"
    ]
  },
  {
    "key": "design",
    "title": "Проектирование",
    "ids": [
      6,
      7,
      8
    ],
    "check": false,
    "owner": "Политех и «Школа 21» по согласованию",
    "events": [
      "01.02 · Согласование помещения",
      "15.02 · Планировочное решение",
      "15.03 · Дизайн-проект",
      "15.04 · Рабочая документация"
    ],
    "when": "01.02.2027 · 15.02.2027 · 15.03.2027 · 15.04.2027",
    "dates": [
      "2027-02-01",
      "2027-02-15",
      "2027-03-15",
      "2027-04-15"
    ]
  },
  {
    "key": "team",
    "title": "Директор и команда",
    "ids": [
      17
    ],
    "check": false,
    "owner": "Политех и «Школа 21»",
    "events": [
      "До 01.03 · Приём директора",
      "До 01.06 · Команда по работе с сообществом и ИТ-специалисты"
    ],
    "when": "01.03.2027 · 01.06.2027",
    "dates": [
      "2027-03-01",
      "2027-06-01"
    ]
  },
  {
    "key": "supplies",
    "title": "Закупки",
    "ids": [
      10,
      11,
      12
    ],
    "check": false,
    "owner": "Политех и «Школа 21» по согласованию",
    "events": [
      "01.04 · Перечень оборудования",
      "01.05 · Договоры на оборудование",
      "15.05 · Договоры на мебель"
    ],
    "when": "01.04.2027 · 01.05.2027 · 15.05.2027",
    "dates": [
      "2027-04-01",
      "2027-05-01",
      "2027-05-15"
    ]
  },
  {
    "key": "build",
    "title": "Строительные работы",
    "ids": [
      9,
      13
    ],
    "check": true,
    "owner": "Московский Политех",
    "events": [
      "18.04 · Начало работ. Дата требует уточнения у строительного блока.",
      "18.07 · Завершение работ"
    ],
    "when": "18.04.2027 — 18.07.2027",
    "span": [
      "2027-04-18",
      "2027-07-18"
    ]
  },
  {
    "key": "furniture",
    "title": "Монтаж мебели",
    "ids": [
      14
    ],
    "check": false,
    "owner": "Московский Политех",
    "events": [
      "Монтаж и установка мебели"
    ],
    "when": "19.07.2027 — 01.08.2027",
    "span": [
      "2027-07-19",
      "2027-08-01"
    ]
  },
  {
    "key": "it",
    "title": "Монтаж ИТ",
    "ids": [
      15
    ],
    "check": false,
    "owner": "Московский Политех",
    "events": [
      "Монтаж и пусконаладка ИТ-инфраструктуры поставщиком оборудования"
    ],
    "when": "02.08.2027 — 15.08.2027",
    "span": [
      "2027-08-02",
      "2027-08-15"
    ]
  },
  {
    "key": "test",
    "title": "Пусконаладка",
    "ids": [
      16
    ],
    "check": false,
    "owner": "«Школа 21»",
    "events": [
      "Настройка ИТ-оборудования по расстановке рабочих мест"
    ],
    "when": "16.08.2027 — 05.09.2027",
    "span": [
      "2027-08-16",
      "2027-09-05"
    ]
  },
  {
    "key": "start",
    "title": "Первый отбор",
    "ids": [
      20
    ],
    "check": false,
    "owner": "Политех и «Школа 21»",
    "events": [
      "Начало первого отборочного интенсива в понедельник, 6 сентября"
    ],
    "when": "06.09.2027",
    "dates": [
      "2027-09-06"
    ]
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
      el('p', 'rm-source', 'Проект от 24 сентября 2026 года')
    );
    for(const n of stage.ids){
      const link=el('a','source-point','Пункт '+n+' ↗');link.href='#doc-'+n;info.append(link);
    }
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

;(()=>{
  const byId=id=>document.getElementById(id);
  const links=[...document.querySelectorAll('.views a')];
  function page(){
    const hash=location.hash.slice(1);
    const target=/^doc-\d+$/.test(hash) ? 'document' : (hash==='schedule'||hash==='document'?hash:'revision');
    for(const link of links){
      const on=link.hash==='#'+target;
      if(on)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
      byId(link.hash.slice(1)).hidden=!on;
    }
    const row=byId(hash);
    if(row?.closest('.doc-table'))requestAnimationFrame(()=>row.scrollIntoView({block:'center',behavior:'instant'}));
    else window.scrollTo({top:0,behavior:'instant'});
  }
  window.addEventListener('hashchange',page);
  page();
  const work=[
    ['Приём директора','2027-03-01',17,'До 1 марта'],
    ['Перечень оборудования','2027-04-01',10,'1 апреля'],
    ['Начало стройки','2027-04-18',9,'18 апреля'],
    ['Договоры на оборудование','2027-05-01',11,'1 мая'],
    ['Договоры на мебель','2027-05-15',12,'15 мая'],
    ['Начало пусконаладки','2027-08-16',16,'16 августа']
  ];
  const key='mp21.edits.2026-09-24';
  let saved={};
  try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
  const format=iso=>iso?iso.split('-').reverse().join('.'):'';
  const date=d=>Date.parse(d+'T00:00:00Z');
  const controls=[];
  const save=()=>{
    try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(controls.map(c=>[c.id,c.value]))))}
    catch{byId('save-note').textContent='Браузер не сохраняет изменения. Скачайте план в CSV.'}
  };
  function update(){
    for(const [i,input] of controls.entries()){
      const delta=Math.round((date(work[i][1])-date(input.value))/86400000);
      const note=byId('change-'+i);
      const early=delta>0;
      note.className='shift'+(Number.isFinite(delta)?(early?' earlier':' later'):'');
      note.textContent=!Number.isFinite(delta)?'Срок открыт':!delta?'Без изменений':(early?'Раньше на ':'Позже на ')+Math.abs(delta)+' дн.';
      if(input.value&&input.value<'2026-12-10'){note.className='shift later';note.textContent='Уже прошла'}
    }
    const conflicts=[];
    if(controls[2].value && controls[2].value<'2027-04-15')conflicts.push('Начало стройки предшествует сроку готовности рабочей документации 15 апреля.');
    if(controls[5].value && controls[5].value<='2027-08-15')conflicts.push('Нужно перенести и монтаж ИТ. По документу он заканчивается 15 августа.');
    if(controls[1].value && controls.slice(3,4).some(c=>c.value&&c.value<controls[1].value))conflicts.push('Дата договора на оборудование раньше согласования перечня.');
    byId('date-alert').textContent=conflicts.join(' ');byId('date-alert').hidden=!conflicts.length;
  }
  work.forEach(([label,iso,n,day],i)=>{
    const row=document.createElement('div');row.className='work-row';
    row.innerHTML='<div><label for="rev-'+n+'">'+label+'</label><a href="#doc-'+n+'">п. '+n+' ↗</a></div><time datetime="'+iso+'">'+day+' 2027</time><input id="rev-'+n+'" type="date" aria-label="'+label+' · предлагаемая дата"><span id="change-'+i+'" aria-live="polite"></span>';
    byId('milestones').append(row);
    const input=byId('rev-'+n);controls.push(input);
    input.value=saved[input.id]||'';
    input.onchange=()=>{update();save()};
  });
  const warn=document.createElement('p');warn.id='date-alert';warn.setAttribute('role','status');
  byId('milestones').after(warn);update();
  byId('clear-dates').onclick=()=>{
    const fields=controls.map(c=>c.value);
    controls.forEach(c=>c.value='');update();save();
    if(fields.some(Boolean)){
      const reset=byId('clear-dates');reset.textContent='Отменить сброс';
      const undo=()=>{controls.forEach((c,i)=>c.value=fields[i]);update();save();end()};
      const clear=reset.onclick;
      function end(){reset.onclick=clear;reset.textContent='Сбросить';byId('milestones').removeEventListener('change',end)}
      reset.onclick=undo;byId('milestones').addEventListener('change',end);
    }
  };
  byId('export-dates').onclick=()=>{
    const data=[['Этап','Пункт документа от 24.09.2026','Срок в документе','Предлагаемая дата, не утверждена','Изменение'],...work.map(([name,iso,n],i)=>[name,n,format(iso),format(controls[i].value),byId('change-'+i).textContent])];
    const blob=new Blob(['\uFEFF'+data.map(row=>row.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Школа 21 — пересмотр сроков.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
})();
