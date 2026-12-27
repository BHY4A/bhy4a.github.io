/* Главная использует настройки оформления и автосохранения самих утилит. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const studio = () => root.dataset.style === 'studio';
  const cards = Array.from(document.querySelectorAll('.card[data-app]'));
  const keys = {
    'sapr-labs': 'ep-autosave',
    'krrs-robot': 'rb-autosave',
    'op-coursework': 'op-autosave',
    'eco-pdv': 'eco-autosave'
  };
  // Номера в данных экологии сохранены для совместимости со старыми файлами.
  const tasks = { 1: '1.1', 2: '1.2', 3: '1.3', 4: '1.4', 8: '1.7', 9: '2.4' };
  const inRange = (v, max) => Number.isInteger(v) && v > 0 && v <= max;
  function describe(app, p) {
    if (!p) return '';
    if (app === 'op-coursework') {
      return inRange(p.listNo, 99) && [1,3,6].includes(p.task) && inRange(p.v, 10)
        ? `№ ${p.listNo} · Задание ${p.task}, вариант ${p.v}` : '';
    }
    const v = p.variant;
    if (app === 'eco-pdv') {
      const task = p.task ?? 1;
      return Number.isInteger(task) && Object.hasOwn(tasks, task) && inRange(v, 22)
        ? `Задача ${tasks[task]}, вариант ${v}` : '';
    }
    if (app === 'krrs-robot' && v === 0) return 'Пример методички';
    return inRange(v, app === 'sapr-labs' ? 222 : 28) ? 'Вариант ' + v : '';
  }
  function when(date) {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const time = date.toLocaleTimeString('ru-RU', {hour:'2-digit', minute:'2-digit'});
    if (date.toDateString() === today.toDateString()) return 'Сегодня, ' + time;
    if (date.toDateString() === yesterday.toDateString()) return 'Вчера, ' + time;
    return date.toLocaleDateString('ru-RU');
  }
  function refresh() {
    for (const card of cards) {
      const id = card.dataset.app;
      let saved;
      try { saved = JSON.parse(localStorage.getItem(keys[id])); } catch { /* локальные данные недоступны */ }
      const date = new Date(Number.isFinite(saved?.at) ? saved.at : NaN);
      const what = date.getTime() > 0 && describe(id, saved.P);
      const label = $('[data-last]', card);
      label.textContent = '';
      if (what) {
        const name = document.createElement('b');
        name.textContent = what;
        const time = document.createElement('time');
        time.dateTime = date.toISOString();
        time.textContent = when(date);
        label.append(name, ' ', time);
      } else label.textContent = 'Нет автосохранения';
      card.classList.toggle('saved', !!what);
      $('.go span', card).textContent = what ? 'Продолжить' : 'Открыть';
    }
  }
  window.addEventListener('pageshow', refresh);
  window.addEventListener('storage', e => {
    if (e.key === null || Object.values(keys).includes(e.key)) refresh();
  });
  refresh();

  const system = matchMedia('(prefers-color-scheme: dark)');
  const dark = () => root.dataset.theme ? root.dataset.theme === 'dark' : system.matches;
  const theme = $('#theme');
  function nameTheme() {
    theme.title = dark() ? 'Включить светлую тему' : 'Включить тёмную тему';
    theme.setAttribute('aria-label', theme.title);
  }
  theme.onclick = () => {
    root.dataset.theme = dark() ? 'light' : 'dark';
    try { localStorage.setItem(SUITE.KEY, root.dataset.theme); } catch { /* приватное окно */ }
    nameTheme();
  };
  system.addEventListener('change', nameTheme);

  const search = $('#find-app');
  const empty = $('#no-results');
  const normalize = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[-‑–—]/g, ' ');
  const aliases = cards.map(card => normalize(card.dataset.alias).split(' '));
  const index = cards.map(card => normalize([card.dataset.alias, card.dataset.app,
    ...['.card-e', '.card-h', '.meta', '.description', 'p', '.chips'].map(s =>
      Array.from($(s, card).childNodes, n => n.textContent).join(' '))
  ].join(' ')));
  function filter() {
    const words = normalize(search.value).trim().split(/\s+/);
    // У «ОП» есть точное совпадение, хотя эти буквы встречаются и в «Электроприводе».
    const matches = words.map(word => {
      const exact = aliases.findIndex(list => list.includes(word));
      return i => exact >= 0 ? i === exact : index[i].includes(word);
    });
    cards.forEach((card, i) => { card.hidden = !matches.every(match => match(i)); });
    const count = cards.filter(card => !card.hidden).length;
    empty.hidden = count > 0;
    $('#search-status').textContent = search.value ? 'Найдено утилит — ' + count : '';
  }
  search.addEventListener('input', filter);
  search.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) {
      const visible = cards.filter(c => !c.hidden);
      if (visible.length === 1) visible[0].click();
      else visible[0]?.focus();
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      if (search.value) { search.value = ''; filter(); }
      else search.blur();
    }
  });
  $('button',empty).onclick = () => { search.value = ''; filter(); search.focus(); };

  const guide = $('#guide'), instructions = $('.same');
  $('.help').onclick = () => guide.showModal();
  $('button',guide).onclick = () => guide.close();
  guide.onclick = e => { if (e.target === guide) guide.close(); };
  document.addEventListener('keydown', e => {
    if (!studio() || guide.open || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.code !== 'KeyK') return;
    e.preventDefault();
    search.focus();
    search.select();
  });
  function sync() {
    nameTheme();
    if (studio()) {
      if (!guide.contains(instructions)) guide.append(instructions);
    } else {
      if (guide.open) guide.close();
      $('#guide-place').after(instructions);
      search.value = '';
      filter();
    }
  }
  window.addEventListener('suite:style', sync);
  sync();
})();
