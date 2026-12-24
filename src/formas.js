  // [src/formas.js] + Forma (retângulo, círculo, linha, seta), aparência (cor, espessura, preenchimento, opacidade, rotação) e copiar/colar estilo.
  // =========================================================================
  // + Forma
  // =========================================================================
  // Uma forma é um bloco ::: vazio com .absolute .se-shape .se-<tipo>
  // (Fonte.atributosForma; as antigas .ed-forma .ed-<tipo> continuam
  // valendo); quem desenha é o slide-editor.css, igual na edição, na
  // modo slideshow e no ?print-pdf.
  let menuFormas = null;
  function fecharMenuFormas() {
    if (!menuFormas) return;
    menuFormas.remove();
    menuFormas = null;
    document.removeEventListener("pointerdown", foraDoMenuFormas, true);
  }
  function foraDoMenuFormas(e) {
    if (menuFormas && !menuFormas.contains(e.target) && !e.target.closest('button[data-acao="forma"]')) fecharMenuFormas();
  }
  function abrirMenuFormas(botao) {
    if (menuFormas) { fecharMenuFormas(); return; }
    menuFormas = criar("div", "ed-ui ed-menu", document.body,
      Fonte.FORMAS.map((f) => `<button data-forma="${f}"><span class="ed-menu-icone ed-icone-${f}"></span>${Fonte.escaparHtml(Fonte.nomeForma(f).replace(/^./, (c) => c.toUpperCase()))}</button>`).join(""));
    const b = (botao || barra).getBoundingClientRect();
    Object.assign(menuFormas.style, { left: Math.round(b.left) + "px", top: Math.round(b.bottom + 4) + "px" });
    menuFormas.addEventListener("click", (e) => {
      const x = e.target.closest("button[data-forma]");
      if (!x) return;
      fecharMenuFormas();
      comecarDesenho(x.dataset.forma);
    });
    menuFormas.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); fecharMenuFormas(); } });
    document.addEventListener("pointerdown", foraDoMenuFormas, true);
    const primeiro = menuFormas.querySelector("button");
    if (primeiro) primeiro.focus();
  }

  // Põe uma forma pronta (tamanho padrão), centrada em (cx, cy) ou no slide:
  // é o que faz um clique sem arrastar (ou Enter) ao desenhar.
  function inserirForma(tipo, centro) {
    const sec = slideAtual();
    const rs = regDoSlide(sec);
    if (!rs) { avisarSlideSemLigacao(sec); return null; }
    const { W, H } = tamanhoDoSlide(sec);
    const r = criarForma(tipo, centro ? { cx: centro.x, cy: centro.y } : { cx: W / 2, cy: H / 2 }, sec, rs);
    terminarForma(r, tipo);
    return r;
  }
  // o registro de uma forma nova, já na página (sem passo de desfazer)
  function criarForma(tipo, caixa, sec, rs) {
    const el = document.createElement("div");
    sec.appendChild(el);
    const r = novoRegistro({
      tipo: "div", el, sec,
      estado: { attrs: Fonte.atributosForma(tipo, caixa), corpo: "", apagado: false },
      orig: { attrs: [], corpo: null, apagado: true },
      ancora: { slide: rs },
    });
    el.dataset.ed = r.id;
    pintar(r);
    return r;
  }
  function terminarForma(r, tipo) {
    confirmar([[r, Object.assign(clonar(r.estado), { apagado: true })]]);
    selecionar(r);
    mensagem(t("shape.added", { forma: Fonte.nomeForma(tipo) }), "info");
  }

  // =========================================================================
  // Aparência: mudanças no style= de um bloco ou imagem
  // =========================================================================
  // `f` recebe o style atual (texto ou null) e devolve o novo
  const ehBlocoOuImagem = (r) => !!r && (r.tipo === "div" || r.tipo === "img");
  function mudarEstilo(r, f, msg) {
    if (!ehBlocoOuImagem(r)) return;
    mudarAttrs(r, (tk) => Fonte.definir(tk, "style", f(Fonte.valor(tk, "style"))), msg);
  }
  // Mudança "ao vivo" (cor ou opacidade arrastando o controle): pinta a cada
  // passo e só vira um passo de desfazer no fim (final = true)
  let vivoAntes = null;
  function estiloAoVivo(r, f, final, msg) {
    if (!ehBlocoOuImagem(r)) return;
    if (!vivoAntes || vivoAntes[0][0] !== r) vivoAntes = antesDe([r]);
    r.estado.attrs = Fonte.definir(r.estado.attrs, "style", f(Fonte.valor(r.estado.attrs, "style")));
    pintar(r);
    desenharSelecao();
    if (!final) return;
    const antes = vivoAntes;
    vivoAntes = null;
    confirmar(antes);
    atualizarBarra();
    if (msg) mensagem(msg, "info");
  }

  // cor de qualquer jeito do CSS -> "#rrggbb" (para o <input type=color>)
  let ctxCor = null;
  function corHex(cor, padrao = "#000000") {
    if (!cor) return padrao;
    try {
      ctxCor = ctxCor || document.createElement("canvas").getContext("2d");
      ctxCor.fillStyle = "#010203";
      ctxCor.fillStyle = String(cor).trim();
      const v = ctxCor.fillStyle;
      if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
      const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(v);
      if (m) return "#" + [m[1], m[2], m[3]].map((x) => (+x).toString(16).padStart(2, "0")).join("");
    } catch { /* sem canvas */ }
    return padrao;
  }
  const transparente = (v) => !v || /^(transparent|none)$/i.test(String(v).trim()) || /^rgba\([^)]*,\s*0\s*\)$/i.test(String(v).trim());

  // =========================================================================
  // Copiar e colar estilo (Ctrl+Alt+C / Ctrl+Alt+V)
  // =========================================================================
  function copiarEstiloSel() {
    const r = E.sel;
    if (!ehBlocoOuImagem(r)) { mensagem(t("style.copy-need"), "aviso"); return false; }
    E.estiloCopiado = Fonte.copiarEstilo(r.estado.attrs);
    const c = E.estiloCopiado;
    const partes = c.estilo.length + c.classes.length + (c.rotacao ? 1 : 0);
    mensagem(partes ? t("style.copied") : t("style.copied-empty"), "ok");
    atualizarInspetor();
    return true;
  }
  function colarEstiloSel() {
    if (!E.estiloCopiado) { mensagem(t("style.none"), "aviso"); return false; }
    const lista = E.selecao.filter((r) => ehBlocoOuImagem(r) && !r.estado.apagado);
    if (!lista.length) { mensagem(t("style.paste-need"), "aviso"); return false; }
    const antes = antesDe(lista);
    let n = 0;
    for (const r of lista) {
      const novo = Fonte.aplicarEstilo(r.estado.attrs, E.estiloCopiado);
      if (Fonte.escrever(novo) === Fonte.escrever(r.estado.attrs)) continue;
      r.estado.attrs = novo;
      pintar(r);
      n++;
    }
    confirmar(antes);
    desenharSelecao();
    atualizarBarra();
    mensagem(n ? tn("style.applied", n) : t("style.same"), n ? "ok" : "info");
    return n > 0;
  }

