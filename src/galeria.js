  // [src/galeria.js] Slide novo a partir de um modelo (botão + Slide).
  // =========================================================================
  // Slide novo, a partir de um modelo
  // =========================================================================
  function abrirGaleria() {
    if (E.modal) return;
    fecharPopup(true);
    const atual = slideAtual();
    if (!atual) return;
    const lista = [...(MODELOS ? MODELOS.lista : []), BRANCO];
    let guardado = null;
    try { guardado = localStorage.getItem("slide-editor:modelo") || localStorage.getItem("editor-de-slides:modelo"); } catch { /* sem localStorage */ }
    let k = Math.max(0, lista.findIndex((m) => m.rotulo === guardado));
    const esc = Fonte.escaparHtml;
    const modal = criar("div", "ed-ui ed-modal", document.body, `
      <div class="ed-modal-caixa ed-galeria">
        <div class="ed-modal-topo">
          <b>${esc(t("gal.title"))}</b>
          <span class="ed-modal-arquivo">${MODELOS ? esc(t("gal.from", { arquivo: MODELOS.arquivo })) : esc(t(D.modelosPedidos ? "gal.missing" : "gal.none", { arquivo: D.modelosPedidos || "" }))}</span>
        </div>
        <div class="ed-galeria-corpo">
          <div class="ed-modelos">${lista.map((m, i) => `
            <button class="ed-modelo" data-i="${i}">
              <b>${esc(m.rotulo)}</b>
              ${m.descricao ? `<small>${esc(m.descricao)}</small>` : ""}
              ${m.detalhe ? `<small class="ed-detalhe">${esc(m.detalhe)}</small>` : ""}
            </button>`).join("")}
          </div>
          <div class="ed-galeria-direita">
            <div class="ed-previa"><iframe tabindex="-1" title="${esc(t("gal.preview"))}"></iframe><div class="ed-previa-vazia"></div></div>
            <pre class="ed-codigo"></pre>
          </div>
        </div>
        <div class="ed-modal-pe">
          <label><input type="radio" name="ed-onde" value="depois" checked> ${esc(t("gal.after"))}</label>
          <label><input type="radio" name="ed-onde" value="antes"> ${esc(t("gal.before"))}</label>
          <span class="ed-flex"></span>
          <span class="ed-dica">${esc(t("gal.keys"))}</span>
          <button class="ed-cancelar">${esc(t("ui.cancel"))}</button>
          <button class="ed-ok">${esc(t("gal.insert"))}</button>
        </div>
      </div>`);
    E.modal = modal;
    const previa = $(".ed-previa", modal), iframe = $("iframe", modal), vazia = $(".ed-previa-vazia", modal), codigo = $(".ed-codigo", modal);
    const W = Reveal.getConfig().width, H = Reveal.getConfig().height;
    iframe.width = W;
    iframe.height = H;
    function ajustar() {
      const e = Math.min(previa.clientWidth / W, previa.clientHeight / H);
      iframe.style.transform = `scale(${e})`;
      iframe.style.left = (previa.clientWidth - W * e) / 2 + "px";
      iframe.style.top = (previa.clientHeight - H * e) / 2 + "px";
    }
    function escolher(i) {
      k = Math.max(0, Math.min(lista.length - 1, i));
      modal.querySelectorAll(".ed-modelo").forEach((b, j) => b.classList.toggle("ed-escolhido", j === k));
      const botao = modal.querySelector(`.ed-modelo[data-i="${k}"]`);
      if (botao) botao.scrollIntoView({ block: "nearest" });
      const m = lista[k];
      codigo.textContent = m.linhas.join("\n").trim();
      const comPrevia = MODELOS && MODELOS.previa && m.indice !== undefined;
      iframe.style.display = comPrevia ? "block" : "none";
      vazia.style.display = comPrevia ? "none" : "flex";
      vazia.textContent = m === BRANCO ? t("gal.blank.preview") : t("gal.no-preview", { arquivo: MODELOS ? MODELOS.arquivo : "" });
      if (comPrevia) {
        const url = `${encodeURI(MODELOS.previa)}#/${m.indice}`;
        if (iframe.getAttribute("src") !== url) iframe.setAttribute("src", url);
      }
    }
    const fechar = () => { modal.remove(); E.modal = null; window.removeEventListener("resize", ajustar); document.removeEventListener("keydown", teclas, true); };
    const inserir = () => {
      const onde = $('input[name="ed-onde"]:checked', modal).value;
      fechar();
      try { localStorage.setItem("slide-editor:modelo", lista[k].rotulo); } catch { /* sem localStorage */ }
      inserirSlide(lista[k], onde, atual);
    };
    const teclas = (e) => {
      if (e.key === "Escape") { e.preventDefault(); fechar(); }
      else if (e.key === "Enter") { e.preventDefault(); inserir(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); escolher(k + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); escolher(k - 1); }
      e.stopImmediatePropagation();
    };
    document.addEventListener("keydown", teclas, true);
    modal.querySelectorAll(".ed-modelo").forEach((b) => {
      b.onclick = () => escolher(+b.dataset.i);
      b.ondblclick = () => { escolher(+b.dataset.i); inserir(); };
    });
    $(".ed-cancelar", modal).onclick = fechar;
    $(".ed-ok", modal).onclick = inserir;
    window.addEventListener("resize", ajustar);
    escolher(k);
    requestAnimationFrame(ajustar);
  }

  function inserirSlide(modelo, onde, sec) {
    // onde fica no .qmd: junto de um slide que já existe, ou de outro slide novo
    const rs = regDoSlide(sec);
    const vizinhoNovo = regDe(sec);
    let ancora, ordem;
    const irmaos = (anc) => [...E.regs.values()].filter((o) => o.tipo === "slide" && o.novo &&
      o.ancora.slide === anc.slide && !!o.ancora.antes === !!anc.antes).map((o) => o.ordem);
    if (rs) {
      ancora = { slide: rs, antes: onde === "antes" };
      const os = irmaos(ancora);
      // "depois": logo depois do slide (antes dos novos que já estavam ali);
      // "antes": logo antes do slide (depois dos novos que já estavam ali)
      ordem = os.length ? (onde === "antes" ? Math.max(...os) + 1 : Math.min(...os) - 1) : E.proximoNovo + 1;
    } else if (vizinhoNovo && vizinhoNovo.tipo === "slide" && vizinhoNovo.novo) {
      ancora = vizinhoNovo.ancora;
      const os = irmaos(ancora);
      if (onde === "antes") {
        const menores = os.filter((o) => o < vizinhoNovo.ordem);
        ordem = ((menores.length ? Math.max(...menores) : vizinhoNovo.ordem - 1) + vizinhoNovo.ordem) / 2;
      } else {
        const maiores = os.filter((o) => o > vizinhoNovo.ordem);
        ordem = ((maiores.length ? Math.min(...maiores) : vizinhoNovo.ordem + 1) + vizinhoNovo.ordem) / 2;
      }
    } else {
      mensagem(t("gal.unlinked"), "erro");
      return;
    }
    const el = document.createElement("section");
    if (onde === "antes") sec.before(el); else sec.after(el);
    const corpo = modelo.linhas.join("\n").replace(/^\s+|\s+$/g, "");
    const r = novoRegistro({
      tipo: "slide", el, sec: el,
      estado: { attrs: [], corpo, apagado: false },
      orig: { attrs: [], corpo: null, apagado: true },
      ancora, lugar: document.createComment("slide novo"),
    });
    r.ordem = ordem;
    el.dataset.ed = r.id;
    idUnidade(el);
    pintar(r);
    sincronizarSlides(el);
    confirmar([[r, Object.assign(clonar(r.estado), { apagado: true })]]);
    selecionar(r);
    mensagem(t("gal.inserted", { nome: modelo.rotulo }), "info");
  }

