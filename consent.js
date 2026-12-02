/* JOTA5 — consentimento de cookies (LGPD) + Google Analytics / Google Ads / Meta Pixel
   As ferramentas só carregam depois que o visitante aceita. Para ativar, preencha os IDs abaixo. */
(() => {
  'use strict';

  const TRACKING = {
    ga4: 'G-YSE72G4TDY',    // Google Analytics 4
    googleAds: 'AW-16776228781', // Google Ads (tag do Google da conta 464-381-0362)
    googleAdsLeadLabel: 'BTmVCIaLoZgdEK3fw78-', // conversão "Lead do site (formulário)"
    metaPixel: '',          // Meta (Facebook/Instagram), ex.: '1234567890'
  };

  const KEY = 'j5-consent', VERSION = 1, MAX_AGE = 365 * 24 * 3600 * 1000; // pergunta de novo após 1 ano
  const hasStats = !!TRACKING.ga4, hasAds = !!(TRACKING.googleAds || TRACKING.metaPixel);
  // trechos da Política de Privacidade marcados com data-track só aparecem se a ferramenta estiver ativa
  const active = { ga4: hasStats, gads: !!TRACKING.googleAds, meta: !!TRACKING.metaPixel, ads: hasAds, both: !!(TRACKING.googleAds && TRACKING.metaPixel) };
  document.querySelectorAll('[data-track]').forEach((el) => { el.hidden = !active[el.dataset.track]; });
  if (!hasStats && !hasAds) return; // nada configurado: não há o que pedir

  /* ---------- armazenamento da escolha (no próprio navegador) ---------- */
  const read = () => {
    try {
      const c = JSON.parse(localStorage.getItem(KEY));
      if (c && c.v === VERSION && Date.now() - c.ts < MAX_AGE) return c;
    } catch (e) { /* navegador sem armazenamento: pergunta a cada visita */ }
    return null;
  };
  const save = (c) => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* ignora */ } };

  /* ---------- Google (gtag) com Consent Mode v2: tudo negado até o visitante escolher ---------- */
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });

  let googleLoaded = false, metaLoaded = false;
  const loadScript = (src) => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); };

  const apply = (c) => {
    const g = (on) => (on ? 'granted' : 'denied');
    gtag('consent', 'update', { analytics_storage: g(c.stats), ad_storage: g(c.ads), ad_user_data: g(c.ads), ad_personalization: g(c.ads) });
    const wantGoogle = (c.stats && TRACKING.ga4) || (c.ads && TRACKING.googleAds);
    if (wantGoogle && !googleLoaded) {
      googleLoaded = true;
      loadScript('https://www.googletagmanager.com/gtag/js?id=' + (TRACKING.ga4 || TRACKING.googleAds));
      gtag('js', new Date());
      if (TRACKING.ga4) gtag('config', TRACKING.ga4);
      if (TRACKING.googleAds && c.ads) gtag('config', TRACKING.googleAds);
    }
    if (c.ads && TRACKING.metaPixel && !metaLoaded) {
      metaLoaded = true;
      /* código padrão do Meta Pixel */
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', TRACKING.metaPixel);
      fbq('track', 'PageView');
    }
  };

  // ao retirar um consentimento: apaga os cookies dessas ferramentas e recarrega para descarregá-las
  const revoke = () => {
    document.cookie.split(';').map((x) => x.split('=')[0].trim()).filter((n) => /^(_ga|_gid|_gcl|_fbp|_fbc)/.test(n)).forEach((n) => {
      [location.hostname, '.' + location.hostname.replace(/^www\./, '')].forEach((d) => {
        document.cookie = `${n}=; Max-Age=0; path=/; domain=${d}`;
      });
      document.cookie = `${n}=; Max-Age=0; path=/`;
    });
    location.reload();
  };

  /* ---------- eventos que interessam para medir anúncios ---------- */
  const track = (name, params = {}, metaEvent) => {
    const c = read();
    if (!c) return;
    if (googleLoaded) gtag('event', name, params);
    if (metaEvent && metaLoaded && c.ads) fbq('track', metaEvent);
  };
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('[data-jota5-chat]')) { track('contato_chat_site', {}, 'Contact'); return; }
    const a = e.target.closest('a');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (/wa\.me|whatsapp/.test(href)) track('contato_whatsapp', { local: a.className || 'link' }, 'Contact');
    else if (href.startsWith('tel:')) track('contato_telefone', {}, 'Contact');
    else if (href.startsWith('mailto:')) track('contato_email', {}, 'Contact');
    else if (href.includes('writereview')) track('clique_avaliar_google');
  });
  // o formulário do site dispara este evento quando é enviado com sucesso
  document.addEventListener('j5:lead', (e) => {
    track('generate_lead', { interesse: e.detail && e.detail.interesse, origem: e.detail && e.detail.origem }, 'Lead');
    const c = read();
    if (c && c.ads && googleLoaded && TRACKING.googleAds && TRACKING.googleAdsLeadLabel) {
      gtag('event', 'conversion', { send_to: `${TRACKING.googleAds}/${TRACKING.googleAdsLeadLabel}` });
    }
  });

  /* ---------- banner ---------- */
  const policy = '/politica-de-privacidade.html'; // caminho absoluto: o banner também aparece em páginas de pasta, como /saude/
  const box = document.createElement('div');
  box.className = 'cookie';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-labelledby', 'cookie-title');
  box.setAttribute('aria-describedby', 'cookie-desc');
  box.hidden = true;
  box.innerHTML = `
    <p class="cookie__title" id="cookie-title">Sua privacidade</p>
    <p class="cookie__desc" id="cookie-desc">Usamos cookies para entender como o site é usado${hasAds ? ' e para melhorar nossos anúncios' : ' e melhorar a sua experiência'}. Você escolhe o que permitir e pode mudar isso quando quiser. <a href="${policy}">Política de Privacidade</a></p>
    <div class="cookie__prefs" hidden>
      <label class="cookie__opt"><input type="checkbox" checked disabled><span><b>Necessários</b>Guardam a sua escolha sobre cookies. Sempre ativos.</span></label>
      ${hasStats ? '<label class="cookie__opt"><input type="checkbox" data-k="stats"><span><b>Estatística</b>Google Analytics: quantas pessoas visitam e o que mais interessa.</span></label>' : ''}
      ${hasAds ? `<label class="cookie__opt"><input type="checkbox" data-k="ads"><span><b>Marketing</b>${[TRACKING.googleAds && 'Google Ads', TRACKING.metaPixel && 'Meta'].filter(Boolean).join(' e ')}: medir e personalizar anúncios.</span></label>` : ''}
    </div>
    <div class="cookie__actions">
      <button type="button" class="cookie__btn cookie__btn--link" data-act="custom">Personalizar</button>
      <button type="button" class="cookie__btn" data-act="reject">Recusar</button>
      <button type="button" class="cookie__btn cookie__btn--primary" data-act="accept">Aceitar todos</button>
    </div>`;
  document.body.appendChild(box);

  const prefs = box.querySelector('.cookie__prefs');
  const boxes = () => [...box.querySelectorAll('input[data-k]')];
  const show = (withPrefs) => {
    const c = read();
    boxes().forEach((i) => { i.checked = !!(c && c[i.dataset.k]); });
    prefs.hidden = !withPrefs;
    box.querySelector('[data-act="custom"]').textContent = withPrefs ? 'Salvar escolhas' : 'Personalizar';
    box.hidden = false;
    document.documentElement.classList.add('cookie-open');
    requestAnimationFrame(() => box.classList.add('is-in'));
  };
  const hide = () => {
    box.classList.remove('is-in');
    document.documentElement.classList.remove('cookie-open');
    setTimeout(() => { box.hidden = true; }, 300);
  };
  const decide = (stats, ads) => {
    const before = read();
    const c = { v: VERSION, ts: Date.now(), stats: hasStats && stats, ads: hasAds && ads };
    save(c);
    hide();
    if (before && ((before.stats && !c.stats) || (before.ads && !c.ads))) revoke();
    else apply(c);
  };
  box.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]');
    if (!act) return;
    if (act.dataset.act === 'accept') decide(true, true);
    else if (act.dataset.act === 'reject') decide(false, false);
    else if (prefs.hidden) show(true);
    else {
      const v = Object.fromEntries(boxes().map((i) => [i.dataset.k, i.checked]));
      decide(!!v.stats, !!v.ads);
    }
  });

  // link "Preferências de cookies" no rodapé reabre o banner
  document.querySelectorAll('[data-cookie-prefs]').forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', (e) => { e.preventDefault(); show(true); });
  });

  const saved = read();
  if (saved) apply(saved);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => show(false));
  else show(false);
})();
