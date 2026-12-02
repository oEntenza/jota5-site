/* JOTA5 — páginas por segmento: o quadro "Um dia no..." alterna entre "Hoje" e "Com a JOTA5".
   O resto (menu, calculadora, formulário, dúvidas) fica no main.js. */
(() => {
  'use strict';
  const day = document.querySelector('[data-day]');
  if (!day) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tabs = [...day.querySelectorAll('[data-mode]')];
  let timer = 0, auto = !reduce, visible = false;
  const set = (mode) => {
    day.dataset.mode = mode;
    tabs.forEach((t) => { const on = t.dataset.mode === mode; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
  };
  // alterna sozinho a cada 5 s enquanto o quadro está na tela; para de vez quando o visitante clica
  const tick = () => {
    clearTimeout(timer);
    if (auto && visible) timer = setTimeout(() => { set(day.dataset.mode === 'jota5' ? 'hoje' : 'jota5'); tick(); }, 5000);
  };
  tabs.forEach((t) => {
    t.addEventListener('click', () => { auto = false; clearTimeout(timer); set(t.dataset.mode); });
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); auto = false; clearTimeout(timer);
      const next = tabs.at((tabs.indexOf(t) + 1) % tabs.length);
      set(next.dataset.mode); next.focus();
    });
  });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; tick(); }, { threshold: 0.4 }).observe(day);
  set('hoje');
})();
