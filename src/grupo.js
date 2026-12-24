  // [src/grupo.js] Redimensionar vários elementos juntos.
  // =========================================================================
  // Seleção múltipla: uma caixa em volta dos .absolute, com alças
  // =========================================================================
  // As contas são do Fonte (caixaDoGrupo, ladosDoGrupo, escalarGrupo). Um
  // item é a caixa do elemento (px do slide, já com a margem) e o que a
  // conta precisa saber dele.
  function itensDoGrupo(lista) {
    return lista.map((r) => {
      const g = geometria(r), cs = getComputedStyle(r.el);
      const mx = parseFloat(cs.marginLeft) || 0, my = parseFloat(cs.marginTop) || 0;
      return {
        r, g, mx, my, left: g.left + mx, top: g.top + my, width: g.width, height: g.height,
        graus: Fonte.rotacaoDe(Fonte.valor(r.estado.attrs, "style")), linha: ehLinha(r), imagem: r.tipo === "img",
        temAltura: Fonte.valor(r.estado.attrs, "height") !== null,
      };
    });
  }
  // a caixa com as alças; devolve false se não há o que redimensionar junto
  function desenharCaixaDoGrupo(lista) {
    const soltos = lista.filter(ehPosicionado);
    if (soltos.length < 2) return false;
    const itens = itensDoGrupo(soltos), b = Fonte.caixaDoGrupo(itens), lados = Fonte.ladosDoGrupo(itens);
    const s = slideDe(soltos[0]).getBoundingClientRect(), k = escala();
    Object.assign(caixa.style, { display: "block", left: s.left + b.left * k + "px", top: s.top + b.top * k + "px", width: b.width * k + "px", height: b.height * k + "px", transform: "" });
    for (const h of caixa.querySelectorAll(".ed-alca")) {
      const a = h.dataset.alca;
      const ver = a === "e" || a === "w" ? lados.h : a === "n" || a === "s" ? lados.v : /^[ns][ew]$/.test(a);
      h.style.display = ver ? "block" : "none";
    }
    return true;
  }
  function redimensionarGrupo(e, qual) {
    const lista = E.selecao.filter((r) => ehPosicionado(r) && r.el && r.el.isConnected && !r.estado.apagado);
    if (lista.length < 2) return;
    const sec = slideDe(lista[0]), itens = itensDoGrupo(lista), b0 = Fonte.caixaDoGrupo(itens);
    const p0 = pontoNoSlide(e, sec), ima = linhasDeIma(lista[0], lista), antes = antesDe(lista);
    acompanhar(e, (ev) => {
      const p = pontoNoSlide(ev, sec);
      let dx = p.x - p0.x, dy = p.y - p0.y, gx = null, gy = null;
      // ímã só nos lados: num canto a proporção manda (Alt desliga)
      if (qual.length === 1 && !ev.altKey) {
        if (/[ew]/.test(qual)) { const l = b0.left + (qual === "e" ? b0.width : 0), ix = imantar(ima.xs, l + dx, 0); dx = ix.pos - l; gx = ix.guia; }
        else { const l = b0.top + (qual === "s" ? b0.height : 0), iy = imantar(ima.ys, l + dy, 0); dy = iy.pos - l; gy = iy.guia; }
      }
      const novas = Fonte.escalarGrupo(itens, qual, dx, dy);
      itens.forEach((it, i) => {
        const r = it.r, n = novas[i];
        r.estado = clonar(antes[i][1]); // sempre a partir do começo do arrasto
        // sem height= no .qmd, a altura é a do conteúdo (ou a da proporção)
        definirCaixa(r, it.g, { left: n.left - it.mx, top: n.top - it.my, width: n.width, height: it.temAltura ? n.height : it.g.height });
        if (it.linha && Math.abs(n.graus - it.graus) > 0.02) {
          r.estado.attrs = Fonte.definir(r.estado.attrs, "style", Fonte.comRotacao(Fonte.valor(r.estado.attrs, "style"), n.graus));
        }
        pintar(r);
      });
      desenharGuias(lista[0], gx, gy);
      desenharSelecao();
      const b = Fonte.caixaDoGrupo(novas);
      mensagem(t("sel.resizing", { n: lista.length, w: redondo(b.width), h: redondo(b.height) }), "info", true);
    }, (cancelado) => {
      desenharGuias(lista[0], null, null);
      if (cancelado) { voltarAntes(antes); return; }
      confirmar(antes);
      atualizarBarra();
    });
  }

