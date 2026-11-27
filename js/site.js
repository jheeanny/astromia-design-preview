// Astromia site behaviour: 4-step form, free-preview view, carousels, accordions, dialog.
// Plain JS, no dependencies. Form data stays in the page: nothing is sent anywhere.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // header gets a shadow once the page scrolls
  const head = $('.head');
  const onScroll = () => head.classList.toggle('up', scrollY > 4);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // carousels: the arrow buttons move by one card
  $$('[data-car]').forEach((b) => b.addEventListener('click', () => {
    const car = document.getElementById(b.dataset.car);
    const card = car.firstElementChild;
    car.scrollBy({ left: b.dataset.dir * (card.getBoundingClientRect().width + 12), behavior: 'smooth' });
  }));

  // "Виж още" disclosure buttons
  $$('[data-toggle]').forEach((b) => b.addEventListener('click', () => {
    const t = document.getElementById(b.dataset.toggle);
    const open = t.hidden;
    t.hidden = !open;
    b.setAttribute('aria-expanded', String(open));
    $('.lbl', b).textContent = open ? 'Скрий' : b.dataset.label;
  }));

  // ---------------------------------------------------------------- the form
  const flow = $('#flow');
  const steps = $$('.step', flow);
  const data = {};
  let cur = 1;

  const yr = $('#year');
  for (let y = new Date().getFullYear(); y >= 1900; y--) yr.add(new Option(String(y), String(y)));

  const clearErr = (step) => { $$('.err', step).forEach((e) => e.remove()); $$('.bad', step).forEach((e) => e.classList.remove('bad')); $$('[aria-invalid]', step).forEach((e) => e.removeAttribute('aria-invalid')); };
  const fail = (step, anchor, msg, ctl) => {
    clearErr(step);
    const p = document.createElement('p');
    p.className = 'err'; p.setAttribute('role', 'alert'); p.textContent = '⚠ ' + msg;
    anchor.after(p);
    anchor.classList.add('bad'); ctl.setAttribute('aria-invalid', 'true');
    ctl.focus();
  };
  const go = (n) => {
    steps.forEach((s) => { s.hidden = Number(s.dataset.step) !== n; });
    cur = n;
    const focus = $(`.step[data-step="${n}"] input, .step[data-step="${n}"] select`, flow);
    if (focus && matchMedia('(hover:hover)').matches) focus.focus({ preventScroll: true });
  };

  const NAME = /^\p{L}[\p{L}'’ -]{1,29}$/u;
  const validate = {
    1(step) {
      const el = $('#firstName'); const v = el.value.trim();
      if (!NAME.test(v)) return fail(step, el.parentElement, 'Въведи първо име (2-30 букви).', el), false;
      data.name = v; return true;
    },
    2(step) {
      const d = +$('#day').value, m = $('#month').selectedIndex, y = +$('#year').value;
      const dt = new Date(y, m - 1, d);
      const ok = d && m > 0 && y && dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d && dt <= new Date();
      if (!ok) return fail(step, $('.trio', step), 'Провери датата.', $(!d ? '#day' : m < 1 ? '#month' : '#year')), false;
      data.dob = dt; return true;
    },
    3(step) {
      const c = $('#city');
      if (!c.value) { c.focus(); return false; }
      return true;
    },
    4() { return true; }
  };
  $('#city').addEventListener('change', (e) => {
    const other = e.target.selectedIndex === e.target.options.length - 1;
    const f = $('.other', flow); f.hidden = !other;
    if (other) $('input', f).focus();
  });

  flow.addEventListener('submit', (e) => {
    e.preventDefault();
    const step = $(`.step[data-step="${cur}"]`, flow);
    if (!validate[cur](step)) return;
    clearErr(step);
    if (cur < 4) go(cur + 1); else showPreview();
  });
  $$('[data-back]', flow).forEach((b) => b.addEventListener('click', () => go(cur - 1)));
  $('[data-skip-time]', flow).addEventListener('click', () => { $('#time').value = ''; showPreview(); });

  // ---------------------------------------------------------------- free-preview view
  const home = $('#home'), pv = $('#pv');
  const DAYS = ['неделя', 'понеделник', 'вторник', 'сряда', 'четвъртък', 'петък', 'събота'];
  const MON = ['януари', 'февруари', 'март', 'април', 'май', 'юни', 'юли', 'август', 'септември', 'октомври', 'ноември', 'декември'];
  const on = (d) => (d === 2 ? 'във ' : 'в ') + DAYS[d];
  // ship the next working day we can still make (10:00 cut-off), arrive the day after (no Sunday delivery)
  const dates = () => {
    const now = new Date(); const ship = new Date(now);
    if (now.getHours() >= 10) ship.setDate(ship.getDate() + 1);
    while (ship.getDay() === 0 || ship.getDay() === 6) ship.setDate(ship.getDate() + 1);
    const arr = new Date(ship); arr.setDate(arr.getDate() + 1); if (arr.getDay() === 0) arr.setDate(arr.getDate() + 1);
    const cut = new Date(ship); cut.setHours(10, 0, 0, 0);
    return { ship, arr, cut };
  };
  const fmt = (d) => `${d.getDate()} ${MON[d.getMonth()]}`;
  const tick = () => {
    const { ship, arr, cut } = dates(); const ms = Math.max(0, cut - new Date());
    const dd = Math.floor(ms / 864e5), hh = Math.floor((ms % 864e5) / 36e5);
    $('[data-count]').textContent = `${dd} д ${String(hh).padStart(2, '0')} ч`;
    $('[data-ship]').textContent = fmt(ship); $('[data-arrive]').textContent = fmt(arr);
    $('[data-promise]').textContent = `Поръчай до ${DAYS[ship.getDay()]} 10:00 - изпращаме ${on(ship.getDay())}, при теб обикновено ${on(arr.getDay())} (${fmt(arr)}).`;
    $('[data-when]').textContent = `${on(arr.getDay())}, ${fmt(arr)}`.replace(/^във? /, (m) => m).replace(/^в /, 'в ');
  };
  function showPreview() {
    $$('[data-name]').forEach((n) => { n.textContent = data.name; });
    document.title = `Книгата на ${data.name} | Astromia`;
    home.hidden = true; pv.hidden = false; tick();
    scrollTo({ top: 0, behavior: 'instant' });
    history.pushState({ pv: 1 }, '');
    $('h1', pv).setAttribute('tabindex', '-1'); $('h1', pv).focus({ preventScroll: true });
  }
  function showHome(hash) {
    if (home.hidden) { pv.hidden = true; home.hidden = false; document.title = document.documentElement.dataset.title; go(1); }
    if (hash) requestAnimationFrame(() => { const t = $(hash); if (t) t.scrollIntoView(); });
  }
  document.documentElement.dataset.title = document.title;
  addEventListener('popstate', () => { if (!pv.hidden) showHome(); });
  // any in-page link while the preview is showing goes back to the home page first
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a || pv.hidden) return;
    e.preventDefault(); showHome(a.getAttribute('href'));
    if (a.getAttribute('href') === '#top') scrollTo({ top: 0 });
  });
  // "Започни сега" and every "Виж книгата си" button land on step 1's field
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href="#start"]'); if (!a) return;
    const f = $('#firstName');
    setTimeout(() => { if (cur === 1 && f) f.focus({ preventScroll: true }); }, 450);
  });

  // order block: the chosen edition sets the button price
  $$('input[name=ed]', pv).forEach((r) => r.addEventListener('change', () => { $('[data-price]').textContent = r.value; }));
  // the live preview opens the book pages and the table of contents in a dialog
  const dlg = $('#dlg');
  $$('[data-open]', pv).forEach((b) => b.addEventListener('click', () => {
    $('.dlg-b', dlg).replaceChildren($('#t-' + b.dataset.open).content.cloneNode(true));
    dlg.showModal();
  }));
  $('[data-close]', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  // ---------------------------------------------------------------- design-preview notice
  const demo = $('#demo');
  $('[data-demo-x]', demo).addEventListener('click', () => demo.remove());
  const nudge = () => { if (!demo.isConnected) return; demo.classList.remove('pulse'); void demo.offsetWidth; demo.classList.add('pulse'); };
  $('#order').addEventListener('submit', (e) => { e.preventDefault(); nudge(); });
  $('#nl').addEventListener('submit', (e) => { e.preventDefault(); nudge(); });
})();
