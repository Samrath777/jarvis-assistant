// GOATFITT site. Plain JavaScript, no libraries.
{
const $ = (id) => document.getElementById(id);
const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch {} };

// Photos move on their own once, so people see they can: up, down, up, down. Then they wait for a tap.
const still = !window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches;
let gl = {};                                  // the 3D stages, once they are running
const moving = new Map();
const stop = (el) => { clearInterval(moving.get(el)); moving.delete(el); };
const demo = (el) => {
  if (still || moving.has(el)) return;
  let n = 0;
  const base = el.classList.contains('up');
  moving.set(el, setInterval(() => {
    el.classList.toggle('up', ++n % 2 ? !base : base);
    if (n === 4) stop(el);
  }, 480));
};
const firstLook = (el) => {
  if (still || !window.IntersectionObserver) return;
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); demo(el); } }, { threshold: 0.6 });
  io.observe(el);
};
firstLook($('plate'));

// Hero: every press is one pull-up. The app's plan is 4 sets of 6 with 2 minutes of rest.
let reps = 0, set = 1, timer;
$('rep').addEventListener('click', () => {
  if (reps === 6) { reps = 0; set = set === 4 ? 1 : set + 1; }
  reps++;
  stop($('plate'));
  $('count').textContent = reps;
  $('count').classList.remove('pop');
  void $('count').offsetWidth;
  $('count').classList.add('pop');
  gl.medal?.poke();
  gl.medal?.wake();
  $('plate').classList.add('up');
  buzz(12);
  clearTimeout(timer);
  timer = setTimeout(() => $('plate').classList.remove('up'), 420);
  $('say').textContent = reps < 6 ? `Set ${set} of 4, ${6 - reps} to go`
    : set < 4 ? `Set ${set} done, rest 2 minutes`
    : 'All 4 sets done. Go eat.';
  $('rep').textContent = reps < 6 ? 'And again' : set < 4 ? 'Next set' : 'Start over';
});

// Workout days
const turn = (el) => { if (still) return; el.classList.remove('turn'); void el.offsetWidth; el.classList.add('turn'); };
const tabs = [...document.querySelectorAll('[role=tab]')];
const open = (tab, focus) => {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')).hidden = !on;
  }
  if (focus) tab.focus();
};
tabs.forEach((t, i) => {
  t.addEventListener('click', () => { open(t); turn($(t.getAttribute('aria-controls')).querySelector('.flip')); demo($(t.getAttribute('aria-controls')).querySelector('.flip')); });
  t.addEventListener('keydown', (e) => {
    const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    open(tabs[(to + tabs.length) % tabs.length], true);
  });
});
open(tabs[0]);
firstLook(document.querySelector('.flip'));
for (const f of document.querySelectorAll('.flip')) {
  f.addEventListener('click', () => {
    stop(f);
    f.setAttribute('aria-pressed', f.classList.toggle('up'));
    buzz(12);
  });
}

// Bread egg: 328 kcal with 2 whites and 2 yolks, the same sums the app does
const egg = { w: 2, y: 2 };
for (const b of document.querySelectorAll('.step button')) {
  b.addEventListener('click', () => {
    const k = b.dataset.t;
    egg[k] = Math.min(6, Math.max(0, egg[k] + Number(b.dataset.n)));
    $(k).textContent = egg[k];
    $('kcal').textContent = 184 + egg.w * 17 + egg.y * 55;
    gl.egg?.eggs(egg.w, egg.y);
    gl.egg?.wake();
    for (const x of document.querySelectorAll(`[data-t=${k}]`)) x.disabled = egg[k] === (x.dataset.n < 0 ? 0 : 6);
  });
}
const chips = document.querySelectorAll('.chips button');
for (const c of chips) {
  c.addEventListener('click', () => {
    for (const x of chips) x.setAttribute('aria-pressed', x === c);
    for (const li of document.querySelectorAll('.list li')) li.hidden = c.dataset.f !== 'a' && li.dataset.d !== c.dataset.f;
  });
}

// Challenge ruler
const day = $('day');
document.querySelector('.ticks').innerHTML = Array.from({ length: 30 }, (_, i) =>
  `<i class="${(i + 1) % 10 === 0 ? 'ten' : (i + 1) % 5 === 0 ? 'five' : ''}"></i>`).join('');
const show = () => {
  const d = Number(day.value);
  $('dn').textContent = d;
  gl.bar?.day(d);
  gl.bar?.wake();
  $('c1').textContent = 10 + (d - 1) * 2;
  $('c2').textContent = 20 + (d - 1) * 5;
  $('c3').textContent = `${30 + (Math.min(d, 21) - 1) * 5} s`;
  $('c3n').textContent = d > 21 ? 'Finished on day 21' : '21 days, five seconds more each day';
};
day.addEventListener('input', () => { show(); buzz(day.value % 10 ? 8 : 20); });
show();

// Share
const link = document.querySelector('link[rel=canonical]')?.href || location.href.split('#')[0];
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(link);
    $('copied').textContent = 'Copied. Now paste it in your chat.';
  } catch {
    $('copied').textContent = link;
  }
});

// Scroll and pointer tilt for the printed sheets, and the ranks climbing in one after another
if (!still) {
  const sheets = [...document.querySelectorAll('.flip, .soon img')];
  const climb = [...document.querySelectorAll('.ranks li')].slice(0, 5);
  const hill = document.querySelector('.ranks ol');
  let queued = false;
  const move = () => {
    queued = false;
    const vh = innerHeight;
    for (const el of sheets) {
      const r = el.getBoundingClientRect();
      if (r.height && r.bottom > -100 && r.top < vh + 100) el.style.setProperty('--rx', (Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh)) * -26).toFixed(2));
    }
    climb.forEach((li, i) => {
      const from = Math.max(0, Math.min(1, (vh * 0.98 - hill.getBoundingClientRect().top - li.offsetTop + hill.offsetTop) / (vh * 0.34)));
      li.style.transform = `translate3d(${((1 - from) ** 2 * (-18 - i * 9)).toFixed(2)}vw, 0, 0)`;
    });
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(move); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  queue();
  for (const el of sheets) {
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 22).toFixed(2));
    });
    el.addEventListener('pointerleave', () => el.style.setProperty('--ry', 0));
  }
}

// The 3D loads after the page is ready. If it can't run, the page stays as it is.
if (window.WebGLRenderingContext && window.ResizeObserver) {
  const load = () => import('./scene.js?v=5').then((m) => m.start()).then((api) => {
    gl = api;
    gl.egg?.eggs(egg.w, egg.y);
    gl.bar?.day(Number(day.value));
  }).then(() => { $('copied').textContent = '3D running'; }).catch((e) => { document.documentElement.classList.remove('gl'); $('copied').textContent = '3D error: ' + e + ' ' + (e && e.stack || '').slice(0, 400); });
  if (document.readyState === 'complete') load(); else addEventListener('load', load);
}
}
const probe = (k) => { try { const c = document.createElement('canvas').getContext(k); return c ? c.getParameter(c.VERSION) : 'none'; } catch (e) { return String(e); } };
document.querySelector('.note').textContent = 'gl2 ' + probe('webgl2') + ' / gl1 ' + probe('webgl') + ' / ctx ' + !!window.WebGLRenderingContext + ' / still ' + matchMedia('(prefers-reduced-motion: reduce)').matches;
addEventListener('load', () => setTimeout(() => {
  const p = new URLSearchParams(location.search);
  const el = p.get('at') && document.querySelector(p.get('at'));
  if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * Number(p.get('h') || 0.2), behavior: 'instant' });
  if (p.get('act')) {
    for (const s of ['[data-t=w][data-n="1"]', '[data-t=w][data-n="1"]', '[data-t=y][data-n="1"]', '#tab-legs', '#rep']) document.querySelector(s).click();
    const d = document.getElementById('day'); d.value = 26; d.dispatchEvent(new Event('input'));
  }
  let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else document.querySelector('.note').textContent = Math.round(n / 2) + ' frames a second'; }; f();
}, 1500));
{ const p = new URLSearchParams(location.search).get('only'); if (p) for (const s of document.querySelectorAll('main > section, header, footer')) if (!s.matches(p)) s.style.display = 'none'; }
