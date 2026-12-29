(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const OUT = 'cubic-bezier(.2,.8,.2,1)';
  let page = $('#page');

  /* ---- language -------------------------------------------------------- */
  const langs = $$('[data-lang]');
  function paint(el) {
    const en = root.lang === 'en';
    $$('img[data-en]', el).forEach(i => { i.dataset.th ??= i.alt; i.alt = en ? i.dataset.en : i.dataset.th; });
    $$('.ph[data-th]', el).forEach(b => b.setAttribute('aria-label', en ? b.dataset.en : b.dataset.th));
  }
  function setLang(l) {
    root.lang = l;
    langs.forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
    document.title = page.dataset[l === 'en' ? 'ten' : 'tth'];
    paint(document);
  }

  /* ---- things appear as you scroll ---------------------------------------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  function reveal(el) { $$('[data-r]', el).forEach(x => { x.classList.remove('in'); io.observe(x); }); }

  /* ---- click feel: squish + ring + droplets, all on the graphics card ------ */
  function squish(el, soft) {
    if (calm || !el.animate) return;
    el.animate(soft ? [{ scale: '1' }, { scale: '.965', offset: .3 }, { scale: '1' }]
      : [{ scale: '1 1' }, { scale: '.9 .87', offset: .2 }, { scale: '1.07 .96', offset: .5 }, { scale: '.985 1.02', offset: .75 }, { scale: '1 1' }],
    { duration: soft ? 260 : 420, easing: 'ease-out' });
  }
  function splash(x, y, color, size = 1) {
    if (calm) return;
    const box = document.createElement('div');
    box.className = 'splash';
    box.style.cssText = `left:${x}px;top:${y}px;--c:${color}`;
    const ring = document.createElement('i');
    ring.className = 'ring';
    box.append(ring);
    ring.animate([{ transform: 'scale(.2)', opacity: .9 }, { transform: `scale(${1.5 * size})`, opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.16,.8,.3,1)', fill: 'forwards' });
    const n = 7, turn = Math.random() * 6.28;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('i');
      const a = turn + i / n * 6.283, r = (40 + Math.random() * 32) * size, s = 9 + Math.random() * 12;
      d.className = 'dropl';
      d.style.width = d.style.height = s + 'px';
      box.append(d);
      const at = (k, y = 0) => `translate(calc(-50% + ${Math.cos(a) * r * k}px),calc(-50% + ${Math.sin(a) * r * k + y}px))`;
      d.animate([
        { transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 },
        { transform: at(1) + ' scale(1)', opacity: 1, offset: .5 },
        { transform: at(1.15, 14) + ' scale(0)', opacity: .6 },
      ], { duration: 480 + Math.random() * 140, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    }
    ($$('dialog[open]').pop() || document.body).append(box);
    setTimeout(() => box.remove(), 700);
  }
  function play(el) {                       // runs the little motion drawn into each icon
    const t = $('.ic,.medal', el);
    if (!t) return;
    t.classList.remove('go'); void t.getBoundingClientRect(); t.classList.add('go');
    setTimeout(() => t.classList.remove('go'), 1000);
  }
  const tint = el => getComputedStyle(el).getPropertyValue('--c').trim() || '#3a9bff';

  // Sound and motion for one press. A mouse gets it on the way down, a finger on release (it may be scrolling).
  function feel(el, e) {
    const kind = el.dataset.tap, r = el.getBoundingClientRect(), face = $('.app,.orb', el) || el;
    const x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
    if (kind === 'sound') return squish(el);
    if (el.classList.contains('ph')) { Snd.play('photo'); return squish(el, true); }
    if (kind === 'card') { Snd.play('photo'); play($('.cov', el)); return squish($('.cov', el), true); }
    if (kind === 'close' || kind === 'shut') { Snd.play('close'); return squish(el); }
    if (kind === 'prev' || kind === 'next' || kind === 'dgo') { Snd.play('step'); return squish(el); }
    if (kind === 'medal') { Snd.play('medal'); play(el); squish(el); return splash(r.left + r.width / 2, r.top + r.height * .62, '#ffc83d', 1.9); }
    if (kind === 'contact') {
      const open = !contact.classList.contains('open');
      Snd.play(open ? 'open' : 'close'); squish(el);
      return open && splash(r.left + r.width / 2, r.top + r.height / 2, '#4aa8ff', 1.2);
    }
    play(el); squish(face); splash(x, y, tint(face));
    if (el.dataset.lang) Snd.play('lang');
    else if (kind === 'cat') Snd.play('dock', $$('.dock button').indexOf(el));
    else if (el.dataset.nav) Snd.play('nav', +el.dataset.nav);
    else Snd.play(kind || 'tap');
  }

  /* ---- pages: swapped in place, so there is no reload to wait for ------------ */
  const tabs = $$('.bar a'), pill = $('.pill');
  const file = u => new URL(u, location.href).pathname.split('/').pop() || 'index.html';
  const pages = { [file(location.href)]: page }, coming = {};
  let cur = file(location.href);
  function load(f) {
    return coming[f] ??= fetch(f).then(r => r.ok ? r.text() : Promise.reject()).then(t => {
      const p = new DOMParser().parseFromString(t, 'text/html').querySelector('#page');
      return pages[f] ??= p;
    }).catch(() => { delete coming[f]; });
  }
  function movePill(still) {
    const t = tabs.find(a => file(a.href) === cur) || tabs[0];
    tabs.forEach(a => a === t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    if (still) pill.style.transition = 'none';
    pill.style.width = t.offsetWidth + 'px';
    pill.style.transform = `translate(${t.offsetLeft}px,${t.offsetTop}px)`;
    if (still) { void pill.offsetWidth; pill.style.transition = ''; }
  }
  const mark = s => history.replaceState({ ...history.state, ...s }, '');
  async function go(url, push = true, y = 0) {
    const u = new URL(url, location.href), f = file(u);
    if (f === cur) {
      if (push && u.href !== location.href) { mark({ y: scrollY }); history.pushState({}, '', u); }
      return route(push);
    }
    const next = pages[f] || await load(f);
    if (!next) { location.href = u; return; }          // opened from a folder, or offline: normal page change
    if (push) { mark({ y: scrollY }); history.pushState({}, '', u); }
    if (sheet.open) hideSheet(true);
    page.replaceWith(next);
    page = next; cur = f;
    document.body.className = 'p-' + page.dataset.p;
    const [sx, sy, ss] = page.dataset.sun.split(' ');
    document.body.style.cssText = `--sx:${sx};--sy:${sy};--ss:${ss}`;
    movePill();
    setLang(root.lang);
    scrollTo({ top: y, behavior: 'instant' });
    if (!calm) $('#main').animate([{ opacity: .2, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: OUT });
    start();
    route(true, y);
  }
  addEventListener('popstate', () => {
    const q = queued;
    leaving = false; queued = null;
    go(location.href, false, history.state?.y || 0);
    if (q) openWork(...q);
  });
  history.scrollRestoration = 'manual';

  /* ---- contact ----------------------------------------------------------- */
  const contact = $('#contact'), fab = $('.fab');
  function toggleContact(open) {
    contact.classList.toggle('open', open);
    fab.setAttribute('aria-expanded', open);
  }
  document.addEventListener('pointerdown', e => { if (!contact.contains(e.target)) toggleContact(false); });

  const toast = $('.toast');
  let toastT;
  function say(t) { $('b', toast).textContent = t; toast.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { toast.hidden = true; }, 2600); }
  function copy(t) {
    const old = () => {
      const a = Object.assign(document.createElement('textarea'), { value: t });
      a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); document.execCommand('copy'); a.remove();
    };
    navigator.clipboard ? navigator.clipboard.writeText(t).catch(old) : old();
    say(t);
  }

  /* ---- experience: fields and cards ----------------------------------------- */
  let cat = 'all';
  function layout(cards) {                  // 1 wide, 2 halves, then rows of three; phones use two columns
    const n = cards.length, r = n % 3, big = r === 1 || (r === 0 && n > 5) ? 1 : 0, half = r === 2 || (r === 0 && n > 5) ? 2 : 0;
    cards.forEach((c, i) => {
      c.classList.toggle('w6', i < big);
      c.classList.toggle('w3', i >= big && i < big + half);
      c.classList.toggle('pw', i === n - 1 && (n - big) % 2 === 1);
    });
  }
  function plate(still) {
    const b = $(`.dock [data-cat="${cat}"]`, page), p = $('.plate', page);
    if (!b) return;
    if (still) p.style.transition = 'none';
    p.style.cssText += `;width:${b.offsetWidth}px;height:${b.offsetHeight}px;transform:translate(${b.offsetLeft}px,${b.offsetTop}px)`;
    if (still) { void p.offsetWidth; p.style.transition = ''; }
  }
  function setCat(c, quiet) {
    if (!$('.dock', page) || (c === cat && !quiet)) return;
    cat = c;
    $$('.dock button', page).forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === c));
    $$('.line p', page).forEach(p => { p.hidden = p.dataset.for !== c; });
    const all = $$('.card', page), show = all.filter(x => c === 'all' || x.dataset.in === c);
    all.forEach(x => { x.hidden = !show.includes(x); });
    layout(show);
    plate(quiet);
    if (quiet) return;
    show.forEach((x, i) => {
      io.unobserve(x); x.classList.add('in');
      if (!calm && i < 8) x.animate([{ opacity: 0, transform: 'translateY(22px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 28, easing: OUT, fill: 'backwards' });
    });
  }

  /* ---- experience: one piece of work, opened over the page -------------------- */
  const sheet = $('.sheet'), shin = $('.shin');
  function fill(id) {
    const t = $(`template[data-d="${id}"]`, page);
    if (!t) return false;
    shin.replaceChildren(t.content.cloneNode(true));
    const art = $('.det', shin), list = $$('.card', page).filter(c => !c.hidden).map(c => c.dataset.open), i = list.indexOf(id);
    if (i > -1 && list.length > 1) {
      const nav = document.createElement('nav');
      nav.className = 'dnav';
      [[-1, 'left'], [1, 'right']].forEach(([d, side]) => {
        const c = $(`.card[data-open="${list[(i + d + list.length) % list.length]}"]`, page), b = document.createElement('button');
        b.className = side; b.dataset.tap = 'dgo'; b.dataset.to = c.dataset.open;
        b.innerHTML = $(d < 0 ? '.prev' : '.nxt').innerHTML + `<span>${$('b', c).innerHTML}</span>`;
        nav.append(b);
      });
      art.append(nav);
    }
    paint(shin);
    shin.scrollTop = 0;
    return true;
  }
  let bye = null, leaving = false, queued = null;       // closing animation, Back still on its way, card tapped meanwhile
  function openWork(id, from, push) {
    if (leaving) { queued = [id, from, push]; return; }
    if (bye) hideSheet(true);
    if (!fill(id)) return;
    if (push) { mark({ y: scrollY }); history.pushState({ work: 1 }, '', '#' + id); }
    if (sheet.open) return;
    sheet.showModal();
    shin.focus({ preventScroll: true });
    shin.scrollTop = 0;
    if (calm) return;
    const s = sheet.getBoundingClientRect(), r = from?.getBoundingClientRect();
    sheet.style.transformOrigin = r ? `${r.left + r.width / 2 - s.left}px ${r.top + r.height / 2 - s.top}px` : '50% 60%';
    sheet.animate([{ opacity: 0, transform: 'scale(.82)' }, { opacity: 1, offset: .5 }, { opacity: 1, transform: 'none' }], { duration: 300, easing: OUT });
  }
  function hideSheet(now) {
    if (!sheet.open || (bye && !now)) return;
    const end = () => { const b = bye; bye = null; sheet.close(); sheet.classList.remove('out'); shin.replaceChildren(); b?.cancel(); };
    if (now || calm) return end();
    sheet.classList.add('out');
    const b = bye = sheet.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], { duration: 150, easing: 'ease-in', fill: 'forwards' });
    b.finished.then(() => { if (bye === b) end(); }, () => {});
  }
  function shut() {
    hideSheet();
    if (history.state?.work) { leaving = true; history.back(); } else history.replaceState({}, '', location.pathname + location.search);
  }
  sheet.addEventListener('cancel', e => { e.preventDefault(); Snd.play('close'); shut(); });
  sheet.addEventListener('click', e => { if (e.target === sheet) { Snd.play('close'); shut(); } });

  function route(fresh, y) {                // what the part after # asks for
    const h = decodeURIComponent(location.hash.slice(1));
    if (h && $(`template[data-d="${h}"]`, page)) return openWork(h);
    hideSheet();
    if (h && $(`[data-cat="${h}"]`, page)) { setCat(h, fresh); if (fresh && !y) scrollTo({ top: 0, behavior: 'instant' }); return; }
    if (h) return fresh && document.getElementById(h)?.scrollIntoView();
    if (fresh) { setCat('all'); scrollTo({ top: y || 0, behavior: 'instant' }); }
  }

  /* ---- one click handler for everything ---------------------------------- */
  let felt = null;
  document.addEventListener('pointerdown', e => {
    felt = null;
    if (e.pointerType !== 'mouse' || e.button) return;
    const el = e.target.closest('a,button');
    if (el) { felt = el; feel(el, e); }
  });
  document.addEventListener('click', e => {
    const el = e.target.closest('a,button');
    if (!el) return;
    if (felt !== el) feel(el, e);
    felt = null;
    const kind = el.dataset.tap;
    if (el.classList.contains('ph') && el.tagName === 'BUTTON') return box.open(el);
    if (el.dataset.lang) { try { localStorage.lang = el.dataset.lang; } catch (_) {} setLang(el.dataset.lang); movePill(true); return plate(true); }
    if (el.dataset.copy && mouse) { if (el.protocol === 'tel:') e.preventDefault(); return copy(el.dataset.copy); }
    if (el.dataset.nav) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault();
      return void go(el.href);
    }
    ({
      close: () => box.close(), prev: () => box.step(-1), next: () => box.step(1), shut,
      card: () => openWork(el.dataset.open, el, true),
      dgo: () => { fill(el.dataset.to); history.replaceState(history.state, '', '#' + el.dataset.to); shin.focus({ preventScroll: true }); shin.scrollTop = 0; if (!calm) $('.det', shin).animate([{ opacity: .1, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: OUT }); },
      cat: () => { setCat(el.dataset.cat); history.replaceState({ ...history.state }, '', el.dataset.cat === 'all' ? location.pathname + location.search : '#' + el.dataset.cat); },
      contact: () => toggleContact(!contact.classList.contains('open')),
      sound: () => { if (Snd.toggle()) Snd.play('open'); mute(); },
    })[kind]?.();
  });
  const muteB = $('.mute');
  function mute() { muteB.classList.toggle('is-off', !Snd.on); muteB.setAttribute('aria-pressed', Snd.on); }

  /* ---- photo viewer ------------------------------------------------------ */
  const box = (() => {
    const d = $('.box'), fig = $('figure', d), cnt = $('.cnt', d), cap = $('.cap p', d);
    let set = [], i = 0, busy = false;
    const seen = new Set();
    const warm = b => { if (b?.dataset.full && !seen.has(b.dataset.full)) { seen.add(b.dataset.full); new Image().src = b.dataset.full; } };
    if (mouse) document.addEventListener('pointerover', e => warm(e.target.closest?.('.ph')), { passive: true });
    function target(b) {
      const W = innerWidth, H = innerHeight, phone = W < 700, mx = phone ? 12 : 96, mt = phone ? 76 : 40, mb = phone ? 150 : 104;
      const w = +b.dataset.w, h = +b.dataset.h, k = Math.min((W - mx * 2) / w, (H - mt - mb) / h, 1.6);
      return { left: (W - w * k) / 2, top: mt + (H - mt - mb - h * k) / 2, width: w * k, height: h * k };
    }
    const css = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    function media(b) {
      let m;
      if (b.dataset.video) {
        m = document.createElement('video');
        Object.assign(m, { src: b.dataset.video, poster: $('img', b).src, controls: true, autoplay: true, muted: true, loop: true, playsInline: true });
      } else {
        m = new Image();
        m.src = b.dataset.full;
        m.alt = $('img', b).alt;
        m.style.backgroundImage = `url("${$('img', b).currentSrc || $('img', b).src}")`;
        m.style.objectPosition = $('img', b).style.objectPosition;
      }
      Object.assign(m.style, css(target(b)));
      return m;
    }
    function label() {
      const b = set[i];
      cnt.textContent = `${i + 1} / ${set.length}`;
      cap.textContent = root.lang === 'en' ? b.dataset.en : b.dataset.th;
      d.classList.toggle('single', set.length < 2);
      if (set.length > 1) { warm(set[(i + 1) % set.length]); warm(set[(i - 1 + set.length) % set.length]); }
    }
    function open(b) {
      set = $$('button.ph', b.closest('[data-set]') || b.parentElement);
      i = set.indexOf(b);
      const m = media(b), from = b.getBoundingClientRect();
      fig.replaceChildren(m);
      label();
      d.classList.remove('out');
      d.showModal();
      if (!calm) m.animate([{ ...css(from), borderRadius: '22px' }, { ...css(target(b)), borderRadius: '26px' }], { duration: 340, easing: 'cubic-bezier(.2,.9,.25,1.04)' });
    }
    async function close() {
      if (!d.open || busy) return;
      busy = true;
      const m = fig.firstElementChild, b = set[i];
      d.classList.add('out');
      b.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      const to = b.getBoundingClientRect();
      if (!calm) await m.animate([css(m.getBoundingClientRect()), { ...css(to), borderRadius: '22px' }], { duration: 220, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.catch(() => {});
      d.close(); fig.replaceChildren(); busy = false;
    }
    async function step(n) {
      if (set.length < 2 || busy) return;
      busy = true;
      const old = fig.firstElementChild;
      i = (i + n + set.length) % set.length;
      const m = media(set[i]);
      label();
      if (!calm) {
        await old.animate([{ translate: old.style.translate || '0', opacity: 1 }, { translate: -n * 70 + 'px 0', opacity: 0 }], { duration: 90, easing: 'ease-in', fill: 'forwards' }).finished;
        fig.replaceChildren(m);
        m.animate([{ translate: n * 70 + 'px 0', opacity: 0 }, { translate: '0', opacity: 1 }], { duration: 260, easing: OUT });
      } else fig.replaceChildren(m);
      busy = false;
    }
    d.addEventListener('cancel', e => { e.preventDefault(); Snd.play('close'); close(); });
    d.addEventListener('click', e => { if (e.target === d || e.target === fig) { Snd.play('close'); close(); } });
    d.addEventListener('keydown', e => {
      const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (n) { e.preventDefault(); Snd.play('step'); step(n); }
    });
    // swipe: sideways changes photo, down closes
    let p = null;
    fig.addEventListener('pointerdown', e => { if (e.target.tagName === 'IMG') { p = { x: e.clientX, y: e.clientY }; fig.setPointerCapture(e.pointerId); } });
    fig.addEventListener('pointermove', e => { if (p && fig.firstElementChild) fig.firstElementChild.style.translate = `${e.clientX - p.x}px ${Math.max(0, e.clientY - p.y)}px`; });
    const drop = e => {
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y, m = fig.firstElementChild;
      p = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > dy) { Snd.play('step'); return step(dx < 0 ? 1 : -1); }
      if (dy > 90) { Snd.play('close'); return close(); }
      if (m) { const at = m.style.translate; m.style.translate = ''; if (!calm) m.animate([{ translate: at || '0' }, { translate: '0' }], { duration: 240, easing: OUT }); }
    };
    fig.addEventListener('pointerup', drop);
    fig.addEventListener('pointercancel', drop);
    addEventListener('resize', () => { if (d.open && fig.firstElementChild) Object.assign(fig.firstElementChild.style, css(target(set[i]))); });
    return { open, close, step };
  })();

  /* ---- light on the glass follows the pointer, at most once per frame -------- */
  if (mouse && !calm) {
    let last = null;
    addEventListener('pointermove', e => {
      if (last) { last = e; return; }
      last = e;
      requestAnimationFrame(() => {
        const g = last.target.closest?.('.glass,.ph');
        if (g) {
          const r = g.getBoundingClientRect();
          g.style.setProperty('--mx', (last.clientX - r.left) / r.width * 100 + '%');
          g.style.setProperty('--my', (last.clientY - r.top) / r.height * 100 + '%');
        }
        last = null;
      });
    }, { passive: true });
  }

  /* ---- start ----------------------------------------------------------------- */
  function start() {
    cat = 'all';
    setCat(cat, true);
    reveal(page);
  }
  setLang(root.lang);
  mute();
  movePill(true);
  start();
  route(true, history.state?.y);
  addEventListener('pagehide', () => mark({ y: scrollY }));
  const again = () => { movePill(true); plate(true); };
  addEventListener('resize', again);
  document.fonts?.ready.then(again);
  // fetch the other pages quietly once this one is ready, so a tap shows them at once
  if (location.protocol.startsWith('http')) {
    const fetchAll = () => tabs.forEach(a => { const f = file(a.href); if (!pages[f]) load(f); });
    'requestIdleCallback' in window ? requestIdleCallback(fetchAll, { timeout: 1200 }) : setTimeout(fetchAll, 400);
  }
})();
