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
      classify.distance ??= edits;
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
    resetDialogue();
    feedback = null;
    suggested = null;
    state = fresh();
    log.replaceChildren();
    input.value = '';
    input.placeholder = home ? 'Например, робот, вариант 17' : current === ECO ? 'Например, 2.4, вариант 9' :
      current === OP ? 'Например, задание 3, вариант 7' : 'Номер варианта или вопрос';
    resize();
    message(home ? 'Привет 👋 Что сдаёшь? Кидай предмет и номер варианта или просто задай вопрос.' :
      current === OP ? 'Привет! Какой вариант решаем? Можешь скинуть номер по списку или спросить, почему выбрали такой двигатель.' :
      current === ECO ? 'Привет! Какая у тебя задача и вариант? Могу ещё объяснить на твоих цифрах, что там с ПДК.' :
      current === SAPR ? 'Привет! Какой у тебя вариант? Могу подсказать, какие лабы сдавать и почему.' :
      'Привет! Какой вариант решаем? Если хочешь, разберём, как робот держит равновесие.');
    if (home) chooseApp();
    else options([['Мой результат', 'Покажи результат'],['Отчёт', 'Где отчёт?'],['К защите','Подготовь к защите'],['Что умеешь?', 'Помощь']]);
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
      message('Уточни задание для курсового проекта.');
      return options([1,3,6].map(n => ['Задание '+n,'Задание '+n]));
    }
    const byList = app === OP && !task;
    const min = app === ROBOT ? 0 : 1;
    const max = app === SAPR ? 222 : app === ROBOT ? 28 : app === ECO ? 22 : byList ? 26 : 10;
    if (number == null || !Number.isInteger(number) || number < min || number > max) {
      delete state.number;
      message((number == null ? '' : 'Такого номера нет. ') +
        (byList ? 'Введи номер по списку' : 'Введи номер варианта') +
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
        message('Для этого сочетания нет стандартного номера в списке. Какой у тебя номер по списку от 1 до 26?');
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
      message('Сейчас нет сводки. Проверь исходные данные в расчёте.');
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
    message('Что передать разработчикам? Помогу оформить идею или описать баг для GitHub.');
    options(['Сообщить об ошибке','Предложить идею'].map((label,i)=>[label,()=>{
      clearOptions();
      feedback = i ? 'Идея' : 'Ошибка';
      message(label,true);
      message(i ? 'Что стоит добавить или изменить?' : 'Что ты сделал и что пошло не так? Не указывай личные данные.');
      input.focus();
    }]));
  }
  function draft(text) {
    const repo = home ? 'bhy4a.github.io' : current;
    const title = feedback + ' · ' + (home ? 'Главная' : names[current]);
    feedback = null;
    message('Это черновик. На GitHub обращение будет публичным только после отправки с твоего аккаунта.');
    const url = new URL('https://github.com/BHY4A/' + repo + '/issues/new');
    url.searchParams.set('title',title);
    url.searchParams.set('body',text);
    options([['Скопировать',async () => {
      try { await navigator.clipboard.writeText(title + '\n' + text); message('Скопировано.'); }
      catch { message('Браузер запретил копирование. Выдели текст сообщения выше.'); }
    }],['Открыть на GitHub ↗',()=>window.open(url.href,'_blank','noopener,noreferrer'),'action']]);
  }
  $('#st-feedback').onclick = startFeedback;

  // Шутим в ответ на прямое обращение, не на ругань про ошибку или третьих лиц.
  const banterKey = 'suite-chat-banter';
  let banter = read(banterKey) !== 'off';
  const lastSaid = new Map();
  function pick(key, lines) {
    let i = Math.floor(Math.random()*lines.length);
    if (i===lastSaid.get(key)) i=(i+1)%lines.length;
    lastSaid.set(key,i);
    return lines[i];
  }
  function comeback(q) {
    if (!banter) return '';
    const words = q.replace(/[^а-яa-z0-9]+/g,' ').replace(/([а-я])\1{2,}/g,'$1').trim();
    // Не реагируем на цитирование, вопросы о словах и самокритику.
    const first = words.split(/ (?:а |но )?(?:где|куда|како[йея]|как|зачем|почему|покажи|объясни|подскажи|сколько|что такое|чему) /)[0];
    if (/[«»"“”]/.test(q) || /(?:^| )(?:я|он|она|они|меня|друг|скажи|напиши|повтори|ответь|значит|слово|фраза|если|обзывай|называй|сказал|сказала) /.test(first)) return '';
    if (/(?:^| )(?:иди|пошел|пошла|идите|катись|пошли) (?:ты |вы )?на ?хуй(?: |$)/.test(words)) return 'сам иди нахуй';
    if (/^(?:ты |бот |бро |да |ну |че |совсем |вообще |просто |же |какой |реально )+(?:хуйня|хуйло|ебанище|дерьмо|помойка|кусок говна|мразь|отстой|сраный бот|охуел|ахуел|ебанулся|ебнулся|сосешь|в глаза долбишься)(?: бля| блять| что ли| чтоли| нахуй)*$/.test(words))
      return pick('roast-short',['да ты сам охуел, ахах','бля, ещё одно такое сообщение и я сдаю тебя вместе с отчётом','сам ты хуйня. аргументация у нас пока на равных 🤝']);
    const bad = /(?:^| )(?:тупой|тупая|тупица|тупень|тупорылый|тупишь|дебил|дебилоид|дурак|дурень|дура|идиот|идиотка|болван|бездарь|придурок|тормоз|клоун|лох|чмо|урод|гондон|говно|дерьмо|мусор|козел|балбес|мудак|мудила|долбоеб|долбаеб|долбоеп|ебанат|еблан|ебаный|ебнутый|даун|сука|баран|осел|хуйло|пидор|пиздабол|пустозвон|балабол|глупый|ничтожество|тупняк|бесполезный|заткнись|завали ебало|сынок маминой подруги|душнила|душнишь|кринжовый|чушпан|да пошел ты|заебал|заебала|отъебись|соси|пошел в жопу)(?: |$)/;
    if (!bad.test(words) || /(?:^| )(?:не|неужели не) (?:тупой|дурак|идиот|дебил|баран|лох|долбоеб|мудак|клоун)(?: |$)/.test(words)) return '';
    const directed = /(?:^| )(?:бот|ботяра|чатбот|ботик|помощник|ты|тебя|тебе)(?: |$)/.test(words);
    if (!directed && !bad.test(' ' + words.split(' ')[0] + ' ') && !/^(?:завали ебало|пошел в жопу)$/.test(words)) return '';
    if (/ошиб|не работа|не открыв|завис|сломал|не груз|не кача|баг/.test(words)) return '';
    if (/(?:ебаный|тупой|сраный) (?:сайт|чертеж|отчет|ворд|компас|код)|(?:сайт|чертеж|отчет|ворд|компас|код) (?:говно|дерьмо|мусор|заебал)/.test(words)) return '';
    if (!directed && /^(?:сука|ебаный|заебал|заебала) .+/.test(words)) return '';
    if (/клоун|кринж|душни/.test(words)) return pick('roast-meme',[
      'бля, ты первый раз в интернете или у тебя всегда такая подача?',
      'ахах, ебать ты выдал. в беседу группы это тоже скинешь?',
      'бро, у тебя минус тыща ауры за этот вброс 💀'
    ]);
    if (/туп|дебил|дурак|идиот|глуп|тормоз/.test(words)) return pick('roast-slow',[
      'сам тупой, бля. у тебя дедлайн, а ты с ботом сраться пришёл 💀',
      'ну ебать, зато ты гений. сидишь, с кнопкой на сайте споришь',
      'ахаха, хорош. с интеллектом у нас на двоих чё-то херово',
      'бля, нас с тобой в одну команду по остаточному принципу взяли?'
    ]);
    if (/заткнись|завали|отъебись|заебал/.test(words)) return pick('roast-quiet',[
      'сам меня открыл, сам заебался. гениально, бля',
      'да закрой ты уже чат, ёпт. крестик справа сверху',
      'бро, ты сам мне пишешь. я-то тут как тебя заебать успел?'
    ]);
    return pick('roast',[
      'да сам ты еблан, ахах',
      'бля, мощно. ты это сам придумал или в чате группы подсказали?',
      'нихуя ты дерзкий для человека, которому от меня ещё отчёт нужен',
      'ахахах, чё ты такой злой? зачёт опять проебал?',
      'ебать, у нас тут финальный босс комментариев'
    ]);
  }

  function explain(q, previous) {
    function resume() {
      if (previous) { suggested = previous; options([previous]); }
    }
    if (/^(спасибо|благодарю|пасиб|спс)[.!]*$/.test(q)) {
      message('Пожалуйста! Если понадобится другой вариант, просто напишите номер.');
    } else if (/как (?:тебя )?(?:выключить|убрать)|отключить (?:звук|уведомления|помощника)|без звука/.test(q)) {
      message('Динамик вверху отключает звуки на всех страницах. Сними отметку «Показывать при входе», если хочешь открывать чат только вручную.');
    } else if (/(?:почему|объясни|как|откуда|определ).*(?:по списку|номер|задани|выбрал)|как (?:определить|узнать).*вариант/.test(q) && !/отчет|записк|услови|выбра|измен/.test(q) &&
        (state.app === OP || /списку|курсов|задани/.test(q))) {
      message('В курсовом проекте номера 1–10 относятся к заданию 1, 11–20 к заданию 3, 21–26 к заданию 6. Вариант равен последней цифре, ноль означает 10. Например, № 17 — задание 3, вариант 7.');
    } else if (/как.*(?:закрепить|закреплен|избранн)/.test(q)) {
      message('На главной нажми булавку справа вверху карточки. Она переместится в начало списка и появится в «Закреплённых».');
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
      return {tab:id, label, text:'В меню слева выбери '+path(prefix+label)+'.'};
    }
    switch (id) {
      case 'report': case 'download':
        return report('Скачать','Нажми «'+download+'».'+(app===SAPR ? ' Ниже есть кнопки отдельных ЛР.' : ''),
          id === 'download' ? '.set-rep .dl-grid' : '.set-rep');
      case 'title': return report(app===OP?'Титульный лист и задание':'Титульный лист',
        'Здесь заполняются ФИО, группа и данные преподавателя.', '.set-rep h3');
      case 'format': return report(app===OP?'Оформление записки':'Содержание и оформление',null,
        app===OP?'.set-rep h3:nth-of-type(3)':'.set-rep h3:nth-of-type(2)');
      case 'stamp': return report('Основная надпись записки, чертежей и спецификаций',null,'.set-rep h3:nth-of-type(2)');
      case 'specs': return report('Оформление записки','Поменяй переключатель «Включить спецификации». Это влияет только на записку. Файлы для КОМПАС останутся доступны.','.set-rep .opt:has([data-tkey=specs])');
      case 'archive': return report('Скачать','Нажми «'+(textOf(find('#zip-all')) || 'Архив… (.zip)')+'».'+
        (app===OP?' Внутри записка и файлы КОМПАС.':' Графики PNG лежат в Report/img, данные CSV — в Report/data.'),'#zip-all');
      case 'save': return save(null,'Выбери свободную строку и нажми «Сохранить». Здесь же можно вернуться к сохранённому расчёту.');
      case 'export': return save('Экспорт в файл','Параметры и сохранения выгрузятся в JSON.','#slots-exp');
      case 'import': return save('Импорт из файла','Выбери файл JSON с сохранениями.','.set-saves label[for="slots-imp-f"]');
      case 'method': return method(null,'Здесь можно изменить настройки расчёта.');
      case 'labs': return method('Состав работ','Если нужной ЛР нет в меню, выбери «Все шесть работ». Список зависит от двигателя.');
      case 'params': return data('.data-page .dsec:first-of-type','1. Параметры варианта',null,'Выбери номер в списке или раскрой таблицу вариантов.');
      case 'elements': return data('.data-page .dsec:nth-of-type(2)','2. Выбор элементов');
      case 'condition': return {tab:'data',label:'Условие',text:path('Исходные данные','Условие')+'. Кнопка находится рядом с номером варианта.',selector:'.st-cover'};
      case 'manual': return {label:'Методичка',text:'В верхней панели нажми на книгу. Если документ ещё не загружен, нажми «Выбрать PDF» или перетащи свой файл в окно просмотра.',button:'#mdoc-btn'};
      case 'link': return {label:'Скопировать ссылку',text:'Значок цепочки в верхней панели копирует ссылку на текущий расчёт без данных титульного листа.',button:'#share'};
      case 'drawings': case 'spec': case 'pdf':
        return {label:'Чертежи',button:'.rail [data-st-action=drawings]', text:path(tabs[OP].kompas,'5. Чертежи и спецификации')+'.\n'+
          (id==='spec'?'Спецификации идут после чертежей. ':'')+'У каждого листа есть PNG и PDF. Весь альбом можно скачать одной кнопкой в PDF.'};
      case 'model': return {label:'3D и разрезы',button:'.rail [data-st-action=model]',
        text:path(tabs[OP].kompas,'3. Проверка 3D-модели','3D-модель и разрезы')+'.\nВыбери модель и проекцию. Задай линию и направление разреза, затем масштаб и размещение на листе.'};
      case 'build': return {tab:'kompas',label:'Файлы КОМПАС',text:path(tabs[OP].kompas,'4. Файлы')+'. Выбери KOMPAS Build или «Скачать всё (.zip)».',selector:'#kz'};
      case 'batch': return {tab:'all',label:'Все варианты',selector:'#all-docx',text:path('Все варианты','Все отчёты (.zip)')+'. Для таблицы Excel нажми «Сводка (.csv для Excel)».'};
      case 'matlab': case 'simulink': {
        const open = find('#rail [aria-current=page]')?.dataset.tab;
        const tab = id==='matlab' && /^lr[1-6]$/.test(open) && !(app===ROBOT && open==='lr5') ? open : 'lr2';
        return {tab,selector:'#main section.files',label:'Файлы MATLAB',
          text:path(tabName(tab),'Файлы для MATLAB по шагам')+'.\n'+(app===SAPR?'Нажми «Скачать» у нужного шага.':'Нажми «Файлы шага (.zip)».')+
          (id==='simulink'?' Для построения модели запусти в MATLAB указанный скрипт .m.':'')};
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
    memory.topic=null;
    memory.quiz=null;
    delete state.action;
    if (id==='theme' || id==='style') {
      const style = id==='style';
      message(style ? 'Нажми палитру «Стиль оформления» в верхней панели. В других стилях помощник скрыт.' :
        'Для смены светлой и тёмной темы нажми на полузакрашенный круг в верхней панели.');
      return suggest(style?'Выбрать стиль':'Сменить тему',()=>{ hide(); $(style?'#style':'#theme').click(); });
    }
    if (id==='home') {
      message('На главной можно закреплять утилиты и открывать недавние расчёты.');
      return home ? chooseApp() : suggest('Все утилиты',()=>location.assign('../'));
    }
    if (['drawings','model','spec','specs','pdf','build','stamp'].includes(id)) app=OP;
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
      message('В «'+names[app]+'» выбери вариант. Результаты появятся в меню слева.');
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
    if (/спецификац/.test(q)) return show(/записк|отчет|пз|ворд|word|убра|добав|включ|отключ|удал/.test(q)?'specs':'spec');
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
      if (/пдф|pdf/.test(q)) message('Отчёт выгружается в DOCX. Открой его в Word и сохрани как PDF.');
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
  // Читаем текущие входные данные и результат только по запросу.
  // Не копируем расчёт в чат и не сохраняем его между сеансами.
  let readCalculation = () => null;
  if (!home) window.studioReadCalculation = getter => {
    readCalculation = getter;
    delete window.studioReadCalculation;
  };
  function fmt(n, digits=3) {
    if (!Number.isFinite(n)) return '—';
    const value = n && Math.abs(n)<10**-digits ? Number(n.toPrecision(3)) : Number(n.toFixed(digits));
    return String(value).replace('.',',');
  }
  const topics = {
    [OP]: [
  {
    id:'ratio', label:'Передаточное число', tab:'kin', match:/передаточн|во сколько раз.*(?:оборот|медленнее|быстрее)/,
    brief:'Передаточное число показывает, во сколько раз снижается частота вращения от входа к выходу. Чтобы найти общее число привода, перемножь числа всех его ступеней.',
    why:'Для подбора раздели номинальные обороты двигателя на заданные обороты рабочего органа. Затем подбирают целое число зубьев. Поэтому у готовой схемы отношение может чуть отличаться от расчётного. В заданиях 3 и 6 учти и цепную передачу за редуктором.',
    simple:'При u = 5 двигатель делает пять оборотов, пока выход делает один. Две ступени с u = 5 и u = 4 вместе дают 20.',
    value:(P,R)=>{
      if (!R.motor?.n || !P.nout || !R.nOut) return null;
      const parts = [R.gC,R.gB,R.g,R.gT,R.chn].filter(Boolean).map(g=>fmt(g.uf));
      return 'По заданию нужно u = '+fmt(R.motor.n / P.nout)+'. По выбранным ступеням получается '+parts.join(' × ')+' ≈ '+fmt(R.motor.n / R.nOut)+'.'+(R.chn?' Последний множитель даёт цепь.':'');
    }
  },
  {
    id:'torque', label:'Крутящий момент', tab:'kin', match:/крутящ|вращающ.{0,4} момент|момент.{0,16}(?:вал|выход|вход|кручен|звездоч|рабоч)|(?:^| )момент[ауы]?[?!. ]*$/,
    brief:'Крутящий момент показывает, с каким усилием привод поворачивает вал. Для мощности в кВт и частоты в об/мин используй T = 9550 × P / n. Результат будет в Н·м.',
    why:'Мощность равна моменту, умноженному на угловую скорость. Коэффициент 9550 получается при переводе кВт в Вт и оборотов в минуту в радианы в секунду. Подставляй мощность и обороты одного и того же вала.',
    simple:'При той же мощности вдвое меньше оборотов дают вдвое больший момент. Как на велосипеде, когда ты переключаешься на низкую передачу.',
    value:(P,R)=>{
      if (!P.Pout || !P.nout || !R.nOut) return null;
      const t=R.K?.T1B ?? R.K?.TI;
      return 'На рабочем органе по заданию 9550 × '+fmt(P.Pout)+' / '+fmt(P.nout)+' = '+fmt(9550*P.Pout/P.nout,2)+' Н·м. При фактических '+fmt(R.nOut)+' об/мин это '+fmt(9550*P.Pout/R.nOut,2)+' Н·м.'+(t?' На входе редуктора '+fmt(t,2)+' Н·м.':'');
    }
  },
  {
    id:'efficiency', label:'КПД привода', tab:'kin', match:/кпд|коэффициент полезного действия|потер[ия].*мощност/,
    brief:'КПД показывает, какая доля мощности доходит от двигателя до рабочего органа. У механического привода и самого электродвигателя разные КПД.',
    why:'Каждая ступень получает только то, что передала предыдущая. Поэтому коэффициенты полезного действия перемножают. Чтобы найти нужную мощность на валу двигателя, раздели полезную мощность на общий КПД привода.',
    simple:'Если из 10 кВт на входе до выхода дошло 9 кВт, КПД равен 90 %. Остальное ушло на потери.',
    value:(P,R)=>R.eta?'КПД механической части '+fmt(100*R.eta,2)+' %.'+(R.motor?.eta?' У двигателя по каталогу '+fmt(R.motor.eta,1)+' %.':'')+(R.etaW?' У червячной пары '+fmt(R.etaW*100,2)+' %.':''):null
  },
  {
    id:'speed', label:'Обороты привода', tab:'kin', match:/частот.{0,4} вращени|оборот(?:ов|ами|ы|ах|а)?(?:[^а-я]|$)|(?:скорост|частот).{0,14}(?:выход|вал|двигател|барабан|звездочк)|об\s*\/\s*мин/,
    brief:'Сравни заданную частоту вращения рабочего органа с той, что получилась после выбора передач. Синхронная частота двигателя и обороты его вала при номинальной нагрузке тоже различаются.',
    why:'В расчёт берут номинальную частоту вращения ротора и делят на произведение фактических передаточных чисел. Из-за целого числа зубьев точно попасть в заданные обороты удаётся не всегда. Утилита отмечает отклонение больше 5 %.',
    simple:'Посмотри, сколько оборотов мотор передаёт на вход, и раздели на общее передаточное число. Получишь обороты на выходе.',
    value:(P,R)=>P.nout && R.nOut && R.motor?.n?'Мотор даёт '+fmt(R.motor.n)+' об/мин. На выходе нужно '+fmt(P.nout)+', получается '+fmt(R.nOut)+' об/мин. Отклонение '+fmt(100*Math.abs(R.nOut-P.nout)/P.nout,2)+' %.':null
  },
  {
    id:'power', label:'Мощность двигателя', tab:'kin', match:/мощност|сколько (?:киловатт|квт)/,
    brief:'Различай полезную мощность на выходе, требуемую мощность на валу двигателя и номинальную мощность выбранного двигателя.',
    why:'Сначала раздели мощность рабочего органа на КПД привода. Потом подбери двигатель по каталогу с номиналом не ниже требуемого. В червячном приводе КПД дополнительно уточняется после расчёта пары.',
    simple:'Мотору надо покрыть и полезную работу, и потери. А в каталоге мощность идёт ступенями, поэтому номинал часто чуть выше расчётного.',
    value:(P,R)=>P.Pout && R.Preq && R.motor?.P?'Рабочему органу нужно '+fmt(P.Pout)+' кВт. С учётом потерь требуется '+fmt(R.Preq)+' кВт, у '+R.motor.type+' номинал '+fmt(R.motor.P)+' кВт.'+(R.motor.P<R.Preq?' Проверь выбор двигателя, мощности не хватает.':''):null
  },
  {
    id:'motor', label:'Электродвигатель', tab:'kin', match:/двигател|движок|движка|мотор(?:а|ом|у)?(?![а-я])|(?:^| )аир/,
    brief:'Электродвигатель вращает входной вал редуктора через муфту. Для подбора нужны мощность рабочего органа, потери в передачах и требуемые обороты.',
    why:'При автоподборе утилита ищет двигатель подходящей синхронной частоты с ближайшей достаточной мощностью. По его номинальным оборотам определяют передаточное число. При ручном выборе проверь запас мощности отдельно.',
    simple:'Проверь две вещи. Потянет ли мотор нагрузку и получится ли от его оборотов перейти к тем, что нужны на выходе.',
    value:(P,R)=>R.motor?.type && R.Preq?'В твоём расчёте '+R.motor.type+' на '+fmt(R.motor.P)+' кВт и '+fmt(R.motor.n)+' об/мин. Требуется '+fmt(R.Preq)+' кВт. Диаметр конца вала двигателя '+fmt(R.motor.d1)+' мм.':null
  },
  {
    id:'life', label:'Наработка редуктора', tab:'kin', match:/наработк|срок служб|сколько час.*(?:работ|ресурс)|коэффициент.{0,15}использовани.{0,12}(?:год|суток)/,
    brief:'Срок службы задаётся в годах, а для расчёта нагружения нужна наработка в часах. Её получают с учётом того, сколько дней в году и часов в сутки работает привод.',
    why:'Формула наработки t = L × 365 × Kг × 24 × Kс. Первый коэффициент задаёт долю рабочих дней в году, второй — долю времени работы в течение суток.',
    simple:'Сначала посчитай часы за весь срок службы. Потом оставь только те дни и часы, когда привод действительно включён.',
    value:(P,R)=>Number.isFinite(R.tS)?'За весь срок получается '+fmt(P.L)+' × 365 × '+fmt(P.Kg)+' × 24 × '+fmt(P.Kc)+' = '+fmt(R.tS,2)+' ч.':null
  },
  {
    id:'coupling', label:'Муфта', tab:'other', match:/муфт|мувп|втулочно.пальцев/,
    brief:'Муфта соединяет вал двигателя с входным валом редуктора и передаёт момент. Упругие втулки помогают смягчить толчки.',
    why:'Для подбора умножь момент на входном валу на коэффициент режима работы. Проверь, что муфта выдерживает этот момент и обороты, а отверстия полумуфт подходят к обоим концам валов.',
    simple:'Нужен соединитель, который сядет на оба вала и выдержит нагрузку при пуске. Поэтому одного диаметра здесь мало.',
    value:(P,R)=>R.cp?.code && R.cp.c?.T?R.cp.code+'. Расчётный момент '+fmt(R.cp.Tc,2)+' Н·м, номинальный '+fmt(R.cp.c.T)+' Н·м.':null
  },
  {
    id:'bearing', label:'Подшипники редуктора', tab:'check', match:/подшипник|грузоподъемност.{0,10}опор/,
    brief:'Подшипники поддерживают вал и воспринимают нагрузки от передач. В расчёте сначала находят реакции опор, затем проверяют, хватит ли подшипнику ресурса.',
    why:'Радиальная сила действует поперёк вала, осевая — вдоль него. Из сил на опоре получают эквивалентную нагрузку. По ней, оборотам и требуемому ресурсу определяют нужную динамическую грузоподъёмность.',
    simple:'Сначала выясни, как сильно вал давит на каждую опору. Потом проверь, сколько часов выбранный подшипник проработает при такой нагрузке.',
    value:(P,R)=>{
      const rows=[1,2,3].filter(i=>R['b'+i]?.id && R['BR'+i]?.L10h).map(i=>'Вал '+i+' — '+(R['BR'+i].b || R['b'+i]).id+', L₁₀ₕ ≈ '+fmt(R['BR'+i].L10h,0)+' ч');
      return rows.length?rows.join('.\n')+'.':null;
    }
  },
  {
    id:'key', label:'Шпонки', tab:'check', match:/шпонк|шпоночн/,
    brief:'Шпонка не даёт ступице проворачиваться на валу. Её ширину и высоту выбирают по диаметру вала, длину ограничивает ступица.',
    why:'Чем больше момент, тем сильнее боковая грань шпонки давит на паз. В проверке на смятие участвует рабочая длина. У шпонки со скруглёнными концами она меньше полной длины.',
    simple:'Шпонка входит в два паза и заставляет вал и ступицу вращаться вместе. Если площадь контакта мала, края паза может смять.',
    value:(P,R)=>R.keys?.length?'Размеры шпонок в мм, ширина × высота × длина.\n'+R.keys.map(k=>k.title+' — '+(k.two?'2 шт. по ':'')+k.b+' × '+k.h+' × '+k.l).join('.\n')+'.':null
  },
  {
    id:'shaft', label:'Диаметры валов', tab:'shaft', match:/диаметр.{0,15}вал|(?:^| )вал(?:ы|а|ов|ах|у|ом)?(?:[^а-я]|$)|(?:тихоходн|быстроходн|промежуточн).{0,6}вал/,
    brief:'У ступенчатого вала несколько диаметров. Размеры под муфту, подшипник и колесо могут быть разными даже на одном валу.',
    why:'Сначала оценивают минимальный диаметр по крутящему моменту и допускаемому напряжению кручения. Затем уточняют ступени под стандартные детали и проверяют опасные сечения с учётом изгиба.',
    simple:'Чтобы найти нужный диаметр на чертеже, сначала посмотри, какая деталь сидит на этом участке вала.',
    value:(P,R)=>{
      const d=R.dims;
      const a=d?.dB1 ?? d?.dv1, b=d?.dB3 ?? d?.dv2 ?? d?.dv3;
      return a && b?'У редуктора конец входного вала под полумуфту '+fmt(a)+' мм, конец выходного вала '+fmt(b)+' мм. Диаметры под подшипники по порядку валов — '+[R.b1,R.b2,R.b3].filter(Boolean).map(b=>b.d).join(', ')+' мм.':null;
    }
  },
  {
    id:'housing', label:'Корпус редуктора', tab:'shaft', match:/корпус|толщин.{0,12}(?:стенок|стенки|крышки)/,
    brief:'Корпус удерживает опоры валов в нужном положении. От размеров колёс и подшипников зависят и габариты коробки, и зазоры внутри неё.',
    why:'При компоновке отложи межосевые расстояния и наружные размеры колёс, затем оставь зазор до стенок. Прибавь толщины стенок и место под крышки, фланцы и крепёж. Так получаются наружные размеры.',
    simple:'Мысленно поставь в коробку колёса на валах. У них должно остаться место для вращения, а у подшипников — жёсткая опора.',
    value:(P,R)=>R.H?.del && R.H.del1?'Стенка основания '+fmt(R.H.del)+' мм, стенка крышки '+fmt(R.H.del1)+' мм. Зазор до боковой стенки '+fmt(R.H.gap)+' мм.':null
  },
  {
    id:'chain', label:'Цепь и звёздочки', tab:'gear', match:/звездочк|цепн.{0,6}передач|(?:^| )(?:цепь|цепи|цепью)(?![а-я])/,
    brief:'Звёздочка передаёт усилие через звенья цепи. В заданиях 3 и 6 открытая цепная передача идёт после редуктора. В задании 1 на выходе стоит ведущая звёздочка самого конвейера.',
    why:'Для пары звёздочек отношение числа зубьев ведомой к числу зубьев ведущей даёт передаточное число. Шаг цепи влияет на диаметр звёздочек, а длину цепи задают целым числом звеньев.',
    simple:'Если на ведомой звёздочке вдвое больше зубьев, она делает один оборот за два оборота ведущей.',
    value:(P,R)=>R.chn?.code?'Цепь '+R.chn.code+', шаг '+fmt(R.chn.t)+' мм. Число звеньев — '+R.chn.Lp+'. Число зубьев ведущей звёздочки — '+R.chn.z1+', ведомой — '+R.chn.z2+'. Передаточное число '+fmt(R.chn.uf)+'.':R.sprocket?.z?'У тебя ведущая звёздочка конвейера. Число зубьев — '+R.sprocket.z+', шаг '+fmt(R.sprocket.step)+' мм. Отдельной цепной ступени в этом приводе нет.':null
  },
  {
    id:'contact', label:'Контактные напряжения', tab:'gear', match:/контактн.{0,6}(?:напряж|прочност|вынослив)|(?:напряжени|прочност).{0,10}контакт|σ[нh]/,
    brief:'Контактное напряжение σH возникает там, где соприкасаются зубья. Его сравнивают с допускаемым [σH] для этой пары.',
    why:'Два зуба передают усилие через небольшую площадку. При многократном нагружении поверхность может выкрашиваться. Проверку ведут отдельно для каждой ступени, так как нагрузка и материалы у них могут различаться.',
    simple:'Смотри на два числа рядом. Первое показывает нагрузку на поверхность зуба, второе — сколько допускает расчёт.',
    value:(P,R)=>{
      if (R.st && R.ck) return 'У червячной пары '+fmt(R.st.sigH,2)+' МПа при допускаемом '+fmt(R.ck.sH,2)+' МПа.';
      const a=R.cC || R.cB, q=R.gC?'q':'a';
      if (!a || !R.cT || !R[q+4]) return null;
      const pair=(c,i)=>fmt(c.sH,2)+' / '+fmt(Math.min(R[q+i].sH,R[q+(i+1)].sH),2)+' МПа';
      return 'Расчётное и допускаемое напряжения. Быстроходная ступень — '+pair(a,1)+', тихоходная — '+pair(R.cT,3)+'.';
    }
  },
  {
    id:'module', label:'Модуль и число зубьев', tab:'gear', match:/модул.{0,10}(?:зуб|передач|шестер|колес|зацеплен)|(?:^| )модул[ьяю][?.! ]*$|зубьев|зубов|сколько зуб|межосев|(?:^| )шестерн/,
    brief:'Модуль задаёт размер зуба. У прямозубого цилиндрического колеса делительный диаметр d = m × z, где z — число зубьев.',
    why:'Для цилиндрической пары без смещения межосевое расстояние равно половине суммы делительных диаметров. Модуль выбирают из стандартного ряда, числа зубьев округляют до целых и заново проверяют геометрию.',
    simple:'У колеса с 20 зубьями и модулем 2 мм делительный диаметр 40 мм. По вершинам зубьев диаметр будет больше.',
    value:(P,R)=>{
      if (R.g) return 'Число заходов червяка — '+R.g.z1+', число зубьев колеса — '+R.g.z2+'. Модуль '+fmt(R.g.m)+' мм, межосевое расстояние '+fmt(R.g.aw)+' мм.';
      const describe=g=>'числа зубьев '+g.z1+' и '+g.z2+', '+(g.mte?'внешний окружной модуль '+fmt(g.mte)+' мм':'m = '+fmt(g.m)+' мм, межосевое расстояние '+fmt(g.aw)+' мм');
      return (R.gC||R.gB) && R.gT?'Быстроходная пара — '+describe(R.gC||R.gB)+'.\nТихоходная — '+describe(R.gT)+'.':null;
    }
  },
  {
    id:'oil', label:'Смазка редуктора', tab:'other', match:/смазк|смазыв|масл(?:о|а|у|ом|е)(?![а-я])/,
    brief:'Масло образует плёнку между зубьями и отводит часть тепла. У подшипников может быть своя схема смазки.',
    why:'Для выбора вязкости важны скорость и нагрузка в зацеплении. В червячной паре велико скольжение, поэтому для задания 3 отдельно оценивают, насколько нагреется масло.',
    simple:'Колесо захватывает масло из картера и переносит его в зацепление. Так зубья меньше трутся и изнашиваются.',
    value:(P,R)=>R.oil?'Для зацепления выбрано масло '+R.oil+'.'+(R.V?' Расчётный объём около '+fmt(R.V,2)+' л.':'')+(R.th?.t?' По тепловому расчёту получается '+fmt(R.th.t,1)+' °C.':''):null
  },
  {
    id:'layout', label:'Кинематическая схема', tab:'kin', match:/кинематическ.{0,6}схем|схем.{0,4}привод|(?:тип|какой|устройств|устроен).{0,10}редуктор|ступен.{0,8}редуктор|(?:^| )редуктор[ауы]?[?.! ]*$|какие передач/,
    brief:'Кинематическую схему читай от двигателя к рабочему органу. У каждой ступени найди ведущее и ведомое звенья. Детали на общем валу вращаются с одинаковой частотой.',
    why:'В задании 1 коническая ступень меняет направление оси вращения, а цилиндрическая передаёт вращение на вертикальный вал. В задании 3 стоит червячная пара. В задании 6 обе ступени редуктора цилиндрические.',
    simple:'Проследи путь от мотора до детали, которая делает полезную работу. Каждый раз, когда одно колесо крутит другое, ты проходишь ещё одну ступень.',
    value:(P,R)=>({
      1:'Двигатель → муфта → коническая пара → цилиндрическая пара → вертикальный тихоходный вал → звёздочка подвесного конвейера.',
      3:'Двигатель → муфта → червячный редуктор → цепная передача → зажим сварочного кантователя.',
      6:'Двигатель → муфта → две цилиндрические ступени редуктора → цепная передача → барабан ленточного конвейера.'
    })[P.task] || null
  },
  {
    id:'material', label:'Материалы передач', tab:'mat', match:/материал.{0,12}(?:зуб|шестер|колес|вен[це]|червя|передач)|(?:зуб|колес|червя|шестер).{0,12}материал|термообработк|допускаем.{0,7}напряж/,
    brief:'От материала, твёрдости и числа циклов зависят допускаемые напряжения. Для поверхности зуба проверяют контактную прочность, для основания зуба — изгиб.',
    why:'Малая шестерня делает больше оборотов за тот же срок, поэтому каждый её зуб нагружается чаще. Ей обычно дают более высокую твёрдость. Для червячной пары при выборе материала венца важна ещё и скорость скольжения.',
    simple:'Одинаковая сила действует на зубья разное число раз. Поэтому для двух колёс одной пары могут выбрать разную обработку.',
    value:(P,R)=>{
      const mat=R.summary?.find(row=>row[0]==='Материал венца')?.[1];
      if (mat) return 'Материал венца червячного колеса — '+mat+'.';
      const rows=R.sections?.find(s=>s.id==='s13')?.items.filter(it=>it.k==='p' && /^<b>(Шестерня|Колесо)/.test(it.t)).map(it=>it.t.split('</b>')[1]?.trim().split('. ')[0]);
      return rows?.length===4?'Быстроходная ступень. Шестерня — '+rows[0]+', колесо — '+rows[1]+'.\nТихоходная. Шестерня — '+rows[2]+', колесо — '+rows[3]+'.':null;
    }
  }
],
    [SAPR]: [
  {
    id:'labset', label:'Состав лабораторных работ', tab:'lr1',
    match:/состав (?:лабораторных )?работ|какие (?:мне |у меня )?(?:лр|лаб[а-я]*|работы)|сколько (?:лр|лаб[а-я]*|работ)|(?:от чего|почему).*(?:лр|лаборатор)|случай [аб](?![а-я])/,
    brief:'Состав работ зависит от двух постоянных времени двигателя. Сравни Tм с 4Tэ после того, как учтены дроссели.',
    why:'При Tм ≥ 4Tэ у двигателя вещественные корни, выполняют ЛР 1, 2, 3, 5 и 6. При Tм < 4Tэ корни комплексные, поэтому переходят к программному регулятору и выполняют ЛР 1, 2, 4 и 6.',
    simple:'Первая, вторая и шестая нужны всегда. К ним добавляются либо третья и пятая, либо четвёртая. Какой набор брать, видно в конце расчёта двигателя.',
    value:(P,R)=>'У тебя Tм = '+fmt(R.lr1.Tm,6)+' с '+(R.lr1.caseA?'≥':'<')+' 4Tэ = '+fmt(4*R.lr1.Te,6)+' с. По двигателю нужны ЛР '+R.labsCase.map(id=>id.slice(2)).join(', ')+'.'+(P.allLabs?' Сейчас включён показ всех шести.':'')
  },
  {
    id:'power', label:'Требуемая мощность', tab:'lr1',
    match:/мощност|(?:^| )[pр]_?(?:тр|tr)(?![a-zа-я])/,
    brief:'Требуемая мощность учитывает и разгон нагрузки, и момент сопротивления. По ней отбирают первые подходящие двигатели из таблицы.',
    why:'В ЛР 1 используется Pтр = 2·(Jн·εmax + Mc/η)·Ωmax. Скорость и ускорение сначала переведи из градусов в радианы по выбранной методике. Получишь ватты, для перевода в кВт раздели на тысячу.',
    simple:'Чем тяжелее разогнать механизм и чем сильнее нагрузка мешает движению, тем больше мощности нужно мотору.',
    value:(P,R)=>'По расчёту требуется '+fmt(R.lr1.Ptr,3)+' Вт. Номинальная мощность выбранного двигателя — '+fmt(R.lr1.mo.P)+' кВт.'
  },
  {
    id:'ratio', label:'Передаточное число', tab:'lr1',
    match:/передаточн[а-я]+ (?:числ|отношен)|редукци[ия]|отношение скорост/,
    brief:'Передаточное число i связывает скорость двигателя со скоростью нагрузки. Сначала рассчитывают оптимальное i₀, затем проверяют, хватит ли оборотов двигателя.',
    why:'Сравни Ωном с i₀·Ωmax. Если номинальная скорость недостаточна или равна требуемой, берут i₁ = Ωном/Ωmax. На результат влияет настройка округления передаточного числа.',
    simple:'Слишком большое передаточное число замедлит выходной вал сильнее, чем нужно. Поэтому после расчёта проверяют скорость.',
    value:(P,R)=>'Получилось i₀ = '+fmt(R.lr1.me.i0,5)+'. '+(R.lr1.me.speedOk?'Проверка скорости прошла.':'Потребовался пересчёт по скорости.')+' Принято i = '+fmt(R.lr1.i,5)+'.'
  },
  {
    id:'times', label:'Постоянные времени двигателя', tab:'lr1',
    match:/постоянн[а-я]+ времени (?:двигател|мотора)|электромеханическ[а-я]+ постоянн|электромагнитн[а-я]+ постоянн|(?:^|[^a-zа-я])[tт]_?[мэ](?![a-zа-я])/,
    brief:'Tм описывает механическую инерцию привода, а Tэ — скорость изменения тока в якорной цепи. Их соотношение определяет тип динамики двигателя.',
    why:'Tм = (Jдв + Jн/i²)·R/c², где c — коэффициент противо-ЭДС. Для Tэ раздели суммарную индуктивность на сопротивление. После выбора дросселей в расчёт входит и их индуктивность.',
    simple:'Току нужно время, чтобы измениться. Валу с нагрузкой тоже нужно время, чтобы разогнаться. Эти два процесса и характеризуют Tэ и Tм.',
    value:(P,R)=>'Для твоего двигателя Tм = '+fmt(R.lr1.Tm,6)+' с, Tэ = '+fmt(R.lr1.Te,6)+' с. Получается '+(R.lr1.caseA?'апериодическое':'колебательное')+' звено.'
  },
  {
    id:'emf', label:'Противо-ЭДС', tab:'lr1',
    match:/противо[- ]?эдс|коэффициент (?:двигателя|[cс](?![a-zа-я]))|постоянная двигателя/,
    brief:'При вращении якоря возникает напряжение, направленное против питающего. Коэффициент c связывает эту противо-ЭДС с угловой скоростью.',
    why:'Из номинального напряжения вычти падение напряжения Iном·R. Оставшуюся часть раздели на Ωном в рад/с. Так получишь c = (Uном − Iном·R)/Ωном.',
    simple:'Чем быстрее вращается мотор, тем больше встречное напряжение. Коэффициент c показывает, насколько оно растёт при увеличении скорости.',
    value:(P,R)=>'У тебя Uном = '+fmt(R.lr1.mo.U)+' В, Iном = '+fmt(R.lr1.Inom,5)+' А и R = '+fmt(R.lr1.Rr,5)+' Ом. В расчёте принято c = '+fmt(R.lr1.c,6)+' В·с/рад.'
  },
  {
    id:'thyristor', label:'Тиристорный преобразователь', tab:'lr1',
    match:/тиристор|(?:^|[^а-я])(?:[кт]_?)?тп(?![а-я])|преобразовател[а-я]* (?:тока|напряжения)/,
    brief:'Тиристорный преобразователь регулирует напряжение на якоре. В модели его описывают коэффициентом передачи Kтп и постоянной времени Tтп.',
    why:'Kтп находят делением номинального напряжения двигателя на диапазон управляющего сигнала. Tтп — сумма двух задержек, 1/(2πf) и 1/(2πfm). Сам тиристор проверяют по току и обратному напряжению.',
    simple:'Регулятор выдаёт небольшой управляющий сигнал. Преобразователь по нему меняет питание мотора, причём с небольшой задержкой.',
    value:(P,R)=>'В расчёте стоит '+R.lr1.thy.name+'. Kтп = '+fmt(R.lr1.Ktp,5)+', Tтп = '+fmt(R.lr1.Ttp*1000,5)+' мс.'
  },
  {
    id:'tach', label:'Обратная связь по скорости', tab:'lr1',
    match:/тахогенератор|датчик[а-я]* скорост|обратн[а-я]+ связ[а-я]* по скорост|(?:^| )[kк]_?ос(?![а-я])/,
    brief:'Тахогенератор даёт напряжение, зависящее от скорости вращения. Сигнал проходит через делитель и фильтр и возвращается на вход контура скорости.',
    why:'Для коэффициента всей обратной связи раздели нужное напряжение Uос на номинальную угловую скорость двигателя. Фильтр сглаживает пульсации и вносит задержку Tф.',
    simple:'По сигналу тахогенератора регулятор узнаёт, насколько быстро на самом деле вращается мотор.',
    value:(P,R)=>'У тебя тахогенератор '+R.lr1.tg.name+'. Kос = '+fmt(R.lr1.Kos,6)+' В·с/рад, Tф = '+fmt(R.lr1.Tf*1000,5)+' мс.'
  },
  {
    id:'motor', label:'Выбор двигателя', tab:'lr1',
    match:/двигател|(?:^| )мотор(?:а|у|ом|е)?(?![а-я])|марка (?:дпт|мотора)/,
    brief:'Автоподбор перебирает двигатели по возрастанию мощности. У подходящего двигателя должно хватить мощности, а оба ограничения по моменту должны выполняться.',
    why:'После подбора передаточного числа сравни момент при разгоне с удвоенным номинальным моментом. Затем проверь, что приведённый момент сопротивления не превышает номинальный. Эти проверки есть в таблице ЛР 1.',
    simple:'Мотор должен и разогнать нагрузку, и потом тянуть её без перегрузки. Поэтому одного сравнения киловатт мало.',
    value:(P,R)=>{
      const {mo,me,Ptr}=R.lr1;
      return (P.motor==='auto'?'Автоподбор':'Ручной выбор')+' — '+mo.type+', '+fmt(mo.P)+' кВт, '+fmt(mo.n)+' об/мин. '+(me.ok && mo.P*1000>=Ptr?'По мощности и моментам проходит.':'Не все проверки пройдены, посмотри таблицу в пункте 1.2.');
    }
  },
  {
    id:'error', label:'Установившаяся ошибка', tab:'lr2',
    match:/установивш[а-я]+ (?:ошиб|скорост)|статическ[а-я]+ ошиб|ошибк[а-я]* (?:в контуре|по скорост|регулировани)|некорректированн|нескорректированн|рассогласовани/,
    brief:'Установившаяся ошибка — это разница между заданием и сигналом обратной связи после затухания переходного процесса. В ЛР 2 её считают в вольтах.',
    why:'В исходном контуре скорость регулируется с конечным усилением. Одна составляющая ошибки связана с заданием, другая возникает из-за момента сопротивления. В пункте 2.2 их складывают.',
    simple:'На графике скорость уже перестала меняться, но может остаться чуть ниже заданной. Эта разница и даёт остаточную ошибку.',
    value:(P,R)=>'От задания получаем '+fmt(R.lr2.du_u,5)+' В, от нагрузки — '+fmt(R.lr2.du_M,5)+' В. Суммарная ошибка равна '+fmt(R.lr2.du_u+R.lr2.du_M,5)+' В.'
  },
  {
    id:'margins', label:'Запасы устойчивости', tab:'lr3', tabFor:(_,R)=>R.lr1.caseA?'lr3':'lr4',
    match:/устойчив|запас[а-я]* (?:по )?(?:фаз|амплитуд|модул)|ла[фч]ч?х|лфчх|диаграмм[а-я]* боде|частот[а-я]* среза/,
    brief:'Запас по фазе показывает, сколько дополнительного фазового запаздывания выдержит контур до границы устойчивости. Запас по амплитуде описывает допустимое изменение усиления.',
    why:'На графике разомкнутого контура найди пересечение уровня 0 дБ. Там измерь расстояние по фазе до −180°. На частоте с фазой −180° измерь запас по амплитуде до 0 дБ.',
    simple:'Это две меры того, насколько близко контур подошёл к режиму незатухающих колебаний. Одну выражают в градусах, вторую — в децибелах.',
    value:(P,R)=>{
      const m=R.lr1.caseA?R.lr3.mg3:R.lr4.mg4;
      return Number.isFinite(m.Pm)&&Number.isFinite(m.Gm)?'Для контура скорости в ЛР '+(R.lr1.caseA?'3':'4')+' запас по фазе '+fmt(m.Pm)+'°, по амплитуде '+fmt(m.Gm)+' дБ.':null;
    }
  },
  {
    id:'speed', label:'Регулятор скорости', tab:'lr3', tabFor:(_,R)=>R.lr1.caseA?'lr3':'lr4',
    match:/регулятор[а-я]* скорост|оптимум[а-я]* по модул|(?:^| )[кk]_?рс(?![а-я])|оптимизаци[а-я] контур/,
    brief:'Контур скорости настраивают на оптимум по модулю. Регулятор компенсирует основную динамику двигателя, а малые задержки ограничивают быстродействие.',
    why:'В расчёт входит сумма TΣ = Tтп + Tф + Tрс3. Здесь учитываются преобразователь, фильтр и сам регулятор. Для случая Tм ≥ 4Tэ коэффициент Kрс получают делением Tрс1 на 2Kтп·Kдв·Kос·TΣ.',
    simple:'Если мотор под нагрузкой замедляется, контур увеличивает управляющий сигнал. Настройка нужна, чтобы скорость вернулась к заданию без сильных колебаний.',
    value:(P,R)=>'TΣ = '+fmt(R.lr3.TS*1000,5)+' мс. '+(R.lr1.caseA?'У тебя Kрс = '+fmt(R.lr3.Krc,6)+'.':'Нули регулятора комплексные, его программную реализацию смотри в ЛР 4.')
  },
  {
    id:'sampling', label:'Период дискретизации', tab:'lr4',
    match:/дискретизац|период[а-я]* квантован|формул[а-я]* трапец|билинейн|тустин|(?:^| )[тt]_?[0₀](?!\d)|частота опроса/,
    brief:'T₀ задаёт время между обновлениями цифрового регулятора. Частота обновления равна 1/T₀, если период задан в секундах.',
    why:'Для перехода от непрерывного регулятора к цифровому применяют формулу трапеций. В передаточную функцию подставляют s = (2/T₀)·(z − 1)/(z + 1). Поэтому изменение T₀ меняет коэффициенты программы.',
    simple:'Если регулятор делает новый расчёт каждую миллисекунду, за секунду он выполнит тысячу расчётов.',
    value:(P,R)=>'При T₀ = '+fmt(P.T0*1000,6)+' мс получается '+fmt(1/P.T0,4)+' Гц.'
  },
  {
    id:'pid', label:'ПИД-регулятор', tab:'lr3', tabFor:(_,R)=>R.lr1.caseA?'lr3':'lr4',
    match:/(?:^|[^a-zа-я])(?:пид|pid)(?![а-яa-z])/,
    brief:'ПИД-регулятор корректирует управление по трём признакам. П реагирует на текущую ошибку, И — на накопленную, Д — на скорость её изменения.',
    why:'Если оставить только пропорциональную часть, под нагрузкой может остаться постоянная ошибка. Интегральная часть помогает её убрать, а дифференциальная позволяет раньше отреагировать на резкое изменение ошибки.',
    simple:'Представь, что едешь на велосипеде. Ты замечаешь, насколько отстал, как долго отстаёшь и растёт ли разрыв. По этим трём подсказкам решаешь, насколько сильнее крутить педали.',
    value:(_,R)=>'В твоём случае регулятор скорости разбирается в ЛР '+(R.lr1.caseA?'3.':'4, в цифровой форме.')
  },
  {
    id:'position', label:'Регулятор положения', tab:'lr6',
    match:/регулятор[а-я]* положен|астатизм|(?:^| )[кk]_?рп(?![а-я])|codesys|кодесис/,
    brief:'Регулятор положения сравнивает заданный угол с фактическим и передаёт задание контуру скорости. В ЛР 6 разбираются два цифровых варианта с разным порядком астатизма.',
    why:'В ПИД-регуляторе пропорциональная часть реагирует на текущую ошибку, интегральная учитывает накопленную, дифференциальная — скорость изменения ошибки. Для ν = 2 систему рассчитывают по требованию к ошибке при ускорении, для ν = 1 — при постоянной скорости.',
    simple:'Представь поворот вала на заданный угол. Пока до цели далеко, вал надо крутить быстрее. Возле цели пора замедлиться, иначе проскочишь нужный угол.',
    value:(P,R)=>'В ЛР 6 при T₀ = '+fmt(P.T0*1000,6)+' мс цифровой контур с ν = 2 '+(R.lr6.q62.stable?'устойчив':'неустойчив')+', с ν = 1 '+(R.lr6.q61.stable?'устойчив':'неустойчив')+'.'
  }
],
    [ECO]: (() => {
  // В задачах 1.1–1.3 набор веществ зависит от варианта. Числа берём
  // из того же результата, что и таблицы, включая выбранное округление.
  const pollutants = {
    co: /(?:^|[^а-яa-z])co(?![а-яa-z0-9₂])|угарн|оксид[а-я]* углерод/,
    no2: /no[2₂]|диоксид[а-я]* азот/,
    so2: /so[2₂]|диоксид[а-я]* сер|сернист/,
    nh3: /nh[3₃]|аммиак/,
    dust: /пыл/
  };
  function air(R, q, describe) {
    if (!R.o || !R.sub?.length) return null;
    const keys = Object.keys(pollutants).filter(k => pollutants[k].test(q || ''));
    const rows = keys.length ? R.sub.filter(x => keys.includes(x.key)) : R.sub;
    if (!rows.length) return 'Для этого вещества в текущем варианте нет данных. В расчёте есть ' + R.sub.map(x => x.s.short).join(', ') + '.';
    return rows.map(x => x.s.short + ' — ' + describe(x)).join('\n');
  }
  const limitTab = (_, R) => R?.task === 3 ? 's2' : 's3';
  const airTab = (_, R) => R?.task === 3 ? 's3' : 's2';
  return [
    {
      id:'limits', label:'Разница между ПДВ и ПДК', tab:'s3', tabFor:limitTab,
      match:/пдв.*пдк|пдк.*пдв/,
      brief:'ПДВ ограничивает выброс из трубы в г/с. ПДК ограничивает концентрацию вещества у земли в мг/м³.',
      why:'Из ПДК вычитают фоновую концентрацию. По оставшемуся запасу и условиям рассеивания находят ПДВ. С ним уже можно сравнить фактический выброс M.',
      simple:'ПДВ отвечает на вопрос «сколько выходит из трубы за секунду?», а ПДК — «сколько вещества допустимо в кубометре воздуха?».',
      value:(_,R,q)=>air(R,q,x=>'ПДВ '+fmt(x.PDV,5)+' г/с, ПДК '+fmt(x.PDK,5)+' мг/м³')
    },
    {
      id:'exceed', label:'Превышение ПДК', tab:'s2', tabFor:(_,R)=>R?.task===9?'s1':airTab(_,R),
      match:/превыш.*(?:пдк|концентрац)|(?:пдк|концентрац).*превыш|выше норм|укладыва.*норм|есть ли превыш|во сколько раз.*пдк/,
      brief:'В задачах о воздухе сложи вклад источника и фон, а затем раздели на ПДК. Если результат больше единицы, есть превышение. Для стоков дели концентрацию после очистки на ПДК воды.',
      why:'Деление на норматив даёт число без единиц. Так можно сравнить вещества с разными ПДК. Например, 1,2 ПДК означает превышение на 20 %.',
      simple:'Ровно единица — это предел. Всё, что выше, уже выходит за него.',
      value:(P,R,q)=>R.task===9?'После очистки '+fmt(P.C2,5)+' мг/л при ПДК '+fmt(P.PDK,5)+' мг/л. '+(+P.C2>+P.PDK?'Есть превышение.':'Превышения нет.'):
        air(R,q,x=>fmt(x.ratio,5)+' ПДК, '+(x.exceed?'есть превышение':'в пределах ПДК'))
    },
    {
      id:'pdk', label:'ПДК', tab:'s2', tabFor:(_,R)=>R?.task===9?'s1':'s2',
      match:/пдк|предельно допустим[а-я]* концентраци/,
      brief:'ПДК — предельно допустимая концентрация вещества. В задачах про воздух она задана в мг/м³, в задаче про воду — в мг/л.',
      why:'ПДК задана в исходных данных. Для воздуха с ней сравнивают сумму фоновой концентрации и максимального вклада источника. Для воды по ней считают кратность разбавления.',
      simple:'Это предел для конкретного вещества. Проверь, что у твоей концентрации и ПДК одинаковые единицы.',
      value:(P,R,q)=>R.task===9?'ПДК в водоёме равна '+fmt(P.PDK,5)+' мг/л.':air(R,q,x=>fmt(x.PDK,5)+' мг/м³')
    },
    {
      id:'pdv', label:'ПДВ', tab:'s3', tabFor:limitTab,
      match:/пдв|предельно допустим[а-я]* выброс|допустим[а-я]* выброс/,
      brief:'ПДВ — предельно допустимый выброс вещества из источника. Утилита рассчитывает его отдельно для каждого вещества в г/с.',
      why:'Запас по концентрации равен ПДК − Cф. По формуле рассеивания ищем такой выброс, при котором Cmax равна этому запасу. Когда фон уже достиг ПДК, расчёт даёт нулевой ПДВ.',
      simple:'Сравни две величины в г/с. Если из трубы выходит больше, чем допускает ПДВ, выброс нужно уменьшить.',
      value:(_,R,q)=>air(R,q,x=>'ПДВ '+fmt(x.PDV,5)+' г/с, выброс '+fmt(x.M,5)+' г/с'+(x.over?' выше предела':' в пределах нормы'))
    },
    {
      id:'background', label:'Фоновая концентрация', tab:'s2',
      match:/фонов[а-я]* концентрац|(?:учитыва|прибав|вычит|какой|зачем|чему равен).*фон(?:[ауе]?)(?![а-я])|(?:^| )сф(?: |$)/,
      brief:'Фон — концентрация, которая уже была в воздухе без вклада рассматриваемой трубы.',
      why:'Для проверки ПДК фон прибавляют к вкладу трубы. Для расчёта ПДВ его вычитают из ПДК, чтобы узнать, сколько ещё может добавить источник.',
      simple:'Если фон уже занял 80 % допустимой концентрации, на вклад трубы остаётся 20 %.',
      value:(_,R,q)=>air(R,q,x=>'фон '+fmt(x.Cf,5)+' мг/м³ при ПДК '+fmt(x.PDK,5)+' мг/м³')
    },
    {
      id:'cmax', label:'Максимальная приземная концентрация', tab:'s2', tabFor:airTab,
      match:/[cс][ _-]?(?:max|макс)|приземн[а-я]* концентрац|максимальн[а-я]* концентрац/,
      brief:'Cmax — наибольшая концентрация у земли, которую даёт сам источник при расчётных условиях. Фон учитывается отдельно.',
      why:'Для нагретого выброса Cmax = A·M·F·m·n·η / (H²·∛(V·ΔT)). Для холодного утилита использует другую формулу. При прочих равных удвоение выброса M удваивает вклад источника.',
      simple:'Это максимум от одной трубы. Чтобы узнать суммарную концентрацию, добавь фон.',
      value:(_,R,q)=>air(R,q,x=>fmt(x.Cmax,6)+' мг/м³, с фоном '+fmt(x.tot,6)+' мг/м³')
    },
    {
      id:'xmax', label:'Расстояние до максимума', tab:'s2',
      match:/[xх][ _-]?(?:max|макс)|расстоян.*(?:максимум|концентрац)|где.*максимум.*(?:пыли|газа|концентрац)/,
      brief:'Xmax показывает, на каком расстоянии от трубы по направлению ветра ожидается максимум приземной концентрации.',
      why:'Xmax = (5 − F)·d·H / 4. Здесь H — высота трубы, d зависит от условий выхода смеси, F учитывает оседание. Чем больше F, тем ближе максимум при том же d и H.',
      simple:'На графике концентрации найди вершину и посмотри расстояние под ней по горизонтальной оси.',
      value:(_,R,q)=>R.task===3?'Для всех компонентов Xmax = '+fmt(R.Xmax)+' м.':air(R,q,x=>fmt(x.Xmax)+' м')
    },
    {
      id:'temperature', label:'Тип выброса', tab:'s1',
      match:/тип выброс|холодн[а-я]* выброс|нагрет[а-я]* выброс|выброс.*(?:холодн|нагрет)|(?:коэффициент|параметр) f(?:\s|[?!.]|$)/,
      brief:'В задачах 1.1–1.3 при f < 100 выброс считается нагретым, а при f ≥ 100 — холодным.',
      why:'В формулу f = 1000·W²·D / (H²·ΔT) входят скорость выхода смеси, диаметр устья, высота трубы и разность температур. При ΔT ≤ 0 утилита сразу выбирает холодную ветвь.',
      simple:'Даже если смесь теплее воздуха, для выбора формулы надо проверить ещё и f.',
      value:(_,R)=>R.o?'ΔT = '+fmt(R.o.dT)+' °C. '+(R.o.dT>0?'При f = '+fmt(R.o.f,4)+' выброс '+(R.o.hot?'нагретый.':'холодный.'):'Расчёт идёт по формуле холодного выброса.'):null
    },
    {
      id:'emission', label:'Фактический выброс', tab:'s3', tabFor:(_,R)=>R?.task===8?'s2':'s3',
      match:/фактическ[а-я]* выброс|^(?!.*приведенн).*масс[а-я]* выброс|сколько.*(?:выбрасыва|выбросов)|выброс[а-я]* (?:пыли|аммиака|газов|диоксида)/,
      brief:'Фактический выброс показывает, сколько вещества поступает в воздух за выбранное время. В задачах 1.1–1.3 это г/с, в задаче 1.7 — т/год.',
      why:'В 1.1 и 1.2 выброс задан. В 1.3 концентрацию в мг/м³ умножают на расход газов в м³/с и делят на 1000. В 1.7 учитывают ещё и число часов работы за год, затем переводят мг в тонны.',
      simple:'Знаешь, сколько вещества в кубометре и сколько кубометров вышло за секунду? Перемножь и получишь массу за секунду.',
      value:(_,R,q)=>R.task===8?R.sub.map(x=>x.s.name+' — '+fmt(x.M,6)+' т/год').join('\n'):air(R,q,x=>fmt(x.M,5)+' г/с')
    },
    {
      id:'removal', label:'Степень очистки', tab:'s3', tabFor:(_,R)=>R?.task===9?'s1':'s3',
      match:/степен[ьи] очистк|эффективност[ьи] очистк|нужн[аоы]? (?:ли )?очист|на сколько.*(?:снизи|сократ).*выброс|очистк[а-я]* (?:газов|пыли|стоков|воды|сточн)|сколько.*очистит/,
      brief:'Для трубы считаем, какую долю выброса нужно убрать до ПДВ. Для стоков сравниваем концентрацию до очистки и после неё.',
      why:'При M > ПДВ требуемая степень очистки равна (M − ПДВ) / M · 100 %. Если превышения нет, она равна нулю. Для воды используем (1 − C₂/C₁) · 100 %.',
      simple:'Если было 10 г/с, а оставить можно 3 г/с, надо убрать 7 из 10, то есть 70 %.',
      value:(P,R,q)=>R.task===9?'Было '+fmt(P.C1,5)+' мг/л, стало '+fmt(P.C2,5)+' мг/л. '+(R.eff===0?'Концентрация не изменилась.':(R.eff>0?'Снижение':'Рост')+' на '+fmt(Math.abs(R.eff),4)+' %.'):
        air(R,q,x=>x.over?'нужно убрать '+fmt(x.eps,4)+' %':'по ПДВ очистка не нужна')
    },
    {
      id:'airflow', label:'Воздух для горения', tab:'s1',
      match:/воздух[а-я]* (?:для|на|при) (?:сжиган|горен|сгоран)|(?:объем|количество|расход) воздуха.*топлив|сколько воздуха/,
      brief:'В задаче 1.4 сначала считают массу и объём воздуха на сжигание 1 кг топлива.',
      why:'Потребность в воздухе зависит от долей углерода, водорода, серы и кислорода в топливе. Чтобы перейти от массы воздуха к объёму, поделим её на принятую в расчёте плотность 1,293 кг/м³.',
      simple:'Сначала узнаём, сколько воздуха нужно на один килограмм топлива. Расход топлива за час пригодится на последнем этапе.',
      value:(_,R)=>R.task===4?'На 1 кг топлива нужно '+fmt(R.r.LB)+' кг воздуха, это '+fmt(R.r.VB)+' м³.':null
    },
    {
      id:'excessAir', label:'Коэффициент избытка воздуха', tab:'s2',
      match:/избыт[а-я]* воздуха|альфа.*(?:горен|воздух|газ)|коэффициент.*избыточн.*воздух/,
      brief:'Коэффициент α показывает отношение фактически поданного воздуха к теоретически необходимому для сжигания топлива.',
      why:'В задаче 1.4 α находят по составу дымового газа. В знаменателе из доли N₂ вычитают 3,762·(O₂ − 0,5·CO), затем делят долю N₂ на полученную разность.',
      simple:'Например, при α = 1,1 воздуха подали на 10 % больше расчётного минимума.',
      value:(_,R)=>R.task===4?'У тебя α = '+fmt(R.r.alpha,5)+'.':null
    },
    {
      id:'flueGas', label:'Объём дымовых газов', tab:'s3',
      match:/дымовы[ехм]* газ|продукт[а-я]* сгоран|объем.*(?:дыма|дымовых)/,
      brief:'В задаче 1.4 считают, сколько дымовых газов образуется за час при заданном расходе топлива.',
      why:'Массовый расход продуктов сгорания равен (α·Lв + 1)·Q. Для объёма при нормальных условиях используют суммарное мольное содержание продуктов сгорания и молярный объём 22,4 м³/кмоль.',
      simple:'У одного и того же потока можно спросить и массу за час, и объём за час. Поэтому в ответе две величины.',
      value:(P,R)=>R.task===4?'При расходе топлива '+fmt(P.Q)+' кг/ч получается '+fmt(R.r.G)+' кг/ч дымовых газов, или '+fmt(R.r.Vq)+' м³/ч.':null
    },
    {
      id:'zaz', label:'Зона активного загрязнения', tab:'s1',
      match:/(?:^|[^а-я])заз(?![а-я])|зон[а-я]* (?:активного )?загрязнен|площадь загрязнен/,
      brief:'В задаче 1.7 зона активного загрязнения нужна, чтобы оценить, на какие территории приходится воздействие выбросов.',
      why:'При высоте трубы H ≥ 10 м берут кольцо с радиусами 2φH и 20φH, где φ = 1 + ΔT/75. Для более низкой трубы берут круг радиуса 50H. Чтобы получить гектары, площадь в м² делят на 10 000.',
      simple:'Сначала очерчиваем зону вокруг трубы, потом смотрим, какая её часть приходится на посёлки, лес и другие территории.',
      value:(_,R)=>R.task===8?(R.ring?'Кольцо с радиусами '+fmt(R.rin)+' и '+fmt(R.rout)+' м.':'Круг радиусом '+fmt(R.rout)+' м.')+' Площадь '+fmt(R.S)+' га.':null
    },
    {
      id:'weightedMass', label:'Приведённая масса выбросов', tab:'s2',
      match:/приведенн[а-я]* (?:годов[а-я]* )?масс|условн[а-я]* тонн|коэффициент агрессивност/,
      brief:'В задаче 1.7 массу каждого выброса пересчитывают в условные тонны с учётом относительной опасности вещества.',
      why:'Для каждого вещества умножаем годовую массу Mᵢ на показатель относительной агрессивности Aᵢ. Получаем μᵢ. Для ущерба каждую μᵢ ещё умножаем на поправку рассеивания fᵢ.',
      simple:'Две одинаковые массы разных веществ могут давать совсем разный вклад в расчётный ущерб.',
      value:(_,R)=>R.task===8?'Сумма μᵢ равна '+fmt(R.mu)+' усл. т/год. С учётом рассеивания сумма fᵢ·μᵢ равна '+fmt(R.fmu)+' усл. т/год.':null
    },
    {
      id:'damage', label:'Экономический ущерб', tab:'s3', tabFor:(_,R)=>R?.task===9?'s2':'s3',
      match:/ущерб|вред.*(?:выброс|сток)/,
      brief:'В задаче 1.7 оцениваем годовой ущерб от загрязнения воздуха. В 2.4 сравниваем ущерб от сброса воды до и после очистки.',
      why:'Для воздуха удельный ущерб умножают на коэффициент территории σ и сумму fᵢ·μᵢ по веществам. Для воды считают два ущерба с разными кратностями разбавления. Их разность даёт предотвращённый ущерб.',
      simple:'Для воздуха учитываем, сколько выбросили, насколько опасны вещества и что находится вокруг трубы. Для воды сравниваем ущерб от грязного и очищенного стока.',
      value:(P,R)=>R.task===8?'Годовой ущерб '+fmt(R.Uatm,2)+' руб./год при σ = '+fmt(R.sigma,5)+'.':R.task===9?
        'До очистки '+fmt(R.Up,2)+' руб., после '+fmt(R.Uf,2)+' руб. Разница '+fmt(R.Upr,2)+' руб.':null
    },
    {
      id:'dilution', label:'Кратность разбавления стоков', tab:'s1',
      match:/разбавлен|(?:коэффициент|кратность).*разбав|(?:бета|β).*сток|(?:сточн[а-я]* вод|стоков).*пдк/,
      brief:'В задаче 2.4 кратность разбавления β показывает отношение концентрации в стоке к ПДК в водоёме.',
      why:'Считаем β₁ = C₁ / ПДК для неочищенного стока и β₂ = C₂ / ПДК после очистки. В обеих дробях числитель и знаменатель берутся в мг/л, поэтому единицы сокращаются.',
      simple:'Если в стоке 6 мг/л, а ПДК равна 2 мг/л, то β = 3. Концентрация втрое выше ПДК.',
      value:(_,R)=>R.task===9?'До очистки β₁ = '+fmt(R.b1,5)+', после β₂ = '+fmt(R.b2,5)+'.':null
    },
    {
      id:'benefit', label:'Экономический эффект очистки', tab:'s3',
      match:/экономическ[а-я]* эффект|окупа[а-я]*.*очистк|выгодн[а-я]*.*очищ|отрицательн[а-я]* эффект|приведенн[а-я]* затрат|эффект.*отрицательн/,
      brief:'В задаче 2.4 из предотвращённого ущерба вычитают приведённые затраты на очистку. Так получают экономический эффект.',
      why:'Э = Упр − (С + Е·К). Капитальные и эксплуатационные затраты в исходных данных указаны в тысячах рублей, поэтому перед подстановкой их умножают на 1000. При затратах выше предотвращённого ущерба эффект отрицательный.',
      simple:'Очистка может хорошо снижать концентрацию и при этом обходиться дороже суммы, которую удалось сэкономить.',
      value:(_,R)=>R.task===9?'Э = '+fmt(R.Upr,2)+' − '+fmt(R.Z,2)+' = '+fmt(R.Ef,2)+' руб. '+(R.ok?'Предотвращённый ущерб больше затрат.':R.Ef===0?'Значения равны.':'Затраты больше предотвращённого ущерба.'):null
    }
  ];
})(),
    [ROBOT]: [
  {
    id:'balance', label:'Устойчивость робота', tab:'lr2',
    match:/устойчив|пада[ею]|упадет|завалива|держит(?:ся)? равновес|собственн[а-я]+ значен|полюс|лямбд|λ/,
    brief:'У стоящего робота центр масс выше оси колёс. Стоит корпусу наклониться, и сила тяжести увеличивает наклон. Регулятор подводит колёса под корпус.',
    why:'Сравни две матрицы. Без управления смотри на собственные значения A₁, с обратной связью — на полюса A₁ − B₁K. Если у всех действительные части отрицательны, малые отклонения в непрерывной линейной модели затухают.',
    simple:'Попробуй удержать карандаш на пальце. Как только верхушка отклоняется, ты сдвигаешь палец под неё. Так же робот подстраивает положение колёс.',
    value:(P,R)=>{
      const p=Math.max(...R.lqr.s1.poles.map(z=>z[0]));
      return 'У модели s1 без управления max Re λ = '+fmt(R.lamU)+' с⁻¹. С LQR получается '+fmt(p)+' с⁻¹. '+(p<0?'Малые отклонения в замкнутой модели затухают.':'Проверь полюса замкнутой модели.');
    }
  },
  {
    id:'weights', label:'Веса Q и R', tab:'lr4',
    match:/вес[аы]? (?:матриц|lqr|регулятор|[qr])|(?:^| )q\s*(?:и|\/|,)\s*r(?![a-z])|матриц[аыу] [qr](?![a-z])|(?:^| )[qr]w(?![a-z])/,
    brief:'Q задаёт цену отклонений состояния, R — цену управляющего сигнала. В этой работе у каждой из двух матриц один общий множитель для всей диагонали.',
    why:'Если увеличить Q относительно R, регулятор обычно активнее исправляет отклонение. Если увеличить R, сильное воздействие обойдётся дороже. Сравни на графиках и угол, и напряжение моторов.',
    simple:'Q отвечает за то, насколько тебе важно быстро выровнять робота. R отвечает за то, насколько сильно ты готов нагружать моторы.',
    value:(P,R)=>'Для s1 у тебя Q = '+fmt(P.qw,6)+'·I₄ и R = '+fmt(P.rw,6)+'·I₂. Четыре состояния и два входа.'
  },
  {
    id:'lqr', label:'Регулятор LQR', tab:'lr4',
    match:/lqr|лкр|лкуар|элкьюар|линейно[- ]квадратич|риккати|матриц[аыу] [kк](?![а-яa-z])|регулятор.*баланс/,
    brief:'LQR — линейно-квадратичный регулятор. Он выбирает, какое напряжение подать на каждый из двух двигателей, чтобы вернуть робота к заданному состоянию.',
    why:'Для модели с матрицами A и B задаются веса Q и R. Решение уравнения Риккати даёт матрицу усилений K. При нулевой уставке u = −Kx. В s1 у K две строки для моторов и четыре столбца для состояний.',
    simple:'Робот учитывает и угол наклона, и то, как быстро он меняется. При одинаковом угле команды моторам могут быть разными.',
    value:(P,R)=>'В s1 для первого мотора Kψ = '+fmt(R.lqr.s1.K[0][1],5)+', Kψ̇ = '+fmt(R.lqr.s1.K[0][3],5)+'. Это второй и четвёртый элементы первой строки K.'
  },
  {
    id:'inertia', label:'Моменты инерции', tab:'lr1',
    match:/инерци|(?:^| )j(?:w|psi|phi|ψ|φ)(?![a-z])/,
    brief:'Момент инерции показывает, насколько трудно изменить скорость вращения. У колеса, наклона корпуса и поворота робота разные оси, поэтому для них нужны разные значения.',
    why:'Для колеса берут модель диска Jw = mR²/2. Для корпуса Jψ = ML²/3, где L = h/2. Для поворота вокруг вертикали Jφ = M(W² + D²)/12.',
    simple:'Одинаковую массу труднее раскрутить, если она дальше от оси. Поэтому расстояния в формулах стоят в квадрате.',
    value:(P,R)=>'У тебя Jw = '+fmt(R.md.Jw,8)+', Jψ = '+fmt(R.md.Jpsi,8)+', Jφ = '+fmt(R.md.Jphi,8)+' кг·м².'
  },
  {
    id:'lagrange', label:'Модель Лагранжа', tab:'lr1',
    match:/лагранж|линеариз|матриц[аыу] [efgh](?![a-z])|математическ[а-я]+ модел.*робот/,
    brief:'Сначала через энергию находят уравнения движения. Затем упрощают их около вертикального положения. В этой точке можно перейти к линейной модели.',
    why:'При малом ψ в радианах берут sin ψ ≈ ψ и cos ψ ≈ 1. В уравнении E·q̈ + F·q̇ + G·q = H·u матрица E описывает инерцию, F — влияние скоростей, G — силы тяжести, H — напряжений двигателей.',
    simple:'Если робот отклонился совсем немного, сложные зависимости можно заменить прямыми. При большом наклоне это приближение теряет точность.',
    value:(P,R)=>'Плечо L = h/2 = '+fmt(R.md.L,5)+' м. Для верхнего равновесия G₂₂ = −MgL = '+fmt(R.md.G[1][1],6)+' Н·м.'
  },
  {
    id:'states', label:'Пространство состояний', tab:'lr2',
    match:/пространств[а-я]* состояни|вектор[а-я]* состояни|число состояний|сколько состояний|матриц[аыу] [abcdаб](?![a-zа-я])|модел[а-я]* s[12](?!\d)|state[- ]space/,
    brief:'Для движения вперёд и наклона нужна модель s1 с четырьмя состояниями. Для поворота нужна s2 с двумя. Обе получают напряжения левого и правого двигателей.',
    why:'В записи ẋ = Ax + Bu матрица A задаёт собственную динамику, B — влияние входов. В s1 хранятся θ, ψ и их скорости, в s2 — φ и его скорость. Равные напряжения дают нулевую разность на входе поворота.',
    simple:'Чтобы предсказать движение, мало знать, куда наклонился корпус. Нужно ещё знать скорость наклона. Поэтому у каждого угла есть пара — его скорость.',
    value:(P,R)=>'A₁ имеет размер '+R.md.A1.length+'×'+R.md.A1[0].length+', B₁ — '+R.md.B1.length+'×'+R.md.B1[0].length+'. У A₂ и B₂ размер 2×2.'
  },
  {
    id:'gravity', label:'Подвешенный робот', tab:'lr2',
    match:/подвеш|отрицательн[а-я]* (?:g|ускорени)|g\s*(?:<|= ?[-−])|знак g|период колебан/,
    brief:'Отрицательный знак g в проверочной модели имитирует подвешенный корпус. Сила тяжести теперь возвращает его к равновесию, и можно проверить модель без регулятора.',
    why:'При смене знака g меняется элемент G₂₂. Если появилась комплексная пара собственных значений, период колебаний равен 2π, делённым на модуль мнимой части.',
    simple:'Вспомни качели. Сиденье висит ниже опоры и само возвращается вниз. У стоящего на колёсах робота центр масс сверху.',
    value:(P,R)=>'При g = '+fmt(R.mdn.g)+' м/с² '+(R.osc?'период T = '+fmt(R.osc.T,5)+' с, ζ = '+fmt(R.osc.zeta,5)+'.':'в расчёте нет пары комплексных корней для оценки периода.')
  },
  {
    id:'pwm', label:'Широтно-импульсная модуляция', tab:'lr3',
    match:/(?:^|[^а-я])шим(?![а-я])|pwm|широтно[- ]импульс|скважност|шаг напряжени/,
    brief:'ШИМ управляет средним напряжением на моторе за счёт длительности импульсов. В этой модели знак команды задаёт направление вращения.',
    why:'Подели предельный код ШИМ на напряжение питания. Получишь K_PWM в отсчётах на вольт. Обратная величина 1/K_PWM даёт шаг напряжения. В настройках можно выбрать округление коэффициента.',
    simple:'Мотор получает импульсы. Чем дольше за каждый период включено питание, тем выше среднее напряжение при том же направлении.',
    value:(P,R)=>'Предел ±'+fmt(P.PWMmax)+' при питании '+fmt(P.Upit)+' В. Принято K_PWM = '+fmt(R.KPWM,6)+', один шаг ≈ '+fmt(1/R.KPWM,6)+' В.'
  },
  {
    id:'sensors', label:'Гироскоп и энкодеры', tab:'lr3',
    match:/гироскоп|энкодер|датчик[а-я]* (?:робот|наклон)|get_states|gyro|enc_[lr]/,
    brief:'Гироскоп измеряет скорость наклона корпуса. Энкодеры показывают, как повернулись колёса относительно корпуса. По этим показаниям восстанавливают состояние робота.',
    why:'Чтобы найти угол наклона ψ, интегрируй сигнал гироскопа с учётом начального угла. Среднее показаний энкодеров даёт θ − ψ, поэтому для получения θ нужно прибавить ψ.',
    simple:'Когда корпус качнулся, энкодер тоже изменил показание. Чтобы узнать настоящий поворот колёс, нужно учесть движение корпуса.',
    value:(P,R)=>'Для твоей геометрии W/(2R) = '+fmt(P.W/(2*P.R),5)+'. Этот множитель при угле поворота φ берут с минусом слева и с плюсом справа.'
  },
  {
    id:'quantization', label:'Реальная и идеальная модели', tab:'lr3',
    match:/real_model|(?:реальн|идеальн|неидеальн)[а-я]+ (?:модел|датчик)|квантован|ступеньк[аи] на график/,
    brief:'В реальной модели команда на мотор ограничена и округляется, а датчики различают конечные шаги. Поэтому на графиках могут появляться ступеньки и мелкие колебания.',
    why:'В config.m переключи real_model между 0 и 1 и сравни один и тот же опыт. У энкодера шаг 1°, у гироскопа — 1°/с. Даже плавное изменение угла даёт несколько одинаковых отсчётов подряд.',
    simple:'Представь линейку только с целыми делениями. Пока изменение мало, датчик выдаёт прежнее число, а потом перескакивает на соседнее.',
    value:(P,R)=>'В реальной модели у тебя один шаг ШИМ меняет напряжение примерно на '+fmt(1/R.KPWM,6)+' В.'
  },
  {
    id:'step', label:'Шаг моделирования', tab:'lr4',
    match:/шаг[а-я]* (?:моделир|интегрир|симуляц)|врем[яени]+ моделир|(?:^| )dt(?![a-z])|ode4/,
    brief:'Шаг задаёт, как часто модель обновляет управление. Слишком крупный шаг плохо передаёт быстрые изменения и может исказить результат.',
    why:'Автовыбор берёт самый быстрый полюс среди моделей s1, s3 и s4. Затем ищет в списке наибольший шаг, который не превышает 0,3/|p|max. Нижний предел списка равен 10 мкс.',
    simple:'Если между двумя отсчётами робот уже успел заметно наклониться, регулятор узнает об этом с опозданием.',
    value:(P,R)=>'Сейчас шаг '+fmt(R.dt*1000,6)+' мс. За '+fmt(R.tEnd,6)+' с получается '+R.steps+' шагов. В режиме «Авто» шаг составит '+fmt(R.dtAuto*1000,6)+' мс.'
  },
  {
    id:'integrator', label:'Модели s3 и s4', tab:'lr4',
    match:/интегратор|интегрировани[ея] (?:угла|ошибки)|(?:^| )s[34](?![a-z0-9])|уставк[аиу] (?:скорост|робот)/,
    brief:'В s3 к модели наклона добавляют интегратор, чтобы убрать остаточную ошибку по углу колёс. В s4 добавляют ещё и поворот робота.',
    why:'Интегратор накапливает даже небольшое длительное отклонение. Так регулятор получает дополнительный сигнал для коррекции. В s4 добавляются угол поворота φ и его скорость, всего получается семь состояний.',
    simple:'Если робот всё время понемногу отстаёт, накопленная ошибка напоминает регулятору, что скорость пора поправить.',
    value:(P,R)=>'У тебя в s3 состояний '+R.ex.A3.length+', в s4 — '+R.ex.A4.length+'. Уставки θ̇ = '+fmt(P.vref)+' рад/с и φ̇ = '+fmt(P.wref)+' рад/с.'
  },
  {
    id:'tilt', label:'Начальный наклон', tab:'lr4',
    match:/начальн[а-я]+ (?:угол|наклон|отклонен)|угол наклона|psi_?0|ψ[₀0]/,
    brief:'Начальный наклон ψ₀ нужен для проверки реакции регулятора. Ты задаёшь отклонение корпуса от вертикали и смотришь, как оно меняется со временем.',
    why:'Для модели s1 начальное состояние записывают как [0, ψ₀, 0, 0]. В блоке State-Space угол задают в радианах. Для перевода в градусы умножь на 180/π.',
    simple:'Представь, что перед запуском ты слегка наклонил робота и отпустил. Этот угол и есть ψ₀.',
    value:(P,R)=>'Сейчас ψ₀ = '+fmt(P.Psi0,6)+' рад. В градусах это примерно '+fmt(P.Psi0*180/Math.PI,4)+'°.'
  }
]
  };
  let memory;
  function resetDialogue() {
    memory = {topic:null, index:-1, seen:new Set()};
  }
  const variantLabel = P => current===OP ? 'Задание '+P.task+', вариант '+P.v :
    current===ECO ? 'Задача '+Object.keys(tasks).find(v=>tasks[v]===Number(P.task || 1))+', вариант '+P.variant :
    current===ROBOT && !P.variant ? 'Пример из методички' : 'Вариант '+P.variant;
  function reports(R) {
    if (current===OP) return R.sections;
    return Array.from({length:current===SAPR?6:current===ROBOT?5:3},(_,i)=>{
      const tab=(current===ECO?'s':'lr')+(i+1);
      const items=R['L'+(i+1)]?.items;
      if (!items || rail(tab)?.hidden) return null;
      return {tab, title:textOf(rail(tab)?.querySelector('.t')),items};
    }).filter(Boolean);
  }
  const cleanText = s => String(s || '').replace(/<\/?(?:b|em|i|sup|sub|strong|br)\s*\/?>/gi,'').replace(/\s+/g,' ').trim();
  const concise = s => s.length>440 ? s.slice(0,440).replace(/\s+\S*$/,'')+'…' : s;
  function keyWords(text) {
    const words=String(text).toLowerCase().replace(/ё/g,'е').match(/[а-яa-z0-9]{2,}/g)||[];
    return [...new Set(words.filter(w=>!/^(?:како[йемяю]|какие|что|как|это|такое|такой|для|или|про|этот|моего|этого|на|во|по|от|из|под|за|при|из-за|где|есть|вот|меня|чему|чем|мне|мой|моя|моем|плиз|почему|объясни|расскажи|покажи|скажи|поясни|пожалуйста|значит|называют|нужно|нужен|чего|задаче|значение|равен|равна|сколько|формула|считается|расчете|варианте|варианта|вариант|будет|найти|тут|там|типа|бля|блять|нахуй|че|чо|ты|ну|да|пж|блин)$/.test(w))
      .map(w=>w.length<5?w:w.replace(/(?:иями|ами|ого|ому|ыми|его|ему|ями|ыми|ую|ая|ия|ий|ые|ый|ое|ой|ов|ей|ом|ях|ам|ах|а|у|е|ы|и|я|ю|ь)$/,'')))];
  }

  // Полнотекстовый поиск по обозначениям, пояснениям формул и вопросам
  // из фактической записки. Индекс пересобирается после пересчёта.
  let indexedResult, index;
  function reportIndex(R) {
    if (indexedResult===R) return index;
    const docs=[], counts=new Map();
    function add(item,title) {
      const keys=keyWords(title);
      if (!keys.length) return;
      for (const w of keys) counts.set(w,1+(counts.get(w)||0));
      docs.push({...item,keys, title});
    }
    for (const {items,tab,title} of reports(R)) {
      let heading=title;
      for (let i=0;i<items.length;i++) {
        const it=items[i];
        if (it.k==='h') {
          heading=cleanText(it.t);
          if (current===ROBOT && tab==='lr5') {
            const brief=[];
            for (let j=i+1;j<items.length && items[j].k!=='h';j++) {
              if (items[j].k==='p') brief.push(cleanText(items[j].t));
            }
            if (brief.length) add({brief:concise(brief.join(' ')),tab,question:true},heading.replace(/^\d+\.\s*/,''));
          }
        }
        if (it.k!=='eq' || it.repOnly) continue;
        const desc=cleanText(it.d || window.EXPLAIN?.eqDesc(it.key || it.lhs));
        const v=it.v ?? it.val;
        if (!desc || !Number.isFinite(v)) continue;
        const symbol=String(it.lhs||'').replace(/[\\_{}]/g,'').trim();
        const value=fmt(v,5)+(it.u || it.unit ? ' '+(it.u || it.unit) : '');
        add({tab,heading,brief:desc,symbol,value},symbol+' '+desc);
      }
    }
    indexedResult=R;
    return index={docs,counts};
  }
  function reportHit(q,calc) {
    if (!calc) return null;
    const keys=keyWords(q);
    if (!keys.length) return null;
    const {docs,counts}=reportIndex(calc.R);
    let best=null, max=0;
    for (const d of docs) {
      const exactSymbol=d.symbol && d.symbol.length>=2 && keys.includes(d.symbol.toLowerCase());
      const matches=keys.filter(w=>d.keys.includes(w));
      if (!exactSymbol && (matches.length<Math.ceil(.6*keys.length) ||
          (matches.length===1 && (matches[0].length<5 || (counts.get(matches[0])>3 && !d.question))))) continue;
      const weight=matches.reduce((n,w)=>n+Math.log(1+docs.length/counts.get(w)),0);
      const score=weight/(1+.06*d.keys.length)+(exactSymbol?12:0)+(d.question?3:0)+(d.tab===calc.tab?0.5:0);
      if (score>max) { best=d; max=score; }
    }
    return best;
  }
  function diagnostics() {
    const calc=readCalculation();
    if (!calc) {
      message('Сейчас нет готового расчёта. Давай начнём с исходных данных и проверим, какие поля подсвечены.');
      return suggest('Исходные данные',()=>jumpAndHide('params'));
    }
    const checks=reports(calc.R).flatMap(s=>s.items.filter(it=>it.k==='check' && typeof it.ok==='boolean').map(it=>({tab:s.tab,it})));
    const failed=checks.filter(c=>!c.it.ok);
    if (failed.length) {
      const first=failed[0], where=textOf(rail(first.tab)?.querySelector('.t'));
      message('Не прошли '+failed.length+' из '+checks.length+' проверок. Начни с раздела «'+where+'».'+
        (first.it.t?'\n'+cleanText(first.it.t):''));
      return suggest('К первой проверке',()=>{
        jumpAndHide(first.tab);
        requestAnimationFrame(()=>{const el=$('#main .check.bad'); if (el) reveal(el);});
      });
    }
    message(checks.length ? 'По встроенным проверкам всё сходится. Пройдено '+checks.length+' из '+checks.length+'. Ещё сверь исходные данные с заданием.' :
      'В этой работе нет отдельных проверок с отметкой «пройдено». Скинь название величины, по которой у тебя расхождение.');
    return true;
  }
  function jumpAndHide(tab) { hide(); jump(tab); }

  function findTopics(q,app) {
    const matches=[];
    for (const [site,items] of Object.entries(topics)) {
      for (const topic of items) {
        const hit=q.match(topic.match);
        if (!hit) continue;
        const words=keyWords(topic.label);
        const shared=keyWords(q).filter(w=>words.includes(w)).length;
        matches.push({site,topic,score:(site===app?20:0)+Math.min(hit[0].length,24)/5+shared});
      }
    }
    // Уникальное длинное слово из заголовка допускает одну опечатку.
    if (!matches.length) {
      const words=keyWords(q).filter(w=>w.length>=6);
      for (const [site,items] of Object.entries(topics)) {
        for (const topic of items) {
          for (const w of keyWords(topic.label)) {
            if (w.length<6 || !words.some(word=>classify.distance(word,w)===1)) continue;
            matches.push({site,topic,score:site===app?20:1});
            break;
          }
        }
      }
    }
    matches.sort((a,b)=>b.score-a.score);
    return matches;
  }
  function showTopic(entry,mode,q) {
    const {site,topic}=entry;
    const calc=site===current ? readCalculation() : null;
    const query=q || memory.query || '';
    const tab=calc && topic.tabFor ? topic.tabFor(calc.P,calc.R) : topic.tab;
    const value=calc ? topic.value?.(calc.P,calc.R,query) : null;
    const data=value ? variantLabel(calc.P)+'. '+value : '';
    const same=memory.topic?.topic===topic;
    memory.topic=entry;
    memory.query=query;
    memory.mode=mode;
    memory.quiz=null;
    delete state.lastGuide;
    const explanation=mode==='why'?(same?'':topic.brief+'\n\n')+topic.why:mode==='simple'?topic.simple:topic.brief;
    if (mode==='value' && !data) {
      if (site!==current) {
        message('Для чисел нужен открытый расчёт. Зайди в «'+names[site]+'» и выбери свой вариант.'+(same?'':'\n'+topic.brief));
      } else {
        message(!calc ? 'У меня пока нет результата. Проверь исходные данные и попробуй снова.' :
          'В этом варианте отдельного значения для «'+topic.label+'» нет.'+(same?'':'\n'+topic.brief));
      }
    } else {
      const answer=mode==='value' ? data : explanation;
      message(answer+(data && !same && mode==='brief' && answer.length+data.length<450?'\n\n'+data:''));
    }
    const actions=[];
    if (mode!=='simple' && topic.simple) actions.push(['Проще','Объясни попроще']);
    if (mode!=='why' && topic.why) actions.push(['Почему?','А почему?']);
    if (data && mode!=='value' && (same || mode!=='brief' || topic.brief.length+data.length>=450)) actions.push(['Мои числа','А у меня сколько?']);
    if (site===current && tab && rail(tab)) {
      const title=rail(tab).hidden?'Состав работ':textOf(rail(tab).querySelector('.t'));
      actions.push(['К разделу · '+title,()=>jumpAndHide(tab),'action']);
    } else if (site!==current) actions.push(['Открыть · '+names[site],()=>location.assign(page(site)),'action']);
    if (actions.length) options(actions);
    return true;
  }

  function science(q, prediction) {
    const calc=readCalculation();
    const follow=/^(?:ну |ок |а |и |так |давай |тогда |это )*(?:почему|зачем|поясни|откуда(?: это| цифры| число| числа| они)?|какая формула|как (?:это |его |ее )?(?:получили|получилось|считается|посчитать|рассчитать)|поподробнее|подробнее|объясни(?: еще раз| подробнее)?|по[- ]?другому|объясни (?:по)?проще|по[- ]?простому|попроще|проще|не понял[а]?|ниче не понял|в двух словах|короче|сколько|какое значение|(?:что |сколько )?у меня(?: то| сколько| что| какое| какая| какой| какие| как)?|мои (?:числа|значения)|в моем варианте|у меня в варианте|где (?:это|посмотреть|смотреть)|покажи(?: раздел)?)[.?!, ]*$/.test(q);
    const mode=/проще|простому|не понял|по[- ]?другому|двух слов|короче|пальцах|простыми словами/.test(q)?'simple':
      /почему|зачем|нах[уе]я|откуда|подробн|формул|как (?:его |ее |это )?(?:рассчит|посчит|счит|вычисл|получ|подоб|выбр)/.test(q)?'why':
      /у меня|мой |мо[яие] |моем вариант|сколько|чему рав|как(?:ой|ое|ая|ие|ов)|значени|цифр|числа|подобран|получил|итоге|превыш/.test(q)?'value':'brief';
    if (memory.topic && (follow || /^(?:а |ну |ок )?(?:почему (?:именно )?(?:так|он|она|оно|этот|такая|столько)|из-за чего|что это значит|по человечески|еще проще|на пальцах|объясни на пальцах|можно проще|откуда (?:такие |эти )?(?:данные|значения|цифры)|сколько у меня получилось|покажи мои числа)[?!. ]*$/.test(q))) {
      if (/где|покажи/.test(q)) {
        const {site,topic}=memory.topic;
        const tab=calc && site===current && topic.tabFor ? topic.tabFor(calc.P,calc.R) : topic.tab;
        if (site===current && tab && rail(tab)) doAction(tab,site);
        else suggest('Открыть · '+names[site],()=>location.assign(page(site)));
        return true;
      }
      return showTopic(memory.topic,/пальцах|человечески/.test(q)?'simple':mode==='brief' ? 'why':mode);
    }
    if (memory.topic?.site===ECO && /^(?:а |для |по )*(?:пыл[ьи]|so[2₂]|no[2₂]|co|аммиак[уа]?|nh[3₃])[ ?.]*$/.test(q))
      return showTopic(memory.topic,'value',q);
    if (/проверь (?:мой )?расчет|все (?:ли )?(?:сходится|верно|правильно)|какие проверки|прошли ли провер|есть ли ошибк|что не прошло/.test(q) && !home) return diagnostics();
    const loc=/где (?!максим)|куда (?:наж|зай|впис)|пункт|откры|открой|найди (?:раздел|вкладк)|скач|титул|отчет|файл|методичк|сохранен|чертеж|разрез|как поменять|как измен|загруз|ссылк|обратн.*связ(?![а-я]* по скорост)|сообщить об ошибке|не открыв|не работа|вылета|глючит|не груз|не кача|сайт|кнопк|матлаб|simulink|matlab/.test(q);
    if (loc || /(?:вариант[ауе]?|задани[ея]|по списку|лр|этап)\s*№?\s*\d|\d+\s*(?:вариант|по списку)|\d[.,]\d/.test(q)) return false;
    const question=/как|ч[тео]|зачем|почему|смысл|тако|объясн|подскаж|поясни|чем|чему|сколько|откуда|расскажи|мой |моя |мои |у меня|прост|разбер|перевед|формул|разниц|различ|отлич|[?]|показ|знаешь|значит/.test(q);
    if (!question && (prediction.app && !calc || /\d/.test(q) && !/[a-z][0-9]/.test(q) || prediction.intent)) return false;
    if (!/[а-яa-z]{2}/.test(q)) return false;
    const explicit=/сапр|электропривод/.test(q)?SAPR:/курсов|редуктор/.test(q)?OP:/робот|балансир/.test(q)?ROBOT:/эколог/.test(q)?ECO:null;
    const app=explicit || state.app || memory.topic?.site || prediction.app;
    const matches=findTopics(q,app);
    if (matches.length) {
      if (!app && matches.some(m=>m.site!==matches[0].site && m.score>=matches[0].score-1.6)) {
        message('Уточни, про какую работу речь?');
        const bySite=new Map();
        for (const m of matches) if (!bySite.has(m.site)) bySite.set(m.site,m);
        options([...bySite].map(([s,m])=>[names[s],()=>{clearOptions();showTopic(m,mode,q);}]));
        return true;
      }
      const top=matches[0];
      if (!question && current!==top.site) return false;
      const nextMode=mode==='value' && current!==top.site && !/у меня|мо[ейия] |сколько/.test(q)?'brief':mode;
      return showTopic(top, nextMode,q);
    }
    if (!question || !calc || prediction.intent==='feedback' || /вариант|предмет|по списку|ответ|итог|результат/.test(q)) return false;
    const hit=reportHit(q,calc);
    if (!hit) return false;
    memory.topic=null;
    message(hit.brief+(hit.value?'\n'+variantLabel(calc.P)+'. '+hit.symbol+' = '+hit.value+'.':''));
    return suggest('Открыть · '+(hit.heading || textOf(rail(hit.tab)?.querySelector('.t'))),()=>jumpAndHide(hit.tab));
  }
  // Короткие уточнения относятся к последнему вопросу в этой вкладке.
  // Вне чата храним только настройки, без имени и текста разговора.
  function askTopic() {
    const site=state.app || memory.topic?.site;
    const examples={
      [OP]:['Почему именно этот двигатель?','Какой крутящий момент на выходе?','Что такое КПД?'],
      [ROBOT]:['Почему робот падает?','Что такое LQR?','Зачем нужны Q и R?'],
      [SAPR]:['Какие ЛР мне делать?','Какой двигатель у меня?','Что такое ПИД?'],
      [ECO]:['Чем ПДВ отличается от ПДК?','Есть ли превышение ПДК?','Какой экономический ущерб?']
    };
    const queries=examples[site] || ['Объясни КПД','Что такое LQR?','Где скачать отчёт?'];
    options(queries.map(s=>[s,s]));
  }
  function quiz(site) {
    if (!site) {
      message('По какой работе тебя погонять?');
      options(Object.entries(names).map(([id,label])=>[label,()=>{clearOptions();quiz(id);}]));
      return true;
    }
    const pool=topics[site];
    const calc=site===current && readCalculation();
    const available=pool.filter(t=>!calc || !t.value || t.value(calc.P,calc.R,'')!=null);
    const all=available.length ? available : pool;
    let left=all.filter(t=>!memory.seen.has(t));
    if (!left.length) {memory.seen.clear();left=all;}
    const topic=left[Math.floor(Math.random()*left.length)];
    memory.seen.add(topic);
    memory.quiz={site,topic};
    memory.topic=null;
    message('Вопрос на защите по теме «'+topic.label+'». Как бы ты объяснил её одногруппнику за полминуты?');
    options([['Показать ответ','Покажи ответ'],['Другой вопрос','Следующий вопрос']]);
    return true;
  }
  function quizReply() {
    const {site,topic}=memory.quiz;
    message('Я бы ответил так.\n'+topic.brief);
    memory.topic={site,topic};
    memory.query='';
    memory.quiz=null;
    options([['Проще','Объясни проще'],['Следующий вопрос','Следующий вопрос']]);
    return true;
  }

  // Калькулятор принимает только числа и арифметические операции.
  function arithmetic(q) {
    const exp=q.replace(/^(?:(?:сколько(?: будет)?|посчитай|вычисли|чему равно|реши)\s*)/,'')
      .replace(/[\s=?]+$/,'').replace(/,/g,'.').replace(/[xх×·]/g,'*')
      .replace(/÷/g,'/').replace(/−/g,'-').trim();
    const percent=exp.match(/^(\d+(?:\.\d+)?)\s*%\s*от\s*(-?\d+(?:\.\d+)?)$/);
    if (percent) { message(exp+' = '+fmt(+percent[1]*Number(percent[2])/100,8));return true; }
    if (!/^[\d+\-*/().\s]+$/.test(exp) || !/\d\s*[+*/-]\s*[(\d-]/.test(exp) ||
        exp.length>120 || /[0-9.]\s+[0-9.]/.test(exp)) return false;
    const toks=exp.match(/\d+(?:\.\d+)?|[^\s]/g);
    let pos=0;
    function atom(){
      const t=toks[pos++];
      if (t==='-') return -atom();
      if (t==='(') { const n=sum(); return toks[pos++]===')'?n:NaN; }
      return Number(t);
    }
    function product(){
      let n=atom();
      while (toks[pos]==='*'||toks[pos]==='/') n=toks[pos++]==='*'?n*atom():n/atom();
      return n;
    }
    function sum(){
      let n=product();
      while (toks[pos]==='+'||toks[pos]==='-') n+=toks[pos++]==='+'?product():-product();
      return n;
    }
    const n=sum();
    if (pos!==toks.length || Number.isNaN(n)) return false;
    message(Number.isFinite(n) ? exp.replace(/\./g,',')+' = '+fmt(n,9) : 'Проверь делитель и размер чисел. Конечного результата тут нет.');
    return true;
  }

  function talk(text,q,previous) {
    const plain=q.replace(/[,!?….)]+/g,' ').replace(/\s+/g,' ').trim();
    function say(line, keep=true) {
      message(line);
      if (keep && previous) { suggested=previous; options([previous]); }
      return true;
    }
    const name=memory.name?', '+memory.name:'';
    const intro=text.match(/^(?:меня зовут|зови меня|можешь звать меня)\s+([а-яёa-z][а-яёa-z-]{1,23})[!. ]*$/i);
    if (intro) {
      memory.name=intro[1][0].toUpperCase()+intro[1].slice(1);
      return say('Договорились, '+memory.name+' 🤝 Чем помочь?');
    }
    if (/^(?:а )?(?:как меня зовут|ты помнишь мое имя|помнишь как меня зовут|кто я)$/.test(plain))
      return say(memory.name?'Ты '+memory.name+' 🙂':'Ты пока не представился. Как тебя звать?');
    if (/^(?:ну |йо |привет |дарова |ку )?(?:че|чо|что) (?:там|как|делаешь|по чем|происходит|нового|за движ|там у тебя)(?: бро| бля)?$/.test(plain))
      return say(pick('sup',['Да вот, сижу в углу сайта, жду твоего варианта. А у тебя чё?','Всё по классике. Ты с вопросами, я с формулами. Чё разбираем?']));
    if (/^(?:ну |а )?(?:ты )?(?:че|чо|что) (?:умеешь|можешь)(?: делать| вообще)?$/.test(plain)) {
      message('Могу помочь с вариантом, объяснить расчёт на пальцах или устроить репетицию защиты. Что выбираешь?');
      askTopic();return true;
    }
    if (/^(?:ну |мне |щас |просто |очень )?(?:скучно|грустно|хреново|плохо|хуево|все плохо|все хуево|я устал|я устала|я не вывожу|заебался|заебалась|пиздец)$/.test(plain)) {
      message('Понимаю. Давай пока без формул. Хочешь выговориться или отвлечься на минуту?');
      options([['Давай шутку','Пошути'],['С чего начать?','С чего начать?']]);
      return true;
    }
    if (/^(?:ну |йо |ну че )?(?:приветик|привет|прив|дарова|здарова|здорова|здравствуй(?:те)?|салам|ку|хай|йо|хеллоу|хэллоу|здрасте|добрый (?:день|вечер)|доброе утро|hi|hello|приветствую)(?: бот| бро| друг| чел| брат| тебе)?$/.test(plain))
      return say(pick('hello',['Привет'+name+'! Что сегодня разбираем?','Йо'+name+' 👋 С чем помочь?','Привет'+name+'! Давай, что за задача?']));
    if (/^(?:привет |ну |а )?(?:как (?:у тебя |твои )?(?:дела|делишки|жизнь|сам|настроение|ты)|че (?:как|делаешь|по чем)|что делаешь|ты тут|ты живой|как поживаешь)(?: у тебя| бро| сам)?$/.test(plain))
      return say(pick('status',['На связи. Ты как, уже всё сдал или ещё воюешь с отчётом?','Пока без пересдач, так что нормально 😄 А у тебя как?','Я тут. У тебя чё, дедлайн горит или просто поболтать?']));
    if (/^(?:кто ты|ты кто|ты бот|ты ии|ты живой человек|ты человек|как тебя (?:зовут|звать)|ты настоящий|ты нейросеть|ты чатгпт|на чем ты работаешь)$/.test(plain))
      return say('Я местный бот Студии. Разбираю вопросы прямо в браузере и могу заглянуть в открытый расчёт. Можешь просто написать «почему у меня такие обороты?»');
    if (/^(?:а )?(?:кто (?:тебя |это |сайт )?(?:создал|написал|сделал|разработал)|кто автор|где (?:исходники|репозиторий|гитхаб))/.test(plain)) {
      message('Исходники этой страницы лежат на GitHub у BHY4A.');
      return suggest('Открыть репозиторий ↗',()=>window.open('https://github.com/BHY4A/'+(home?'bhy4a.github.io':current),'_blank','noopener,noreferrer'));
    }
    if (/^(?:(?:да |ну |все |ладно |бля |ок |понял |большое |огромное )*(?:спасибо|благодарю|пасиб|спс|сяб|спасибки|спасиб|мерси|красава|легенда|ты лучший|ты топ|красавчик|от души|харош|хорош|обнял|спас|выручил|ты ахуенный|ты охуенный)(?: большое| огромное| тебе| бро| брат| блин| чел| большое тебе| выручил)*)$/.test(plain))
      return say(pick('thanks',['Да без проблем'+name+' 🤝','Обращайся 😎','На здоровье! Удачи на сдаче.','Да легко'+name+'.']));
    if (/^(?:давай |ну |а )?(?:пошути|рассмеши|шутк[ау]|расскажи (?:анекдот|шутку|прикол)|выдай шутку|скажи что нибудь смешное|еще шутку)$/.test(plain)){
      const funny=['Препод спрашивает, почему в расчёте нет единиц. Потому что за него уже поставили двойку.','Сохранил файл как «финал». Сижу, жду, когда в папке появится «финал_точно_этот_7».','У меня с дедлайном всё взаимно. Я к нему приближаюсь, он ко мне тоже.'];
      if (banter) funny.push('Групповой проект — это когда трое пишут «ну чё там», а четвёртый уже заебался.');
      const joke=pick('joke',funny);
      if (previous) return say(joke);
      message(joke);
      options([['Ещё одну','Ещё шутку'],['К делу','Что ты умеешь?']]);
      return true;
    }
    if (/^(?:а |ну |да |ок |ладно )?(?:понял|поняла|понятно|окей|ясно|ок|норм|нормально|кайф|круто|супер|ахах[а-я]*|лол|хах[а-я]*|имба|класс|база|согласен)$/.test(plain) && !previous)
      return say(pick('ok',['🤝','Окей. Если что, я тут.','Ну и отлично 😎']));
    if (/^(?:о чем мы (?:говорили|болтали)|что я спрашивал|что мы обсуждали|напомни о чем речь|где мы остановились)/.test(plain)) {
      if (memory.topic) return say('Разбирали «'+memory.topic.topic.label+'». Могу объяснить проще или показать числа.');
      if (state.lastGuide) return say('Искали, куда нажать. '+destination(state.lastGuide.id,state.lastGuide.app).text);
      if (state.number!=null) return say('Последний номер, который мы обсуждали, — '+state.number+'.');
      return say('Мы пока не выбрали тему. Давай начнём с предмета.');
    }
    if (/к защите|погоняй|проверь мои знания|задай (?:мне )?вопрос|следующий вопрос|другой вопрос|викторин|тренировк.*защит/.test(q))
      return quiz(classify(q).app || memory.quiz?.site || memory.topic?.site || state.app);
    if (memory.quiz && /^(?:ответ|покажи ответ|не знаю|сдаюсь|хз|подскажи|покажи|какой ответ|как ответить)$/.test(plain)) return quizReply();
    if (/^(?:я )?(?:ниче|ничего|нихуя|нихрена) не (?:понимаю|понял|поняла)|^я (?:тупой|дурак|дебил|туплю)|дедлайн горит|я заебал(?:ся|ась)|помоги с нуля|как начать|с чего начать|с чего начинать/.test(plain)) {
      if (memory.topic && /не понял|не понимаю/.test(q)) return showTopic(memory.topic,'simple');
      message((banter && /нихуя|заебал/.test(q)?'Да, бывает тот ещё гемор. ':'Давай по шагам. ')+
        (home?'Что сдаёшь? Выбери предмет, потом разберёмся с вариантом.':
          'Начни с варианта. Сверь исходные данные с заданием и открой первый раздел расчёта. Потом разберём, какие цифры пойдут в отчёт.'));
      if (home) chooseApp();
      else options([['Параметры','Параметры варианта'],['Мой результат','Покажи результат'],['К отчёту','Где отчёт?']]);
      return true;
    }
    if (/^(?:а |ну )?(?:и )?(?:что дальше|че дальше|дальше|какой следующий шаг|куда дальше)$/.test(plain)) {
      if (previous?.[2]==='solve') return say('Нажми «Открыть расчёт», проверь исходные данные и переходи к расчётам.');
      if (home) {message('Выбери работу и напиши, какой у тебя вариант.');chooseApp();return true;}
      const links=Array.from(document.querySelectorAll('#rail a[data-tab]:not([hidden])'));
      const next=links[links.findIndex(a=>a.getAttribute('aria-current')==='page')+1];
      if (!next) {doAction('report',current); return true;}
      const label=textOf(next.querySelector('.t'));
      message('По порядку дальше идёт «'+label+'». Если тут всё сошлось, можно идти туда.');
      return suggest('К разделу · '+label,()=>{hide();next.click();});
    }
    if (/как (?:ты )?работаешь|что (?:ты )?(?:можешь|умеешь)|какие команды|^помощь$/.test(plain)) {
      message('Могу подобрать вариант, найти файлы, разобрать формулу на твоих числах или погонять перед защитой. После ответа можешь уточнить «почему?» или «а проще?».');
      askTopic();return true;
    }
    return arithmetic(q);
  }

  function trouble(q) {
    const broken=/не (?:скачи|кача|вижу|могу скачать|получается|появл|открыва|запуска|работа|груз|сохраня)|пропал|сломал|ошибк|баг|завис|съехал|слетел/.test(q);
    if (/содержани[ея]|номер.{0,8}страниц|оглавлени/.test(q) && /обнов|съехал|неверн|слетел|ворд|word|не совпад|пусто/.test(q)) {
      message('В Word выдели всё через Ctrl+A и нажми F9. Если Word предложит выбор, обнови оглавление целиком. Проверь номера после пересчёта страниц.');
      return true;
    }
    if (!broken || /сообщ|написать|пожаловаться|репорт|обратн.*связ/.test(q)) return false;
    if (/лр|лабораторн/.test(q) && /не вижу|нет |пропал/.test(q)) { doAction('labs',SAPR);return true; }
    if (/отчет|документ|записк|docx|ворд|word|скачи|кача/.test(q) && !/чертеж|альбом|pdf|матлаб|компас/.test(q)) {
      message('Давай проверим, на чём стопорится. Если нажал на DOCX и ничего не видно, открой загрузки браузера через Ctrl+J. Если Word ругается на файл, скачай его заново и проверь, что загрузка закончилась.');
      options([['Где DOCX?', 'Где скачать отчёт?'],['Съехало оглавление','Как обновить оглавление в Word?'],['Сообщить об ошибке',startFeedback]]);
      return true;
    }
    if (/сохранен|слетел вариант|пропал расчет/.test(q)) {
      message('Открой сайт в том же браузере и профиле, где работал. Проверь автосохранение и слоты. Если экспортировал JSON, выбери «Импорт из файла».');
      options([['Сохранения','Где сохранения?'],['Импорт','Где импорт?'],['Сообщить об ошибке',startFeedback]]);
      return true;
    }
    message('На каком шаге всё сломалось? Можешь выбрать, с чем проблема, или сразу составить сообщение разработчикам.');
    options([['Скачать отчёт','Не скачивается отчёт'],['Сохранения','Пропали сохранения'],['Сообщить об ошибке',startFeedback]]);
    return true;
  }
  function help() {
    message('Подберу вариант, покажу результат и подскажу, куда нажать. Спроси «Где скачать отчёт?», «Куда вписать ФИО?» или «Где методичка?».');
    if (home) chooseApp();
    else options([['Где отчёт?', 'Где скачать отчёт?'],['Результат','Результат'],['Методичка','Методичка'],['Сохранения','Сохранения']]);
  }

  // Классификатор определяет тему, но числа читаем и проверяем отдельно.
  function answer(text) {
    const yes = suggested;
    clearOptions();
    message(text,true);
    const q = text.toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ').trim();
    if (/^(сначала|начать заново|начни сначала|сброс|отмена|заново)[.!]?$/.test(q)) return newChat();
    if (/^(закрой|сам пойду|пока|нет,? спасибо)[.!]?$/.test(q)) return hide(true);
    if (feedback && feedback !== 'choose') return draft(text);
    if (feedback === 'choose') {
      feedback = /ошиб|не работа|баг/.test(q) ? 'Ошибка' : 'Идея';
      return draft(text);
    }
    if (yes && /^(да|ага|угу|го|погнали|открой|открыть|поехали|реши|давай|ок|хорошо)[.!]?$/.test(q)) return yes[1]();
    if (/без подколов|не груби|без мата|не матерись|не оскорбляй|включи подколы|верни подколы|можно материться|включи мат/.test(q)) {
      banter = /включи|верни|можно материться/.test(q);
      remember(banterKey,banter ? 'on' : 'off');
      message(banter ? 'Окей, снова можно поугарать.' : 'Договорились, дальше без мата и подколов.');
      if (yes) { suggested = yes; options([yes]); }
      return;
    }
    const reply = comeback(q);
    if (reply) {
      message(reply);
      log.lastElementChild.classList.add('sc-joke');
    }
    if (talk(text,q,yes) || explain(q, yes)) return;
    const prediction = classify(q);
    const intent = /какой (у меня )?(сейчас )?вариант|мой вариант$/.test(q) ? 'result' : prediction.intent;
    if (memory.quiz && !/[?]|где|скач|вариант|открой|почему|объясн|подскажи|покажи|како|файл|отчет/.test(q) &&
        !intent && !reply && q.split(' ').length>=3) return quizReply();
    if (!reply || /[?]|где|помог|как|объясн|почему|како|чему|у меня|покаж|формул/.test(q)) {
      if (science(q,prediction)) return;
    }
    if (trouble(q)) return;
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
      message('Привет! Что разбираем?');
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
      message('Уточни один номер варианта. Для курсового проекта можно написать «задание 1, вариант 9».');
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
      if (Number(lab)<1 || Number(lab)>6) return message('Лабораторные работы по электроприводу идут с 1 по 6. Уточни номер.');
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
    message(pick('unknown',['Не совсем понял. Скинь название формулы или скажи, что хочешь найти на сайте.',
      'Тут я не уверен. Перефразируй в двух словах? Вот что, например, могу разобрать.']));
    askTopic();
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
