/* Помощник «Студии». Классификация выполняется в браузере.
   Разговор не записывается в localStorage и не включается в ссылку на расчёт. */
(() => {
  'use strict';
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const current = root.dataset.app;
  const home = current === 'hub';
  const OP = 'op-coursework', ECO = 'eco-pdv', SAPR = 'sapr-labs', ROBOT = 'krrs-robot';
  const names = {[OP]:'Курсовой проект', [SAPR]:'Электропривод', [ROBOT]:'Робот', [ECO]:'Экология'};
  const tasks = {'1.1':1,'1.2':2,'1.3':3,'1.4':4,'1.7':8,'2.4':9};
  const page = id => (home ? '' : '../') + id + '/';
  const $ = sel => document.querySelector(sel);
  const key = 'suite-assistant-auto', seen = 'suite-assistant-seen';
  const read = (name, session = false) => {
    try { return (session ? sessionStorage : localStorage).getItem(name); } catch { return null; }
  };
  function remember(name, value, session = false) {
    try { (session ? sessionStorage : localStorage).setItem(name,value); } catch {}
  }

  const classify = (() => {
    // Независимые признаки дисциплины и действия. Числа и номер варианта разбирает диалог.
    function classify(text) {
      function normalize(s) {
        return s.toLowerCase().replace(/ё/g, 'е')
          .replace(/(^|[^a-zа-я0-9])3[- ]?[dд](?=$|[^a-zа-я0-9])/g, '$1 трехмерная ')
          .replace(/([a-zа-я])\1{2,}/g, '$1').replace(/[^a-zа-я]+/g, ' ').trim();
      }
      // Двух- и трёхбуквенные признаки с границами слова. TF вхождения бинарный.
      function grams(w) {
        const set = new Set(), s = '^' + w + '$';
        for (let i = 0; i < s.length - 1; i++) {
          set.add(s.slice(i, i + 2));
          if (i + 2 < s.length) set.add(s.slice(i, i + 3));
        }
        return set;
      }
      function train() {
        // Пробел разделяет примеры, подчёркивание связывает слова одной фразы.
        const samples = {
          'sapr-labs': 'сапр sapr электропривод электропривода электроприводу электроприводе электроприводы электро_привод электроприводом эп электроприводов системы_автоматизированного_проектирования контур_скорости регулятор_положения codesys тахогенератор',
          'krrs-robot': 'кррс krrs robot робот робота роботу роботом роботе роботы роботов робототехника балансир балансира балансиру робот_балансир балансирующий_робот lqr лкр лкюар конструирование_роботов ртс',
          'eco-pdv': 'eco экология экологию экологии экологией эко экол промышленная_экология промышленную_экологию пдв пдк pdv выбросы выбросов выбросам выброса загрязнение загрязнения загрязнений сбросы стоки сточные_воды сточных_вод очистка_воды ущерб_атмосфере',
          'op-coursework': 'оп op кп основы_проектирования основам_проектирования основ_проектирования основы_проэктирования курсач курсовик курсовой_проект курсовая курсовую курсового курсовой редуктор редуктора редукторе привод привода приводу валы вала валов вал муфта муфты муфту передачи передач передача подшипники шпонки конвейер конвейера кантователь кантователя червячный коническое_колесо компас kompas кинематика кинематику',
          report: 'отчет отчета отчету отчеты отчетов отчете отчетик отч пояснительная_записка пояснительную_записку записка записку пз ворд ворде ворда word docx докс титульный_лист титульник собрать_отчет получить_отчет выгрузить_отчет скачать_отчет',
          save: 'сохранить сохрани сохранять сохранить_расчет сохранил сохранено сохранения сохранение сохранений сохраненные сохраненную сохраненки сохраненка автосохранение восстанови восстановить продолжить продолжим продолжи верни_мой_расчет мои_работы мои_расчеты открыть_файл загрузить_файл импорт импортировать экспорт_данных json',
          manual: 'методичка методички методичке методичку методичкой методические_указания пособие пособия учебник учебника книжка руководство условие_задачи условия_задачи условия_задания исходное_задание',
          drawings: 'чертеж чертежи чертежа чертежей чертежах чертежом чертежу чертежам чертежик эскиз эскизы спецификация спецификацию спецификации сборочный_чертеж общий_вид dxf листы_чертежей',
          model: 'разрез разрезы разреза разрезов разрезе разрезом разрезать разрежь сечение сечения трехмерная трехмерную трехмерные трехмерный модель_привода модель_редуктора модель_детали показать_модель покажи_модель срез_детали',
          link: 'ссылка ссылки ссылке ссылку ссылкой ссыль линк link url поделиться поделись делиться шарить расшарить скинь_адрес скопировать_адрес отправить_расчет',
          feedback: 'ошибка ошибку ошибке ошибки баг баги бага багом багрепорт сломался сломалось сломалась завис зависло вылетает падает глючит неверно неправильно не_работает не_открывается не_скачивается не_грузится не_загружается сообщить_об_ошибке обратная_связь обратную_связь отзыв пожелание разработчику автору',
          help: 'помощь помоги помогите помогай подскажи команды справка инструкция как_пользоваться как_начать что_ты_умеешь что_умеешь что_можешь что_делать кто_ты как_тебя_зовут покажи_команды как_это_работает как_ты_работаешь с_чего_начать help',
          greet: 'привет приветик прив здравствуй здравствуйте здарова здорова здорово дарова салам салют хай hi hello добрый_день добрый_вечер доброе_утро доброго_дня доброго_времени',
          calculate: 'посчитай посчитать посчитаем рассчитай рассчитать рассчитаем расчитай расчитать вычисли вычислить реши решать решить расчет расчеты решение_задачи к_расчетам начать_расчет новый_расчет сделать_расчет запусти_расчет помоги_рассчитать',
          home: 'начать_сначала начнем_сначала начни_сначала давай_сначала начни_заново начать_заново заново сначала с_нуля на_главную главная главную домой назад сам_пойду сам_выберу я_сам сама_выберу все_утилиты другие_утилиты выбор_утилиты меню',
          theme: 'тема тему темы оформления оформление стиль стили стиля студия студию журнал лазурь светлая темная светлую темную светлый темный темную_тему ночной_режим дизайн палитра сменить_стиль',
          result: 'результат результаты результата результатам итоги итог итогам ответ ответы выводы показатели формулы формулу по_формуле посмотреть_расчет покажи_расчет готовый_расчет графики график таблица_результатов сводка'
        };
        const exact = new Map(), index = new Map(), examples = [];
        let longest = 1;
        for (const [label, rows] of Object.entries(samples)) {
          for (const row of rows.split(' ')) {
            const word = normalize(row);
            exact.set(word, label);
            longest = Math.max(longest, word.split(' ').length);
            if (word.includes(' ') || word.length < 4) continue;
            const id = examples.length;
            examples.push({label, word, norm: 0});
            for (const g of grams(word)) {
              if (!index.has(g)) index.set(g, {ids: []});
              index.get(g).ids.push(id);
            }
          }
        }
        for (const entry of index.values()) {
          entry.weight = (1 + Math.log((1 + examples.length) / (1 + entry.ids.length))) ** 2;
          for (const i of entry.ids) examples[i].norm += entry.weight;
        }
        return {exact, index, examples, longest, unseen: (1 + Math.log(1 + examples.length)) ** 2};
      }
      // Для коротких слов похожих букв недостаточно. Допускаем одну опечатку, включая перестановку.
      function edits(a, b) {
        let prev, row = Array.from({length: b.length + 1}, (_, i) => i);
        for (let i = 1; i <= a.length; i++) {
          const next = [i];
          for (let j = 1; j <= b.length; j++) {
            next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
              next[j] = Math.min(next[j], prev[j - 2] + 1);
            }
          }
          prev = row;
          row = next;
        }
        return row[b.length];
      }
      function nearest(w) {
        // Частые слова, отличающиеся одной буквой от примеров («работу» и «роботу»).
        if (w.length < 4 || w.length > 24 || /^(работ.*|меня|курс[ауе]?|валют|справа|автор|начала)$/.test(w)) return null;
        const dots = new Map(), scores = new Map();
        let norm = 0;
        for (const g of grams(w)) {
          const entry = model.index.get(g);
          norm += entry ? entry.weight : model.unseen;
          if (entry) for (const i of entry.ids) dots.set(i, (dots.get(i) || 0) + entry.weight);
        }
        for (const [i, dot] of dots) {
          const item = model.examples[i];
          if (item.word.length < 5 && w.length < 5) continue;
          const cap = Math.min(item.word.length, w.length) >= 8 ? 2 : 1;
          if (Math.abs(item.word.length - w.length) > cap) continue;
          const sim = dot / Math.sqrt(norm * item.norm);
          if (sim < .16 || edits(w, item.word) > cap) continue;
          scores.set(item.label, Math.max(scores.get(item.label) || 0, sim));
        }
        const [a, b] = [...scores.entries()].sort((x, y) => y[1] - x[1]);
        return a && (!b || a[1] - b[1] > .07) ? a[0] : null;
      }
      const words = normalize(String(text ?? '').slice(0, 1000)).split(' ').filter(Boolean);
      if (!words.length) return {app:null, intent:null};
      const model = classify.model ??= train();
      const apps = new Map(), actions = new Set();
      for (let i = 0; i < words.length; i++) {
        for (let size = Math.min(model.longest, words.length - i); size > 0; size--) {
          const part = words.slice(i, i + size).join(' ');
          const exact = model.exact.get(part);
          const label = exact || (size === 1 && nearest(part));
          if (!label) continue;
          if (label.includes('-')) apps.set(label, Math.max(apps.get(label) || 0, exact ? size : .5));
          else actions.add(label);
          i += size - 1;
          break;
        }
      }
      const [a, b] = [...apps.entries()].sort((x, y) => y[1] - x[1]);
      // «Сохрани отчёт» — документы, «ошибка в отчёте» — обратная связь.
      const priority = ['feedback','link','theme','manual','model','drawings','report','save','home','result','calculate','help','greet'];
      const intent = priority.find(label => actions.has(label)) || null;
      const app = a ? (a[1] === b?.[1] ? null : a[0]) :
        (actions.has('drawings') || actions.has('model') ? 'op-coursework' : null);
      return {app, intent};
    }
    return classify;
  })();

  const symbols = {
    sound:'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
    muted:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
    star:'M12 4c1.1 5.2 2.8 6.9 8 8-5.2 1.1-6.9 2.8-8 8-1.1-5.2-2.8-6.9-8-8 5.2-1.1 6.9-2.8 8-8ZM19 2v5m-2.5-2.5h5M5 17v4m-2-2h4',
    arrow:'M12 20V4m-7 7 7-7 7 7',close:'M6 6l12 12M6 18 18 6',
    back:'M3 11a9 9 0 1 1 3 8M3 4v7h7',
    message:'M21 12a9 9 0 0 1-13 8l-5 1 1-5a9 9 0 1 1 17-4ZM8 10h8m-8 4h5'
  };
  const icon = id => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+symbols[id]+'"/></svg>';
  const host = document.createElement('div');
  host.id = 'st-chat';
  host.innerHTML = `
    <button id="st-chat-launch" type="button" aria-controls="st-chat-panel" title="Открыть помощника" aria-label="Открыть помощника" aria-expanded="false">${icon('star')}</button>
    <section id="st-chat-panel" role="dialog" aria-label="Помощник Студии" hidden>
      <header><span class="sc-orb">${icon('star')}</span>
        <div><strong>Помощник</strong><small>Мини-ИИ на устройстве</small></div>
        <button type="button" id="st-chat-sound"></button>
        <button type="button" id="st-chat-reset" aria-label="Начать заново" title="Начать заново">${icon('back')}</button>
        <button type="button" id="st-chat-close" aria-label="Закрыть помощника" title="Закрыть">${icon('close')}</button>
      </header>
      <div id="st-chat-log" role="log" aria-label="Сообщения" aria-live="polite"></div>
      <form><textarea id="st-chat-input" rows="1" maxlength="600" aria-label="Сообщение помощнику" placeholder="Например, робот, вариант 17"></textarea>
        <button type="submit" aria-label="Отправить" title="Отправить" disabled>${icon('arrow')}</button>
      </form>
      <footer><button type="button" id="st-feedback">${icon('message')}Обратная связь</button>
        <label><input type="checkbox" id="st-chat-auto">Показывать при входе</label>
      </footer>
    </section>`;
  document.body.append(host);
  const panel = $('#st-chat-panel'), log = $('#st-chat-log'), input = $('#st-chat-input');
  const launch = $('#st-chat-launch'), auto = $('#st-chat-auto'), send = $('#st-chat button[type=submit]');
  auto.checked = read(key) !== 'off';
  auto.onchange = () => remember(key,auto.checked ? 'on' : 'off');
  window.addEventListener('storage', e => { if (e.key === key) auto.checked = e.newValue !== 'off'; });
  // Короткие эффекты интерфейса. Не загружаем аудиофайлы и не проигрываем
  // заблокированное браузером уведомление позже, при случайном клике.
  const soundKey = 'suite-chat-sound';
  const sound = $('#st-chat-sound');
  let audible = read(soundKey) !== 'off', audio, channel, release;
  function releaseAudio() {
    clearTimeout(release);
    if (channel) channel.disconnect();
    if (audio) audio.close().catch(() => {});
    audio = channel = null;
  }
  window.addEventListener('pagehide',releaseAudio);
  function soundState() {
    sound.title = audible ? 'Отключить звук' : 'Включить звук';
    sound.setAttribute('aria-label',sound.title);
    sound.setAttribute('aria-pressed',String(audible));
    sound.innerHTML = icon(audible ? 'sound' : 'muted');
    if (!audible) releaseAudio();
  }
  function pop(opening = false) {
    if (!audible || document.hidden || !window.AudioContext) return;
    try {
      audio ??= new AudioContext();
      clearTimeout(release);
      release = setTimeout(releaseAudio,4000);
      if (audio.state !== 'running') {
        if (!navigator.userActivation?.isActive) {
          // При разрешённом автозапуске контекст иногда запускается асинхронно.
          const ctx = audio;
          const ready = () => {
            if (ctx === audio && ctx.state === 'running' && !panel.hidden) pop(opening);
          };
          ctx.addEventListener('statechange',ready,{once:true});
          setTimeout(() => ctx.removeEventListener('statechange',ready),250);
          return;
        }
        audio.resume().catch(() => {});
      }
      if (!channel) {
        channel = audio.createGain();
        channel.gain.value = .1;
        channel.connect(audio.destination);
      }
      // Два пузырька при открытии и короткий «пуик» при ответе.
      const start = audio.currentTime + .008;
      function bubble(delay, from, peak, end, length, volume) {
        const osc = audio.createOscillator(), env = audio.createGain();
        const t = start + delay;
        osc.frequency.setValueAtTime(from,t);
        osc.frequency.exponentialRampToValueAtTime(peak,t + length * .56);
        osc.frequency.exponentialRampToValueAtTime(end,t + length);
        env.gain.setValueAtTime(0,t);
        env.gain.linearRampToValueAtTime(volume,t + .009);
        env.gain.exponentialRampToValueAtTime(.001,t + length);
        osc.connect(env).connect(channel);
        osc.start(t);
        osc.stop(t + length + .01);
      }
      if (opening) {
        bubble(0,245,700,460,.127,.94);
        bubble(.092,398,1170,790,.18,.72);
      } else bubble(0,685,360,925,.14,.56);
    } catch { /* Звук необязателен для диалога. */ }
  }
  sound.onclick = () => {
    audible = !audible;
    remember(soundKey,audible ? 'on' : 'off');
    soundState();
    if (audible) pop();
  };
  window.addEventListener('storage', e => {
    if (e.key === soundKey || !e.key) { audible = e.newValue !== 'off'; soundState(); }
  });
  soundState();
  let state, feedback, suggested;
  const fresh = () => ({app: home ? null : current});
  let lastPop = -Infinity;
  function message(text, user = false) {
    if (!user && !panel.hidden && performance.now() - lastPop > 120) {
      pop();
      lastPop = performance.now();
    }
    const row = document.createElement('div');
    row.className = user ? 'sc-me' : 'sc-bot';
    row.textContent = text;
    log.append(row);
    while (log.childElementCount > 40) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
  }
  function options(items) {
    const row = document.createElement('div');
    row.className = 'sc-options';
    for (const [label,action,kind] of items) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      if (kind === 'solve') button.dataset.solve = '';
      if (kind) button.className = 'sc-primary';
      button.onclick = () => {
        if (typeof action === 'string') return answer(action);
        action();
      };
      row.append(button);
    }
    log.append(row);
    log.scrollTop = log.scrollHeight;
  }
  function clearOptions() {
    log.querySelector('.sc-options')?.remove();
    suggested = null;
  }
  function newChat() {
    feedback = null;
    suggested = null;
    state = fresh();
    log.replaceChildren();
    input.value = '';
    input.placeholder = home ? 'Например, робот, вариант 17' : current === ECO ? 'Например, 2.4, вариант 9' :
      current === OP ? 'Например, задание 3, вариант 7' : 'Номер варианта или вопрос';
    resize();
    message(home ? 'Привет! Какой вариант хотите решить? Напишите предмет и номер или выберите утилиту.' :
      current === OP ? 'Какой вариант хотите решить? Напишите номер по списку или задание и вариант.' :
      current === ECO ? 'Какой вариант хотите решить? Укажите задачу и номер варианта.' :
      'Какой вариант хотите решить? Введите номер от 1 до ' + (current === SAPR ? '222' : '28') + '.');
    if (home) chooseApp();
    else options([['Что получилось?', 'Покажи результат'],['Отчёт', 'Где отчёт?'],['Что ты умеешь?', 'Помощь']]);
  }
  function chooseApp() {
    options(Object.entries(names).map(([id,label]) => [label,() => {
      clearOptions();
      message(label,true);
      state.app = id;
      prepare();
    }]));
  }
  function show(manual) {
    if (root.dataset.style !== 'studio') return;
    if (!state) newChat();
    remember(seen,'1',true);
    panel.hidden = false;
    launch.setAttribute('aria-expanded','true');
    launch.setAttribute('aria-label','Свернуть помощника');
    launch.title = 'Свернуть помощника';
    log.scrollTop = log.scrollHeight;
    if (manual) input.focus({preventScroll:true});
    pop(true);
  }
  function hide(focus = false) {
    if (panel.hidden) return;
    panel.hidden = true;
    launch.setAttribute('aria-expanded','false');
    launch.setAttribute('aria-label','Открыть помощника');
    launch.title = 'Открыть помощника';
    if (focus) launch.focus({preventScroll:true});
  }
  function resize() {
    input.style.height = 'auto';
    if (!panel.hidden) input.style.height = Math.min(input.scrollHeight,90) + 'px';
    send.disabled = !input.value.trim();
  }
  launch.onclick = () => panel.hidden ? show(true) : hide(true);
  $('#st-chat-close').onclick = () => hide(true);
  $('#st-chat-reset').onclick = () => { newChat(); input.focus(); };
  window.addEventListener('suite:style', () => { if (root.dataset.style !== 'studio') hide(); });
  document.addEventListener('keydown', e => {
    if (panel.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); hide(panel.contains(e.target)); }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') hide();
  });
  document.addEventListener('pointerdown', e => {
    if (!panel.hidden && !host.contains(e.target)) hide();
  },true);
  // Один ненавязчивый показ на вкладку. Не забираем фокус у форм и открытых окон.
  let engaged = false;
  const using = () => { engaged = true; };
  window.addEventListener('pointerdown', using, {once:true, passive:true});
  window.addEventListener('keydown', using, {once:true});
  window.addEventListener('wheel', using, {once:true, passive:true});
  setTimeout(() => {
    if (!auto.checked || read(seen,true) || engaged || document.hidden || !panel.hidden ||
        document.activeElement !== document.body || location.hash.includes('&s=') ||
        $('.modal-back, dialog[open], .mdoc-on, :fullscreen')) return;
    show(false);
  },4000);

  function suggest(label, run, solve = false) {
    suggested = [label,run,solve ? 'solve' : 'action'];
    options([suggested]);
    return true;
  }
  function prepare() {
    const {app, number, task, lab} = state;
    if (!app) {
      message('Для какой утилиты' + (number != null ? ' нужен вариант ' + number : ' нужен расчёт') + '?');
      return chooseApp();
    }
    if (state.action) return doAction(state.action,app);
    if (app === ECO && !Object.hasOwn(tasks,task)) {
      message('Какую задачу по экологии решаем?');
      return options(Object.keys(tasks).map(n => [n,n]));
    }
    if (app === OP && task != null && ![1,3,6].includes(task)) {
      state.task = null;
      state.byVariant = true;
    }
    if (app === OP && task == null && state.byVariant) {
      state.needTask = true;
      message('Уточните задание для курсового проекта.');
      return options([1,3,6].map(n => ['Задание '+n,'Задание '+n]));
    }
    const byList = app === OP && !task;
    const min = app === ROBOT ? 0 : 1;
    const max = app === SAPR ? 222 : app === ROBOT ? 28 : app === ECO ? 22 : byList ? 26 : 10;
    if (number == null || !Number.isInteger(number) || number < min || number > max) {
      delete state.number;
      message((number == null ? '' : 'Такого номера нет. ') +
        (byList ? 'Введите номер по списку' : 'Введите номер варианта') +
        ' от 1 до ' + max + (app === ROBOT ? ' или 0 для примера.' : '.'));
      return;
    }
    let hash, detail = number ? 'вариант ' + number : 'пример из методички';
    if (app === OP) {
      const t = task || (number <= 10 ? 1 : number <= 20 ? 3 : 6);
      const variant = byList ? (number % 10 || 10) : number;
      const no = state.list ?? (byList ? number : ({1:0,3:10,6:20})[t] + variant);
      if (no < 1 || no > 26) {
        delete state.list;
        state.needList = true;
        message('Для этого сочетания нет стандартного номера в списке. Какой у вас номер по списку от 1 до 26?');
        return;
      }
      hash = '#n' + no + (task ? 't' + t + 'v' + variant : '') + '-data';
      detail = '№ ' + no + ' по списку, задание ' + t + ', вариант ' + variant;
    } else if (app === ECO) {
      hash = '#t' + tasks[task] + 'v' + number + '-data';
      detail = 'задача ' + task + ', ' + detail;
    } else {
      hash = '#v' + number + (app === SAPR && lab ? '-lr' + lab : '-data');
      if (app === SAPR && lab) detail = 'ЛР ' + lab + ', ' + detail;
    }
    message(names[app] + ' · ' + detail + '.');
    suggest('Открыть расчёт →', () => {
      hide();
      newChat();
      if (app !== current) location.assign(page(app) + hash);
      else if (location.hash !== hash) location.hash = hash;
      else window.scrollTo({top:0});
    }, true);
  }

  function result() {
    const foot = $('#rail-foot')?.cloneNode(true);
    if (!foot?.textContent.trim() || $('#main .err-box')) {
      message('Сейчас нет сводки. Проверьте исходные данные в расчёте.');
      return;
    }
    for (const br of foot.querySelectorAll('br')) br.replaceWith('\n');
    message(foot.textContent.trim());
    const first = $('#rail a[data-tab]:not([data-tab=data]):not([hidden])');
    if (first) suggest('К расчётам →', () => { hide(); first.click(); });
  }
  function startFeedback() {
    clearOptions();
    feedback = 'choose';
    message('Что хотите передать разработчикам? Сообщение можно скопировать или оформить на GitHub.');
    options(['Сообщить об ошибке','Предложить идею'].map((label,i)=>[label,()=>{
      clearOptions();
      feedback = i ? 'Идея' : 'Ошибка';
      message(label,true);
      message(i ? 'Что стоит добавить или изменить?' : 'Что вы сделали и что пошло не так? Не указывайте личные данные.');
      input.focus();
    }]));
  }
  function draft(text) {
    const repo = home ? 'bhy4a.github.io' : current;
    const title = feedback + ' · ' + (home ? 'Главная' : names[current]);
    feedback = null;
    message('Это черновик. На GitHub обращение будет публичным только после отправки с вашего аккаунта.');
    const url = new URL('https://github.com/BHY4A/' + repo + '/issues/new');
    url.searchParams.set('title',title);
    url.searchParams.set('body',text);
    options([['Скопировать',async () => {
      try { await navigator.clipboard.writeText(title + '\n' + text); message('Скопировано.'); }
      catch { message('Браузер запретил копирование. Выделите текст сообщения выше.'); }
    }],['Открыть на GitHub ↗',()=>window.open(url.href,'_blank','noopener,noreferrer'),'action']]);
  }
  $('#st-feedback').onclick = startFeedback;

  // Шутим в ответ на прямое обращение, не на ругань про ошибку или третьих лиц.
  const banterKey = 'suite-chat-banter';
  let banter = read(banterKey) !== 'off';
  const lines = [
    'Ты, фраер, за базаром следи. У тебя из весомого пока только рюкзак.',
    'Слышь, авторитет, ты в какой хате короновался? В деканате?',
    'Понтов на весь централ, а по факту — пассажир с зачёткой.',
    'Ну ты и балабол. Тебе бы малявы на зоне писать, а не курсовые.',
    'Куда ты лезешь, арестант заочной формы? Тебя и на пересдачу по блату взяли.',
    'Базаришь как смотрящий, а сам у розетки место караулишь.',
    'Сбавь обороты, вор в законе Ома. У тебя по физике условно.'
  ];
  let nextLine = Math.floor(Math.random() * lines.length);
  function comeback(q) {
    if (!banter) return '';
    const words = q.replace(/[^а-яa-z0-9]+/g,' ').replace(/([а-я])\1{2,}/g,'$1').trim();
    // Не реагируем на цитирование, вопросы о словах и самокритику.
    if (/[«»"“”]/.test(q) || /(?:^| )(?:я|он|она|они|меня|друг|скажи|напиши|повтори|ответь|значит|слово|фраза|если|обзывай|называй|сказал|сказала) /.test(words)) return '';
    if (/(?:^| )(?:иди|пошел|пошла|идите|катись|пошли) (?:ты |вы )?на ?хуй(?: |$)/.test(words)) return 'сам иди нахуй';
    const bad = /(?:^| )(?:тупой|тупая|тупица|тупень|тупорылый|тупишь|дебил|дебилоид|дурак|дурень|дура|идиот|идиотка|болван|бездарь|придурок|тормоз|клоун|лох|чмо|урод|гондон|говно|дерьмо|мусор|козел|балбес|мудак|мудила|долбоеб|долбаеб|долбоеп|ебанат|еблан|ебаный|ебнутый|даун|сука|баран|осел|хуйло|пидор|пиздабол|пустозвон|балабол|глупый|ничтожество|тупняк|бесполезный|заткнись)(?: |$)/;
    if (!bad.test(words) || /(?:^| )(?:не|неужели не) (?:тупой|дурак|идиот|дебил|баран|лох)(?: |$)/.test(words)) return '';
    const directed = /(?:^| )(?:бот|ботяра|чатбот|ботик|помощник|ты|тебя|тебе)(?: |$)/.test(words);
    if (!directed && !bad.test(' ' + words.split(' ')[0] + ' ')) return '';
    if (!directed && /(?:ошиб|не работа|завис|сломал|не груз|сайт|чертеж|отчет|баг)/.test(words)) return '';
    return lines[nextLine++ % lines.length];
  }

  function explain(q, previous) {
    function resume() {
      if (previous) { suggested = previous; options([previous]); }
    }
    if (/^(спасибо|благодарю|пасиб|спс)[.!]*$/.test(q)) {
      message('Пожалуйста! Если понадобится другой вариант, просто напишите номер.');
    } else if (/как (?:тебя )?(?:выключить|убрать)|отключить (?:звук|уведомления|помощника)|без звука/.test(q)) {
      message('Динамик вверху отключает звуки на всех страницах. Снимите отметку «Показывать при входе», если хотите открывать чат только вручную.');
    } else if (/(?:почему|объясни|как|откуда|определ).*(?:по списку|номер|задани|выбрал)|как (?:определить|узнать).*вариант/.test(q) && !/отчет|записк|услови|выбра|измен/.test(q) &&
        (state.app === OP || /списку|курсов|задани/.test(q))) {
      message('В курсовом проекте номера 1–10 относятся к заданию 1, 11–20 к заданию 3, 21–26 к заданию 6. Вариант равен последней цифре, ноль означает 10. Например, № 17 — задание 3, вариант 7.');
    } else if (/как.*(?:закрепить|закреплен|избранн)/.test(q)) {
      message('На главной нажмите булавку справа вверху карточки. Она переместится в начало списка и появится в «Закреплённых».');
    } else if (/как.*(?:шире|расшир|скрыть.*панель|показать.*панель|на весь экран)/.test(q)) {
      message('Кнопка слева от названия утилиты сворачивает боковую панель. Вернуть панель можно той же кнопкой. С открытой методичкой панель сворачивается автоматически.');
    } else return false;
    resume();
    return true;
  }
  // Карта переходов. Для открытой страницы читаем актуальные подписи и состав работ.
  const textOf = el => el?.textContent.trim().replace(/\s+/g,' ');
  const path = (...parts) => parts.filter(Boolean).map(s => '«'+s+'»').join(' → ');
  const rail = tab => $('#rail a[data-tab="'+tab+'"]');
  const routeKey = 'suite-assistant-jump';
  const manuals = {
    [OP]:'Пояснительная записка (.docx)', [ECO]:'Отчёт по варианту … (.docx)',
    [ROBOT]:'Отчёт по работе, этапы 1–4 (.docx)', [SAPR]:'Единый отчёт по ЛР … (.docx)'
  };
  const tabs = {
    [OP]: {kin:'Привод и кинематика', mat:'Материалы', gear:'Передачи', shaft:'Валы и корпус', check:'Проверочные расчёты', other:'Посадки, смазка, муфта', kompas:'Файлы для КОМПАС-3D'},
    [SAPR]: {lr1:'Выбор и расчёт элементов ЭП', lr2:'Нескорректированный контур скорости', lr3:'Оптимизация контура скорости', lr4:'Цифровой регулятор скорости', lr5:'Синтез регулятора положения', lr6:'Программная реализация РП'},
    [ROBOT]: {lr1:'Математическая модель', lr2:'Пространство состояний', lr3:'Системная модель', lr4:'LQR-регулятор', lr5:'Контрольные вопросы'},
    [ECO]: {all:'Все варианты'}
  };
  function destination(id, app) {
    const local = app === current;
    const find = sel => local ? $(sel) : null;
    const n = [OP,SAPR].includes(app) ? 4 : 3;
    const data = (selector,title,part,tip,focus) => {
      const heading = textOf(find(selector+' h2')) || title;
      return {tab:'data', selector:focus || selector, label:part || heading,
        text: path('Исходные данные',heading,part) + (tip ? '.\n'+tip : '.')};
    };
    const report = (...args) => data('.set-rep',n+'. Отчёт и файлы',...args);
    const save = (...args) => data('.set-saves',(n+1)+'. Сохранения',...args);
    const method = (...args) => data('.set-calc',(n-1)+'. Методика расчёта',...args);
    const download = textOf(find('.set-rep .dl-all')) || manuals[app];
    const tabName = tab => textOf(local && rail(tab)?.querySelector('.t') || null) || tabs[app][tab];
    if (Object.hasOwn(tabs[app],id) || (local && /^s[123]$/.test(id) && rail(id))) {
      const label = tabName(id);
      if (local && rail(id)?.hidden && app === SAPR) return destination('labs',app);
      const no = id.match(/\d$/)?.[0] || (app === OP && id !== 'kompas' ? Object.keys(tabs[app]).indexOf(id)+1 : '');
      const prefix = no ? (app === SAPR ? 'ЛР № ' : app === OP ? 'Раздел ' : 'Этап ')+no+' · ' : '';
      return {tab:id, label, text:'В меню слева выберите '+path(prefix+label)+'.'};
    }
    switch (id) {
      case 'report': case 'download':
        return report('Скачать','Нажмите «'+download+'».'+(app===SAPR ? ' Ниже есть кнопки отдельных ЛР.' : ''),
          id === 'download' ? '.set-rep .dl-grid' : '.set-rep');
      case 'title': return report(app===OP?'Титульный лист и задание':'Титульный лист',
        'Здесь заполняются ФИО, группа и данные преподавателя.', '.set-rep h3');
      case 'format': return report(app===OP?'Оформление записки':'Содержание и оформление',null,
        app===OP?'.set-rep h3:nth-of-type(3)':'.set-rep h3:nth-of-type(2)');
      case 'stamp': return report('Основная надпись чертежей и спецификаций',null,'.set-rep h3:nth-of-type(2)');
      case 'archive': return report('Скачать','Нажмите «'+(textOf(find('#zip-all')) || 'Архив… (.zip)')+'».'+
        (app===OP?' Внутри записка и файлы КОМПАС.':' Графики PNG лежат в Report/img, данные CSV — в Report/data.'),'#zip-all');
      case 'save': return save(null,'Выберите свободную строку и нажмите «Сохранить». Здесь же можно вернуться к сохранённому расчёту.');
      case 'export': return save('Экспорт в файл','Параметры и сохранения выгрузятся в JSON.','#slots-exp');
      case 'import': return save('Импорт из файла','Выберите файл JSON с сохранениями.','.set-saves label[for="slots-imp-f"]');
      case 'method': return method(null,'Здесь можно изменить настройки расчёта.');
      case 'labs': return method('Состав работ','Если нужной ЛР нет в меню, выберите «Все шесть работ». Список зависит от двигателя.');
      case 'params': return data('.data-page .dsec:first-of-type','1. Параметры варианта',null,'Выберите номер в списке или раскройте таблицу вариантов.');
      case 'elements': return data('.data-page .dsec:nth-of-type(2)','2. Выбор элементов');
      case 'condition': return {tab:'data',label:'Условие',text:path('Исходные данные','Условие')+'. Кнопка находится рядом с номером варианта.',selector:'.st-cover'};
      case 'manual': return {label:'Методичка',text:'В верхней панели нажмите на книгу. Если документ ещё не загружен, нажмите «Выбрать PDF» или перетащите свой файл в окно просмотра.',button:'#mdoc-btn'};
      case 'link': return {label:'Скопировать ссылку',text:'Значок цепочки в верхней панели копирует ссылку на текущий расчёт без данных титульного листа.',button:'#share'};
      case 'drawings': case 'spec': case 'pdf':
        return {label:'Чертежи',button:'.rail [data-st-action=drawings]', text:path(tabs[OP].kompas,'5. Чертежи и спецификации')+'.\n'+
          (id==='spec'?'Спецификации идут после чертежей. ':'')+'У каждого листа есть PNG и PDF. Весь альбом можно скачать одной кнопкой в PDF.'};
      case 'model': return {label:'3D и разрезы',button:'.rail [data-st-action=model]',
        text:path(tabs[OP].kompas,'3. Проверка 3D-модели','3D-модель и разрезы')+'.\nВыберите модель и проекцию. Задайте линию и направление разреза, затем масштаб и размещение на листе.'};
      case 'build': return {tab:'kompas',label:'Файлы КОМПАС',text:path(tabs[OP].kompas,'4. Файлы')+'. Выберите KOMPAS Build или «Скачать всё (.zip)».',selector:'#kz'};
      case 'batch': return {tab:'all',label:'Все варианты',selector:'#all-docx',text:path('Все варианты','Все отчёты (.zip)')+'. Для таблицы Excel нажмите «Сводка (.csv для Excel)».'};
      case 'matlab': case 'simulink': {
        const open = find('#rail [aria-current=page]')?.dataset.tab;
        const tab = id==='matlab' && /^lr[1-6]$/.test(open) && !(app===ROBOT && open==='lr5') ? open : 'lr2';
        return {tab,selector:'#main section.files',label:'Файлы MATLAB',
          text:path(tabName(tab),'Файлы для MATLAB по шагам')+'.\n'+(app===SAPR?'Нажмите «Скачать» у нужного шага.':'Нажмите «Файлы шага (.zip)».')+
          (id==='simulink'?' Для построения модели запустите в MATLAB указанный скрипт .m.':'')};
      }
    }
  }

  function reveal(el) {
    for (let box=el.closest('details'); box; box=box.parentElement?.closest('details')) box.open = true;
    if (el.tabIndex < 0) el.tabIndex = -1;
    el.focus({preventScroll:true});
    const top = window.scrollY + el.getBoundingClientRect().top - ($('.top')?.offsetHeight || 0) - 32;
    window.scrollTo({top,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  function jump(id) {
    const dst = destination(id,current);
    if (!dst) return;
    if (dst.button) {
      if (id !== 'manual' || !$('.mdoc-on')) $(dst.button)?.click();
      return;
    }
    const link = rail(dst.tab);
    if (!link || link.hidden) return;
    if (link.getAttribute('aria-current') !== 'page') link.click();
    if (!dst.selector) return window.scrollTo({top:0});
    // КОМПАС подготавливает файлы асинхронно. При смене страницы отменяем переход.
    function move() {
      if (rail(dst.tab)?.getAttribute('aria-current') !== 'page') return true;
      const el = $(dst.selector);
      if (!el) return false;
      if (id==='condition') $('.st-cover [aria-controls=st-condition][aria-expanded=false]')?.click();
      reveal(el);
      return true;
    }
    requestAnimationFrame(() => {
      if (move()) return;
      const observer = new MutationObserver(() => { if (move()) observer.disconnect(); });
      observer.observe($('#main'),{childList:true,subtree:true});
      setTimeout(()=>observer.disconnect(),15000);
    });
  }

  // Между страницами переносим только идентификатор команды. Сначала даём
  // пользователю решить, нужно ли восстановить предыдущий расчёт.
  function resumeJump() {
    if (home) return;
    const pending = read(routeKey,true);
    if (!pending) return;
    remember(routeKey,'',true);
    const [app,id,expires] = pending.split('/');
    if (app!==current || !(Number(expires)>Date.now()) || id==='link' || !destination(id,current)) return;
    const go = () => requestAnimationFrame(()=>jump(id));
    if (!$('.modal-back')) return go();
    const observer = new MutationObserver(()=>{
      if (!$('.modal-back')) { observer.disconnect(); go(); }
    });
    observer.observe(document.body,{childList:true});
    setTimeout(()=>observer.disconnect(),120000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',resumeJump,{once:true});
  else resumeJump();

  function doAction(id, app) {
    delete state.action;
    if (id==='theme' || id==='style') {
      const style = id==='style';
      message(style ? 'Нажмите палитру «Стиль оформления» в верхней панели. В других стилях помощник скрыт.' :
        'Для смены светлой и тёмной темы нажмите на полузакрашенный круг в верхней панели.');
      return suggest(style?'Выбрать стиль':'Сменить тему',()=>{ hide(); $(style?'#style':'#theme').click(); });
    }
    if (id==='home') {
      message('На главной можно закреплять утилиты и открывать недавние расчёты.');
      return home ? chooseApp() : suggest('Все утилиты',()=>location.assign('../'));
    }
    if (['drawings','model','spec','pdf','build','stamp'].includes(id)) app=OP;
    if (!app) {
      state.action=id;
      const group = ['save','import','export'].includes(id) ? 'Сохранения' :
        ['report','download','title','format','archive'].includes(id) ? 'Отчёт и файлы' : '';
      const n = group==='Сохранения' ? 5 : 4;
      message((group ? path('Исходные данные',group)+'. В курсовом проекте и САПР это пункт '+n+', в экологии и у робота — пункт '+(n-1)+'.\n':'')+'В какой утилите показать?');
      return chooseApp();
    }
    if (id==='result') {
      if (app===current) return result();
      message('В «'+names[app]+'» выберите вариант. Результаты появятся в меню слева.');
      return suggest('Открыть расчёт',()=>location.assign(page(app)));
    }
    const dst=destination(id,app);
    if (!dst) return help();
    const here = app===current;
    state.lastGuide={id,app};
    message((here?'':names[app]+' · ')+dst.text);
    const action = id==='link' ? (here ? dst.label : 'Открыть «'+names[app]+'»') :
      id==='download' ? 'К скачиванию' : 'Показать · '+dst.label;
    suggest(action,()=>{
      hide();
      if (here) return jump(id);
      if (id!=='link') remember(routeKey,[app,id,Date.now()+120000].join('/'),true);
      location.assign(page(app));
    });
  }
  function guide(q, prediction) {
    const where = /где|куда|найти|найди|пункт|кнопк|как |покаж|откро|посмотр|перей|раздел|скачат|загруз|взять|хочу|подскаж|нужен|нужны|нет в меню/.test(q);
    const app = prediction.app || state.app || state.lastGuide?.app;
    const show = (id, which=app) => { doAction(id,which); return true; };
    if (state.lastGuide && /^(а |это )?(где( именно)?|в каком (пункте|разделе)|какой пункт|как туда попасть|как найти|куда нажать|а дальше)[?!. ]*$/.test(q))
      return show(state.lastGuide.id,state.lastGuide.app);
    if (state.lastGuide && prediction.app && /^(а |и )?(в |у |для )?[^0-9 ]+[?!. ]*$/.test(q) &&
        /^(report|download|title|format|method|archive|save|export|import|params|manual)$/.test(state.lastGuide.id) &&
        /^(а |и |в |у |для )/.test(q)) return show(state.lastGuide.id,prediction.app);
    if (/(?:все|всех).*(?:отчет|вариант)|сводк.*(?:excel|эксел|csv)/.test(q) && app===ECO) return show('batch');
    if (/основн.*надпис|штамп.*чертеж/.test(q)) return show('stamp');
    if (/титул|(?:^|[^а-я])ф\.?\s*и\.?\s*о(?![а-я])|фамил|преподавател|руководител|(?:впис|указ|меня|ввес).*групп/.test(q)) return show('title');
    if (/оформлен.*(?:записк|отчет|ворд)|(?:отчет|записк).*оформлен|шрифт|интервал.*строк/.test(q)) return show('format');
    if (/состав работ|все (?:шесть|6) (?:лр|работ)|(?:пропал|отсутств|почему нет|не вижу|включ).*лр/.test(q)) return show('labs',SAPR);
    if (/спецификац/.test(q)) return show('spec');
    if (/компас.?билд|kompas.?build|макрос|файл.*(?:компас|kompas)|\.exe/.test(q)) return show('build');
    if (/разрез|сечени|3[ -]?[dд].*модел/.test(q)) return show('model');
    if (/чертеж|альбом|эскиз|dxf/.test(q) || (/pdf|пдф/.test(q) && !/отчет|записк|методич/.test(q) && app===OP)) return show('drawings');
    if (/симулин|simulink|матлаб|матлэб|matlab|\.slx/.test(q)) {
      const id=/симулин|simulink|\.slx/.test(q)?'simulink':'matlab';
      if ([SAPR,ROBOT].includes(app)) return show(id);
      message('Для какой работы показать файлы MATLAB?');
      options([SAPR,ROBOT].map(a=>[names[a],()=>{clearOptions();show(id,a);}]));
      return true;
    }
    if (/импорт|загруз.*(?:json|сохранен)/.test(q)) return show('import');
    if (/экспорт.*(?:параметр|сохран|файл|json)|выгруз.*json|сохранить в файл(?!.*отчет)/.test(q)) return show('export');
    if (/архив|(?:^|[^a-z])zip|зип|(?:скачат|получ|выгруз).*(?:график|csv|png)/.test(q)) return show('archive');
    if (/отчет|записк|docx|ворд|word|(?:^| )пз(?:$|[^а-я])/.test(q) || prediction.intent==='report') {
      if (/пдф|pdf/.test(q)) message('Отчёт выгружается в DOCX. Откройте его в Word и сохраните как PDF.');
      return show(/скач|получ|выгруз|docx|ворд|word/.test(q)?'download':'report');
    }
    if (/методик|констант|точность|округлен/.test(q)) return show('method');
    if (/услови[ея]|текст задания/.test(q)) return show('condition');
    if (/выбор элемент|выбрать элемент/.test(q) && [OP,SAPR].includes(app)) return show('elements');
    if (/исходн.*данн|таблиц.*вариант|параметр.*вариант|(?:смен|измен|выбра|ввест|поменя|ввод).*вариант/.test(q) && !/\d/.test(q)) return show('params');
    if (/стил[ьяие]|палитр|скин(?:ы|а)?$/.test(q) && !/темн|светл/.test(q)) return show('style');
    if (prediction.intent==='save' || prediction.intent==='manual' || prediction.intent==='link') return show(prediction.intent);
    if (/вариант|по списку|задани[ея]\s*№?\s*\d|задач[аи]\s*\d/.test(q)) return false;
    if (where && /файл|скачат/.test(q) && !prediction.intent) return show('download');
    if (!where && !/контрольн.*вопрос|вопрос.*защит/.test(q)) return false;
    if (/контрольн.*вопрос|вопрос.*защит/.test(q)) return show('lr5',ROBOT);
    if (/подшипник|шпонк/.test(q)) return show('check',OP);
    if (/лр\s*№?\s*[1-6](?!\d)/.test(q) && !/вариант/.test(q)) return show('lr'+q.match(/лр\s*№?\s*([1-6])/)[1],SAPR);
    if (/этап\s*№?\s*[1-5](?!\d)/.test(q) && [ROBOT,ECO].includes(app)) {
      const num=q.match(/этап\s*№?\s*([1-5])/)[1];
      if (app===ROBOT || (current===ECO && num<=3)) return show((app===ROBOT?'lr':'s')+num);
    }
    if (!app) return false;
    // Ищем по названиям в меню и подзаголовкам открытой страницы.
    const words = (q.match(/[а-яa-z]{3,}/g)||[]).filter(w=>!/^(где|найти|найди|покажи|какой|куда|подскажи|раздел|открой|открыть|для|как|могу|мне|можно|там|это|есть|что|пункт|этот|посмотреть)$/.test(w));
    function score(title) {
      const parts=title.toLowerCase().replace(/ё/g,'е').match(/[а-яa-z]{3,}/g)||[];
      return words.reduce((n,w)=>n+(parts.includes(w) ? 3 :
        parts.some(p=>w.length>=4 && p.length>=4 && p.slice(0,Math.min(6,w.length-1))===w.slice(0,Math.min(6,w.length-1))) ? 1:0),0);
    }
    const choices=[];
    const links=app===current ? Array.from(document.querySelectorAll('#rail a[data-tab]:not([data-tab=data])'),a=>[a.dataset.tab,textOf(a.querySelector('.t'))]) : Object.entries(tabs[app]);
    for (const [id,label] of links) {
      const weight=score(label);
      if (weight) choices.push({weight:weight+0.5,label,run:()=>show(id)});
    }
    if (app===current) {
      for (const el of document.querySelectorAll('#main .sheet-body :is(h2,h3,summary,.fld label[for])')) {
        const label=textOf(el);
        if (!label || label.length>90) continue;
        const weight=score(label);
        if (!weight) continue;
        const parent=textOf(el.closest('.dsec')?.querySelector('h2'));
        const title=textOf($('#rail [aria-current=page] .t'));
        choices.push({weight,label,run:()=>{
          message(path(title,parent===label?null:parent,label)+'.');
          suggest('Показать',()=>{ hide(); if(el.isConnected) reveal(el); });
        }});
      }
    }
    choices.sort((a,b)=>b.weight-a.weight);
    if (!choices.length) return false;
    const best=choices.filter(x=>x.weight===choices[0].weight).slice(0,4);
    if (best.length===1) best[0].run();
    else {
      message('Какой пункт показать?');
      options(best.map(c=>[c.label,()=>{clearOptions();c.run();}]));
    }
    return true;
  }
  function help() {
    message('Подберу вариант, покажу результат и подскажу, куда нажать. Спросите «Где скачать отчёт?», «Куда вписать ФИО?» или «Где методичка?».');
    if (home) chooseApp();
    else options([['Где отчёт?', 'Где скачать отчёт?'],['Результат','Результат'],['Методичка','Методичка'],['Сохранения','Сохранения']]);
  }

  // Классификатор определяет тему, но числа читаем и проверяем отдельно.
  function answer(text) {
    const yes = suggested;
    clearOptions();
    message(text,true);
    const q = text.toLowerCase().replace(/ё/g,'е').trim();
    if (/^(сначала|начать заново|начни сначала|сброс|отмена|заново)[.!]?$/.test(q)) return newChat();
    if (/^(закрой|сам пойду|пока|нет,? спасибо)[.!]?$/.test(q)) return hide(true);
    if (feedback && feedback !== 'choose') return draft(text);
    if (feedback === 'choose') {
      feedback = /ошиб|не работа|баг/.test(q) ? 'Ошибка' : 'Идея';
      return draft(text);
    }
    if (yes && /^(да|открой|открыть|поехали|реши|давай|ок|хорошо)[.!]?$/.test(q)) return yes[1]();
    if (/без подколов|не груби|без мата|не оскорбляй|включи подколы|верни подколы/.test(q)) {
      banter = /включи|верни/.test(q);
      remember(banterKey,banter ? 'on' : 'off');
      message(banter ? 'Ладно, подколы вернулись.' : 'Хорошо, дальше без подколов.');
      if (yes) { suggested = yes; options([yes]); }
      return;
    }
    const reply = comeback(q);
    if (reply) {
      message(reply);
      log.lastElementChild.classList.add('sc-joke');
    }
    if (explain(q, yes)) return;
    const prediction = classify(q);
    const intent = /какой (у меня )?(сейчас )?вариант|мой вариант$/.test(q) ? 'result' : prediction.intent;
    if (intent === 'feedback') return startFeedback();
    if (guide(q, prediction)) return;
    if (reply && !prediction.app && !intent && !/\d/.test(q)) {
      suggested = yes;
      options([...(yes ? [yes] : [['Помощь','Помощь']]), ['Без подколов','Без подколов']]);
      return;
    }
    if (intent === 'help') return help();
    const decimal = q.match(/(?:^|[^\d])(\d+[.,]\d+)(?!\d)/)?.[1]?.replace(',','.');
    const reverse = /вариант\s*№?\s*\d+\s+задани/.test(q) ? null :
      q.match(/(?:^|\s)(\d+)(?:-?е)?\s+задани[ея]/);
    const op = reverse?.[1] || q.match(/(?:задани[еяию]|зад\.?)\s*№?\s*(\d+)/)?.[1];
    const lab = q.match(/(?:лр|лаб(?:а|ораторная)?\.?)\s*№?\s*(\d+)/)?.[1];
    const list = q.match(/(?:номер|№)?\s*(?:по списку|список)\s*№?\s*(\d+)|(\d+)\s*по списку/);
    let app = prediction.app;
    if (lab) app = SAPR;
    if (decimal && (Object.hasOwn(tasks,decimal) || app === ECO || state.app === ECO || /задач/.test(q))) app = ECO;
    if ((op && app !== ECO) || list) app = OP;
    const numbers = (reverse ? q.replace(reverse[0],' ') : q).replace(/3[- ]?[dд]/g,' ').replace(/\d+[.,]\d+/g,' ')
      .replace(/(?:задани[еяию]|зад\.?|лр|лаб(?:а|ораторная)?\.?)\s*№?\s*\d+/g,' ')
      .replace(/(?:номер|№)?\s*(?:по списку|список)\s*№?\s*\d+|\d+\s*по списку/g,' ')
      .match(/-?\d+/g) || [];
    if (intent === 'greet' && !app && !numbers.length) {
      message('Привет! Какой вариант хотите решить?');
      if (home) chooseApp();
      return;
    }
    if (app && app !== state.app) {
      const old = state;
      state = {app};
      if (!old.app && !numbers.length) {
        state.number = old.number;
        state.action = old.action;
        state.byVariant = old.byVariant;
      }
    }
    const subject = state.app;
    if (['theme','home','link','save','manual','drawings','model','report'].includes(intent) ||
        (intent === 'result' && !numbers.length && !op && !decimal)) return doAction(intent,subject);
    if (subject === OP && !op && numbers.length === 2 && ['1','3','6'].includes(numbers[0])) {
      state.task = Number(numbers.shift());
      delete state.needTask;
    }
    if (numbers.length > 1 || (decimal && subject !== ECO)) {
      message('Уточните один номер варианта. Для курсового проекта можно написать «задание 1, вариант 9».');
      return;
    }
    const n = numbers.length ? Number(numbers[0]) : undefined;
    if (state.needTask && !op && !list && n != null && !/вариант/.test(q)) {
      if (![1,3,6].includes(n)) {
        message('Есть задания 1, 3 и 6. Какое выберем?');
        return options([1,3,6].map(t => ['Задание '+t,'Задание '+t]));
      }
      delete state.needTask;
      state.task = n;
      return prepare();
    }
    if (state.needList && (list || n != null)) {
      state.list = list ? Number(list[1] || list[2]) : n;
      delete state.needList;
      return prepare();
    }
    if (subject === ECO) {
      if (decimal) state.task = decimal;
      else if (!state.task && current === ECO) {
        state.task = Object.keys(tasks).find(v => tasks[v] === Number($('#task-sel')?.value));
      }
    }
    if (subject === SAPR && lab) {
      if (Number(lab)<1 || Number(lab)>6) return message('Лабораторные работы по электроприводу идут с 1 по 6. Уточните номер.');
      state.lab = Number(lab);
    }
    if (op && subject === OP) {
      delete state.needTask;
      state.task = Number(op);
      state.byVariant = true;
    }
    if (list && !op) {
      state = {app:OP,number:Number(list[1] || list[2])};
    } else {
      if (list) state.list = Number(list[1] || list[2]);
      if (n != null) {
        state.number = n;
        if (!state.task) state.byVariant = /вариант/.test(q);
      }
    }
    if (subject === ROBOT && /пример/.test(q)) state.number = 0;
    if (app || n != null || decimal || list || intent === 'calculate' || op || lab ||
        (subject === ROBOT && /пример/.test(q))) return prepare();
    message('Пока я разбираюсь только в четырёх расчётных утилитах. Напишите номер варианта или выберите действие.');
    if (home) chooseApp();
    else options([['Результат','Результат'],['Отчёт','Отчёт'],['Помощь','Помощь']]);
  }
  input.oninput = resize;
  input.onkeydown = e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      if (!send.disabled) send.click();
    }
  };
  $('#st-chat form').onsubmit = e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    resize();
    answer(text);
    input.focus({preventScroll:true});
  };
})();
