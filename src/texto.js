  // [src/texto.js] Janela de edição de texto (markdown).
  function abrirTexto(r, novo) {
    if (!r || !r.el) return;
    if ((r.tipo === "tabela" || r.tipo === "tabela-r") && abrirTabela(r, novo) !== false) return;
    if (!["div", "texto", "lista", "citacao", "titulo", "slide", "tabela", "tabela-r"].includes(r.tipo)) return;
    fecharPopup(true);
    const internos = internosDe(r);
    const antes = antesDe([r, ...internos]);
    const textoAtual = corpoAtual(r);
    const comAtributos = r.tipo === "div";
    const el = criar("div", "ed-ui ed-popup", document.body, `
      <div class="ed-popup-titulo">${t(r.tipo === "titulo" ? "text.title.titulo" : r.tipo === "slide" ? "text.title.slide" : r.tipo === "tabela-r" ? "text.title.chunk" : r.tipo === "citacao" ? "text.title.citacao" : "text.title.texto")}</div>
      ${comAtributos ? `<label>${t("text.attrs")} <input class="ed-attrs" spellcheck="false"></label>` : ""}
      <textarea spellcheck="true"></textarea>
      <div class="ed-popup-pe">
        <span>${t("text.keys")}</span>
        <button class="ed-cancelar">${t("ui.cancel")}</button>
        <button class="ed-ok">${t("ui.apply")}</button>
      </div>`);
    const ta = $("textarea", el);
    const campoAttrs = $(".ed-attrs", el);
    ta.value = textoAtual;
    if (r.tipo === "titulo") ta.rows = 2;
    if (r.tipo === "slide") ta.rows = 16;
    if (campoAttrs) campoAttrs.value = "{" + Fonte.escrever(r.estado.attrs) + "}";
    // posição: abaixo do elemento, dentro da tela
    const b = r.el.getBoundingClientRect();
    const larg = Math.min(560, window.innerWidth - 20);
    el.style.width = larg + "px";
    el.style.left = Math.max(10, Math.min(b.left, window.innerWidth - larg - 10)) + "px";
    const topo = b.bottom + 8;
    el.style.top = (topo + 260 < window.innerHeight ? topo : Math.max(10, b.top - 270)) + "px";

    const previa = () => {
      r.estado.corpo = ta.value;
      if (campoAttrs) {
        const m = /^\s*\{?([\s\S]*?)\}?\s*$/.exec(campoAttrs.value);
        r.estado.attrs = Fonte.lerAtributos(m ? m[1] : "");
      }
      pintar(r);
      desenharSelecao();
    };
    ta.addEventListener("input", previa);
    if (campoAttrs) campoAttrs.addEventListener("input", previa);
    const teclas = (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); fecharPopup(true); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fecharPopup(false); }
      e.stopPropagation();
    };
    el.addEventListener("keydown", teclas);
    $(".ed-ok", el).onclick = () => fecharPopup(true);
    $(".ed-cancelar", el).onclick = () => fecharPopup(false);
    E.popup = {
      el,
      aplicar() {
        if (r.estado.corpo === textoAtual) {
          // o texto não mudou nesta janela: fica como estava (os elementos de
          // dentro continuam com as mudanças deles)
          r.estado.corpo = antes[0][1].corpo;
        } else if (r.estado.corpo !== null) {
          // o bloco agora tem texto próprio, que já inclui as mudanças dos
          // elementos de dentro: elas passam a valer por ele
          for (const q of internos) if (mudou(q)) q.estado = clonar(q.orig);
        }
        // texto igual ao do .qmd: nada mudou
        if (!r.novo && r.estado.corpo === corpoDaFonte(r)) r.estado.corpo = null;
        pintar(r);
        confirmar(antes);
        desenharSelecao();
        atualizarBarra();
      },
      cancelar() {
        if (novo) { r.estado.apagado = true; pintar(r); selecionar(null); return; }
        r.estado = clonar(antes[0][1]);
        pintar(r);
        desenharSelecao();
      },
    };
    ta.focus();
    if (novo) ta.select();
  }

