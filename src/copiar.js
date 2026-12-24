  // [src/copiar.js] Copiar, recortar, colar (Ctrl+C / Ctrl+X / Ctrl+V) e duplicar elementos.
  // =========================================================================
  // Copiar e colar elementos, no mesmo slide ou em outro
  // =========================================================================
  // Uma cópia é um retrato: o que se fizer com o original depois (mover,
  // apagar, salvar) não muda o que vai ser colado. E.copiados = { lista, vezes }
  const COPIAVEIS = ["div", "img", "texto", "lista", "citacao", "tabela", "tabela-r"];
  const podeCopiar = (r) => !!r && COPIAVEIS.includes(r.tipo) && !!r.el && !r.estado.apagado;

  function copiaDe(o) {
    const el = o.el.cloneNode(true);
    const estado = clonar(o.estado);
    const imagens = new Map([...(o.imagensConhecidas || []), ...imagensConhecidas(o.el)]);
    [el, ...el.querySelectorAll("*")].forEach((x) => { x.removeAttribute("data-ed"); x.classList.remove("ed-apagado"); });
    if (o.tipo !== "img") estado.corpo = Fonte.semRecuo(corpoAtual(o) || "");
    const g = ehPosicionado(o) ? geometria(o) : null;
    return {
      // a tabela do R colada é igual à que se acrescenta por "Do R…"
      tipo: o.tipo === "tabela-r" ? "tabela" : o.tipo, el, estado, imagens, origem: o, sec: slideDe(o), g,
      // dentro de outro bloco posicionado, left/top não são os do slide
      dentro: !!g && o.el.offsetParent !== slideDe(o),
      html: o.html, srcFonte: o.srcFonte, alt: o.alt, urlOriginal: o.urlOriginal, srcPagina: o.srcPagina,
      recorteDaPagina: o.recorteDaPagina !== undefined ? o.recorteDaPagina : o.novo ? undefined : Fonte.valor(o.orig.attrs, "recorte"),
    };
  }
  // Põe na página um registro novo a partir da cópia (sem passo de desfazer).
  // `por(el)` põe o elemento no lugar; `desloca`: px para baixo e para a
  // direita. Se o original continua lá, a cópia vai sem o #id e sem o nome
  // dos chunks do R: repetidos, o Quarto não renderiza.
  function porCopia(c, sec, ancora, por, desloca) {
    const el = c.el.cloneNode(true);
    const estado = clonar(c.estado);
    estado.apagado = false;
    const o = c.origem;
    if (c.colada || (E.regs.get(o.id) === o && !o.estado.apagado)) {
      if (typeof estado.corpo === "string") estado.corpo = Fonte.semNomesDeChunk(estado.corpo);
      estado.attrs = estado.attrs.filter((x) => !x.startsWith("#"));
      [el, ...el.querySelectorAll("[id]")].forEach((x) => x.removeAttribute("id"));
    }
    por(el);
    const r = novoRegistro({
      tipo: c.tipo, el, sec, estado, ancora,
      orig: { attrs: [], corpo: null, apagado: true },
      srcFonte: c.srcFonte, alt: c.alt, urlOriginal: c.urlOriginal, srcPagina: c.srcPagina, recorteDaPagina: c.recorteDaPagina,
      html: c.html, imagensConhecidas: c.imagens,
      clonado: estado.corpo, // a prévia é a própria cópia, até se editar o texto
    });
    el.dataset.ed = r.id;
    if (c.g && (desloca || c.dentro)) definirPosicao(r, c.g.left + desloca, c.g.top + desloca);
    pintar(r);
    return r;
  }
  const passoDeNovos = (novos) => novos.map((r) => [r, Object.assign(clonar(r.estado), { apagado: true })]);

  // cópia de um bloco ou imagem, logo depois dele
  function duplicarUm(o) {
    return porCopia(copiaDe(o), slideDe(o), o.novo ? o.ancora : { reg: o }, (el) => o.el.after(el), 24);
  }

  function copiarSel(silencio) {
    const lista = E.selecao.filter(podeCopiar);
    if (!lista.length) { mensagem(t("clip.need"), "aviso"); return false; }
    // na ordem do slide, para quem está na frente continuar na frente
    lista.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    E.copiados = { lista: lista.map(copiaDe), vezes: new Map() };
    // também como texto, para colar no .qmd aberto em outro programa
    try {
      const md = E.copiados.lista.map((c) => linhasNovas(c).join("\n")).join("\n\n") + "\n";
      if (navigator.clipboard) navigator.clipboard.writeText(md).catch(() => { /* sem permissão: só no editor */ });
    } catch { /* idem */ }
    if (!silencio) mensagem(tn("clip.copied", lista.length), "ok");
    return true;
  }
  function recortarSel() {
    if (!copiarSel(true)) return false;
    const n = E.copiados.lista.length;
    const antes = antesDe(E.copiados.lista.map((c) => c.origem));
    for (const [r] of antes) { r.estado.apagado = true; pintar(r); }
    confirmar(antes);
    selecionar(null);
    mensagem(tn("clip.cut", n), "ok");
    return true;
  }
  function colarSel() {
    if (!E.copiados) { mensagem(t("clip.none"), "aviso"); return false; }
    const sec = slideAtual(), rs = regDoSlide(sec);
    if (!rs) { avisarSlideSemLigacao(sec); return false; }
    const { lista, vezes } = E.copiados;
    // no slide de onde veio (ou colando de novo), um pouco para o lado, para
    // não ficar escondida em cima da outra; em outro slide, no mesmo lugar
    const vivo = (c) => E.regs.get(c.origem.id) === c.origem && !c.origem.estado.apagado;
    const n = vezes.has(sec) ? vezes.get(sec) : lista.some((c) => c.sec === sec && vivo(c)) ? 1 : 0;
    vezes.set(sec, n + 1);
    const novos = lista.map((c) => porCopia(c, sec, { slide: rs }, (el) => sec.appendChild(el), 24 * n));
    lista.forEach((c) => { c.colada = true; });
    confirmar(passoDeNovos(novos));
    definirSelecao(novos);
    mensagem(tn("clip.pasted", novos.length), "ok");
    return true;
  }

