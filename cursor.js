/* JOTA5 — cursor customizado (anel + ponto), só em computador com mouse */
(() => {
  'use strict';
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  const ring = document.createElement('div');
  const dot = document.createElement('div');
  ring.className = 'cursor';
  dot.className = 'cursor-dot';
  ring.setAttribute('aria-hidden', 'true');
  dot.setAttribute('aria-hidden', 'true');
  document.body.append(ring, dot);
  root.classList.add('has-cursor');

  const HOVER = 'a, button, [role="tab"], label, select, summary, .chip, .sb__track, .sb__thumb, .sb__mark';
  const TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]), textarea, [contenteditable="true"]';
  const DRAG = '.globe__canvas';
  // áreas claras (cursor azul-marinho) e áreas escuras dentro delas (volta a ser branco); vale a mais próxima
  // seções novas podem se marcar com data-cursor="light" ou data-cursor="dark" em vez de entrar nestas listas
  const LIGHT = '.pains, .solutions, .ai, .audience, .testi, .form, .chip, .page-legal main, [data-cursor="light"]';
  const DARK = '.pbx, .aicall, .switch__thumb, .cookie, .legal-hero, .btn--primary, .tag--new, [data-cursor="dark"]';

  let x = -100, y = -100, rx = -100, ry = -100, raf = 0, state = '', lastTarget = null;
  const isLight = (t) => {
    for (let el = t; el && el !== document.body; el = el.parentElement) {
      if (el.matches(DARK)) return false;
      if (el.matches(LIGHT)) return true;
    }
    return false;
  };
  const EASE = reduce ? 1 : 0.2; // o anel segue com um leve atraso; o ponto acompanha na hora

  const update = (t) => {
    if (t !== lastTarget) {
      lastTarget = t;
      const light = !!t && isLight(t);
      ring.classList.toggle('on-light', light); dot.classList.toggle('on-light', light);
    }
    setState(!t ? '' : t.closest(TEXT) ? 'text' : t.closest(DRAG) ? 'drag' : t.closest(HOVER) ? 'hover' : '');
  };

  const loop = () => {
    rx += (x - rx) * EASE; ry += (y - ry) * EASE;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    raf = Math.abs(x - rx) + Math.abs(y - ry) > 0.1 ? requestAnimationFrame(loop) : 0;
  };

  const setState = (s) => {
    if (s === state) return;
    ring.classList.remove('is-hover', 'is-text', 'is-drag');
    if (s) ring.classList.add('is-' + s);
    dot.classList.toggle('is-text', s === 'text');
    state = s;
  };

  addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    if (!root.classList.contains('cursor-in')) { rx = x; ry = y; root.classList.add('cursor-in'); }
    if (!raf) raf = requestAnimationFrame(loop);
    const t = e.target instanceof Element ? e.target : null;
    // o botão e a janela do JOTA5 Chat ficam isolados do site: ali vale o cursor normal
    root.classList.toggle('cursor-off', !!(t && t.closest('[data-jota5-chat]')));
    update(t);
  }, { passive: true });

  // ao rolar com o mouse parado, o que está embaixo do cursor muda: atualiza cor e estado
  let scrollQueued = false;
  addEventListener('scroll', () => {
    if (scrollQueued || !root.classList.contains('cursor-in')) return;
    scrollQueued = true;
    requestAnimationFrame(() => { scrollQueued = false; update(document.elementFromPoint(x, y)); });
  }, { passive: true });

  addEventListener('pointerdown', () => ring.classList.add('is-down'), { passive: true });
  addEventListener('pointerup', () => ring.classList.remove('is-down'), { passive: true });
  // some quando o mouse sai da janela e volta quando entra
  document.addEventListener('mouseleave', () => root.classList.remove('cursor-in'));
  document.addEventListener('mouseenter', () => root.classList.add('cursor-in'));
  addEventListener('blur', () => root.classList.remove('cursor-in'));
  // em tela cheia só o elemento ampliado aparece (ex.: o vídeo da página do JOTA5 Chat): o anel e o ponto vão junto com ele
  const follow = () => {
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    (fs && fs !== root && fs.tagName !== 'VIDEO' ? fs : document.body).append(ring, dot);
  };
  document.addEventListener('fullscreenchange', follow);
  document.addEventListener('webkitfullscreenchange', follow);
})();
