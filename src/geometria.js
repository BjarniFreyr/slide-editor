  // [src/geometria.js] Posição, tamanho e ímã (em px do slide).
  // =========================================================================
  // Geometria (em px do slide)
  // =========================================================================
  function geometria(r) {
    const el = r.el, sec = slideDe(r);
    const s = sec.getBoundingClientRect(), k = escala();
    let b = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const ml = parseFloat(cs.marginLeft) || 0, mt = parseFloat(cs.marginTop) || 0;
    // Elemento girado (transform: rotate): o getBoundingClientRect é a caixa
    // do desenho girado, maior que a do elemento. A rotação é em volta do
    // centro (transform-origin padrão), então o centro vale; a largura e a
    // altura vêm do CSS. Assim mover e redimensionar não fazem a forma pular.
    if (cs.transform && cs.transform !== "none") {
      const borda = (l) => (parseFloat(cs["padding" + l]) || 0) + (parseFloat(cs["border" + l + "Width"]) || 0);
      let w = parseFloat(cs.width), h = parseFloat(cs.height);
      if (Number.isFinite(w) && Number.isFinite(h)) {
        if (cs.boxSizing !== "border-box") { w += borda("Left") + borda("Right"); h += borda("Top") + borda("Bottom"); }
        const cx = (b.left + b.right) / 2, cy = (b.top + b.bottom) / 2;
        b = { left: cx - (w * k) / 2, top: cy - (h * k) / 2, width: w * k, height: h * k };
      }
    }
    const caixaW = b.width / k, caixaH = b.height / k;
    // largura/altura do CSS (sem padding e borda), para gravar width=/height=
    const extraW = caixaW - (parseFloat(cs.width) || caixaW);
    const extraH = caixaH - (parseFloat(cs.height) || caixaH);
    return {
      left: (b.left - s.left) / k - ml, top: (b.top - s.top) / k - mt,
      width: caixaW, height: caixaH, extraW: cs.boxSizing === "border-box" ? 0 : extraW,
      extraH: cs.boxSizing === "border-box" ? 0 : extraH,
    };
  }
  // escreve um número no mesmo estilo do .qmd (com ou sem "px")
  function comUnidade(tokens, chave, v) {
    const atual = Fonte.valor(tokens, chave);
    const semUnidade = atual !== null && /^-?[\d.]+$/.test(atual);
    return semUnidade ? String(redondo(v)) : redondo(v) + "px";
  }
  function definirPosicao(r, x, y) {
    let tk = r.estado.attrs;
    tk = Fonte.definir(tk, "left", comUnidade(tk, "left", x));
    tk = Fonte.definir(tk, "top", comUnidade(tk, "top", y));
    tk = Fonte.definir(tk, "right", null);
    tk = Fonte.definir(tk, "bottom", null);
    r.estado.attrs = tk;
  }

  function tamanhoDoSlide(sec) {
    const cfg = window.Reveal ? Reveal.getConfig() : {};
    return { W: (sec && sec.offsetWidth) || cfg.width || 1600, H: (sec && sec.offsetHeight) || cfg.height || 900 };
  }
  // posição e tamanho (px do slide) de vários elementos .absolute de uma vez:
  // escreve só o que mudou em relação a `antes` (as caixas de geometria())
  function definirCaixa(r, antes, nova) {
    let tk = r.estado.attrs;
    if (Math.round(nova.left) !== Math.round(antes.left) || Math.round(nova.top) !== Math.round(antes.top)) {
      definirPosicao(r, nova.left, nova.top);
      tk = r.estado.attrs;
    }
    const temAltura = Fonte.valor(tk, "height") !== null;
    if (Math.round(nova.width) !== Math.round(antes.width)) {
      tk = Fonte.definir(tk, "width", comUnidade(tk, "width", nova.width - (antes.extraW || 0)));
      // imagem sem height= segue a proporção sozinha
    }
    if (Math.round(nova.height) !== Math.round(antes.height)) {
      if (r.tipo === "img" && !temAltura) {
        // imagem sem height=: muda a largura, na proporção
        const w = nova.height * (antes.width / Math.max(1, antes.height));
        tk = Fonte.definir(tk, "width", comUnidade(tk, "width", w - (antes.extraW || 0)));
      } else tk = Fonte.definir(tk, "height", comUnidade(tk, "height", nova.height - (antes.extraH || 0)));
    }
    r.estado.attrs = tk;
  }

  // ---- ímã: alinhar com as bordas e o centro do slide e dos vizinhos --------
  // `grupo`: os que se movem juntos (não servem de referência uns para os outros)
  // (r null: um ponto ou uma forma que ainda não existe, no slide `sec`)
  function linhasDeIma(r, grupo = [r], sec = slideDe(r)) {
    const { W, H } = tamanhoDoSlide(sec);
    const xs = [0, W / 2, W], ys = [0, H / 2, H];
    for (const o of E.regs.values()) {
      if (grupo.includes(o) || !o.el || o.estado.apagado || slideDe(o) !== sec || !ehPosicionado(o)) continue;
      if (grupo.some((g) => g.el && (g.el.contains(o.el) || o.el.contains(g.el)))) continue;
      const g = geometria(o);
      // linha ou seta: o que se vê são as pontas, não a caixa
      if (ehLinha(o)) {
        const { a, b } = Fonte.pontasDaLinha(g, Fonte.rotacaoDe(Fonte.valor(o.estado.attrs, "style")));
        xs.push(a.x, b.x);
        ys.push(a.y, b.y);
        continue;
      }
      xs.push(g.left, g.left + g.width / 2, g.left + g.width);
      ys.push(g.top, g.top + g.height / 2, g.top + g.height);
    }
    return { xs, ys };
  }
  const ehLinha = (r) => /^(linha|seta)$/.test(Fonte.formaDe(r.estado.attrs) || "");
  function imantarPonto(ima, p) {
    const x = imantar(ima.xs, p.x, 0), y = imantar(ima.ys, p.y, 0);
    return { x: x.pos, y: y.pos, gx: x.guia, gy: y.guia };
  }
  // ponteiro do mouse → px do slide
  function pontoNoSlide(e, sec) {
    const s = sec.getBoundingClientRect(), k = escala();
    return { x: (e.clientX - s.left) / k, y: (e.clientY - s.top) / k };
  }
  function imantar(alvos, pos, tam) {
    let melhor = null;
    for (const [desloc, f] of [[0, 0], [tam / 2, 0.5], [tam, 1]]) {
      for (const a of alvos) {
        const d = a - (pos + desloc);
        if (Math.abs(d) <= BORDA_IMA && (!melhor || Math.abs(d) < Math.abs(melhor.d))) melhor = { d, guia: a, f };
      }
    }
    return melhor ? { pos: pos + melhor.d, guia: melhor.guia } : { pos, guia: null };
  }

