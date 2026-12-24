  // [src/interacao.js] Mouse e teclado.
  // =========================================================================
  // Mouse
  // =========================================================================
  function candidatos(alvo) {
    const sec = slideAtual();
    const lista = [];
    let el = alvo && alvo.closest ? alvo.closest("[data-ed]") : null;
    while (el && sec && sec.contains(el)) {
      const r = regDe(el);
      if (r && !r.estado.apagado) lista.push(r);
      el = el.parentElement ? el.parentElement.closest("[data-ed]") : null;
    }
    return lista;
  }
  function escolher(alvo, interno) {
    const lista = candidatos(alvo);
    if (interno) return lista[0] || null;
    return lista.find((r) => r.tipo === "div" || r.tipo === "img") || lista[0] || null;
  }

  function aoApertar(e) {
    if (!E.ativo || e.button !== 0) return;
    if (e.target.closest(".ed-barra, .ed-popup, .ed-ajuda, .ed-modal, .ed-inspetor, .ed-menu")) return;
    if (E.desenho) { e.preventDefault(); e.stopPropagation(); if (!E.arrasto) desenharForma(e); return; }
    const alca = e.target.closest(".ed-alca");
    if (alca) {
      e.preventDefault();
      e.stopPropagation();
      const qual = alca.dataset.alca;
      if (qual === "girar") girar(e);
      else if (multipla()) redimensionarGrupo(e, qual);
      else if (qual === "ponta-a" || qual === "ponta-b") puxarPonta(e, qual.slice(-1));
      else redimensionar(e, qual);
      return;
    }
    const sec = slideAtual();
    if (!sec || !sec.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    if (E.popup) fecharPopup(true);
    const r = escolher(e.target, e.altKey);
    // fundo do slide: caixa de seleção (sem arrastar, só tira a seleção)
    if (!r) { selecionarPorCaixa(e, e.shiftKey); return; }
    if (e.shiftKey) {
      // já selecionado: arrastar move na reta; só um clique o tira da seleção
      if (E.selecao.includes(r)) mover(e, E.selecao, r, () => alternarNaSelecao(r));
      else alternarNaSelecao(r);
      return;
    }
    // num dos selecionados: arrastar move todos; um clique só fica com ele
    if (multipla() && E.selecao.includes(r)) { mover(e, E.selecao, r); return; }
    selecionar(r);
    if (ehPosicionado(r)) mover(e, [r], null);
  }

  // ---- caixa de seleção (laço) no fundo do slide -----------------------------
  function selecionarPorCaixa(e, somar) {
    const sec = slideAtual();
    const x0 = e.clientX, y0 = e.clientY;
    let ativo = false, ret = null;
    const aoMover = (ev) => {
      if (!ativo && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
      ativo = true;
      ret = { left: Math.min(x0, ev.clientX), top: Math.min(y0, ev.clientY), right: Math.max(x0, ev.clientX), bottom: Math.max(y0, ev.clientY) };
      Object.assign(laco.style, { display: "block", left: ret.left + "px", top: ret.top + "px", width: ret.right - ret.left + "px", height: ret.bottom - ret.top + "px" });
    };
    const aoSoltar = () => {
      window.removeEventListener("pointermove", aoMover, true);
      window.removeEventListener("pointerup", aoSoltar, true);
      laco.style.display = "none";
      if (!ativo) { if (!somar) selecionar(null); return; }
      const toca = (b) => (b.width > 0 || b.height > 0) && b.left < ret.right && b.right > ret.left && b.top < ret.bottom && b.bottom > ret.top;
      const achados = [...E.regs.values()].filter((r) => r.el && r.el.isConnected && !r.estado.apagado && sec.contains(r.el) &&
        !["titulo", "slide", "ordem"].includes(r.tipo) && toca(r.el.getBoundingClientRect()));
      // só os de fora (um bloco leva junto o que está dentro dele), na ordem da página
      const fora = achados.filter((r) => !achados.some((o) => o !== r && o.el.contains(r.el)))
        .sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      definirSelecao(somarSelecao(somar ? E.selecao : [], fora));
      if (!E.selecao.length) mensagem(t("sel.lasso-empty"), "info");
    };
    window.addEventListener("pointermove", aoMover, true);
    window.addEventListener("pointerup", aoSoltar, true);
  }

  // Move os elementos .absolute de `grupo` juntos (os do fluxo ficam). O ímã
  // vale para a caixa que envolve o grupo. Um passo só de desfazer.
  // `clicado`: com vários selecionados, um clique sem arrastar fica só com ele.
  // (ou faz o que `aoClicar` disser).
  function mover(e, grupo, clicado, aoClicar = () => selecionar(clicado)) {
    const k = escala();
    const moveis = grupo.filter((r) => ehPosicionado(r) && r.el && r.el.isConnected);
    const x0 = e.clientX, y0 = e.clientY;
    let antes = null, arrastou = false;
    const g0 = new Map(moveis.map((r) => [r, geometria(r)]));
    const caixa0 = Fonte.caixaEnvolvente([...g0.values()]);
    const ima = moveis.length ? linhasDeIma(moveis[0], moveis) : null;
    const aoMover = (ev) => {
      if (!arrastou && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 3) return;
      arrastou = true;
      if (!moveis.length) return;
      if (!antes) antes = antesDe(moveis);
      let dx = (ev.clientX - x0) / k, dy = (ev.clientY - y0) / k, gx = null, gy = null;
      // Shift: só na horizontal ou só na vertical
      const soX = ev.shiftKey && Math.abs(dx) >= Math.abs(dy), soY = ev.shiftKey && !soX;
      if (soX) dy = 0;
      if (soY) dx = 0;
      if (!ev.altKey) {
        if (!soY) { const ix = imantar(ima.xs, caixa0.left + dx, caixa0.width); dx = ix.pos - caixa0.left; gx = ix.guia; }
        if (!soX) { const iy = imantar(ima.ys, caixa0.top + dy, caixa0.height); dy = iy.pos - caixa0.top; gy = iy.guia; }
      }
      for (const r of moveis) {
        const g = g0.get(r);
        definirPosicao(r, g.left + dx, g.top + dy);
        pintar(r);
      }
      desenharGuias(moveis[0], gx, gy);
      desenharSelecao();
      mensagem(moveis.length === 1 ? descrever(moveis[0], false)
        : t("sel.moving", { n: moveis.length, x: redondo(caixa0.left + dx), y: redondo(caixa0.top + dy) }), "info", true);
    };
    const aoSoltar = () => {
      window.removeEventListener("pointermove", aoMover, true);
      window.removeEventListener("pointerup", aoSoltar, true);
      if (moveis.length) desenharGuias(moveis[0], null, null);
      if (antes) confirmar(antes);
      if (!arrastou && clicado) { aoClicar(); return; }
      atualizarBarra();
    };
    window.addEventListener("pointermove", aoMover, true);
    window.addEventListener("pointerup", aoSoltar, true);
  }

  function redimensionar(e, qual) {
    const r = unico();
    if (!r || !ehPosicionado(r)) return;
    const k = escala();
    const g0 = geometria(r);
    const razao = g0.width / Math.max(1, g0.height);
    const temAltura = Fonte.valor(r.estado.attrs, "height") !== null;
    const x0 = e.clientX, y0 = e.clientY;
    const antes = antesDe([r]);
    // elemento girado: o arrasto da alça é lido no eixo do elemento e, no
    // fim, a caixa é deslocada para o lado oposto à alça ficar parado
    const ang = Fonte.rotacaoDe(Fonte.valor(r.estado.attrs, "style")) * Math.PI / 180;
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const ima = ang ? null : linhasDeIma(r);
    const aoMover = (ev) => {
      const tx = (ev.clientX - x0) / k, ty = (ev.clientY - y0) / k;
      let dx = tx * cos + ty * sin, dy = -tx * sin + ty * cos, gx = null, gy = null;
      // Shift num canto mantém a proporção (imagens, sempre)
      const manter = r.tipo === "img" ? qual.length === 2 || !temAltura : ev.shiftKey && qual.length === 2;
      // ímã no lado que se move (Alt desliga; não vale girado nem na proporção)
      if (ima && !ev.altKey && !manter) {
        if (/[ew]/.test(qual)) { const l = g0.left + (qual.includes("e") ? g0.width : 0), ix = imantar(ima.xs, l + dx, 0); dx = ix.pos - l; gx = ix.guia; }
        if (/[ns]/.test(qual)) { const l = g0.top + (qual.includes("s") ? g0.height : 0), iy = imantar(ima.ys, l + dy, 0); dy = iy.pos - l; gy = iy.guia; }
      }
      let { left, top, width, height } = g0;
      if (qual.includes("e")) width = g0.width + dx;
      if (qual.includes("w")) { width = g0.width - dx; left = g0.left + dx; }
      if (qual.includes("s")) height = g0.height + dy;
      if (qual.includes("n")) { height = g0.height - dy; top = g0.top + dy; }
      width = Math.max(12, width);
      height = Math.max(12, height);
      // o lado oposto fica parado, mesmo no tamanho mínimo
      if (qual.includes("w")) left = g0.left + g0.width - width;
      if (qual.includes("n")) top = g0.top + g0.height - height;
      if (manter) {
        if (qual === "n" || qual === "s" || (r.tipo !== "img" && height * razao > width)) width = height * razao; else height = width / razao;
        if (qual.includes("w")) left = g0.left + g0.width - width;
        if (qual.includes("n")) top = g0.top + g0.height - height;
      }
      if (ang) {
        const c0x = g0.left + g0.width / 2, c0y = g0.top + g0.height / 2;
        const ddx = left + width / 2 - c0x, ddy = top + height / 2 - c0y;
        left = c0x + ddx * cos - ddy * sin - width / 2;
        top = c0y + ddx * sin + ddy * cos - height / 2;
      }
      let tk = r.estado.attrs;
      if (left !== g0.left || top !== g0.top) {
        r.estado.attrs = tk;
        definirPosicao(r, left, top);
        tk = r.estado.attrs;
      }
      tk = Fonte.definir(tk, "width", comUnidade(tk, "width", width - g0.extraW));
      if (temAltura || (qual.length === 2 && r.tipo !== "img") || ((qual === "n" || qual === "s") && r.tipo !== "img")) {
        tk = Fonte.definir(tk, "height", comUnidade(tk, "height", height - g0.extraH));
      }
      r.estado.attrs = tk;
      pintar(r);
      desenharGuias(r, gx, gy);
      desenharSelecao();
      mensagem(descrever(r, false), "info", true);
    };
    const aoSoltar = () => {
      window.removeEventListener("pointermove", aoMover, true);
      window.removeEventListener("pointerup", aoSoltar, true);
      desenharGuias(r, null, null);
      confirmar(antes);
      atualizarBarra();
    };
    window.addEventListener("pointermove", aoMover, true);
    window.addEventListener("pointerup", aoSoltar, true);
  }

  function desenharGuias(r, gx, gy) {
    const sec = slideDe(r);
    const s = sec.getBoundingClientRect(), k = escala();
    if (gx === null) guiaV.style.display = "none";
    else Object.assign(guiaV.style, { display: "block", left: s.left + gx * k + "px", top: s.top + "px", height: s.height + "px" });
    if (gy === null) guiaH.style.display = "none";
    else Object.assign(guiaH.style, { display: "block", top: s.top + gy * k + "px", left: s.left + "px", width: s.width + "px" });
  }

  function aoPassar(e) {
    if (!E.ativo || e.buttons || E.desenho) return;
    const r = e.target.closest && !e.target.closest(".ed-ui") ? escolher(e.target, e.altKey) : null;
    if (!r || E.selecao.includes(r) || !r.el) { sobre.style.display = "none"; return; }
    const b = r.el.getBoundingClientRect();
    Object.assign(sobre.style, { display: "block", left: b.left + "px", top: b.top + "px", width: b.width + "px", height: b.height + "px" });
  }

  function aoDuploClique(e) {
    if (!E.ativo || E.desenho || e.target.closest(".ed-ui")) return;
    const sec = slideAtual();
    if (!sec || !sec.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    const lista = candidatos(e.target);
    const img = lista.find((r) => r.tipo === "img");
    if (img && lista[0] === img) { selecionar(img); abrirRecorte(img); return; }
    const r = lista.find((r) => r.tipo !== "img");
    if (r) { selecionar(r); abrirTexto(r); }
  }

  // =========================================================================
  // Teclado
  // =========================================================================
  let ultimoEmpurrao = { chave: "", t: 0 };
  function aoTeclar(e) {
    if (emCampo(e.target) || emCampo(document.activeElement)) return;
    const k = e.key;
    const semMod = !e.ctrlKey && !e.metaKey && !e.altKey;
    const parar = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (!E.ativo) {
      if ((k === "e" || k === "E") && semMod && !e.shiftKey) { parar(); ligar(); }
      return;
    }
    if (E.modal) return;
    // no meio de um arrasto ou com uma forma escolhida para desenhar
    // (Shift e Alt seguem para o acompanhar(), que refaz a conta na hora)
    if (E.arrasto) {
      if (k === "Shift" || k === "Alt") return;
      parar();
      if (k === "Escape") E.arrasto.cancelar();
      return;
    }
    if (E.desenho && (k === "Escape" || k === "Enter")) {
      const tipo = E.desenho;
      parar();
      pararDesenho();
      if (k === "Enter") inserirForma(tipo);
      return;
    }
    if (E.desenho && !/^(Shift|Control|Alt|AltGraph|Meta|CapsLock|F\d+)$/.test(k)) pararDesenho(); // outro atalho: larga a forma
    // menu do + Forma com o foco: Enter e as setas ficam com os botões dele
    if (menuFormas && menuFormas.contains(document.activeElement) && k !== "Escape") return;
    if ((k === "e" || k === "E") && semMod) { parar(); desligar(); return; }
    if (k === "?") { parar(); acoes.ajuda(); return; }
    if ((k === "n" || k === "N") && semMod) { parar(); acoes.slide(); return; }
    if ((k === "o" || k === "O") && semMod) { parar(); acoes.organizar(); return; }
    if ((k === "i" || k === "I") && semMod) { parar(); acoes.inspetor(); return; }
    if ((e.ctrlKey || e.metaKey) && e.altKey && (e.code === "KeyC" || e.code === "KeyV")) {
      // Ctrl+Alt+C / Ctrl+Alt+V: copiar e colar estilo (pelo código da tecla:
      // com AltGr, o e.key muda conforme o teclado)
      parar();
      if (e.code === "KeyC") copiarEstiloSel(); else colarEstiloSel();
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      const kk = k.toLowerCase();
      if (/^[cxv]$/.test(kk) && !e.shiftKey) {
        // texto marcado na ajuda ou no inspetor: a cópia é do navegador
        if (kk !== "v" && (!E.selecao.length || String(window.getSelection()))) return;
        parar();
        if (kk === "c") copiarSel(); else if (kk === "x") recortarSel(); else colarSel();
        return;
      }
      if (kk === "z" && !e.shiftKey) desfazer();
      else if (kk === "y" || (kk === "z" && e.shiftKey)) refazer();
      else if (kk === "s") acoes.salvar();
      else if (kk === "k" && e.shiftKey) acoes.renderizar();
      else if (kk === "d") acoes.duplicar();
      else if (k === "]" || k === "}" || e.code === "BracketRight") mudarCamada(unico(), e.shiftKey ? "frente" : "+1");
      else if (k === "[" || k === "{" || e.code === "BracketLeft") mudarCamada(unico(), e.shiftKey ? "tras" : "-1");
      else return;
      parar();
      return;
    }
    if (k === "Escape") {
      parar();
      if (E.popup) { fecharPopup(false); return; }
      if (menuFormas) { fecharMenuFormas(); return; }
      if (!ajuda.hidden) { ajuda.hidden = true; return; }
      if (multipla()) { selecionar(null); return; }
      if (E.sel) {
        const pais = candidatos(E.sel.el.parentElement);
        selecionar(pais[0] || null);
      }
      return;
    }
    const r = E.sel;
    if (!r) return; // sem seleção: as setas continuam trocando de slide
    const setas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const moveis = E.selecao.filter(ehPosicionado);
    if (setas[k] && moveis.length) {
      parar();
      const passo = e.shiftKey ? 10 : 1;
      const agora = Date.now();
      // toques seguidos (menos de 1 s) nos mesmos elementos: um passo só de desfazer
      const chave = moveis.map((x) => x.id).join(" ");
      const junto = ultimoEmpurrao.chave === chave && agora - ultimoEmpurrao.t < 1000;
      const antes = junto ? null : antesDe(moveis);
      ultimoEmpurrao = { chave, t: agora };
      const gs = moveis.map(geometria);
      moveis.forEach((x, i) => { definirPosicao(x, gs[i].left + setas[k][0] * passo, gs[i].top + setas[k][1] * passo); pintar(x); });
      if (antes) confirmar(antes);
      desenharSelecao();
      atualizarBarra();
      return;
    }
    if (k === "Delete" || k === "Backspace") { parar(); acoes.apagar(); return; }
    if (k === "Enter" && !multipla()) { parar(); if (r.tipo === "img") abrirRecorte(r); else abrirTexto(r); }
  }

