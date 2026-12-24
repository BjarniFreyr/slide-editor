  // [src/desenhar.js] Com o mouse: desenhar formas, girar e puxar as pontas de linhas e setas.
  // =========================================================================
  // Acompanhar um arrasto
  // =========================================================================
  // aoMover(ev) a cada movimento e aoSoltar(cancelado) no fim. Apertar ou
  // soltar Shift/Alt no meio vale na hora; Esc cancela (E.arrasto.cancelar).
  function acompanhar(e, aoMover, aoSoltar) {
    let ultimo = e;
    const mover = (ev) => { ultimo = ev; aoMover(ev); };
    const tecla = (ev) => {
      if (ev.key !== "Shift" && ev.key !== "Alt") return;
      ev.preventDefault(); // Alt sozinho abriria o menu do navegador
      aoMover({ clientX: ultimo.clientX, clientY: ultimo.clientY, shiftKey: ev.shiftKey, altKey: ev.altKey });
    };
    const fim = (cancelado) => {
      window.removeEventListener("pointermove", mover, true);
      window.removeEventListener("pointerup", soltar, true);
      window.removeEventListener("pointercancel", cancelar, true);
      window.removeEventListener("keydown", tecla, true);
      window.removeEventListener("keyup", tecla, true);
      E.arrasto = null;
      aoSoltar(cancelado);
    };
    const soltar = () => fim(false), cancelar = () => fim(true);
    window.addEventListener("pointermove", mover, true);
    window.addEventListener("pointerup", soltar, true);
    window.addEventListener("pointercancel", cancelar, true);
    window.addEventListener("keydown", tecla, true);
    window.addEventListener("keyup", tecla, true);
    E.arrasto = { cancelar };
  }

  // =========================================================================
  // Desenhar: + Forma, escolher, e arrastar no slide
  // =========================================================================
  function comecarDesenho(tipo) {
    const sec = slideAtual();
    if (!regDoSlide(sec)) { avisarSlideSemLigacao(sec); return; }
    fecharPopup(true);
    selecionar(null);
    sobre.style.display = "none";
    E.desenho = tipo;
    document.documentElement.classList.add("ed-desenhando");
    if (document.activeElement && document.activeElement.closest(".ed-ui")) document.activeElement.blur();
    mensagem(t(tipo === "linha" || tipo === "seta" ? "shape.draw-line" : "shape.draw", { forma: Fonte.nomeForma(tipo) }), "info", true);
  }
  function pararDesenho() {
    if (!E.desenho) return;
    E.desenho = null;
    document.documentElement.classList.remove("ed-desenhando");
    atualizarBarra();
    if (!E.sel) mensagem("");
  }
  function desenharForma(e) {
    const tipo = E.desenho, sec = slideAtual(), rs = regDoSlide(sec);
    const linha = tipo === "linha" || tipo === "seta";
    const ima = linhasDeIma(null, [], sec);
    const x0 = e.clientX, y0 = e.clientY;
    const p0 = pontoNoSlide(e, sec), a = e.altKey ? p0 : imantarPonto(ima, p0);
    let r = null;
    acompanhar(e, (ev) => {
      if (!r && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
      let b = pontoNoSlide(ev, sec), gx = null, gy = null;
      if (ev.shiftKey) { if (linha) b = Fonte.travarAngulo(a, b); } else if (!ev.altKey) { b = imantarPonto(ima, b); gx = b.gx; gy = b.gy; }
      const caixa = linha ? Fonte.caixaDaLinha(a, b) : Fonte.caixaDoArrasto(a, b, ev.shiftKey);
      if (!linha) { caixa.width = Math.max(1, caixa.width); caixa.height = Math.max(1, caixa.height); }
      if (!r) r = criarForma(tipo, caixa, sec, rs);
      porCaixa(r, caixa, linha ? caixa.graus : 0);
      desenharGuias(r, gx, gy);
      mensagem(descrever(r, false), "info", true);
    }, (cancelado) => {
      if (r) desenharGuias(r, null, null);
      pararDesenho();
      if (cancelado) {
        if (r) { E.regs.delete(r.id); r.el.remove(); }
        return;
      }
      if (r) {
        // um risco de poucos px em um dos lados: fica pequeno, mas dá para pegar
        const g = geometria(r);
        if (!linha) porCaixa(r, { left: g.left, top: g.top, width: Math.max(12, g.width), height: Math.max(12, g.height) }, 0);
        terminarForma(r, tipo);
      } else inserirForma(tipo, p0);
    });
  }
  // posição, tamanho e rotação de uma forma de uma vez (px do slide)
  function porCaixa(r, caixa, graus) {
    let tk = r.estado.attrs;
    for (const k of ["left", "top", "width", "height"]) tk = Fonte.definir(tk, k, comUnidade(tk, k, caixa[k]));
    for (const k of ["right", "bottom"]) tk = Fonte.definir(tk, k, null);
    r.estado.attrs = Fonte.definir(tk, "style", Fonte.comRotacao(Fonte.valor(tk, "style"), graus));
    pintar(r);
  }

  // =========================================================================
  // Girar pela alça redonda e puxar as pontas de uma linha
  // =========================================================================
  // Um fragmento que não é forma perde o transform enquanto se edita (ver o
  // CSS): girá-lo com o mouse não mostraria nada.
  const podeGirar = (r) => !!r && ehPosicionado(r) && !ehLinha(r) &&
    (!Fonte.temClasse(r.estado.attrs, "fragment") || !!Fonte.formaDe(r.estado.attrs));
  function voltarAntes(antes) {
    for (const [r, st] of antes) { r.estado = st; pintar(r); }
    desenharSelecao();
    atualizarBarra();
  }
  function girar(e) {
    const r = unico();
    if (!podeGirar(r)) return;
    const sec = slideDe(r), g = geometria(r), cs = getComputedStyle(r.el);
    const c = { x: g.left + (parseFloat(cs.marginLeft) || 0) + g.width / 2, y: g.top + (parseFloat(cs.marginTop) || 0) + g.height / 2 };
    const p0 = pontoNoSlide(e, sec), graus0 = Fonte.rotacaoDe(Fonte.valor(r.estado.attrs, "style"));
    const antes = antesDe([r]);
    document.documentElement.classList.add("ed-girando");
    acompanhar(e, (ev) => {
      const graus = Fonte.girarAte(graus0, c, p0, pontoNoSlide(ev, sec), ev.shiftKey ? "passo" : ev.altKey ? "livre" : null);
      r.estado.attrs = Fonte.definir(r.estado.attrs, "style", Fonte.comRotacao(Fonte.valor(r.estado.attrs, "style"), graus));
      pintar(r);
      desenharSelecao();
      mensagem(t("rotate.live", { graus: decimal(graus) }), "info", true);
    }, (cancelado) => {
      document.documentElement.classList.remove("ed-girando");
      if (cancelado) { voltarAntes(antes); return; }
      confirmar(antes);
      atualizarBarra();
    });
  }
  // qual: "a" (começo) ou "b" (fim, onde fica a ponta da seta)
  function puxarPonta(e, qual) {
    const r = unico();
    if (!r || !ehPosicionado(r) || !ehLinha(r)) return;
    const sec = slideDe(r), g = geometria(r);
    const pontas = Fonte.pontasDaLinha(g, Fonte.rotacaoDe(Fonte.valor(r.estado.attrs, "style")));
    const fixa = qual === "a" ? pontas.b : pontas.a, p0 = pontoNoSlide(e, sec);
    const ima = linhasDeIma(r), antes = antesDe([r]);
    acompanhar(e, (ev) => {
      const q = pontoNoSlide(ev, sec);
      let p = { x: pontas[qual].x + q.x - p0.x, y: pontas[qual].y + q.y - p0.y }, gx = null, gy = null;
      if (ev.shiftKey) p = Fonte.travarAngulo(fixa, p);
      else if (!ev.altKey) { p = imantarPonto(ima, p); gx = p.gx; gy = p.gy; }
      if (Math.hypot(p.x - fixa.x, p.y - fixa.y) < 8) return;
      const caixa = qual === "a" ? Fonte.caixaDaLinha(p, fixa, g.height) : Fonte.caixaDaLinha(fixa, p, g.height);
      porCaixa(r, caixa, caixa.graus);
      desenharGuias(r, gx, gy);
      desenharSelecao();
      mensagem(descrever(r, false), "info", true);
    }, (cancelado) => {
      desenharGuias(r, null, null);
      if (cancelado) { voltarAntes(antes); return; }
      confirmar(antes);
      atualizarBarra();
    });
  }

