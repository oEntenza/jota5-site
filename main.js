/* JOTA5 — interações do site */
(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- header e menu ---------- */
  const header = $('.header');
  const burger = $('.burger');
  const menu = $('.mobile-menu');
  let lastY = scrollY;
  const onScroll = () => {
    if (!header) return;
    const y = scrollY;
    header.classList.toggle('is-scrolled', y > 20);
    const menuOpen = !!menu && menu.classList.contains('is-open');
    header.classList.toggle('is-hidden', !menuOpen && y > lastY && y > 400);
    lastY = y;
  };
  let scrollQueued = false;
  const scrollFns = [onScroll];
  addEventListener('scroll', () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => { scrollQueued = false; scrollFns.forEach((f) => f()); });
  }, { passive: true });
  onScroll();

  const setMenu = (open) => {
    if (!burger || !menu) return;
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    menu.classList.toggle('is-open', open);
    // fechado, o menu só some com clip-path: inert tira os links do Tab e do leitor de tela
    menu.inert = !open;
  };
  if (burger && menu) {
    menu.inert = true;
    burger.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  }

  // voltar ao topo (logo e rodapé): funciona mesmo se o endereço já terminar em #topo
  $$('a[href="#topo"]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    setMenu(false);
    scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', location.pathname + location.search);
  }));

  // home: o selo "Conheça o novo JOTA5 Chat" aparece grande no meio da tela e voa para o lugar dele no header
  const hnew = $('.hnew');
  if (hnew && !reduce && hnew.animate && scrollY < 80) {
    const intro = () => {
      const r = hnew.getBoundingClientRect();
      if (!r.width) return;
      const small = innerWidth < 640;
      const s = small ? 1.5 : 1.9;
      const dx = innerWidth / 2 - (r.left + r.width / 2);
      const dy = innerHeight * (small ? 0.46 : 0.56) - (r.top + r.height / 2);
      const at = (k) => `translate(${dx}px, ${dy}px) scale(${k})`;
      hnew.classList.add('is-intro');
      // surge (com um pulinho), fica parado chamando atenção e desliza até o header
      const a = hnew.animate([
        { transform: at(s * 0.55), opacity: 0, easing: 'cubic-bezier(.34, 1.56, .64, 1)' },
        { transform: at(s), opacity: 1, offset: 0.16, easing: 'linear' },
        { transform: at(s), opacity: 1, offset: 0.56, easing: 'cubic-bezier(.7, 0, .2, 1)' },
        { transform: 'none', opacity: 1 },
      ], { duration: 2700, fill: 'backwards' });
      // um véu escuro por trás (abaixo do header) destaca o selo enquanto ele está no meio
      const veil = document.createElement('div');
      veil.className = 'hnew-veil';
      document.body.appendChild(veil);
      veil.animate([{ opacity: 0 }, { opacity: 1, offset: 0.16 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.78 }, { opacity: 0 }], { duration: 2700, fill: 'forwards' });
      const done = () => { hnew.classList.remove('is-intro'); hnew.classList.add('is-landed'); veil.remove(); };
      a.onfinish = done; a.oncancel = done;
    };
    // espera as fontes para medir o selo já no tamanho final
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(intro));
  }

  // destaca o item do menu da seção visível
  const navLinks = $$('.nav a');
  // só âncoras da própria página (um link como "../" no menu quebraria o querySelector)
  const sections = navLinks.map((a) => a.getAttribute('href') || '').filter((h) => /^#[\w-]+$/.test(h)).map((h) => $(h)).filter(Boolean);
  const navIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => navIO.observe(s));

  /* ---------- reveal ---------- */
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-visible'); revealIO.unobserve(e.target); }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el) => revealIO.observe(el));

  /* ---------- hero: Constellation Grid (adaptado do 21st.dev) ---------- */
  // malha de pontos presos por "molas": o mouse empurra (mais forte quanto mais rápido),
  // os pontos voltam ao lugar, e perto do cursor viram ciano com anéis de radar e coordenadas
  const hero = $('.hero');
  const canvas = $('.hero__grid-bg');
  const mouse = { x: -9999, y: -9999 };
  let heroVisible = true;
  if (hero) new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }).observe(hero);

  if (canvas) {
    const ctx = canvas.getContext('2d', { alpha: false });
    const BG = '#050b1c', NODE = '255,255,255', ACCENT = '56,189,248';
    const SPACING = 55, LINK = 75, LINK2 = LINK * LINK, DAMPING = 0.82;
    // força do efeito de espalhar, ajustada pelo usuário em 2026-10-11 (o original do componente era 1500 / 220)
    const GRID = { force: 900, speed: 150, radius: 120, spring: 18 };
    let w = 0, h = 0, cols = 0, rows = 0, nodes = [];
    const m = { px: -9999, py: -9999 };

    const build = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      w = hero.clientWidth; h = hero.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / SPACING) + 1; rows = Math.ceil(h / SPACING) + 1;
      nodes = [];
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x = i * SPACING, y = j * SPACING;
          nodes.push({ x, y, vx: 0, vy: 0, bx: x, by: y, r: Math.random() * 1.2 + 1.2, pulse: Math.random() * Math.PI * 2,
            label: `${(i * 7).toString(16).toUpperCase()}:${(j * 11).toString(16).toUpperCase()}` });
        }
      }
    };

    const BANDS = 6, lineBands = Array.from({ length: BANDS }, () => []), dotBands = Array.from({ length: 4 }, () => []);
    let last = performance.now(), lastDraw = 0;

    const draw = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      // velocidade do mouse (px por ms) define a força da onda de choque
      const mvx = m.px > -9000 && mouse.x > -9000 ? (mouse.x - m.px) / (dt * 1000 || 1) : 0;
      const mvy = m.py > -9000 && mouse.y > -9000 ? (mouse.y - m.py) / (dt * 1000 || 1) : 0;
      m.px = mouse.x; m.py = mouse.y;
      const speed = Math.hypot(mvx, mvy);

      ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);

      // física: mola de volta para a posição original + empurrão do cursor + amortecimento
      for (const n of nodes) {
        n.pulse += dt * 3;
        const dx = mouse.x - n.x, dy = mouse.y - n.y, d = Math.hypot(dx, dy);
        if (d < GRID.radius && d > 0) {
          const force = (1 - d / GRID.radius) * (GRID.force + speed * GRID.speed);
          n.vx -= (dx / d) * force * dt; n.vy -= (dy / d) * force * dt;
        }
        n.vx += (n.bx - n.x) * GRID.spring * dt; n.vy += (n.by - n.y) * GRID.spring * dt;
        n.vx *= DAMPING; n.vy *= DAMPING;
        n.x += n.vx * dt * 60; n.y += n.vy * dt * 60;
      }

      // ligações: só entre vizinhos da grade (direita, baixo e diagonais), agrupadas por opacidade
      lineBands.forEach((b) => { b.length = 0; });
      const link = (a, b) => {
        const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 >= LINK2) return;
        const k = Math.min(BANDS - 1, Math.floor((Math.sqrt(d2) / LINK) * BANDS));
        lineBands[k].push(a.x, a.y, b.x, b.y);
      };
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const n = nodes[i * rows + j];
          if (j + 1 < rows) link(n, nodes[i * rows + j + 1]);
          if (i + 1 < cols) {
            link(n, nodes[(i + 1) * rows + j]);
            if (j + 1 < rows) link(n, nodes[(i + 1) * rows + j + 1]);
            if (j > 0) link(n, nodes[(i + 1) * rows + j - 1]);
          }
        }
      }
      ctx.lineWidth = 0.7;
      lineBands.forEach((b, k) => {
        if (!b.length) return;
        ctx.strokeStyle = `rgba(${NODE},${((1 - (k + 0.5) / BANDS) * 0.18).toFixed(3)})`;
        ctx.beginPath();
        for (let i = 0; i < b.length; i += 4) { ctx.moveTo(b[i], b[i + 1]); ctx.lineTo(b[i + 2], b[i + 3]); }
        ctx.stroke();
      });

      // pontos: os distantes em lote; os perto do cursor um a um, em ciano, com anel de radar e coordenada
      dotBands.forEach((b) => { b.length = 0; });
      const near = [];
      for (const n of nodes) {
        const d = Math.hypot(mouse.x - n.x, mouse.y - n.y);
        if (d < GRID.radius) { near.push(n, d); continue; }
        const s = Math.sin(n.pulse), k = Math.min(3, Math.floor(((s + 1) / 2) * 4));
        dotBands[k].push(n.x, n.y, Math.max(0.5, n.r + s * 0.3));
      }
      dotBands.forEach((b, k) => {
        if (!b.length) return;
        ctx.fillStyle = `rgba(${NODE},${(0.15 + (k + 0.5) * 0.05).toFixed(3)})`;
        ctx.beginPath();
        for (let i = 0; i < b.length; i += 3) { ctx.moveTo(b[i] + b[i + 2], b[i + 1]); ctx.arc(b[i], b[i + 1], b[i + 2], 0, Math.PI * 2); }
        ctx.fill();
      });
      ctx.font = '8px ui-monospace, SFMono-Regular, Consolas, monospace';
      for (let i = 0; i < near.length; i += 2) {
        const n = near[i], d = near[i + 1];
        ctx.fillStyle = `rgba(${ACCENT},.95)`;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 2.2, 0, Math.PI * 2); ctx.fill();
        if (d < 90) {
          const ring = ((n.pulse * 20) % 30) + 4;
          ctx.strokeStyle = `rgba(${ACCENT},${((1 - ring / 34) * 0.4).toFixed(3)})`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(n.x, n.y, ring, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = `rgba(${ACCENT},.85)`; ctx.fillText(n.label, n.x + 10, n.y - 10);
        }
      }
    };

    const loop = (now) => {
      requestAnimationFrame(loop);
      if (!heroVisible || document.hidden) { last = now; return; }
      if (now - lastDraw < 15) return; // no máximo ~60 quadros/s
      lastDraw = now;
      draw(now);
    };

    build();
    let rt;
    const rebuild = () => { clearTimeout(rt); rt = setTimeout(() => { build(); if (reduce) draw(performance.now()); }, 150); };
    if ('ResizeObserver' in window) new ResizeObserver(rebuild).observe(hero); else addEventListener('resize', rebuild);
    if (reduce) draw(performance.now()); else requestAnimationFrame(loop);
  }

  // inclinação do palco da demo + posição do mouse para a grade
  const stage = $('[data-tilt]');
  const card = $('.stage__card');
  if (finePointer && !reduce && stage && hero) {
    const chips = $$('.chip', stage);
    const shine = $('.stage__shine');
    let pe = null, pending = false;
    // um único rAF por quadro: lê as medidas primeiro e escreve os estilos depois
    const applyPointer = () => {
      pending = false;
      if (!pe) return;
      const r = hero.getBoundingClientRect(), cr = card.getBoundingClientRect();
      mouse.x = pe.clientX - r.left; mouse.y = pe.clientY - r.top;
      const nx = (pe.clientX / innerWidth) * 2 - 1, ny = (pe.clientY / innerHeight) * 2 - 1;
      stage.style.transform = `rotateX(${-ny * 6}deg) rotateY(${nx * 8}deg)`;
      shine.style.transform = `translate(${pe.clientX - cr.left}px, ${pe.clientY - cr.top}px)`;
      chips.forEach((c) => {
        const d = +c.dataset.depth || 30;
        c.style.translate = `${nx * d * 0.4}px ${ny * d * 0.3}px`;
      });
    };
    hero.addEventListener('pointermove', (e) => {
      pe = e;
      if (!pending) { pending = true; requestAnimationFrame(applyPointer); }
    }, { passive: true });
    hero.addEventListener('pointerleave', () => {
      pe = null;
      mouse.x = mouse.y = -9999;
      stage.style.transform = '';
      chips.forEach((c) => { c.style.translate = ''; });
    });
  }


  /* ---------- nomes de exemplo aleatórios (trocam a cada visita) ---------- */
  const pick = (arr) => arr.splice(Math.floor(Math.random() * arr.length), 1)[0];
  const FIRST = ['Marina', 'Juliana', 'Fernanda', 'Camila', 'Beatriz', 'Larissa', 'Patrícia', 'Renata', 'Aline', 'Carolina',
    'Daniela', 'Gabriela', 'Rafael', 'Gustavo', 'Felipe', 'Thiago', 'Bruno', 'Ricardo', 'Eduardo', 'Rodrigo', 'André', 'Marcelo', 'Diego', 'Leonardo'];
  const LAST = ['Souza', 'Oliveira', 'Santos', 'Lima', 'Costa', 'Pereira', 'Almeida', 'Ferreira', 'Rodrigues', 'Carvalho',
    'Ribeiro', 'Martins', 'Barbosa', 'Rocha', 'Mendes', 'Teixeira', 'Moreira', 'Nunes'];
  // a página pode trazer a própria lista em data-companies (a de saúde só sorteia clínicas e hospitais)
  const COMPANIES = document.body.dataset.companies ? document.body.dataset.companies.split('|') : ['Clínica Lótus', 'Imobiliária Porto', 'Ótica Visão', 'Colégio Atlântico', 'Pet Shop Amigo', 'Construtora Orla',
    'Studio Bella', 'Farmácia Vida', 'Escritório Andrade', 'Contábil Santos', 'Auto Center Praia', 'Clínica Sorriso'];
  const people = [0, 1, 2, 3].map(() => {
    const first = pick(FIRST), last = pick(LAST);
    const tel = `(13) 9 ${8000 + Math.floor(Math.random() * 1999)}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
    return { first, full: `${first} ${last}`, short: `${first} ${last[0]}.`, ini: first[0] + last[0], tel };
  });
  const company = pick(COMPANIES);
  const coIni = company.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  $$('[data-p]').forEach((el) => {
    const [i, kind] = el.dataset.p.split(':');
    el.textContent = people[+i][kind];
  });
  // atendentes (lista separada dos clientes; f = feminino, para o "a"/"o")
  const AGENTS = [['Victor'], ['Ana', 'f'], ['Paulo'], ['Júlia', 'f'], ['Carla', 'f'], ['Mateus'], ['Bianca', 'f'], ['Henrique'],
    ['Letícia', 'f'], ['Vinícius'], ['Natália', 'f'], ['Igor'], ['Sabrina', 'f'], ['Caio'], ['Priscila', 'f'], ['Otávio']];
  const team = [0, 1, 2].map(() => pick(AGENTS));
  const agent = { name: team[0][0], art: team[0][1] ? 'a' : 'o', ini: team[0][0][0], ini2: team[1][0][0], ini3: team[2][0][0] };
  $$('[data-ag]').forEach((el) => { el.textContent = agent[el.dataset.ag]; });
  // artigo certo para o nome sorteado ("para o Colégio", "para a Clínica")
  const coArt = /^(Colégio|Pet Shop|Studio|Escritório|Auto Center|Hospital|Instituto|Laboratório|Centro|Consultório)/.test(company) ? 'o' : 'a';
  $$('[data-co]').forEach((el) => { el.textContent = { ini: coIni, art: coArt }[el.dataset.co] || company; });

  /* ---------- hero: palavra que gira ---------- */
  const words = $$('.rotator__word');
  const rotator = $('.rotator');
  // a altura acompanha a frase mais longa (que pode quebrar em 2 linhas no celular)
  const fitRotator = () => {
    rotator.style.height = '';
    const lh = parseFloat(getComputedStyle(rotator).height);
    const max = Math.max(...words.map((w) => w.scrollHeight));
    rotator.style.height = Math.max(lh, max) + 'px';
  };
  if (rotator) {
    fitRotator();
    addEventListener('resize', fitRotator);
    document.fonts && document.fonts.ready.then(fitRotator);
  }
  if (rotator && words.length && !reduce) {
    let wi = 0;
    setInterval(() => {
      const cur = words[wi];
      cur.classList.remove('is-active'); cur.classList.add('is-leaving'); cur.setAttribute('aria-hidden', 'true');
      setTimeout(() => cur.classList.remove('is-leaving'), 800);
      wi = (wi + 1) % words.length;
      words[wi].classList.add('is-active'); words[wi].removeAttribute('aria-hidden');
    }, 2800);
  }

  /* ---------- hero: demo ligação → WhatsApp ---------- */
  const flow = $('.flow');
  if (flow) {
    const stepsEl = $$('.flow__steps li');
    const DUR = [4.6, 3.6, 5.2, 3.2];
    let step = 0, flowTimer, uraTimer;

    // confete
    const confetti = $('.confetti');
    const colors = ['#2af9ff', '#1565ff', '#1fc66a', '#ffc93c', '#fff'];
    for (let i = 0; confetti && i < 26; i++) {
      const c = document.createElement('i');
      const ang = Math.random() * Math.PI * 2, dist = 70 + Math.random() * 110;
      c.style.background = colors[i % colors.length];
      c.style.setProperty('--tx', Math.cos(ang) * dist + 'px');
      c.style.setProperty('--ty', Math.sin(ang) * dist - 30 + 'px');
      c.style.setProperty('--rot', Math.random() * 720 - 360 + 'deg');
      confetti.appendChild(c);
    }

    const goStep = (n) => {
      step = n;
      flow.dataset.step = n;
      stepsEl.forEach((li, i) => {
        li.classList.toggle('is-active', i === n);
        li.classList.toggle('is-done', i < n);
        // reinicia a barrinha
        const b = li.querySelector('button'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
      });
      stepsEl[n].style.setProperty('--step-dur', DUR[n] + 's');
      $$('.ura li').forEach((li) => li.classList.remove('is-hit'));
      clearTimeout(uraTimer);
      const k1 = $('.ura li[data-k="1"]');
      if (n === 0 && k1) uraTimer = setTimeout(() => k1.classList.add('is-hit'), 1900);
      clearTimeout(flowTimer);
      if (!reduce) flowTimer = setTimeout(() => goStep((step + 1) % 4), DUR[n] * 1000);
    };
    $$('.flow__steps button').forEach((b) => b.addEventListener('click', () => goStep(+b.dataset.go)));
    goStep(0);
  }

  /* ---------- recepcionista de IA: ligação de exemplo ---------- */
  const ai = $('.ai');
  if (ai && $('.aicall .wave')) {
    const lines = $$('.aicall .line'), evts = $$('.aicall .evt'), wave = $('.aicall .wave');
    let aiTimers = [], aiRunning = false;
    const later = (fn, ms) => aiTimers.push(setTimeout(fn, ms));
    const playCall = () => {
      aiTimers.forEach(clearTimeout); aiTimers = [];
      [...lines, ...evts].forEach((el) => el.classList.remove('is-in'));
      if (reduce) { [...lines, ...evts].forEach((el) => el.classList.add('is-in')); return; }
      let t = 400;
      lines.forEach((ln) => {
        const isAi = ln.classList.contains('line--ai');
        later(() => { ln.classList.add('is-in'); wave.classList.toggle('is-talking', isAi); }, t);
        t += isAi ? 2600 : 1600;
      });
      later(() => wave.classList.remove('is-talking'), t - 600);
      evts.forEach((ev, i) => later(() => ev.classList.add('is-in'), t + i * 700));
      later(playCall, t + evts.length * 700 + 4500);
    };
    // só anima quando a seção está na tela
    new IntersectionObserver(([e]) => {
      ai.classList.toggle('is-live', e.isIntersecting);
      if (e.isIntersecting && !aiRunning) { aiRunning = true; playCall(); }
      if (!e.isIntersecting && aiRunning) { aiRunning = false; aiTimers.forEach(clearTimeout); }
    }, { threshold: 0.25 }).observe(ai);
  }

  /* ---------- marquee de logos ---------- */
  const track = $('.marquee__track');
  if (track && !reduce) {
    $$('img', track).forEach((img) => {
      const c = img.cloneNode(true); c.alt = ''; c.setAttribute('aria-hidden', 'true'); track.appendChild(c);
    });
  }

  /* ---------- cards com brilho ---------- */
  $$('.glow-card').forEach((c) => c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--gx', e.clientX - r.left + 'px');
    c.style.setProperty('--gy', e.clientY - r.top + 'px');
  }));

  /* ---------- inclinação leve (público) ---------- */
  if (finePointer && !reduce) {
    $$('.tilt-sm').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--ry', x * 14 + 'deg'); el.style.setProperty('--rx', -y * 14 + 'deg');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
    });
  }

  /* ---------- botões magnéticos ---------- */
  if (finePointer && !reduce) {
    $$('.magnetic').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--bx', (e.clientX - r.left - r.width / 2) * 0.18 + 'px');
        b.style.setProperty('--by', (e.clientY - r.top - r.height / 2) * 0.3 + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--bx', '0px'); b.style.setProperty('--by', '0px'); });
    });
  }

  /* ---------- soluções: abas ---------- */
  const sw = $('.switch');
  if (sw) {
    const tabs = $$('[role="tab"]', sw);
    const panels = { goto: $('#panel-goto'), chat: $('#panel-chat') };
    let pbxTimer, inboxTimers = [];

    const runPbx = () => {
      clearInterval(pbxTimer);
      const lines = $$('.pbx__lines path');
      const devs = $$('.pbx .dev');
      let i = 0;
      const tickPbx = () => {
        lines.forEach((l, k) => l.classList.toggle('flowing', k === i));
        devs.forEach((d, k) => d.classList.toggle('is-ringing', k === i));
        i = (i + 1) % devs.length;
      };
      tickPbx();
      if (!reduce) pbxTimer = setInterval(tickPbx, 2200);
    };
    const runInbox = () => {
      inboxTimers.forEach(clearTimeout); inboxTimers = [];
      const msgs = $$('.inbox__msgs .msg');
      msgs.forEach((m) => m.classList.remove('is-in'));
      msgs.forEach((m, k) => inboxTimers.push(setTimeout(() => m.classList.add('is-in'), reduce ? 0 : 300 + k * 750)));
    };

    const showPanel = (key, focus) => {
      sw.dataset.active = key;
      tabs.forEach((t) => {
        const on = t.dataset.panel === key;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      Object.entries(panels).forEach(([k, p]) => {
        const on = k === key;
        p.hidden = !on;
        p.classList.toggle('is-active', on);
        if (on) { p.classList.remove('is-entering'); void p.offsetWidth; p.classList.add('is-entering'); }
      });
      if (key === 'goto') runPbx(); else runInbox();
    };
    tabs.forEach((t) => t.addEventListener('click', () => showPanel(t.dataset.panel)));
    // links com data-tab (ex.: rodapé) abrem a aba certa além de rolar até as soluções
    $$('a[data-tab]').forEach((a) => a.addEventListener('click', () => showPanel(a.dataset.tab)));
    sw.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const next = sw.dataset.active === 'goto' ? 'chat' : 'goto';
      showPanel(next, true);
    });
    showPanel('goto');
  }

  /* ---------- como funciona: linha do tempo pelo scroll ---------- */
  const tl = $('.timeline');
  if (tl) {
    const rail = $('.timeline__rail');
    const nums = $$('.step__num');
    const stepEls = $$('.step');
    const how = $('.how');
    // mesma condição do CSS que prende a seção na tela
    const pinMQ = matchMedia('(min-width: 900px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)');
    let horizontal = false, centers = [];
    const layoutRail = () => {
      horizontal = innerWidth >= 900;
      const tr = tl.getBoundingClientRect();
      centers = nums.map((n) => {
        const r = n.getBoundingClientRect();
        return horizontal ? r.left - tr.left + r.width / 2 : r.top - tr.top + r.height / 2;
      });
      const start = centers[0], end = centers[centers.length - 1];
      if (horizontal) Object.assign(rail.style, { left: start + 'px', width: end - start + 'px', right: 'auto', top: '', bottom: '', height: '' });
      else Object.assign(rail.style, { top: start + 'px', height: end - start + 'px', bottom: 'auto', left: '', width: '', right: '' });
    };
    const updateTl = () => {
      const r = tl.getBoundingClientRect();
      // começa quando a linha entra a 85% da tela e termina quando passa de 35%
      const startY = innerHeight * 0.85, endY = innerHeight * 0.35;
      const first = centers[0], len0 = centers[centers.length - 1] - first;
      let p;
      if (pinMQ.matches) {
        // seção presa: o progresso é quanto já rolou dentro dela; completa em 85% e segura um pouco com tudo aceso
        const hr = how.getBoundingClientRect(), travel = Math.max(1, hr.height - innerHeight);
        p = clamp(-hr.top / travel / 0.85, 0, 1);
      } else {
        p = horizontal
          ? clamp((startY - r.top) / (startY - endY), 0, 1)
          : clamp((innerHeight * 0.6 - (r.top + first)) / len0, 0, 1);
      }
      if (reduce) p = 1;
      rail.style.setProperty('--p', p.toFixed(4));
      const len = centers[centers.length - 1] - centers[0];
      stepEls.forEach((s, i) => s.classList.toggle('is-lit', p * len >= centers[i] - centers[0] - 2));
    };
    layoutRail(); updateTl();
    addEventListener('resize', () => { layoutRail(); updateTl(); });
    scrollFns.push(updateTl);
    addEventListener('load', () => { layoutRail(); updateTl(); });
  }

  /* ---------- globo interativo (adaptado do "Interactive Globe" do 21st.dev) ---------- */
  const globeCanvas = $('.globe__canvas');
  if (globeCanvas) {
    const ctx = globeCanvas.getContext('2d');
    // um ponto por país da lista de ligações internacionais do GoTo; só alguns levam nome para não poluir
    const PLACES = {
      br: [-23.96, -46.33, 'BRASIL'],
      ar: [-34.6, -58.38, 'Buenos Aires'], cl: [-33.45, -70.67], uy: [-34.9, -56.16], pe: [-12.05, -77.04, 'Lima'],
      co: [4.71, -74.07, 'Bogotá'], pa: [8.98, -79.52], cr: [9.93, -84.08], mx: [19.43, -99.13, 'Cidade do México'],
      us: [40.71, -74.01, 'Nova York'], la: [34.05, -118.24, 'Los Angeles'], ca: [43.65, -79.38],
      pt: [38.72, -9.14, 'Lisboa'], es: [40.42, -3.7], uk: [51.51, -0.13, 'Londres'], ie: [53.35, -6.26], fr: [48.86, 2.35],
      be: [50.85, 4.35], nl: [52.37, 4.9], lu: [49.61, 6.13], de: [52.52, 13.4], ch: [46.95, 7.45], at: [48.21, 16.37],
      it: [41.9, 12.5, 'Roma'], dk: [55.68, 12.57], no: [59.91, 10.75], se: [59.33, 18.07], fi: [60.17, 24.94], is: [64.15, -21.94],
      pl: [52.23, 21.01], cz: [50.08, 14.44], sk: [48.15, 17.11], hu: [47.5, 19.04], ro: [44.43, 26.1], bg: [42.7, 23.32],
      gr: [37.98, 23.73], ua: [50.45, 30.52], by: [53.9, 27.57], ru: [55.76, 37.62, 'Moscou'], tr: [41.01, 28.98, 'Istambul'],
      za: [-26.2, 28.05, 'Joanesburgo'], eg: [30.04, 31.24, 'Cairo'], il: [32.08, 34.78], sa: [24.71, 46.68], ae: [25.2, 55.27, 'Dubai'],
      qa: [25.29, 51.53], kw: [29.38, 47.99], bh: [26.23, 50.59], om: [23.59, 58.41],
      pk: [24.86, 67.0], in: [19.08, 72.88, 'Mumbai', 'l'], th: [13.76, 100.5, 'Bangkok'], my: [3.14, 101.69], sg: [1.35, 103.82, 'Singapura'],
      id: [-6.21, 106.85], ph: [14.6, 120.98], hk: [22.32, 114.17, 'Hong Kong'], tw: [25.03, 121.57], cn: [39.9, 116.4, 'Pequim', 'l'],
      kr: [37.57, 126.98, 'Seul'], jp: [35.68, 139.69, 'Tóquio'], au: [-33.87, 151.21, 'Sydney'], nz: [-36.85, 174.76, 'Auckland'],
    };
    const toXYZ = (lat, lng) => {
      const phi = ((90 - lat) * Math.PI) / 180, theta = ((lng + 180) * Math.PI) / 180;
      return [-(Math.sin(phi) * Math.cos(theta)), Math.cos(phi), Math.sin(phi) * Math.sin(theta)];
    };
    // esfera de Fibonacci com 8000 pontos; a máscara diz quais caem em terra
    // (gerada a partir do Natural Earth 110m, domínio público: 1 bit por ponto, 1 = terra)
    const LAND = 'AAAAAICQEJICAkLICQgYIQMgYAAMDJEjM3NkZ83MtL38Fvf6ztNee/v/f+3t/P+dt7vyVv7+ytv5eytr9+2t/J2VsfN3Ul7OyEu5OSk7Z+T03JyQnzN3enZOyO2ZOTE/5+b23JyU23Nzen5Ozc25OT035+bk3Jyek3Nzem5Ozc05OTUnp+Z03Jyak3Nzam5Ozcm4GT0np2bU3Jye0zMyak5OzKgYGTGnpuZUnJyaUXNick5NyKkYMTGjZsTEnJyYUzFiYkZNyIkYMTUjJmT0jJySkTNiakZMyKgZMSWjJ8TUjJqSURNiSkZNyag5MSWjJsSUnJqSU1NiSk5Byak5JSWnpMSUnJKSU1JKSk5Jiak5JSWnoNSUlJISUVBKSk5JqSk4JQWnoJQUlJKSUVJKCkxJqSkpJQWmpJQUkJJCQVJKCkxJoSkgNQWGhJQUkJJCQUBqKggJqSAgNYWHgNQUEJJCQUBqCghBKSggJIWEgNQUEIpCQkBoCgtBKSEgFIWFgBQUEIJCQkAICAkBKSAgFIWFgJBQEIJKQkFIKAsBKSEoFJWFgJBQEApKQkEIKAoFIakgBJSEghBQEAJKQkEIKAoFJakgAJSkohJQEAIKQkEAKAhEBaggABSEogJQEIgKUEEAKAhFBaAgABWAogJQEIgKUEEAKABFBaAgEBWBggJQAIoKUEEhKAAFRaigEBWBgiJQQIiKUEExKCAFRaCAEBSQgmJQQAwKQAExKCAFRaiAEBSQgiJUQAiKQAEhKCBFReCAGBSAggJQQAoKQAEhKAAFBaCAEBSAggJQAAoKQAEhKAIFRaCIFBSAAgJQFAoKQAEhKAAFRaAoFBSAIgJQFAqKQFEpKAJFRKAoFBSBIgJQBIqIQFEIKAJFRKAIFBGBogJQBIqIwFEIKgJFRKgIFBGBoiBUBIqIQBEoIgJFQKgIFAGBoiBEBIqAUBEoAgJFQKgIFAGBImBEBIqAUBEoAgJFQIgIFAGBIkAEBIqAEBEoAgJFwAgIFAEBIkAEBAqAEBAoAAIEgAgIFAAhIkAABAgAARAgAAIAgEAIEAABAEAABAgAAQAgAAIAgEAAAAACAEAAAAAAAQAAAAQAgAAAAAACAQAABAAAAQAAAAQCAAAAAAACAAAACAQAAAAAAAQAAAAAAAACAAAACAAAAAAAAAQAAAAQAAAAAAAACAAAAAAAAAQAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQgAISUgJASUFJKSkdpaSk9p6W3tLSe3vPzfn7Pz/t5Pz+v9/f9/v7//w==';
    const N = 8000, golden = (1 + Math.sqrt(5)) / 2, mask = atob(LAND);
    const land = [], ocean = [];
    for (let i = 0; i < N; i++) {
      const isLand = (mask.charCodeAt(i >> 3) >> (i & 7)) & 1;
      if (!isLand && i % 7) continue; // oceano bem mais ralo
      const th = (2 * Math.PI * i) / golden, ph = Math.acos(1 - (2 * (i + 0.5)) / N);
      (isLand ? land : ocean).push(Math.cos(th) * Math.sin(ph), Math.cos(ph), Math.sin(th) * Math.sin(ph));
    }
    const landDots = new Float32Array(land), oceanDots = new Float32Array(ocean);
    const KEYS = Object.keys(PLACES), V = {};
    KEYS.forEach((k) => { V[k] = toXYZ(PLACES[k][0], PLACES[k][1]); });
    // todas as ligações partem do Brasil: cada uma é um arco que acompanha a superfície da Terra
    // (interpolação esférica entre os dois pontos), mais alto quanto mais longe for o destino
    const ARC_N = 48;
    const arcs = KEYS.filter((k) => k !== 'br').map((k) => {
      const a = V.br, b = V[k];
      const ang = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)), sn = Math.sin(ang) || 1;
      const lift = 0.04 + 0.16 * (ang / Math.PI), pts = new Float32Array(ARC_N * 3); // no máximo 20% acima da superfície, para não sair do canvas
      for (let i = 0; i < ARC_N; i++) {
        const t = i / (ARC_N - 1), wa = Math.sin((1 - t) * ang) / sn, wb = Math.sin(t * ang) / sn;
        const alt = 1 + lift * Math.sin(Math.PI * t);
        for (let c = 0; c < 3; c++) pts[i * 3 + c] = (a[c] * wa + b[c] * wb) * alt;
      }
      return pts;
    });
    const arcX = new Float32Array(ARC_N), arcY = new Float32Array(ARC_N), arcVis = new Uint8Array(ARC_N);
    const heads = [[], [], [], []];

    let w = 0, h = 0, R = 0, cx = 0, cy = 0, visible = false, lastT = 0, time = 0;
    // começa com o Brasil de frente, inclinado para o norte (onde está a maioria dos países), e gira devagar
    let ry = 2.18, rx = -0.3, drag = null;
    // longitude que está de frente para a tela, para acelerar a passagem pelo Pacífico (quase sem países)
    const frontLng = () => ((((-270 - (ry * 180) / Math.PI) % 360) + 540) % 360) - 180;
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      w = globeCanvas.clientWidth; h = globeCanvas.clientHeight;
      globeCanvas.width = w * dpr; globeCanvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(w, h) * 0.38; cx = w / 2; cy = h / 2;
    };
    const FOV = 700;
    const tf = (vx, vy, vz, out) => {
      // gira no eixo dos polos (Y), inclina (X) e projeta; os sinais invertidos deixam o norte em cima e o leste à direita
      const x0 = vx * R, y0 = vy * R, z0 = vz * R;
      const cX = Math.cos(rx), sX = Math.sin(rx), cY = Math.cos(ry), sY = Math.sin(ry);
      const x1 = x0 * cY + z0 * sY, z1 = -x0 * sY + z0 * cY;
      const y2 = y0 * cX - z1 * sX, z2 = y0 * sX + z1 * cX;
      const s = FOV / (FOV + z2);
      out[0] = -x1 * s + cx; out[1] = -y2 * s + cy; out[2] = z2; out[3] = x1; out[4] = y2;
      return out;
    };
    const BANDS = 5, bands = Array.from({ length: BANDS }, () => []);
    const A = [0, 0, 0, 0, 0], B = [0, 0, 0, 0, 0];

    const frame = (t) => {
      requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      if (t - lastT < 15) return;
      const step = Math.min((t - lastT) / 16.7, 3); lastT = t;
      time += 0.015 * step;
      if (!drag && !reduce) {
        const pacific = Math.max(0, Math.cos(((frontLng() + 160) * Math.PI) / 180)) ** 3;
        ry += 0.0023 * step * (1 + 2.2 * pacific);
      }

      ctx.clearRect(0, 0, w, h);
      // brilho em volta do globo: termina antes da borda do canvas para não aparecer cortado em quadrado
      const glowEnd = Math.min(w, h) / 2 - 1;
      const glow = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, glowEnd);
      glow.addColorStop(0, 'rgba(42,160,255,.14)'); glow.addColorStop(0.45, 'rgba(42,160,255,.05)'); glow.addColorStop(1, 'rgba(42,160,255,0)');
      ctx.beginPath(); ctx.arc(cx, cy, glowEnd, 0, Math.PI * 2); ctx.fillStyle = glow; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(150,200,255,.12)'; ctx.lineWidth = 1; ctx.stroke();

      // corpo do globo, para os continentes se destacarem
      const body = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
      body.addColorStop(0, 'rgba(40,110,235,.35)'); body.addColorStop(1, 'rgba(6,24,80,.55)');
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = body; ctx.fill();

      // pontos agrupados por profundidade (poucos fill() por quadro)
      const p = [0, 0, 0, 0, 0];
      const drawDots = (arr, color, a0, a1, r0, r1) => {
        bands.forEach((b) => { b.length = 0; });
        for (let i = 0; i < arr.length; i += 3) {
          tf(arr[i], arr[i + 1], arr[i + 2], p);
          if (p[2] > 0) continue;
          const depth = Math.max(0, Math.min(0.999, -p[2] / R)); // 0 borda, 1 centro
          bands[Math.floor(depth * BANDS)].push(p[0], p[1]);
        }
        bands.forEach((b, k) => {
          if (!b.length) return;
          const f = k / (BANDS - 1), r = r0 + f * (r1 - r0);
          ctx.fillStyle = `rgba(${color},${(a0 + f * (a1 - a0)).toFixed(2)})`;
          ctx.beginPath();
          for (let i = 0; i < b.length; i += 2) { ctx.moveTo(b[i] + r, b[i + 1]); ctx.arc(b[i], b[i + 1], r, 0, Math.PI * 2); }
          ctx.fill();
        });
      };
      drawDots(oceanDots, '120,170,255', 0.08, 0.28, 0.7, 1);
      drawDots(landDots, '175,230,255', 0.3, 0.95, 0.9, 1.6);

      // arcos: um trecho aparece se está de frente ou se "sobe" além da borda do globo (aparece no horizonte)
      ctx.beginPath();
      heads.forEach((hd) => { hd.length = 0; });
      arcs.forEach((pts, r) => {
        for (let i = 0; i < ARC_N; i++) {
          tf(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2], A);
          const dx = A[0] - cx, dy = A[1] - cy, vis = A[2] <= 0 || dx * dx + dy * dy > R * R;
          arcX[i] = A[0]; arcY[i] = A[1]; arcVis[i] = vis ? 1 : 0;
          if (vis) { if (i > 0 && arcVis[i - 1]) ctx.lineTo(A[0], A[1]); else ctx.moveTo(A[0], A[1]); }
        }
        // a "ligação" viajando do Brasil até o destino, com um rastro curto
        const head = (time * 0.22 + r * 0.137) % 1;
        for (let k = 0; k < 4; k++) {
          const t = head - k * 0.018;
          if (t < 0) break;
          const f = t * (ARC_N - 1), i0 = Math.floor(f), i1 = Math.min(ARC_N - 1, i0 + 1), u = f - i0;
          if (!arcVis[i0] || !arcVis[i1]) continue;
          heads[k].push(arcX[i0] + (arcX[i1] - arcX[i0]) * u, arcY[i0] + (arcY[i1] - arcY[i0]) * u);
        }
      });
      ctx.strokeStyle = 'rgba(42,249,255,.17)'; ctx.lineWidth = 1; ctx.stroke();
      heads.forEach((hd, k) => {
        if (!hd.length) return;
        const r = 2.2 - k * 0.4;
        ctx.fillStyle = `rgba(200,255,255,${(0.95 - k * 0.22).toFixed(2)})`;
        ctx.beginPath();
        for (let i = 0; i < hd.length; i += 2) { ctx.moveTo(hd[i] + r, hd[i + 1]); ctx.arc(hd[i], hd[i + 1], r, 0, Math.PI * 2); }
        ctx.fill();
      });

      // marcadores (o Brasil em destaque, com anel expandindo)
      KEYS.forEach((k, i) => {
        const v = V[k], label = PLACES[k][2], toLeft = PLACES[k][3] === 'l';
        let labelRGB;
        tf(v[0], v[1], v[2], B);
        if (B[2] > R * 0.05) return;
        if (k === 'br') {
          const pulse = (time * 0.8) % 1;
          ctx.beginPath(); ctx.arc(B[0], B[1], 5 + pulse * 16, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,255,255,${(0.6 * (1 - pulse)).toFixed(2)})`; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.beginPath(); ctx.arc(B[0], B[1], 4.5, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
          ctx.font = '800 12px Inter, system-ui, sans-serif'; labelRGB = '255,255,255';
        } else {
          const pulse = Math.sin(time * 2 + i) * 0.5 + 0.5;
          ctx.beginPath(); ctx.arc(B[0], B[1], 3 + pulse * 3, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(42,249,255,${(0.15 + pulse * 0.18).toFixed(2)})`; ctx.lineWidth = 1; ctx.stroke();
          ctx.beginPath(); ctx.arc(B[0], B[1], 2, 0, Math.PI * 2); ctx.fillStyle = '#7ff7ff'; ctx.fill();
          ctx.font = '600 11px Inter, system-ui, sans-serif'; labelRGB = '220,240,255';
        }
        // nomes aparecem/somem suavemente: só nos pontos de frente (na borda do globo eles se amontoam)
        const fade = clamp((-B[2] / R - 0.4) / 0.2, 0, 1);
        if (label && fade > 0) {
          ctx.fillStyle = `rgba(${labelRGB},${((k === 'br' ? 1 : 0.8) * fade).toFixed(2)})`;
          // à esquerda do ponto quando pedido ou quando perto da borda direita do canvas
          const left = toLeft || B[0] > w - 110;
          ctx.textAlign = left ? 'right' : 'left';
          // o BRASIL fica acima do ponto, para não encostar em Buenos Aires
          ctx.fillText(label, B[0] + (left ? -8 : 8), B[1] + (k === 'br' ? -9 : 4));
          ctx.textAlign = 'left';
        }
      });
    };

    resize();
    let gr; addEventListener('resize', () => { clearTimeout(gr); gr = setTimeout(resize, 150); });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(globeCanvas);
    requestAnimationFrame(frame);

    // arrastar para girar (na horizontal; no celular a rolagem vertical continua normal)
    globeCanvas.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY, ry, rx };
      globeCanvas.setPointerCapture(e.pointerId);
      globeCanvas.classList.add('is-drag');
    });
    globeCanvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      ry = drag.ry + (e.clientX - drag.x) * 0.006;
      rx = clamp(drag.rx - (e.clientY - drag.y) * 0.004, -0.9, 0.6);
    });
    const endGlobe = () => { drag = null; globeCanvas.classList.remove('is-drag'); };
    globeCanvas.addEventListener('pointerup', endGlobe);
    globeCanvas.addEventListener('pointercancel', endGlobe);
  }

  /* ---------- telas reais do JOTA5 Chat: troca de prints e ampliar ---------- */
  const openLightbox = (src, alt) => {
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', alt || 'Tela do JOTA5 Chat');
    box.innerHTML = '<button type="button" aria-label="Fechar">×</button><figure style="margin:0;display:grid;justify-items:center"><img alt=""><figcaption></figcaption></figure>';
    $('img', box).src = src; $('img', box).alt = alt || '';
    $('figcaption', box).textContent = alt || '';
    const last = document.activeElement;
    const close = () => { box.classList.remove('is-open'); setTimeout(() => box.remove(), 250); removeEventListener('keydown', onKey); if (last && last.focus) last.focus(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('button')) close(); });
    addEventListener('keydown', onKey);
    document.body.appendChild(box);
    requestAnimationFrame(() => box.classList.add('is-open'));
    $('button', box).focus();
  };
  $$('[data-shots]').forEach((fig) => {
    const imgs = $$('.shots__img', fig), tabs = $('.shots__tabs', fig), view = $('.shots__view', fig);
    let i = 0, timer = 0, visible = false, hover = false;
    const btns = imgs.map((img, k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = img.dataset.label || `Tela ${k + 1}`;
      b.setAttribute('aria-pressed', k === 0);
      b.addEventListener('click', () => { show(k); restart(); });
      tabs && tabs.appendChild(b);
      return b;
    });
    const show = (k) => {
      i = (k + imgs.length) % imgs.length;
      imgs.forEach((img, n) => img.classList.toggle('is-on', n === i));
      btns.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    };
    const restart = () => {
      clearInterval(timer);
      if (!reduce && visible && !hover && imgs.length > 1) timer = setInterval(() => show(i + 1), 4500);
    };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; restart(); }, { threshold: 0.3 }).observe(fig);
    fig.addEventListener('pointerenter', () => { hover = true; restart(); });
    fig.addEventListener('pointerleave', () => { hover = false; restart(); });
    if (view) {
      view.setAttribute('role', 'button'); view.tabIndex = 0;
      view.setAttribute('aria-label', 'Ampliar a tela');
      const open = () => openLightbox(imgs[i].currentSrc || imgs[i].src, imgs[i].alt);
      view.addEventListener('click', open);
      view.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    }
  });
  // prints soltos (página do JOTA5 Chat) também ampliam ao clicar
  $$('[data-zoom]').forEach((el) => {
    // em telas que trocam de print (tours da página do JOTA5 Chat), amplia o que está à mostra
    el.addEventListener('click', () => { const img = el.tagName === 'IMG' ? el : ($('img.is-on', el) || $('img', el)); openLightbox(img.currentSrc || img.src, img.alt); });
  });

  /* ---------- contadores ---------- */
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      const el = e.target, target = +el.dataset.count, dur = 1600, t0 = performance.now();
      if (reduce || target === 0) { el.textContent = target; return; }
      const step = (t) => {
        const k = clamp((t - t0) / dur, 0, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - k, 4)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  // o HTML traz o valor real (sem JS, robôs e leitores de tela leem o número certo); zera só se for animar
  $$('[data-count]').forEach((el) => { if (!reduce) el.textContent = '0'; countIO.observe(el); });

  /* ---------- depoimentos ---------- */
  const quotes = $$('.quote');
  const dotsWrap = $('.carousel__dots');
  if (dotsWrap && quotes.length) {
    let qi = 0, qTimer;
    quotes.forEach((_, i) => {
      const d = document.createElement('button');
      d.type = 'button'; d.setAttribute('aria-label', `Depoimento ${i + 1}`);
      d.addEventListener('click', () => showQuote(i, true));
      dotsWrap.appendChild(d);
    });
    const dots = $$('button', dotsWrap);
    const showQuote = (n, user) => {
      const prev = qi;
      qi = (n + quotes.length) % quotes.length;
      quotes.forEach((q, i) => {
        q.classList.toggle('is-active', i === qi);
        q.classList.toggle('is-prev', i === prev && i !== qi);
        q.setAttribute('aria-hidden', i !== qi);
      });
      dots.forEach((d, i) => d.setAttribute('aria-current', i === qi));
      clearInterval(qTimer);
      if (!reduce) qTimer = setInterval(() => showQuote(qi + 1), user ? 10000 : 7000);
    };
    $$('.carousel__btn').forEach((b) => b.addEventListener('click', () => showQuote(qi + +b.dataset.dir, true)));
    let sx = null;
    const ctrack = $('.carousel__track');
    if (ctrack) {
      ctrack.addEventListener('pointerdown', (e) => { sx = e.clientX; });
      ctrack.addEventListener('pointerup', (e) => {
        if (sx === null) return;
        const dx = e.clientX - sx; sx = null;
        if (Math.abs(dx) > 50) showQuote(qi + (dx < 0 ? 1 : -1), true);
      });
    }
    // pausa enquanto o mouse ou o foco do teclado estão no carrossel
    const car = $('.carousel');
    if (car && !reduce) {
      ['mouseenter', 'focusin'].forEach((ev) => car.addEventListener(ev, () => clearInterval(qTimer)));
      ['mouseleave', 'focusout'].forEach((ev) => car.addEventListener(ev, () => {
        clearInterval(qTimer);
        qTimer = setInterval(() => showQuote(qi + 1), 10000);
      }));
    }
    showQuote(0);
  }

  /* ---------- calculadora de atendimentos perdidos (home e saúde) ---------- */
  // a palavra do resultado vem da página: "atendimento" na saúde, "venda" na home (data-um / data-varios na seção)
  const calc = $('.calc');
  if (calc) {
    const um = calc.dataset.um || 'atendimento', varios = calc.dataset.varios || 'atendimentos';
    const DAYS = 22; // dias de atendimento por mês, como diz a nota abaixo do resultado
    const brl = (v) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
    const CENTS = '<span class="calc__cents">,00</span>';
    const inputs = {};
    calc.querySelectorAll('[data-in]').forEach((el) => { inputs[el.dataset.in] = el; });
    const out = (k) => calc.querySelector(`[data-out="${k}"]`);
    const res = (k) => calc.querySelector(`[data-res="${k}"]`);
    // a parte preenchida do trilho acompanha o valor (no Firefox quem faz isso é o ::-moz-range-progress)
    const fill = (el) => el.style.setProperty('--fill', ((el.value - el.min) / (el.max - el.min)) * 100 + '%');

    let summaryT;
    const update = (e) => {
      const calls = +inputs.calls.value, rate = +inputs.rate.value / 100, ticket = +inputs.ticket.value;
      out('calls').textContent = calls;
      out('rate').textContent = inputs.rate.value + '%';
      out('ticket').textContent = brl(ticket);
      // o leitor de tela anuncia o valor com a unidade ("20%", "R$ 200"), não só o número
      inputs.calls.setAttribute('aria-valuetext', `${calls} ${calls === 1 ? 'ligação' : 'ligações'} por dia`);
      inputs.rate.setAttribute('aria-valuetext', inputs.rate.value + '%');
      inputs.ticket.setAttribute('aria-valuetext', brl(ticket));
      const lost = Math.round(calls * rate * DAYS);
      const month = lost * ticket;
      res('lost').textContent = lost.toLocaleString('pt-BR');
      res('month').innerHTML = brl(month) + CENTS;
      res('year').innerHTML = brl(month * 12) + CENTS;
      Object.values(inputs).forEach(fill);
      // resumo para leitor de tela: só depois que a pessoa mexe e para de arrastar (nada é anunciado ao abrir a página)
      clearTimeout(summaryT);
      if (!e) return;
      summaryT = setTimeout(() => {
        res('summary').textContent = `${lost} ${lost === 1 ? um : varios} por mês podem estar indo para outro lugar: cerca de ${brl(month)} por mês e ${brl(month * 12)} por ano.`;
      }, 700);
    };
    calc.addEventListener('input', update);
    update();
  }

  /* ---------- formulário → WhatsApp ---------- */
  const form = $('.form');
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = form.nome.value.trim();
    const empresa = form.empresa.value.trim();
    const interesse = form.interesse.value;
    const field = form.nome.closest('.field');
    field.classList.remove('is-invalid');
    form.nome.setAttribute('aria-invalid', String(!nome));
    if (!nome) {
      void field.offsetWidth; field.classList.add('is-invalid');
      $('.form__err').textContent = 'Conte pra gente o seu nome.';
      form.nome.focus();
      return;
    }
    $('.form__err').textContent = '';
    // landing pages dizem de onde o lead veio (data-origem) e mandam a mensagem em linhas, com o tipo de estabelecimento
    const origem = form.dataset.origem;
    const tipo = form.tipo ? form.tipo.value : '';
    // o grupo de opções pode dar o próprio rótulo (data-label no fieldset), senão vira "Tipo"
    const tipoEl = form.querySelector('input[name="tipo"]');
    const tipoLabel = (tipoEl && tipoEl.closest('fieldset') && tipoEl.closest('fieldset').dataset.label) || 'Tipo';
    const msg = origem
      ? [`Olá! Vim pela ${origem} e gostaria de ${form.dataset.pedido || 'agendar uma demonstração'}.`, `Nome: ${nome}`,
        empresa && `${form.empresa.dataset.label || 'Empresa'}: ${empresa}`, tipo && `${tipoLabel}: ${tipo}`, `Interesse: ${interesse}`].filter(Boolean).join('\n')
      : `Olá! Meu nome é ${nome}${empresa ? `, da ${empresa}` : ''}. Vim pelo site e tenho interesse em: ${interesse}. Gostaria de agendar uma demonstração.`;
    window.open(`https://wa.me/551341415595?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    // avisa o consent.js (Analytics/Ads/Meta medem o lead, se o visitante tiver aceitado)
    document.dispatchEvent(new CustomEvent('j5:lead', { detail: { interesse, origem: origem || 'site' } }));
  });

  /* ---------- botões que abrem o JOTA5 Chat do canto da tela ---------- */
  $$('[data-open-chat]').forEach((b) => b.addEventListener('click', () => {
    if (window.JOTA5Chat) window.JOTA5Chat.open();
    else location.href = 'https://wa.me/551341415595';
  }));

  /* ---------- barra de rolagem customizada (só em computador) ---------- */
  if (finePointer) {
    root.classList.add('has-sb');
    const sb = document.createElement('div');
    sb.className = 'sb';
    sb.setAttribute('aria-hidden', 'true');
    sb.innerHTML = '<div class="sb__track"></div><div class="sb__marks"></div><div class="sb__thumb"><span class="sb__tip"><b></b><i></i></span></div>';
    document.body.appendChild(sb);
    const thumb = $('.sb__thumb', sb), track = $('.sb__track', sb), marksEl = $('.sb__marks', sb);
    const tip = $('.sb__tip', sb), tipName = $('b', tip), tipPct = $('i', tip);
    const secs = $$('[data-sb]');
    let vh = 0, maxScroll = 1, thumbH = 0, travel = 1, tops = [], marks = [], cur = -1, drag = null, scrollT;

    const update = () => {
      const y = scrollY, p = clamp(y / maxScroll, 0, 1);
      thumb.style.transform = `translateY(${p * travel}px)`;
      // o nome da seção fica sempre visível: no topo ele desce para não encostar no menu,
      // perto do fim sobe para não cobrir o botão do WhatsApp
      const center = p * travel + thumbH / 2;
      tip.style.setProperty('--tip-y', clamp(0, 110 - center, vh - 112 - center) + 'px');
      let c = 0;
      for (let i = 0; i < tops.length; i++) if (y + vh * 0.35 >= tops[i]) c = i;
      if (c !== cur) {
        cur = c;
        tipName.textContent = secs[c] ? secs[c].dataset.sb : '';
        marks.forEach((m, i) => m.classList.toggle('is-current', i === c));
      }
      tipPct.textContent = Math.round(p * 100) + '%';
    };

    const measure = () => {
      vh = innerHeight;
      const docH = document.documentElement.scrollHeight;
      maxScroll = Math.max(1, docH - vh);
      thumbH = Math.max(48, (vh * vh) / docH);
      travel = Math.max(1, vh - thumbH);
      thumb.style.height = thumbH + 'px';
      const headerH = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
      tops = secs.map((s) => s.getBoundingClientRect().top + scrollY);
      marksEl.textContent = '';
      marks = secs.map((s, i) => {
        const m = document.createElement('button');
        m.type = 'button'; m.tabIndex = -1; m.className = 'sb__mark';
        m.dataset.label = s.dataset.sb;
        // o marcador fica onde o centro da barra estará quando a seção chegar ao topo
        m.style.top = clamp((tops[i] - (i ? headerH : 0)) / maxScroll, 0, 1) * travel + thumbH / 2 + 'px';
        m.addEventListener('click', (e) => {
          e.stopPropagation();
          if (i === 0) scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
          else s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
        });
        marksEl.appendChild(m);
        return m;
      });
      cur = -1;
      update();
    };

    scrollFns.push(() => {
      update();
      sb.classList.add('is-scrolling');
      clearTimeout(scrollT);
      scrollT = setTimeout(() => sb.classList.remove('is-scrolling'), 700);
    });
    let mt;
    const remeasure = () => { clearTimeout(mt); mt = setTimeout(measure, 120); };
    addEventListener('resize', remeasure);
    addEventListener('load', measure);
    if (document.fonts) document.fonts.ready.then(measure);
    if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.body);
    measure();

    // arrastar a barra
    thumb.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      thumb.setPointerCapture(e.pointerId);
      drag = { y: e.clientY, s: scrollY };
      sb.classList.add('is-drag'); root.classList.add('sb-dragging');
    });
    thumb.addEventListener('pointermove', (e) => {
      if (!drag) return;
      scrollTo({ top: drag.s + ((e.clientY - drag.y) * maxScroll) / travel, behavior: 'instant' });
    });
    const endDrag = () => { drag = null; sb.classList.remove('is-drag'); root.classList.remove('sb-dragging'); };
    thumb.addEventListener('pointerup', endDrag);
    thumb.addEventListener('pointercancel', endDrag);
    thumb.addEventListener('lostpointercapture', endDrag);

    // clicar no trilho pula para aquele ponto da página
    track.addEventListener('click', (e) => {
      const p = clamp((e.clientY - thumbH / 2) / travel, 0, 1);
      scrollTo({ top: p * maxScroll, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ---------- botão do JOTA5 Chat um pouco mais longe do canto (no computador) ---------- */
  // o widget fica num shadow DOM aberto; o CSS do site não alcança, então o ajuste entra lá dentro
  const nudgeChat = (host) => {
    if (!host.shadowRoot || host.shadowRoot.querySelector('style[data-j5-nudge]')) return;
    const st = document.createElement('style');
    st.dataset.j5Nudge = '';
    st.textContent = '@media (hover: hover) and (pointer: fine) and (min-width: 720px) {'
      + '.btn { right: 48px !important; bottom: 28px !important; }'
      + '.frame { right: 48px !important; bottom: 96px !important; max-height: calc(100vh - 116px) !important; } }';
    host.shadowRoot.appendChild(st);
  };
  const chatHost = $('[data-jota5-chat]');
  if (chatHost) nudgeChat(chatHost);
  else {
    const mo = new MutationObserver(() => {
      const h = $('[data-jota5-chat]');
      if (h) { nudgeChat(h); mo.disconnect(); }
    });
    mo.observe(document.body, { childList: true });
    setTimeout(() => mo.disconnect(), 20000);
  }

  $$('.year').forEach((y) => { y.textContent = new Date().getFullYear(); });
})();
