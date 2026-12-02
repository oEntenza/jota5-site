/* JOTA5 — landing page de saúde: atalhos do formulário (a calculadora agora fica no main.js, compartilhada com a home) */
(() => {
  'use strict';

  /* ---------- botões com data-interesse já marcam a opção certa no formulário ---------- */
  document.querySelectorAll('a[data-interesse]').forEach((a) => a.addEventListener('click', () => {
    const opt = document.querySelector(`.form input[name="interesse"][value="${a.dataset.interesse}"]`);
    if (opt) opt.checked = true;
  }));
})();
