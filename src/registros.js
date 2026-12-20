  // [src/registros.js] Registros: um por elemento editável da página.
  // =========================================================================
  // Registros: um por elemento editável
  // =========================================================================
  function estadoInicial(r) {
    const st = { attrs: [], corpo: null, apagado: false };
    const l = linhas[r.ini];
    if (r.tipo === "div") { const c = Fonte.cerca(l); st.attrs = c ? c.tokens : []; }
    else if (r.tipo === "img") { const im = Fonte.imagens(l)[r.k]; st.attrs = im ? im.tokens : []; r.srcFonte = im ? im.src : ""; r.alt = im ? im.alt : ""; }
    // cabeçalho "## Título {.classe data-state=...}": os atributos vão para a
    // <section>. Slide que começa em "---" não tem {...} (attrs fica vazio).
    else if (r.tipo === "titulo") { const tit = Fonte.titulo(l); st.attrs = tit ? tit.tokens : []; }
    return st;
  }

  function corpoDaFonte(r) {
    if (r.tipo === "titulo") { const tit = Fonte.titulo(linhas[r.ini]); return tit ? tit.texto : ""; }
    if (r.tipo === "div") return linhas.slice(r.ini + 1, r.fim).join("\n");
    if (["texto", "lista", "citacao", "slide", "tabela", "tabela-r"].includes(r.tipo)) return linhas.slice(r.ini, r.fim + 1).join("\n");
    return null;
  }

  function iniciarRegistros() {
    // âncoras escondidas dos parágrafos e listas → data-ed no próprio elemento
    document.querySelectorAll(".reveal .ed-ancora").forEach((a) => {
      const info = D.elementos[a.dataset.ed];
      const tipo = info && info.tipo;
      // citação: a âncora pode estar numa lista ou numa citação dentro dela
      // (> - item, > > texto); o elemento é a citação de fora
      let citacao = tipo === "citacao" ? a.closest("blockquote") : null;
      while (citacao && citacao.parentElement && citacao.parentElement.closest("blockquote")) citacao = citacao.parentElement.closest("blockquote");
      const alvo = tipo === "lista" ? a.closest("ul, ol") : tipo === "citacao" ? citacao : a.closest("p, li, div, span");
      const el = tipo === "texto" ? (a.closest("p") || alvo) : alvo;
      if (el && !el.dataset.ed) el.dataset.ed = a.dataset.ed;
      a.remove();
    });
    for (const [id, info] of Object.entries(D.elementos)) {
      const el = document.querySelector(`.reveal [data-ed="${id}"]`);
      if (!el) continue;
      const r = { id, tipo: info.tipo, ini: info.ini, fim: info.fim, k: info.k || 0, el };
      if (r.tipo === "img" && el.classList.contains("html-img")) r.html = true;
      r.estado = estadoInicial(r);
      r.orig = clonar(r.estado);
      E.regs.set(id, r);
    }
    // um registro por slide (para o título e para saber onde inserir coisas)
    document.querySelectorAll(".reveal .slides section[data-ed-slide]").forEach((sec) => {
      const linha = Number(sec.dataset.edSlide);
      const id = "s" + linha;
      const h = sec.querySelector(":scope > h1, :scope > h2");
      if (h) h.dataset.ed = id;
      const r = { id, tipo: "titulo", ini: linha, fim: linha, k: 0, el: h || null, sec };
      r.estado = estadoInicial(r);
      r.orig = clonar(r.estado);
      E.regs.set(id, r);
    });
  }

  // o slide começa num título "#"/"##" (que pode ter {...}) ou num "---"?
  const temCabecalho = (r) => !!r && r.tipo === "titulo" && !r.perdido && !!Fonte.titulo(linhas[r.ini]);
  const regDe = (el) => (el && el.dataset && el.dataset.ed ? E.regs.get(el.dataset.ed) : null);
  const ehPosicionado = (r) => (r.tipo === "div" || r.tipo === "img") && Fonte.temClasse(r.estado.attrs, "absolute");
  function slideDe(r) {
    if (r.sec) return r.sec;
    return r.el ? r.el.closest("section.slide, .slides section") : null;
  }
  function regDoSlide(sec) {
    const linha = sec && sec.dataset.edSlide;
    return linha !== undefined ? E.regs.get("s" + linha) : null;
  }
  const mudou = (r) => r.novo ? !r.estado.apagado : JSON.stringify(r.estado) !== JSON.stringify(r.orig);
  // a ordem dos slides é um "registro" à parte (não entra em montarMudancas)
  const ORDEM = { id: "ordem", tipo: "ordem", estado: { ordem: [] }, orig: { ordem: [] } };
  let proximaUnidade = 0;
  const unidades = () => [...Reveal.getSlidesElement().children].filter((x) => x.tagName === "SECTION");
  const idUnidade = (sec) => sec.dataset.edUnidade || (sec.dataset.edUnidade = "u" + ++proximaUnidade);
  function ordemMudou() {
    const a = ORDEM.estado.ordem.filter((x) => ORDEM.orig.ordem.includes(x));
    const b = ORDEM.orig.ordem.filter((x) => ORDEM.estado.ordem.includes(x));
    return JSON.stringify(a) !== JSON.stringify(b);
  }
  const pendentes = () => [...E.regs.values()].filter(mudou).length + (ordemMudou() ? 1 : 0);

