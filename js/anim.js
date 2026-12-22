// Animations du site public : apparition au défilement, compteurs, parcours.
// Optimisations : un seul calcul par image au défilement (requestAnimationFrame),
// animations en boucle mises en pause quand l'accueil n'est plus visible.
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let revealIO, counterIO;

function observeNew() {
  document.querySelectorAll('[data-reveal]:not(.in):not([data-obs])').forEach(el => {
    if (reduced) { el.classList.add('in'); return; }
    el.dataset.obs = '';
    revealIO.observe(el);
  });
}

function animateCounter(el) {
  const end = Number(el.dataset.target), suffix = el.dataset.count === 'years' ? '+' : '';
  if (reduced || !end) { el.textContent = end + suffix; return; }
  el.dataset.animating = '1';
  const t0 = performance.now(), dur = 1400;
  const step = now => {
    const k = Math.min(1, (now - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(Number(el.dataset.target) * ease) + (k === 1 ? suffix : '');
    if (k < 1) requestAnimationFrame(step); else delete el.dataset.animating;
  };
  requestAnimationFrame(step);
}

/* Cartes en relief : elles s'inclinent vers la souris (pas d'effet au doigt). */
const CARDS = '.service, .who, .value, .steps > li';
const markCards = () => document.querySelectorAll(CARDS).forEach(el => el.classList.add('tilt'));
function tiltCards() {
  markCards();
  document.addEventListener('content-updated', markCards);
  if (reduced || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let card = null, box = null;
  const leave = () => {
    if (!card) return;
    card.classList.remove('on');
    for (const p of ['--rx', '--ry', '--rx-n', '--ry-n']) card.style.removeProperty(p);
    card = null;
  };
  document.querySelector('main').addEventListener('pointermove', e => {
    const el = e.target.closest('.tilt');
    if (el !== card) {
      leave();
      if (!el) return;
      card = el; box = el.getBoundingClientRect(); // mesuré une fois, avant l'inclinaison
      card.classList.add('on');
    }
    if (!card) return;
    const ry = ((e.clientX - box.left) / box.width - 0.5) * 16, rx = (0.5 - (e.clientY - box.top) / box.height) * 14;
    card.style.setProperty('--rx', rx.toFixed(1) + 'deg'); card.style.setProperty('--ry', ry.toFixed(1) + 'deg');
    card.style.setProperty('--rx-n', rx.toFixed(1)); card.style.setProperty('--ry-n', ry.toFixed(1));
  }, { passive: true });
  document.addEventListener('pointerleave', leave);
  addEventListener('scroll', leave, { passive: true });
}

/* Ville 3D de l'accueil (≈ 130 Ko) : chargée une fois la page affichée.
   L'image fixe suffit si l'utilisateur limite les animations ou les données, ou en 2G. */
function loadScene() {
  const stage = document.getElementById('stage'), net = navigator.connection;
  if (!stage || reduced || net?.saveData || /2g/.test(net?.effectiveType || '')) return;
  const go = () => import('./scene3d.js').then(m => m.startScene(stage)).catch(e => console.warn('Scène 3D indisponible, image fixe affichée.', e));
  const idle = () => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 300));
  if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true });
}

function start() {
  /* Apparition des blocs quand ils entrent à l'écran */
  revealIO = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); }
  }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  observeNew();
  document.addEventListener('content-updated', observeNew);

  /* Compteurs des chiffres clés */
  counterIO = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    counterIO.unobserve(e.target);
    animateCounter(e.target);
  }), { threshold: 0.6 });
  document.querySelectorAll('[data-target]').forEach(el => counterIO.observe(el));

  /* Pause des animations en boucle quand leur bloc est hors écran */
  const loopIO = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('paused-loop', !e.isIntersecting)));
  document.querySelectorAll('.travel').forEach(el => loopIO.observe(el));

  tiltCards();
  loadScene();

  /* En-tête + ligne du parcours : un seul calcul par image */
  const topbar = document.querySelector('.topbar'), tl = document.querySelector('.timeline');
  let ticking = false, scrolled = null, progress = '';
  const update = () => {
    ticking = false;
    const s = scrollY > 10;
    if (s !== scrolled) topbar.classList.toggle('scrolled', scrolled = s);
    if (!tl) return;
    const r = tl.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (innerHeight * 0.7 - r.top) / (r.height || 1))).toFixed(3);
    if (p !== progress) tl.style.setProperty('--progress', progress = p);
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  document.addEventListener('content-updated', onScroll);
  update();
}

if (document.documentElement.dataset.ready) start();
else document.addEventListener('content-ready', start, { once: true });
