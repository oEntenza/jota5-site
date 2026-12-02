/* JOTA5 Chat (/jota5chat/): interações só desta página.
   O main.js cuida do resto (menu, reveal, ampliar prints, formulário, nomes sorteados). */
(() => {
  'use strict';

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- topo: a tela do sistema "deita" e endireita com a rolagem ---------- */
  const stage = $('[data-tilt]');
  if (stage && !reduce) {
    let queued = false;
    const tilt = () => {
      queued = false;
      const top = stage.getBoundingClientRect().top, vh = innerHeight;
      const p = clamp((vh * 0.85 - top) / (vh * 0.6), 0, 1);
      stage.style.setProperty('--tilt', (16 * (1 - p)).toFixed(2) + 'deg');
      stage.style.setProperty('--sc', (0.94 + 0.06 * p).toFixed(3));
    };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(tilt); } }, { passive: true });
    addEventListener('resize', tilt);
    tilt();
  }

  /* ---------- canais: passar o mouse num canal acende o caminho dele no diagrama ---------- */
  const hub = $('.c-hub');
  if (hub) $$('.c-chan__list [data-ch]').forEach((li) => {
    const g = $(`[data-ch="${li.dataset.ch}"]`, hub);
    const on = (v) => { li.classList.toggle('is-hot', v); if (g) g.classList.toggle('is-hot', v); };
    li.addEventListener('pointerenter', () => on(true));
    li.addEventListener('pointerleave', () => on(false));
  });

  /* ---------- tours: abas que trocam a tela; avançam sozinhas até o visitante clicar ---------- */
  $$('[data-tour]').forEach((tour) => {
    const steps = $$('.c-step', tour), shots = $$('.c-shot', tour), label = $('.c-app__bar span', tour);
    let i = 0, auto = !reduce, visible = false;
    const sync = () => tour.classList.toggle('is-auto', auto && visible);
    const show = (k) => {
      i = (k + steps.length) % steps.length;
      steps.forEach((s, n) => {
        const on = n === i;
        s.classList.toggle('is-on', on);
        $('button', s).setAttribute('aria-expanded', on);
        $('.c-step__body', s).inert = !on;
      });
      shots.forEach((img, n) => img.classList.toggle('is-on', n === i));
      if (label) label.textContent = $('.c-step__t', steps[i]).textContent;
    };
    steps.forEach((s, n) => {
      $('button', s).addEventListener('click', () => { auto = false; sync(); show(n); });
      // a barra de progresso da aba aberta é o relógio: quando ela enche, passa para a próxima
      $('.c-step__bar i', s).addEventListener('animationend', () => { if (auto && visible) show(i + 1); });
    });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { threshold: 0.35 }).observe(tour);
    tour.addEventListener('pointerenter', () => tour.classList.add('is-paused'));
    tour.addEventListener('pointerleave', () => tour.classList.remove('is-paused'));
    tour.addEventListener('focusin', () => tour.classList.add('is-paused'));
    tour.addEventListener('focusout', () => tour.classList.remove('is-paused'));
    show(0);
  });

  /* ---------- detalhes: o botão do modo escuro troca o tema do próprio quadro ---------- */
  $$('.v-theme').forEach((b) => b.addEventListener('click', () => {
    const dark = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', dark);
    b.setAttribute('aria-label', dark ? 'Ver o modo claro' : 'Ver o modo escuro');
    b.closest('.c-tile').classList.toggle('is-dark', dark);
  }));

  /* ---------- chatbot: conversa de exemplo com o robô, em loop enquanto está na tela ---------- */
  const sim = $('.c-sim');
  const box = sim && $('.c-sim__msgs', sim);
  if (box) {
    // o main.js já trocou estes textos pelos nomes sorteados da visita
    const txt = (s, d) => { const el = $(s, sim); return (el && el.textContent.trim()) || d; };
    const first = txt('[data-p="2:first"]', 'Juliana');
    const company = txt('[data-co]', 'Clínica Lótus');
    const agent = txt('[data-ag="name"]', 'Ana');
    const art = txt('[data-ag="art"]', 'a');
    const SCRIPT = [
      ['bot', `Olá, ${first}! 👋 Sou ${art === 'o' ? 'o assistente virtual' : 'a assistente virtual'} da ${company}.`],
      ['bot', 'Como posso ajudar?', ['1. Fazer um orçamento', '2. Agendar um horário', '3. Financeiro', '4. Falar com um atendente']],
      ['me', '2'],
      ['bot', 'Perfeito! Qual o melhor dia para você?'],
      ['me', 'Sábado de manhã'],
      ['bot', 'Anotado! Já vou te passar para alguém da equipe ✅'],
      ['sys', 'Etiqueta Lead quente · Transferido para Vendas'],
      ['ag', `Oi, ${first}! Aqui é ${art} ${agent}. Sábado às 10h está livre, posso confirmar?`],
    ];
    const bubble = ([who, text, opts]) => {
      const m = document.createElement('div');
      m.className = `m m--${who}`;
      if (who === 'ag') { const n = document.createElement('small'); n.textContent = agent; m.appendChild(n); }
      m.appendChild(document.createTextNode(text));
      if (opts) {
        const o = document.createElement('div'); o.className = 'm__opts';
        opts.forEach((t) => { const s = document.createElement('span'); s.textContent = t; o.appendChild(s); });
        m.appendChild(o);
      }
      return m;
    };
    if (reduce) SCRIPT.forEach((line) => box.appendChild(bubble(line)));
    else {
      let visible = false, running = false;
      const play = async () => {
        if (running) return;
        running = true;
        while (visible) {
          box.replaceChildren();
          box.classList.remove('is-fading');
          await wait(500);
          for (const line of SCRIPT) {
            if (!visible) break;
            const who = line[0];
            if (who === 'bot' || who === 'ag') {
              const t = document.createElement('div');
              t.className = 'm m--typing m--bot';
              t.innerHTML = '<i></i><i></i><i></i>';
              box.appendChild(t);
              await wait(who === 'ag' ? 1300 : 750);
              t.remove();
            } else await wait(who === 'me' ? 1100 : 500);
            box.appendChild(bubble(line));
            await wait(who === 'bot' && line[2] ? 1400 : 600);
          }
          await wait(3500);
          box.classList.add('is-fading');
          await wait(450);
        }
        running = false;
      };
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) play(); }, { threshold: 0.3 }).observe(sim);
    }
  }

  /* ---------- vídeo: prévia sem som em loop; com som (do início) ao clicar; controles próprios ---------- */
  const film = $('[data-film]');
  const v = film && $('video', film);
  if (v) {
    const track = $('.c-film__track', film), fill = $('i', track), time = $('.c-film__time', film);
    const muteB = $('[data-film-mute]', film), playBs = $$('[data-film-play]', film);
    const vol = $('.c-film__vol', film), volbar = $('.c-film__volbar', film);
    let lastVol = 1; // volume para voltar quando o visitante liga o som de novo
    const saveData = !!(navigator.connection && navigator.connection.saveData);
    const ambientOk = !reduce && !saveData;
    let loaded = false, sound = false;
    const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    // celular ou economia de dados: 720p (8 MB); computador: 1080p (16 MB). Só baixa perto da tela
    const load = () => {
      if (loaded) return;
      loaded = true;
      v.src = innerWidth < 900 || saveData ? v.dataset.srcSd : v.dataset.srcHd;
    };
    const sync = () => {
      film.classList.toggle('is-sound', sound);
      film.classList.toggle('is-paused', v.paused);
      const silent = v.muted || v.volume === 0, level = silent ? 0 : v.volume;
      film.classList.toggle('is-muted', silent);
      $('.c-film__btn[data-film-play]', film).setAttribute('aria-label', v.paused ? 'Tocar o vídeo' : 'Pausar o vídeo');
      muteB.setAttribute('aria-label', silent ? 'Ligar o som' : 'Tirar o som');
      volbar.style.setProperty('--vol', level);
      volbar.setAttribute('aria-valuenow', Math.round(level * 100));
      volbar.setAttribute('aria-valuetext', `${Math.round(level * 100)}%`);
      // controles escondidos ficam fora do Tab e do leitor de tela
      $('.c-film__ui', film).inert = !sound;
      $('.c-film__big', film).inert = !(sound && v.paused);
      $('.c-film__end', film).inert = !film.classList.contains('is-ended');
    };
    const startSound = () => {
      load();
      sound = true;
      film.classList.remove('is-ended');
      v.loop = false; v.muted = false; v.currentTime = 0;
      if (v.volume === 0) v.volume = lastVol;
      v.play().catch(() => {});
      sync();
    };
    const toggle = () => { if (v.paused) v.play().catch(() => {}); else v.pause(); };

    new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: '600px 0px' }).observe(film);
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        // a prévia sem som volta a rodar sozinha; com som, fica pausado até o visitante dar play
        if (!sound && ambientOk) { load(); v.muted = true; v.loop = true; v.play().catch(() => {}); }
      } else if (!v.paused) v.pause();
    }, { threshold: 0.35 }).observe(film);

    $('[data-film-sound]', film).addEventListener('click', startSound);
    $('[data-film-again]', film).addEventListener('click', startSound);
    v.addEventListener('click', () => { if (sound) toggle(); else startSound(); });
    playBs.forEach((b) => b.addEventListener('click', toggle));
    // guarda o volume audível antes de cada mudança, para o botão de som voltar a ele depois do zero
    const keep = () => { if (!v.muted && v.volume > 0.05) lastVol = v.volume; };
    muteB.addEventListener('click', () => {
      if (v.muted || v.volume === 0) { v.muted = false; if (v.volume === 0) v.volume = lastVol; } else { keep(); v.muted = true; }
    });
    // volume: clicar ou arrastar na barra; setas do teclado mudam de 10 em 10%
    const setVol = (val) => { val = Math.max(0, Math.min(1, val)); v.volume = val; v.muted = val === 0; };
    const volAt = (x) => { const r = volbar.getBoundingClientRect(); setVol((x - r.left) / r.width); };
    volbar.addEventListener('pointerdown', (e) => {
      keep();
      volAt(e.clientX);
      volbar.setPointerCapture(e.pointerId);
      vol.classList.add('is-drag'); // a barra continua aberta enquanto arrasta, mesmo se o mouse sair dela
      const move = (ev) => volAt(ev.clientX);
      volbar.addEventListener('pointermove', move);
      volbar.addEventListener('pointerup', () => { volbar.removeEventListener('pointermove', move); vol.classList.remove('is-drag'); keep(); }, { once: true });
    });
    volbar.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 0.1, ArrowUp: 0.1, ArrowLeft: -0.1, ArrowDown: -0.1 }[e.key];
      if (d) { e.preventDefault(); keep(); setVol((v.muted ? 0 : v.volume) + d); }
    });
    $('[data-film-full]', film).addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (film.requestFullscreen) film.requestFullscreen();
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); // iPhone: só o vídeo entra em tela cheia
    });
    ['play', 'pause', 'volumechange'].forEach((ev) => v.addEventListener(ev, sync));
    v.addEventListener('timeupdate', () => {
      const d = v.duration || 77, t = v.currentTime;
      fill.style.transform = `scaleX(${Math.min(1, t / d)})`;
      time.textContent = `${fmt(t)} / ${fmt(d)}`;
      track.setAttribute('aria-valuenow', Math.round(t));
      track.setAttribute('aria-valuetext', `${fmt(t)} de ${fmt(d)}`);
    });
    v.addEventListener('ended', () => { if (sound) film.classList.add('is-ended'); sync(); });

    // arrastar ou clicar na barra para avançar; setas do teclado andam 5 s
    const seek = (x) => { const r = track.getBoundingClientRect(); v.currentTime = Math.max(0, Math.min(1, (x - r.left) / r.width)) * (v.duration || 77); };
    track.addEventListener('pointerdown', (e) => {
      seek(e.clientX);
      track.setPointerCapture(e.pointerId);
      const move = (ev) => seek(ev.clientX);
      track.addEventListener('pointermove', move);
      track.addEventListener('pointerup', () => track.removeEventListener('pointermove', move), { once: true });
    });
    track.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 5, ArrowLeft: -5 }[e.key];
      if (d) { e.preventDefault(); v.currentTime = Math.max(0, v.currentTime + d); }
    });
    // tela cheia: parado por 2,5 s com o vídeo rodando, a barra e o cursor somem; qualquer movimento traz de volta
    let idleT = 0;
    const wake = () => {
      film.classList.remove('is-idle');
      clearTimeout(idleT);
      const full = (document.fullscreenElement || document.webkitFullscreenElement) === film;
      if (full && !v.paused) idleT = setTimeout(() => film.classList.add('is-idle'), 2500);
    };
    film.addEventListener('pointermove', wake);
    ['play', 'pause'].forEach((ev) => v.addEventListener(ev, wake));
    document.addEventListener('fullscreenchange', wake);
    document.addEventListener('webkitfullscreenchange', wake);
    // no toque não existe hover: a barra fica à mostra no modo com som
    film.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') film.classList.add('is-touch'); });
    sync();
  }
})();
