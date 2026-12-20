  // [src/tema.js] Tema da interface do editor (Auto / Claro / Escuro), lembrado no localStorage.
  // =========================================================================
  // Tema da interface
  // =========================================================================
  // O tema vai no atributo data-ed-tema do <html> e só as regras de .ed-ui
  // (barra, inspetor, janelas, ajuda) olham para ele: os slides, a
  // modo slideshow e o ?print-pdf nunca mudam de cor.
  //   auto    segue o sistema (prefers-color-scheme: dark)
  //   claro   sempre claro
  //   escuro  sempre escuro
  const TEMAS = ["auto", "claro", "escuro"];
  const NOMES_TEMAS = { auto: "theme.auto", claro: "theme.light", escuro: "theme.dark" }; // chaves do i18n
  const ICONES_TEMAS = { auto: "◐", claro: "☀", escuro: "☾" };
  const CHAVE_TEMA = "slide-editor:tema";
  const CHAVE_TEMA_ANTIGA = "editor-de-slides:tema"; // v0.x: ainda lida
  function temaGuardado() {
    try {
      const x = localStorage.getItem(CHAVE_TEMA) || localStorage.getItem(CHAVE_TEMA_ANTIGA);
      return TEMAS.includes(x) ? x : "auto";
    } catch { return "auto"; }
  }
  function aplicarTema(tema) {
    if (!TEMAS.includes(tema)) tema = "auto";
    E.tema = tema;
    document.documentElement.setAttribute("data-ed-tema", tema);
    // (só é chamada depois de montarInterface, quando a barra já existe)
    const b = barra ? barra.querySelector('button[data-acao="tema"]') : null;
    if (b) {
      const prox = TEMAS[(TEMAS.indexOf(tema) + 1) % TEMAS.length];
      b.textContent = ICONES_TEMAS[tema];
      b.title = t("bar.tema.tip", { tema: t(NOMES_TEMAS[tema]), prox: t(NOMES_TEMAS[prox]) });
    }
  }
  function trocarTema() {
    const prox = TEMAS[(TEMAS.indexOf(E.tema || "auto") + 1) % TEMAS.length];
    try { localStorage.setItem(CHAVE_TEMA, prox); } catch { /* sem localStorage */ }
    aplicarTema(prox);
    mensagem(t("theme.msg", { tema: t(NOMES_TEMAS[prox]) }), "info");
  }

