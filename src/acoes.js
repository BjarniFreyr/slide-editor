  // [src/acoes.js] Ações da barra (camadas, soltar, apagar, duplicar...).
  // =========================================================================
  // Ações
  // =========================================================================
  function novoRegistro(base) {
    E.proximoNovo += 1;
    const r = Object.assign({ id: "n" + E.proximoNovo, ordem: E.proximoNovo, novo: true, k: 0 }, base);
    E.regs.set(r.id, r);
    return r;
  }

  // ---- camadas (z-index no style=) -------------------------------------
  // Sem z-index, o que segue o fluxo do slide (título, texto, imagens comuns)
  // fica embaixo do que é .absolute. z-index negativo vai para trás até do
  // título; positivo, para a frente dos outros. Quem segue o fluxo ganha
  // também "position: relative" (sem isso o z-index não vale).
  function camadaDe(r) {
    if (!r || !r.estado || !r.estado.attrs) return null;
    const z = parseInt(Fonte.estiloProp(Fonte.valor(r.estado.attrs, "style"), "z-index"), 10);
    return Number.isFinite(z) ? z : null;
  }
  function mudarCamada(r, modo) {
    if (!r || !(r.tipo === "div" || r.tipo === "img") || !r.el) return;
    const sec = slideDe(r);
    const outros = [...E.regs.values()].filter((o) => o !== r && (o.tipo === "div" || o.tipo === "img") &&
      !o.estado.apagado && o.el && o.el.isConnected && slideDe(o) === sec && !o.el.contains(r.el) && !r.el.contains(o.el));
    const zs = outros.map(camadaDe).filter((z) => z !== null);
    const atual = camadaDe(r);
    let z;
    if (modo === "frente") z = Math.max(0, ...zs) + 1;
    else if (modo === "tras") z = Math.min(0, ...zs) - 1;
    else z = (atual || 0) + (modo === "+1" ? 1 : -1);
    if (modo === "frente" && atual !== null && atual >= z - 1 && !zs.includes(atual)) z = atual; // já está na frente
    if (modo === "tras" && atual !== null && atual <= z + 1 && !zs.includes(atual)) z = atual;   // já está atrás
    if (z === atual) { mensagem(modo === "frente" ? t("layer.already-front") : t("layer.already-back"), "info"); return; }
    definirCamada(r, z);
  }
  // põe a camada `z` (0 ou null: sem z-index); um passo de desfazer
  function definirCamada(r, z) {
    if (!r || !(r.tipo === "div" || r.tipo === "img")) return;
    z = z === null || z === undefined ? 0 : z;
    if (z === (camadaDe(r) || 0)) return;
    const antes = antesDe([r]);
    let estilo = Fonte.valor(r.estado.attrs, "style");
    estilo = Fonte.estiloCom(estilo, "z-index", z === 0 ? null : z);
    const solto = ehPosicionado(r);
    const pos = Fonte.estiloProp(estilo, "position");
    if (!solto && z !== 0 && !pos) estilo = Fonte.estiloCom(estilo, "position", "relative");
    if (!solto && z === 0 && pos === "relative") estilo = Fonte.estiloCom(estilo, "position", null);
    r.estado.attrs = Fonte.definir(r.estado.attrs, "style", estilo);
    pintar(r);
    confirmar(antes);
    desenharSelecao();
    atualizarBarra();
    mensagem(z === 0 ? t("layer.normal") : t(z < 0 ? "layer.z.behind" : "layer.z", { z }), "info");
  }

  // ---- alinhar, distribuir e igualar tamanho (só os .absolute) -------------
  // As contas são do Fonte (alinhar, distribuir, igualarTamanho); aqui só se
  // mede cada elemento e se escreve o resultado. Um passo de desfazer.
  const soltosDaSelecao = () => E.selecao.filter((r) => ehPosicionado(r) && r.el && r.el.isConnected && !r.estado.apagado);
  function aplicarCaixas(lista, conta, feito) {
    if (!lista.length) return false;
    const gs = lista.map(geometria);
    const novas = conta(gs);
    const antes = antesDe(lista);
    lista.forEach((r, i) => definirCaixa(r, gs[i], novas[i]));
    lista.forEach(pintar);
    confirmar(antes);
    desenharSelecao();
    atualizarBarra();
    if (feito) mensagem(feito, "info");
    return true;
  }
  // modos de Fonte.alinhar → chave do i18n (align.done.<modo>)
  function alinharSelecao(modo) {
    const lista = soltosDaSelecao();
    if (!lista.length) { mensagem(t("align.need-abs"), "aviso"); return false; }
    const { W, H } = tamanhoDoSlide(slideDe(lista[0]));
    return aplicarCaixas(lista, (gs) => Fonte.alinhar(gs, modo, { width: W, height: H }),
      t((lista.length === 1 ? "align.done-slide." : "align.done.") + modo));
  }
  function distribuirSelecao(eixo) {
    const lista = soltosDaSelecao();
    if (lista.length < 3) { mensagem(t("align.dist-need"), "aviso"); return false; }
    return aplicarCaixas(lista, (gs) => Fonte.distribuir(gs, eixo), eixo === "v" ? t("align.dist.v") : t("align.dist.h"));
  }
  function igualarSelecao(qual) {
    const lista = soltosDaSelecao();
    if (lista.length < 2) { mensagem(t("align.size-need"), "aviso"); return false; }
    return aplicarCaixas(lista, (gs) => Fonte.igualarTamanho(gs, qual), t("align.size.done"));
  }

  // cópia de um bloco ou imagem, logo depois dele (sem passo de desfazer:
  // quem chama junta todas as cópias num passo só)
  function duplicarUm(o) {
    const el = o.el.cloneNode(true);
    el.querySelectorAll("[data-ed]").forEach((x) => x.removeAttribute("data-ed"));
    el.classList.remove("ed-apagado");
    o.el.after(el);
    const estado = clonar(o.estado);
    estado.apagado = false;
    if (o.tipo === "div" && estado.corpo === null) estado.corpo = o.novo ? "" : corpoDaFonte(o);
    const r = novoRegistro({
      tipo: o.tipo, el, sec: slideDe(o), estado,
      orig: { attrs: [], corpo: null, apagado: true },
      ancora: o.novo ? o.ancora : { reg: o },
      srcFonte: o.srcFonte, alt: o.alt, urlOriginal: o.urlOriginal,
    });
    el.dataset.ed = r.id;
    if (ehPosicionado(r)) {
      const g = geometria(o);
      definirPosicao(r, g.left + 24, g.top + 24);
    }
    pintar(r);
    return r;
  }

  // slide sem ligação ao .qmd (ou slide novo ainda não gravado)
  function avisarSlideSemLigacao(sec) {
    mensagem(sec && sec.classList.contains("ed-slide-novo") ? t("act.slide-new-unsaved") : t("act.slide-unlinked"), "erro");
  }

  const acoes = {
    ajuda() { ajuda.hidden = !ajuda.hidden; },
    frente() { mudarCamada(unico(), "frente"); },
    tras() { mudarCamada(unico(), "tras"); },
    inspetor() { mostrarInspetor(!E.inspetor); },
    alinhar() { mostrarInspetor(true); },
    sair() { desligar(); },
    tema() { trocarTema(); },
    forma() { abrirMenuFormas($('button[data-acao="forma"]', barra)); },
    copiarEstilo() { copiarEstiloSel(); },
    colarEstilo() { colarEstiloSel(); },
    desfazer, refazer,

    editar() { if (unico()) abrirTexto(unico()); },
    recortar() { const r = unico(); if (r && r.tipo === "img") abrirRecorte(r); },

    // todos os selecionados (menos o título), num passo só de desfazer
    apagar() {
      const lista = E.selecao.filter((r) => r.tipo !== "titulo" && !r.estado.apagado);
      if (!lista.length) return;
      const antes = antesDe(lista);
      for (const r of lista) { r.estado.apagado = true; pintar(r); }
      confirmar(antes);
      selecionar(null);
      mensagem(tn("act.deleted", lista.length), "info");
    },

    soltar() {
      const r = unico();
      if (!r || ehPosicionado(r) || !(r.tipo === "div" || r.tipo === "img")) return;
      const g = geometria(r);
      const antes = antesDe([r]);
      let tk = Fonte.porClasse(r.estado.attrs, "absolute");
      tk = Fonte.tirarClasse(tk, "r-stretch");
      tk = Fonte.definir(tk, "left", redondo(g.left) + "px");
      tk = Fonte.definir(tk, "top", redondo(g.top) + "px");
      tk = Fonte.definir(tk, "width", redondo(g.width - g.extraW) + "px");
      if (r.tipo === "img") tk = Fonte.definir(tk, "height", null);
      r.estado.attrs = tk;
      pintar(r);
      confirmar(antes);
      desenharSelecao();
      atualizarBarra();
    },

    // todos os blocos e imagens selecionados, num passo só de desfazer
    duplicar() {
      const lista = E.selecao.filter((o) => (o.tipo === "div" || o.tipo === "img") && o.el && !o.estado.apagado);
      if (!lista.length) return;
      const novos = lista.map(duplicarUm);
      confirmar(novos.map((r) => [r, Object.assign(clonar(r.estado), { apagado: true })]));
      definirSelecao(novos);
      mensagem(tn("act.duplicated", novos.length), "info");
    },

    texto() {
      const sec = slideAtual();
      const rs = regDoSlide(sec);
      if (!rs) { avisarSlideSemLigacao(sec); return; }
      const W = Reveal.getConfig().width, H = Reveal.getConfig().height;
      const el = document.createElement("div");
      sec.appendChild(el);
      const r = novoRegistro({
        tipo: "div", el, sec,
        estado: { attrs: [".absolute", `left=${redondo(W / 2 - 200)}px`, `top=${redondo(H / 2 - 40)}px`, "width=400px"], corpo: t("act.new-text"), apagado: false },
        orig: { attrs: [], corpo: null, apagado: true },
        ancora: { slide: rs },
      });
      el.dataset.ed = r.id;
      pintar(r);
      confirmar([[r, Object.assign(clonar(r.estado), { apagado: true })]]);
      selecionar(r);
      abrirTexto(r, true);
    },

    tabela() {
      const sec = slideAtual();
      const rs = regDoSlide(sec);
      if (!rs) { avisarSlideSemLigacao(sec); return; }
      const el = document.createElement("table");
      sec.appendChild(el);
      const corpo = Fonte.montarTabela({ cab: [1, 2, 3].map((n) => t("table.col", { n })), alinh: ["l", "r", "r"], linhas: [["", "", ""], ["", "", ""]] }).join("\n");
      const r = novoRegistro({
        tipo: "tabela", el, sec,
        estado: { attrs: [], corpo, apagado: false },
        orig: { attrs: [], corpo: null, apagado: true },
        ancora: { slide: rs },
      });
      el.dataset.ed = r.id;
      pintar(r);
      confirmar([[r, Object.assign(clonar(r.estado), { apagado: true })]]);
      selecionar(r);
      abrirTabela(r, true);
    },

    async imagem() {
      const escolhido = await escolherImagem();
      if (escolhido) await inserirImagem(escolhido.arquivo, escolhido.alca);
    },

    salvar() { salvar(); },
    renderizar() { renderizar(); },
    slide() { abrirGaleria(); },
    organizar() { abrirOrganizar(); },
    async trocar() {
      const r = unico();
      if (!r || r.tipo !== "img") return;
      const escolhido = await escolherImagem();
      if (escolhido) await trocarImagem(r, escolhido.arquivo, escolhido.alca);
    },
  };

