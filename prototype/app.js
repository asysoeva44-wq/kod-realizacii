/* Кликабельный прототип мини-приложения «Код реализации».
   Не подключён к Telegram: всё состояние живёт в памяти страницы. */
(function () {
  const $view = document.getElementById('view');
  const $main = document.getElementById('mainbtn');
  const $tabs = document.getElementById('tabbar');
  const $toast = document.getElementById('toast');
  const $device = document.getElementById('device');

  const DISCLAIMER = 'Информационно-развлекательный характер. Не является медицинской, психологической или финансовой консультацией.';

  const PRODUCTS = {
    full: {
      icon: '📜', title: 'Полный разбор «Деньги и предназначение»', price: 690, stars: 390,
      short: 'Денежный блок, твой канал дохода и план на 30 дней',
      items: ['Твой денежный блок и как с ним работать', 'Канал дохода: через что к тебе приходят деньги', 'Сильные стороны, на которые стоит опираться', 'План на 30 дней: 4 недели, по одному шагу', 'Голосовое от нумеролога с комментарием'],
      reviews: [['Наконец поняла, почему мне так тяжело на нынешней работе. План на месяц — самое ценное.', 'Ирина, 36'], ['Коротко, по делу, без воды. Прочитала и сразу записалась на консультацию.', 'Алёна, 31']],
    },
    forecast: {
      icon: '🗓', title: 'Прогноз на 2027', price: 1490, stars: 840, badge: 'сезон',
      short: 'Твой личный год: на что опираться и куда вкладывать силы',
      items: ['Энергия твоего 2027 года', 'Сильные месяцы для денег и новых проектов', 'Где быть осторожной', 'Фокус на каждый квартал'],
      reviews: [['Повесила себе на холодильник фокусы по кварталам :)', 'Марина, 29'], ['Подарила подруге на Новый год — она в восторге.', 'Дарья, 41']],
    },
    consult: {
      icon: '💬', title: 'Личная консультация', price: 6000, cardOnly: true,
      short: '90 минут онлайн + письменный план на год',
      items: ['Разбор твоей матрицы с фокусом на деньги и работу', 'Ответы на твои вопросы — вживую', 'Письменный план на год после встречи', 'Запись встречи остаётся у тебя'],
      reviews: [['Пришла с вопросом «уходить ли с работы» — ушла с планом на полгода.', 'Екатерина, 38'], ['Очень бережно и конкретно. Без мистики, по делу.', 'Наталья, 44']],
    },
    course: { icon: '🎓', title: 'Курс «Деньги по матрице»', soon: true, short: 'Групповой курс: учимся работать со своей денежной энергией' },
  };

  const state = {
    screen: 'welcome', tab: 'code',
    name: '', dateStr: '', phone: '', subscribed: false, consent: false,
    matrix: null, bought: { full: false, forecast: false }, booking: null,
    partner: { name: '', dateStr: '', result: null },
    productId: null, payMethod: null, voicePlaying: false,
    bookDay: 0, bookSlot: null, waitlist: false,
  };

  const DATE_ERR = 'Дата должна быть между 1920 годом и сегодня';
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function bindDate(input, errEl, onValue) {
    const valid = () => !!window.Matrix.parseDate(input.value);
    const update = () => { onValue(input.value); if (valid() || !input.value) errEl.hidden = true; };
    input.oninput = update;
    input.onchange = update;
    input.onblur = () => { errEl.hidden = !input.value || valid(); };
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rub = n => n.toLocaleString('ru-RU') + ' ₽';
  const A = n => window.ARCANA[n];
  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const WD = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

  function toast(msg) {
    $toast.textContent = msg;
    $toast.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => $toast.classList.remove('show'), 2000);
  }

  function go(screen, opts = {}) {
    Object.assign(state, opts);
    state.screen = screen;
    render();
    $view.scrollTop = 0;
  }

  /* ---------- tab bar ---------- */
  const ICONS = {
    code: '<svg viewBox="0 0 24 24"><path d="M12 3l8.5 9L12 21 3.5 12z"/><circle cx="12" cy="12" r="2.2"/></svg>',
    energy: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg>',
    pair: '<svg viewBox="0 0 24 24"><circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/></svg>',
    shop: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 016 0v2"/></svg>',
    profile: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  };
  const TABS = [['code', 'Мой код', 'result'], ['energy', 'Энергия', 'energy'], ['pair', 'Пара', 'pair'], ['shop', 'Витрина', 'shop'], ['profile', 'Профиль', 'profile']];

  function renderTabs() {
    const show = !!state.matrix && !['calc', 'pay', 'external', 'paid'].includes(state.screen);
    $tabs.hidden = !show;
    if (!show) return;
    $tabs.innerHTML = TABS.map(([id, label, scr]) =>
      `<button class="tab ${state.tab === id ? 'active' : ''}" data-tab="${id}" data-scr="${scr}">${ICONS[id]}${label}</button>`).join('');
    $tabs.querySelectorAll('.tab').forEach(b => b.onclick = () => go(b.dataset.scr, { tab: b.dataset.tab }));
  }

  function mainButton(text, action, enabled = true) {
    $main.innerHTML = text ? `<button class="mainbtn" ${enabled ? '' : 'disabled'}>${text}</button>` : '';
    if (text) $main.firstChild.onclick = () => enabled && action();
  }

  /* ---------- matrix svg ---------- */
  function matrixSVG(m) {
    const P = { A: [32, 150], B: [150, 32], C: [268, 150], D: [150, 268], F: [66, 66], G: [234, 66], H: [234, 234], I: [66, 234], E: [150, 150] };
    const L = { A: 'день', B: 'месяц', C: 'год', D: 'итог', H: 'деньги' };
    const line = (a, b) => `<line class="ln" x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}"/>`;
    const lines = [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'], ['F', 'G'], ['G', 'H'], ['H', 'I'], ['I', 'F'], ['A', 'C'], ['B', 'D'], ['F', 'H'], ['G', 'I']].map(p => line(...p)).join('');
    const nodes = Object.keys(P).map(k => {
      const cls = k === 'E' ? 'center' : k === 'H' ? 'money' : '';
      const r = k === 'E' ? 26 : 20;
      const lbl = L[k] ? `<text class="lbl" x="${P[k][0]}" y="${P[k][1] + (k === 'B' ? -26 : 33)}">${L[k]}</text>` : '';
      return `<g class="node ${cls}"><circle cx="${P[k][0]}" cy="${P[k][1]}" r="${r}"/><text x="${P[k][0]}" y="${P[k][1]}">${m[k]}</text></g>${lbl}`;
    }).join('');
    return `<svg class="matrix-svg" viewBox="0 0 300 310" role="img" aria-label="Матрица судьбы">${lines}${nodes}</svg>`;
  }

  /* ---------- screens ---------- */
  const screens = {};

  screens.welcome = () => {
    $view.innerHTML = `
      <div class="center">
        <div class="hero-avatar">
          <svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="24" r="11" fill="#FFF7FB" opacity=".9"/><path d="M12 58c2-12 10-18 20-18s18 6 20 18" fill="#FFF7FB" opacity=".9"/></svg>
          <span class="badge">✦</span>
        </div>
        <p class="caption">твой нумеролог · здесь будет фото</p>
        <p class="eyebrow mt16">Матрица судьбы</p>
        <h1 class="mt8">Узнай свой денежный код</h1>
        <p class="muted mt12">По дате рождения покажу, где твои деньги, в чём твоя сила и что мешает расти.</p>
      </div>
      <ul class="benefits">
        <li><span class="ic">✦</span><div><b>Твой денежный код</b><span>Через что к тебе приходят деньги</span></div></li>
        <li><span class="ic">◈</span><div><b>Сильные стороны</b><span>На что опираться в работе</span></div></li>
        <li><span class="ic">☼</span><div><b>Энергия каждого дня</b><span>Короткая подсказка по твоей матрице</span></div></li>
      </ul>
      <p class="disclaimer">Бесплатно · 1 минута · ${DISCLAIMER}</p>`;
    mainButton('Рассчитать бесплатно', () => go('input'));
  };

  screens.input = () => {
    const parsed = window.Matrix.parseDate(state.dateStr);
    const dateErr = state.dateStr && !parsed;
    const valid = state.name.trim() && parsed && state.subscribed && state.consent;
    $view.innerHTML = `
      <button class="back" data-go="welcome">‹ Назад</button>
      <h2>Давай познакомимся</h2>
      <p class="muted mt8">Нужны только имя и дата рождения.</p>
      <div class="field"><label for="fName">Имя</label><input id="fName" type="text" placeholder="Как к тебе обращаться" value="${esc(state.name)}" autocomplete="given-name"></div>
      <div class="field"><label for="fDate">Дата рождения</label><input id="fDate" type="date" min="1920-01-01" max="${todayISO()}" value="${esc(state.dateStr)}">
        <p class="err" id="dateErr" ${dateErr ? '' : 'hidden'}>${DATE_ERR}</p></div>
      <div class="field"><label for="fPhone">Телефон <span class="muted">(по желанию)</span></label><input id="fPhone" type="tel" placeholder="+7" value="${esc(state.phone)}" autocomplete="tel">
        <p class="hint">🎁 Оставь номер — пришлю голосовое с разбором твоего кода</p></div>
      <div class="sub-row">
        <span class="ch-ava">КР</span>
        <div class="txt"><b>Канал «Код реализации»</b>Подписка открывает бесплатный расчёт</div>
        <button class="pill-btn ${state.subscribed ? 'done' : ''}" id="subBtn">${state.subscribed ? '✓ Ты в канале' : 'Подписаться'}</button>
      </div>
      <label class="check"><input type="checkbox" id="fConsent" ${state.consent ? 'checked' : ''}><span>Согласна на обработку персональных данных и принимаю <a href="#" data-toast="Здесь будет политика обработки данных">политику конфиденциальности</a></span></label>`;
    const upd = () => screens.input.refresh();
    const fName = $view.querySelector('#fName');
    fName.oninput = e => { state.name = e.target.value; refreshBtn(); };
    // Дату не перерисовываем на каждом символе: иначе год нельзя набрать с клавиатуры
    bindDate($view.querySelector('#fDate'), $view.querySelector('#dateErr'), v => { state.dateStr = v; refreshBtn(); });
    $view.querySelector('#fPhone').oninput = e => { state.phone = e.target.value; };
    $view.querySelector('#fConsent').onchange = e => { state.consent = e.target.checked; refreshBtn(); };
    $view.querySelector('#subBtn').onclick = () => { if (!state.subscribed) { state.subscribed = true; toast('Подписка проверена ✓'); upd(); } };
    function refreshBtn() {
      const ok = state.name.trim() && window.Matrix.parseDate(state.dateStr) && state.subscribed && state.consent;
      mainButton('Рассчитать мой код', startCalc, !!ok);
    }
    refreshBtn();
    if (!valid && !state.name) fName.focus({ preventScroll: true });
  };
  screens.input.refresh = () => { const y = $view.scrollTop; screens.input(); bindCommon(); $view.scrollTop = y; };

  function startCalc() {
    const d = window.Matrix.parseDate(state.dateStr);
    state.matrix = window.Matrix.calcMatrix(d.day, d.month, d.year);
    go('calc');
  }

  screens.calc = () => {
    $view.innerHTML = `
      <div class="calc">
        <svg viewBox="0 0 300 300" fill="none" stroke="var(--plum)" stroke-width="2">
          <path class="draw" d="M32 150L150 32L268 150L150 268Z"/>
          <path class="draw" d="M66 66H234V234H66Z" style="animation-delay:.4s"/>
          <path class="draw" d="M32 150H268M150 32V268M66 66L234 234M234 66L66 234" stroke="var(--gold)" stroke-width="1" style="animation-delay:.8s"/>
          <circle class="draw" cx="150" cy="150" r="26" fill="none" style="animation-delay:1.2s"/>
        </svg>
        <p class="calc-step" id="calcStep">Считаю энергии дня рождения…</p>
      </div>`;
    mainButton('');
    const steps = ['Считаю энергии дня рождения…', 'Ищу твой денежный канал…', 'Готовлю разбор…'];
    let i = 0;
    const t = setInterval(() => {
      i++;
      const el = document.getElementById('calcStep');
      if (!el || state.screen !== 'calc') return clearInterval(t);
      if (i < steps.length) el.textContent = steps[i];
      else { clearInterval(t); go('result', { tab: 'code' }); }
    }, 900);
  };

  function plan30(m) {
    return [
      ['Неделя 1', A(m.money).advice],
      ['Неделя 2', A(m.E).advice],
      ['Неделя 3', A(m.moneyBlock).advice],
      ['Неделя 4', 'Предложи свою услугу или назови новую цену хотя бы одному человеку.'],
    ];
  }

  screens.result = () => {
    const m = state.matrix, money = A(m.money), center = A(m.E), block = A(m.moneyBlock);
    const open = state.bought.full;
    const lockedCard = (title, body) => open
      ? `<div class="card unlocked"><p class="eyebrow">${title}</p>${body}</div>`
      : `<div class="card locked"><p class="eyebrow">${title}</p><div class="blur">${body}</div>
          <div class="lock"><span class="ic">🔒</span><span>В полном разборе</span></div></div>`;
    $view.innerHTML = `
      <p class="eyebrow">${esc(state.name)}, вот твоя матрица</p>
      <h2 class="mt8">Твой денежный код</h2>
      <div class="card mt16">
        ${matrixSVG(m)}
        <div class="legend"><span><i style="background:var(--plum)"></i>центр личности</span><span><i style="background:var(--gold)"></i>денежный канал</span></div>
      </div>
      <div class="card">
        <div class="code-big"><span class="code-num">${m.money}</span><div><p class="eyebrow">Денежный аркан</p><h3>${money.name}</h3></div></div>
        <p class="mt12">${money.money}</p>
        <div class="voice ${state.voicePlaying ? 'playing' : ''}" id="voice">
          <button class="play" aria-label="Прослушать">${state.voicePlaying ? '❚❚' : '▶'}</button>
          <div class="wave">${Array.from({ length: 28 }, (_, i) => `<i style="height:${30 + Math.abs(Math.sin(i * 1.7)) * 70}%;animation-delay:${i * 40}ms"></i>`).join('')}</div>
          <span class="time">0:47</span>
        </div>
        <p class="small muted mt8">Голосовое от нумеролога: что значит твой код</p>
      </div>
      <div class="card card-plum">
        <p class="eyebrow">Центр личности · ${m.E}</p>
        <h3 class="mt8">${center.name}</h3>
        <p class="muted mt8">Твои сильные стороны:</p>
        <div class="chips">${center.strengths.map(s => `<span class="chip">${s}</span>`).join('')}</div>
      </div>
      ${lockedCard('Денежный блок · ' + m.moneyBlock, `<h3 class="mt8">${block.name}</h3><p class="mt8">Деньги застревают, когда ты не опираешься на эту энергию: ${block.strengths.join(', ').toLowerCase()}. Если её подавлять, появляется знакомое «работаю много, а денег нет».</p><p class="mt8 small muted">Что делать: ${block.advice}</p>`)}
      ${lockedCard('Твой канал дохода', `<p class="mt8">Опирайся на: ${money.strengths.join(', ').toLowerCase()}. Лучше всего тебе подходят занятия, где это нужно каждый день.</p>`)}
      ${lockedCard('План на 30 дней', plan30(m).map(([w, t]) => `<div class="week"><b>${w}</b><span>${t}</span></div>`).join(''))}
      ${open ? `<div class="card mt12 center"><p>Хочешь разобрать свою ситуацию вживую?</p><button class="pill-btn mt12" data-product="consult">Записаться на консультацию</button></div>` : ''}
      <p class="disclaimer">${DISCLAIMER}</p>`;
    $view.querySelector('#voice .play').onclick = () => {
      state.voicePlaying = !state.voicePlaying;
      $view.querySelector('#voice').classList.toggle('playing', state.voicePlaying);
      $view.querySelector('#voice .play').textContent = state.voicePlaying ? '❚❚' : '▶';
    };
    // Кнопка ведёт к следующему некупленному шагу воронки
    if (open && !state.bought.forecast) mainButton('Прогноз на 2027 — 1 490 ₽', () => go('product', { productId: 'forecast', tab: 'shop' }));
    else if (open && !state.booking) mainButton('Записаться на консультацию', () => go('product', { productId: 'consult', tab: 'shop' }));
    else if (open) mainButton('Энергия дня', () => go('energy', { tab: 'energy' }));
    else mainButton('Открыть полный разбор за 690 ₽', () => go('product', { productId: 'full' }));
  };

  screens.energy = () => {
    const m = state.matrix, today = new Date();
    const n = window.Matrix.dayEnergy(m.E, today), a = A(n);
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today); d.setDate(today.getDate() + i);
      return `<div class="day ${i === 0 ? 'today' : ''}">${WD[d.getDay()]}<b>${window.Matrix.dayEnergy(m.E, d)}</b></div>`;
    }).join('');
    $view.innerHTML = `
      <p class="eyebrow">${today.getDate()} ${MONTHS[today.getMonth()]}</p>
      <h2 class="mt8">Энергия дня</h2>
      <div class="card card-plum energy-hero mt16">
        <div class="energy-num">${n}</div>
        <h3 class="mt8">${a.name}</h3>
        <p class="muted mt8">По твоей личной матрице</p>
      </div>
      <div class="card"><p class="eyebrow">Действие на сегодня</p><p class="mt8">${a.advice}</p></div>
      <div class="card"><p class="eyebrow">Что поможет</p><div class="chips">${a.strengths.map(s => `<span class="chip">${s}</span>`).join('')}</div></div>
      <p class="eyebrow mt24">Твоя неделя</p>
      <div class="days">${days}</div>
      <p class="small muted mt12">Каждое утро бот пришлёт энергию дня в Telegram.</p>
      <p class="disclaimer">${DISCLAIMER}</p>`;
    mainButton('Напоминать каждое утро', () => toast('Готово: энергия дня — каждое утро в 8:00'));
  };

  screens.pair = () => {
    const p = state.partner;
    const parsed = window.Matrix.parseDate(p.dateStr);
    let res = '';
    if (p.result) {
      const { score, pair } = p.result, a = A(pair);
      const C = 2 * Math.PI * 64;
      res = `
        <div class="card mt16 center">
          <div class="score-ring"><svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="64" stroke="var(--line)" stroke-width="10" fill="none"/>
            <circle cx="75" cy="75" r="64" stroke="var(--gold)" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - score / 100)}"/></svg>
            <span class="val">${score}%</span></div>
          <p class="eyebrow mt12">Энергия пары · ${pair}</p><h3 class="mt8">${a.name}</h3>
        </div>
        <div class="card">
          <p class="eyebrow">Вместе вы</p>
          ${a.strengths.map(s => `<div class="thesis">${s}</div>`).join('')}
          <p class="small muted mt8">Подсказка для пары: ${a.advice.charAt(0).toLowerCase() + a.advice.slice(1)}</p>
        </div>`;
    }
    $view.innerHTML = `
      <p class="eyebrow">Совместимость</p>
      <h2 class="mt8">Как ваши энергии работают вместе</h2>
      <p class="muted mt8">Для пары, подруги или делового партнёра.</p>
      <div class="field"><label for="pName">Имя</label><input id="pName" type="text" placeholder="Кого проверяем" value="${esc(p.name)}"></div>
      <div class="field"><label for="pDate">Дата рождения</label><input id="pDate" type="date" min="1920-01-01" max="${todayISO()}" value="${esc(p.dateStr)}">
        <p class="err" id="pDateErr" ${p.dateStr && !parsed ? '' : 'hidden'}>${DATE_ERR}</p></div>
      <div id="pairRes">${res}</div>
      <p class="disclaimer">${DISCLAIMER}</p>`;
    $view.querySelector('#pName').oninput = e => { p.name = e.target.value; };
    const pairBtn = () => {
      if (p.result) mainButton('Поделиться результатом', () => toast('Ссылка скопирована — отправь её в чат'));
      else mainButton('Посчитать совместимость', () => {
        const d = window.Matrix.parseDate(p.dateStr);
        p.result = window.Matrix.compatibility(state.matrix, window.Matrix.calcMatrix(d.day, d.month, d.year));
        screens.pair(); bindCommon();
      }, !!window.Matrix.parseDate(p.dateStr));
    };
    bindDate($view.querySelector('#pDate'), $view.querySelector('#pDateErr'), v => {
      if (v === p.dateStr) return;
      p.dateStr = v; p.result = null; $view.querySelector('#pairRes').hidden = true; pairBtn();
    });
    pairBtn();
  };

  screens.shop = () => {
    const card = id => {
      const p = PRODUCTS[id];
      const owned = state.bought[id] || (id === 'consult' && state.booking);
      const price = p.soon ? (state.waitlist ? 'Ты в листе ожидания ✓' : 'Скоро · лист ожидания') : owned ? `<span class="badge-s badge-ok" style="margin:0">${id === 'consult' ? 'Записана' : 'Куплено'}</span>` : rub(p.price);
      return `<div class="card product" data-product="${id}">
        <span class="p-ic">${p.icon}</span>
        <div class="p-body"><b>${p.title}${p.badge ? `<span class="badge-s">${p.badge}</span>` : ''}</b>
        <p class="small muted mt8">${p.short}</p><p class="price">${price}</p></div></div>`;
    };
    $view.innerHTML = `
      <p class="eyebrow">Витрина</p>
      <h2 class="mt8">Следующий шаг</h2>
      <p class="muted mt8">Бесплатный код — это начало. Здесь — глубже.</p>
      <div class="mt16">${['full', 'forecast', 'consult', 'course'].map(card).join('')}</div>
      <p class="disclaimer">${DISCLAIMER}</p>`;
    mainButton('');
  };

  screens.product = () => {
    const id = state.productId, p = PRODUCTS[id];
    if (p.soon) {
      $view.innerHTML = `<button class="back" data-go="shop">‹ Витрина</button>
        <span class="p-ic" style="font-size:40px">${p.icon}</span>
        <h2 class="mt12">${p.title}</h2><p class="muted mt8">${p.short}. Старт — весной 2027. Участницы листа ожидания получат лучшую цену.</p>`;
      mainButton(state.waitlist ? 'Ты в листе ожидания ✓' : 'Встать в лист ожидания', () => { state.waitlist = true; toast('Ты в листе ожидания ✓'); render(); }, !state.waitlist);
      return;
    }
    const owned = state.bought[id] || (id === 'consult' && state.booking);
    $view.innerHTML = `
      <button class="back" data-go="shop">‹ Витрина</button>
      <span class="p-ic" style="font-size:40px">${p.icon}</span>
      <h2 class="mt12">${p.title}</h2>
      <p class="muted mt8">${p.short}</p>
      <div class="card mt16"><p class="eyebrow">Что внутри</p><ul class="list-check">${p.items.map(i => `<li>${i}</li>`).join('')}</ul></div>
      <p class="eyebrow mt24">Отзывы <span class="muted" style="text-transform:none;letter-spacing:0">(пример)</span></p>
      ${p.reviews.map(([t, w]) => `<div class="card review mt12">«${t}»<p class="who">${w}</p></div>`).join('')}
      <p class="disclaimer">${DISCLAIMER}</p>`;
    if (owned) mainButton(id === 'consult' ? 'Ты уже записана ✓' : id === 'full' ? 'Открыть разбор' : 'Открыть прогноз', () => id === 'full' ? go('result', { tab: 'code' }) : id === 'forecast' ? go('forecastView', { tab: 'profile' }) : null, id !== 'consult');
    else if (id === 'consult') mainButton(`Выбрать время · ${rub(p.price)}`, () => go('booking'));
    else mainButton(`Купить за ${rub(p.price)}`, () => go('pay', { payMethod: null }));
  };

  screens.pay = () => {
    const p = PRODUCTS[state.productId];
    const m = state.payMethod;
    const method = (id, ic, t, s) => `<button class="method ${m === id ? 'sel' : ''}" data-method="${id}"><span class="m-ic">${ic}</span><span class="m-t"><b>${t}</b><span class="small muted">${s}</span></span><span>${m === id ? '●' : '○'}</span></button>`;
    $view.innerHTML = `
      <button class="back" data-go="product">‹ Назад</button>
      <h2>Оплата</h2>
      <div class="card mt16"><p class="small muted">${p.title}${state.productId === 'consult' && state.bookingLabel ? ' · ' + state.bookingLabel : ''}</p><p class="price" style="font-size:24px">${rub(p.price)}</p></div>
      <p class="eyebrow mt24">Способ оплаты</p>
      <div class="mt12">
        ${p.cardOnly ? '' : method('stars', '⭐', 'Telegram Stars', `≈ ${p.stars} ⭐ · прямо в Telegram`)}
        ${method('card', '💳', 'Картой на сайте', 'Любая карта РФ, СБП · чек придёт на почту')}
      </div>
      <p class="small muted mt16">Цифровые продукты в Telegram продаются за Stars. Оплата картой проходит на защищённой странице платёжного сервиса.</p>`;
    $view.querySelectorAll('[data-method]').forEach(b => b.onclick = () => { state.payMethod = b.dataset.method; screens.pay(); bindCommon(); });
    mainButton(m === 'stars' ? `Оплатить ${p.stars} ⭐` : m === 'card' ? 'Перейти к оплате' : 'Выбери способ оплаты', () => {
      if (m === 'stars') starsSheet(p); else go('external');
    }, !!m);
  };

  function starsSheet(p) {
    const el = document.createElement('div');
    el.className = 'sheet-backdrop';
    el.innerHTML = `<div class="sheet"><p class="eyebrow">Подтверждение покупки</p><div class="stars">⭐ ${p.stars}</div>
      <p class="small muted">${p.title}<br>Бот «Код реализации»</p>
      <button class="mainbtn mt16" id="sConfirm">Подтвердить и оплатить</button>
      <button class="mt12 muted small" id="sCancel" style="padding:8px">Отмена</button></div>`;
    $device.appendChild(el);
    el.querySelector('#sCancel').onclick = () => el.remove();
    el.querySelector('#sConfirm').onclick = () => { el.remove(); completePurchase(); };
  }

  screens.external = () => {
    const p = PRODUCTS[state.productId];
    $view.innerHTML = `
      <button class="back" data-go="pay">‹ Назад</button>
      <div class="ext-bar">🔒 pay.example.ru · страница оплаты (имитация)</div>
      <h2 class="mt16">Оплата заказа</h2>
      <div class="card mt16"><p class="small muted">${p.title}</p><p class="price" style="font-size:24px">${rub(p.price)}</p><p class="small muted mt8">Продавец: самозанятая · чек по 422-ФЗ</p></div>
      <div class="mt16"><div class="fake-input">2200 •••• •••• 1234</div>
      <div style="display:flex;gap:8px"><div class="fake-input" style="flex:1">12 / 28</div><div class="fake-input" style="flex:1">•••</div></div>
      <div class="fake-input">почта для чека</div></div>
      <div id="extState"></div>`;
    mainButton(`Оплатить ${rub(p.price)}`, () => {
      document.getElementById('extState').innerHTML = '<div class="spinner"></div>';
      mainButton('Обрабатываем…', null, false);
      setTimeout(completePurchase, 1300);
    });
  };

  function completePurchase() {
    const id = state.productId;
    if (id === 'consult') state.booking = state.bookingLabel;
    else state.bought[id] = true;
    go('paid');
  }

  screens.paid = () => {
    const id = state.productId;
    const msg = {
      full: ['Разбор открыт!', 'Все блоки разблокированы. Копия придёт в чат с ботом.', 'Смотреть мой разбор', () => go('result', { tab: 'code' })],
      forecast: ['Прогноз готов!', 'Твой личный 2027 уже ждёт.', 'Открыть прогноз', () => go('forecastView', { tab: 'profile' })],
      consult: ['Ты записана!', `${state.booking}. Нумеролог напишет тебе в Telegram за день до встречи.`, 'В профиль', () => go('profile', { tab: 'profile' })],
    }[id];
    $view.innerHTML = `<div class="center"><div class="success-ic">✓</div><h2 class="mt24">${msg[0]}</h2><p class="muted mt12">${msg[1]}</p></div>`;
    mainButton(msg[2], msg[3]);
  };

  screens.forecastView = () => {
    const m = state.matrix;
    const year = window.Matrix.reduce22(m.A + m.B + window.Matrix.reduce22(2 + 0 + 2 + 7));
    const a = A(year);
    const q = [['Январь–март', A(window.Matrix.reduce22(year + 1)).advice], ['Апрель–июнь', A(window.Matrix.reduce22(year + 2)).advice], ['Июль–сентябрь', A(window.Matrix.reduce22(year + 3)).advice], ['Октябрь–декабрь', A(window.Matrix.reduce22(year + 4)).advice]];
    $view.innerHTML = `
      <button class="back" data-go="profile" data-tab="profile">‹ Профиль</button>
      <p class="eyebrow">Прогноз на 2027</p>
      <div class="card card-plum energy-hero mt12"><div class="energy-num">${year}</div><h3 class="mt8">Твой год: ${a.name}</h3></div>
      <div class="card"><p class="eyebrow">Главная тема года</p><p class="mt8">${a.money}</p></div>
      <div class="card"><p class="eyebrow">Фокус по кварталам</p>${q.map(([w, t]) => `<div class="week"><b>${w}</b><span>${t}</span></div>`).join('')}</div>
      <p class="disclaimer">${DISCLAIMER}</p>`;
    mainButton('Обсудить год на консультации', () => go('product', { productId: 'consult', tab: 'shop' }));
  };

  screens.booking = () => {
    const today = new Date();
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(today); d.setDate(today.getDate() + i + 1); return d; });
    const slots = ['10:00', '12:00', '14:00', '16:00', '18:00', '20:00'];
    const busy = (di, si) => (di * 3 + si * 5) % 4 === 0;
    const sel = days[state.bookDay];
    $view.innerHTML = `
      <button class="back" data-go="product">‹ Назад</button>
      <h2>Запись на консультацию</h2>
      <p class="muted mt8">90 минут онлайн · время московское</p>
      <div class="date-strip">${days.map((d, i) => `<button class="date-chip ${i === state.bookDay ? 'sel' : ''}" data-day="${i}">${WD[d.getDay()]}<b>${d.getDate()}</b></button>`).join('')}</div>
      <p class="eyebrow mt16">${sel.getDate()} ${MONTHS[sel.getMonth()]}</p>
      <div class="slots">${slots.map((s, i) => `<button class="slot ${state.bookSlot === s ? 'sel' : ''}" data-slot="${s}" ${busy(state.bookDay, i) ? 'disabled' : ''}>${s}</button>`).join('')}</div>
      <p class="small muted mt16">Перед встречей бот пришлёт короткую анкету, чтобы время ушло на главное.</p>`;
    $view.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { state.bookDay = +b.dataset.day; state.bookSlot = null; screens.booking(); bindCommon(); });
    $view.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => { state.bookSlot = b.dataset.slot; screens.booking(); bindCommon(); });
    state.bookingLabel = state.bookSlot ? `${sel.getDate()} ${MONTHS[sel.getMonth()]}, ${state.bookSlot}` : '';
    mainButton(state.bookSlot ? `Записаться · ${state.bookingLabel}` : 'Выбери время', () => go('pay', { payMethod: 'card' }), !!state.bookSlot);
  };

  screens.profile = () => {
    const m = state.matrix;
    const row = (ic, t, s, st, on, attr = '') => `<div class="row" ${attr}><span class="r-ic">${ic}</span><span class="r-t"><b>${t}</b><span>${s}</span></span><span class="st ${on ? 'on' : ''}">${st}</span></div>`;
    $view.innerHTML = `
      <div style="display:flex;gap:14px;align-items:center">
        <span class="ava-lg">${esc(state.name.trim().charAt(0).toUpperCase() || '✦')}</span>
        <div><h3>${esc(state.name)}</h3><p class="small muted">Денежный код ${m.money} · ${A(m.money).name}</p></div>
      </div>
      <div class="card mt16"><p class="eyebrow">Мои разборы</p>
        ${row('✦', 'Денежный код', 'Бесплатно', 'Открыт', true, 'data-go="result" data-tab="code"')}
        ${row('📜', 'Полный разбор', 'Деньги и предназначение', state.bought.full ? 'Открыт' : '690 ₽', state.bought.full, state.bought.full ? 'data-go="result" data-tab="code"' : 'data-product="full"')}
        ${row('🗓', 'Прогноз на 2027', 'Твой личный год', state.bought.forecast ? 'Открыт' : '1 490 ₽', state.bought.forecast, state.bought.forecast ? 'data-go="forecastView"' : 'data-product="forecast"')}
        ${row('💬', 'Консультация', state.booking || 'Не записана', state.booking ? 'Записана' : '6 000 ₽', !!state.booking, state.booking ? '' : 'data-product="consult"')}
      </div>
      <div class="card card-plum"><p class="eyebrow">Пригласи подругу</p><h3 class="mt8">Вам обеим — «Энергия на месяц» в подарок</h3>
        <button class="pill-btn mt12" style="background:#FFF7FB;color:#5C2A4B" data-toast="Ссылка-приглашение скопирована">Скопировать ссылку</button></div>
      <div class="card">
        ${row('✉', 'Канал «Код реализации»', 'Посты, эфиры, разборы', 'Открыть', false, 'data-toast="Откроется канал в Telegram"')}
        ${row('📄', 'Политика обработки данных', 'и договор-оферта', '›', false, 'data-toast="Здесь будет политика обработки данных"')}
      </div>
      <p class="disclaimer">${DISCLAIMER}</p>`;
    mainButton('');
  };

  /* ---------- delegated common handlers ---------- */
  function bindCommon() {
    $view.querySelectorAll('[data-go]').forEach(el => el.onclick = e => { e.preventDefault(); go(el.dataset.go, el.dataset.tab ? { tab: el.dataset.tab } : {}); });
    $view.querySelectorAll('[data-product]').forEach(el => el.onclick = e => { e.preventDefault(); go('product', { productId: el.dataset.product, tab: 'shop' }); });
    $view.querySelectorAll('[data-toast]').forEach(el => el.onclick = e => { e.preventDefault(); toast(el.dataset.toast); });
  }

  function render() {
    $view.classList.remove('fade'); void $view.offsetWidth; $view.classList.add('fade');
    screens[state.screen]();
    bindCommon();
    renderTabs();
  }

  document.getElementById('tgClose').onclick = () => toast('В Telegram здесь закроется мини-приложение');

  // ?demo=1 — сразу показать результат (удобно для презентации)
  // ?screen=energy|pair|shop|profile — открыть конкретный экран, ?theme=dark|light — тема
  const qs = new URLSearchParams(location.search);
  if (qs.get('theme')) document.documentElement.dataset.theme = qs.get('theme');
  if (qs.get('demo')) {
    Object.assign(state, { name: 'Анна', dateStr: '1990-07-15', subscribed: true, consent: true });
    state.matrix = window.Matrix.calcMatrix(15, 7, 1990);
    state.screen = 'result';
    const scr = qs.get('screen');
    const tabOf = { result: 'code', energy: 'energy', pair: 'pair', shop: 'shop', profile: 'profile' };
    if (scr && tabOf[scr]) { state.screen = scr; state.tab = tabOf[scr]; }
    if (scr === 'pair') { state.partner = { name: 'Максим', dateStr: '1988-03-22', result: null }; const p = window.Matrix.calcMatrix(22, 3, 1988); state.partner.result = window.Matrix.compatibility(state.matrix, p); }
  }
  render();
  if (qs.get('scroll')) setTimeout(() => { $view.style.scrollBehavior = 'auto'; $view.scrollTop = +qs.get('scroll'); }, 50);
})();
