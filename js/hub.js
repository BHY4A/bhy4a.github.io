/* Главная использует настройки оформления и автосохранения самих утилит. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const studio = () => root.dataset.style === 'studio';
  const cards = Array.from(document.querySelectorAll('.card[data-app]'));
  const grid = $('#apps-list');
  const pinKey = 'suite-pinned';
  const timestamps = new Map();
  const tiles = new Map();
  let mode = 'all';
  let pins = readPins();
  function readPins() {
    try {
      const ids = JSON.parse(localStorage.getItem(pinKey));
      if (Array.isArray(ids)) return new Set(ids.filter(id => cards.some(c => c.dataset.app === id)));
    } catch { /* закрепления останутся в этой вкладке */ }
    return new Set();
  }
  for (const card of cards) {
    const tile = document.createElement('div');
    tile.className = 'tile-wrap';
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'pin';
    pin.dataset.label = $('.card-h b', card).firstChild.textContent.trim();
    pin.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 3 7 7-3 1-4 4-1 5-9-9 5-1 4-4zM9 15l-6 6"/></svg>';
    pin.onclick = () => {
      const id = card.dataset.app;
      if (pins.has(id)) pins.delete(id);
      else pins.add(id);
      try { localStorage.setItem(pinKey, JSON.stringify([...pins])); } catch {}
      filter(true);
      const focus = tile.hidden ? $('.filters [aria-pressed=true]') : pin;
      focus.focus({preventScroll:true});
    };
    tile.append(pin);
    tiles.set(card, tile);
    const last = $('[data-last]', card);
    last.id = 'last-' + card.dataset.app;
    card.setAttribute('aria-describedby', last.id);
  }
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
      timestamps.set(card, what ? date.getTime() : 0);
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
  window.addEventListener('pageshow', () => { refresh(); filter(); });
  window.addEventListener('storage', e => {
    if (e.key === null || e.key === pinKey) pins = readPins();
    else if (!Object.values(keys).includes(e.key)) return;
    refresh();
    filter(true);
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
  const filters = Array.from(document.querySelectorAll('[data-filter]'));
  for (const button of filters) button.onclick = () => {
    mode = button.dataset.filter;
    filter(true);
  };
  function filter(animate = false) {
    if (!studio()) return;
    const before = new Map();
    if (animate === true && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const tile of tiles.values()) if (!tile.hidden) before.set(tile, tile.getBoundingClientRect());
    }
    for (const btn of filters) btn.setAttribute('aria-pressed', btn.dataset.filter === mode);
    const words = normalize(search.value).trim().split(/\s+/);
    // У «ОП» есть точное совпадение, хотя эти буквы встречаются и в «Электроприводе».
    const matches = words.map(word => {
      const exact = aliases.findIndex(list => list.includes(word));
      return i => exact >= 0 ? i === exact : index[i].includes(word);
    });
    const pinned = card => pins.has(card.dataset.app);
    cards.forEach((card, i) => {
      const tile = tiles.get(card), pin = $('.pin',tile);
      card.hidden = tile.hidden = !matches.every(match => match(i)) ||
        (mode === 'pinned' && !pinned(card)) || (mode === 'recent' && !timestamps.get(card));
      pin.setAttribute('aria-pressed', String(pinned(card)));
      pin.title = (pinned(card) ? 'Открепить' : 'Закрепить') + ' «' + pin.dataset.label + '»';
      pin.setAttribute('aria-label', pin.title);
    });
    // Визуальный порядок и порядок переходов клавишей Tab должны совпадать.
    const sorted = cards.slice().sort((a,b) => mode === 'recent'
      ? timestamps.get(b) - timestamps.get(a) : Number(pinned(b)) - Number(pinned(a)));
    sorted.forEach((card,i) => {
      const tile = tiles.get(card);
      if (tile !== grid.children[i]) grid.insertBefore(tile, grid.children[i]);
    });
    for (const [tile, from] of before) {
      if (tile.hidden) continue;
      const to = tile.getBoundingClientRect();
      const x = from.left - to.left, y = from.top - to.top;
      if (x || y) tile.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'none'}],
        {duration:420, easing:'cubic-bezier(.2,.8,.25,1)'});
    }
    const count = cards.filter(card => !card.hidden).length;
    empty.hidden = count > 0;
    if (!count) {
      const query = search.value.trim();
      $('h2',empty).textContent = query ? 'Ничего не найдено' : mode === 'pinned' ? 'Пока нет закреплённых утилит' : 'Здесь появятся последние расчёты';
      $('p',empty).textContent = query ? 'Попробуйте название дисциплины или формат файла.' :
        mode === 'pinned' ? 'Нажмите на булавку в углу нужной карточки.' : 'После автосохранения можно будет продолжить работу с того же места.';
      $('button',empty).textContent = mode === 'all' ? 'Сбросить поиск' : 'Показать все утилиты';
    }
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
  $('button',empty).onclick = () => { mode = 'all'; search.value = ''; filter(); search.focus(); };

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
      for (const [card,tile] of tiles) if (!tile.contains(card)) {
        card.replaceWith(tile);
        tile.prepend(card);
      }
      filter();
    } else {
      if (guide.open) guide.close();
      $('#guide-place').after(instructions);
      search.value = '';
      mode = 'all';
      empty.hidden = true;
      for (const [card,tile] of tiles) {
        card.hidden = tile.hidden = false;
        if (tile.contains(card)) tile.replaceWith(card);
        grid.append(card);
      }
    }
  }
  window.addEventListener('suite:style', sync);
  sync();
})();
