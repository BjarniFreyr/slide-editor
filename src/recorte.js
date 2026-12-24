  // [src/recorte.js] Recorte de imagens.
  // =========================================================================
  // Recorte de imagens
  // =========================================================================
  async function urlOriginal(r) {
    if (r.estado.url) return r.estado.url;
    if (r.urlOriginal) return r.urlOriginal;
    const recorteNaFonte = r.recorteDaPagina !== undefined ? r.recorteDaPagina !== null : !r.novo && Fonte.valor(r.orig.attrs, "recorte") !== null;
    if (!recorteNaFonte) return r.srcPagina !== undefined && r.srcPagina !== null ? r.srcPagina : (r.el.currentSrc || r.el.src); // o que está na página já é o original
    if (!TEM_PASTAS && !E.raiz) throw new Error(t("crop.need-fs"));
    const arq = await arquivoDoProjeto(Fonte.srcLimpo(r.srcFonte));
    r.urlOriginal = criarUrl(arq);
    return r.urlOriginal;
  }

  const PROPORCOES = [
    ["livre", "crop.ratio.free", null], ["orig", "crop.ratio.orig", "orig"], ["16:9", "16:9", 16 / 9], ["4:3", "4:3", 4 / 3],
    ["3:2", "3:2", 3 / 2], ["1:1", "1:1", 1], ["3:4", "crop.ratio.portrait", 3 / 4],
  ];

  async function abrirRecorte(r) {
    if (!r || r.tipo !== "img" || E.modal) return;
    fecharPopup(true);
    let url;
    // HTML: o recorte é só CSS, então o que está na página já é o arquivo inteiro
    try { url = r.html ? (r.estado.url || r.urlOriginal || r.srcPagina || (iframeDe(r) && iframeDe(r).getAttribute("src"))) : await urlOriginal(r); }
    catch (e) { mensagem(t("crop.error", { erro: e.message }), "erro"); return; }
    const modal = criar("div", "ed-ui ed-modal", document.body, `
      <div class="ed-modal-caixa">
        <div class="ed-modal-topo">
          <b>${r.html ? t("crop.title.html") : t("crop.title")}</b>
          <span class="ed-modal-arquivo"></span>
        </div>
        <div class="ed-palco"><div class="ed-moldura">${r.html ? '<iframe class="ed-foto" tabindex="-1" scrolling="no"></iframe>' : '<img class="ed-foto" draggable="false">'}<div class="ed-corte">
          ${["n", "s", "e", "w", "ne", "nw", "se", "sw"].map((a) => `<div class="ed-calca ed-calca-${a}" data-alca="${a}"></div>`).join("")}
        </div></div></div>
        <div class="ed-modal-pe">
          <label>${t("crop.ratio")} <select class="ed-proporcao">${PROPORCOES.map(([id, nome]) => `<option value="${id}">${t(nome)}</option>`).join("")}</select></label>
          <label>${t("crop.left")} <input data-k="x" size="5"></label><label>${t("crop.top")} <input data-k="y" size="5"></label>
          <label>${t("crop.width")} <input data-k="w" size="5"></label><label>${t("crop.height")} <input data-k="h" size="5"></label> %
          <button class="ed-inteira">${t("crop.whole")}</button>
          <span class="ed-flex"></span>
          <button class="ed-cancelar">${t("ui.cancel")}</button>
          <button class="ed-ok">${t("ui.apply")}</button>
        </div>
        <div class="ed-modal-nota">${t("crop.note")}</div>
      </div>`);
    E.modal = modal;
    $(".ed-modal-arquivo", modal).textContent = Fonte.srcLimpo(r.estado.src || r.srcFonte || "");
    const foto = $(".ed-foto", modal), moldura = $(".ed-moldura", modal), corteEl = $(".ed-corte", modal);
    const campos = {};
    modal.querySelectorAll("input[data-k]").forEach((i) => { campos[i.dataset.k] = i; });
    const selProp = $(".ed-proporcao", modal);
    let nw, nh;
    if (r.html) {
      [nw, nh] = tamanhoHtml(r);
      if (url) foto.setAttribute("src", url);
    } else {
      foto.src = url;
      try { await foto.decode(); } catch { /* segue */ }
      nw = foto.naturalWidth || 1000;
      nh = foto.naturalHeight || 750;
    }
    // corte em unidades da imagem (nw × nh)
    const n = numerosDoRecorte(Fonte.valor(r.estado.attrs, "recorte"));
    let corte = n ? { x: n[0] / 100 * nw, y: n[1] / 100 * nh, w: n[2] / 100 * nw, h: n[3] / 100 * nh } : { x: 0, y: 0, w: nw, h: nh };
    let esc = 1;
    const lim = (v, a, b) => Math.min(Math.max(v, a), b);
    const razao = () => {
      const p = PROPORCOES.find((p) => p[0] === selProp.value);
      return !p || p[2] === null ? null : p[2] === "orig" ? nw / nh : p[2];
    };
    function ajustar() {
      const palco = $(".ed-palco", modal);
      esc = Math.min((palco.clientWidth - 40) / nw, (palco.clientHeight - 40) / nh, 4);
      foto.style.width = nw * esc + "px";
      foto.style.height = nh * esc + "px";
      desenhar();
    }
    const pct = (v, total) => String(+(v / total * 100).toFixed(2));
    function desenhar() {
      Object.assign(corteEl.style, { left: corte.x * esc + "px", top: corte.y * esc + "px", width: corte.w * esc + "px", height: corte.h * esc + "px" });
      for (const [k, total] of [["x", nw], ["y", nh], ["w", nw], ["h", nh]]) {
        if (document.activeElement !== campos[k]) campos[k].value = decimal(pct(corte[k], total));
      }
    }
    function limitar(c) {
      const w = lim(c.w, 1, nw), h = lim(c.h, 1, nh);
      return { x: lim(c.x, 0, nw - w), y: lim(c.y, 0, nh - h), w, h };
    }
    function aplicarProporcao() {
      const R = razao();
      if (!R) return;
      const cx = corte.x + corte.w / 2, cy = corte.y + corte.h / 2;
      let w = corte.w, h = corte.h;
      if (w / h > R) w = h * R; else h = w / R;
      corte = limitar({ x: cx - w / 2, y: cy - h / 2, w, h });
    }
    const ponto = (e) => {
      const b = foto.getBoundingClientRect();
      return { x: lim((e.clientX - b.left) / esc, 0, nw), y: lim((e.clientY - b.top) / esc, 0, nh) };
    };
    let arrasto = null;
    moldura.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const alca = e.target.dataset.alca;
      const cobre = corte.w >= nw - 0.5 && corte.h >= nh - 0.5;
      const modo = alca || (corteEl.contains(e.target) && !cobre ? "mover" : "novo");
      arrasto = { modo, ini: ponto(e), o: { ...corte }, moveu: false, sx: e.clientX, sy: e.clientY };
      moldura.setPointerCapture(e.pointerId);
    });
    moldura.addEventListener("pointermove", (e) => {
      if (!arrasto) return;
      if (!arrasto.moveu && Math.hypot(e.clientX - arrasto.sx, e.clientY - arrasto.sy) < 3) return;
      arrasto.moveu = true;
      const p = ponto(e), { modo, ini, o } = arrasto;
      const R = razao() || (e.shiftKey ? o.w / o.h : null);
      const MIN = Math.max(1, 10 / esc);
      let x, y, w, h;
      if (modo === "mover") {
        corte = { x: lim(o.x + p.x - ini.x, 0, nw - o.w), y: lim(o.y + p.y - ini.y, 0, nh - o.h), w: o.w, h: o.h };
      } else if (modo === "novo" || modo.length === 2) {
        let ax, ay, sx, sy;
        if (modo === "novo") { ax = ini.x; ay = ini.y; sx = p.x >= ax ? 1 : -1; sy = p.y >= ay ? 1 : -1; }
        else { sx = modo.includes("e") ? 1 : -1; sy = modo.includes("s") ? 1 : -1; ax = sx > 0 ? o.x : o.x + o.w; ay = sy > 0 ? o.y : o.y + o.h; }
        w = Math.max(MIN, sx > 0 ? p.x - ax : ax - p.x);
        h = Math.max(MIN, sy > 0 ? p.y - ay : ay - p.y);
        const maxW = sx > 0 ? nw - ax : ax, maxH = sy > 0 ? nh - ay : ay;
        if (R) {
          if (w / h > R) h = w / R; else w = h * R;
          if (w > maxW) { w = maxW; h = w / R; }
          if (h > maxH) { h = maxH; w = h * R; }
        } else { w = Math.min(w, maxW); h = Math.min(h, maxH); }
        corte = { x: sx > 0 ? ax : ax - w, y: sy > 0 ? ay : ay - h, w, h };
      } else if (modo === "e" || modo === "w") {
        const sx = modo === "e" ? 1 : -1, ax = sx > 0 ? o.x : o.x + o.w;
        w = Math.min(Math.max(MIN, sx > 0 ? p.x - ax : ax - p.x), sx > 0 ? nw - ax : ax);
        if (R) { const cy = o.y + o.h / 2, maxH = 2 * Math.min(cy, nh - cy); h = w / R; if (h > maxH) { h = maxH; w = h * R; } y = cy - h / 2; }
        else { h = o.h; y = o.y; }
        corte = { x: sx > 0 ? ax : ax - w, y, w, h };
      } else {
        const sy = modo === "s" ? 1 : -1, ay = sy > 0 ? o.y : o.y + o.h;
        h = Math.min(Math.max(MIN, sy > 0 ? p.y - ay : ay - p.y), sy > 0 ? nh - ay : ay);
        if (R) { const cx = o.x + o.w / 2, maxW = 2 * Math.min(cx, nw - cx); w = h * R; if (w > maxW) { w = maxW; h = w / R; } x = cx - w / 2; }
        else { w = o.w; x = o.x; }
        corte = { x, y: sy > 0 ? ay : ay - h, w, h };
      }
      desenhar();
    });
    const soltar = () => { arrasto = null; desenhar(); };
    moldura.addEventListener("pointerup", soltar);
    moldura.addEventListener("pointercancel", soltar);
    for (const [k, total] of [["x", nw], ["y", nh], ["w", nw], ["h", nh]]) {
      campos[k].addEventListener("change", () => {
        const v = parseFloat(String(campos[k].value).replace(",", "."));
        if (!Number.isFinite(v)) { desenhar(); return; }
        const c = { ...corte, [k]: v / 100 * total };
        const R = razao();
        if (R && k === "w") c.h = c.w / R;
        if (R && k === "h") c.w = c.h * R;
        corte = limitar(c);
        desenhar();
      });
    }
    selProp.onchange = () => { aplicarProporcao(); desenhar(); };
    $(".ed-inteira", modal).onclick = () => { corte = { x: 0, y: 0, w: nw, h: nh }; aplicarProporcao(); desenhar(); };
    const fechar = () => { modal.remove(); E.modal = null; window.removeEventListener("resize", ajustar); document.removeEventListener("keydown", teclas, true); };
    const aplicar = () => {
      const antes = antesDe([r]);
      const inteira = corte.x < 0.5 && corte.y < 0.5 && corte.w > nw - 0.5 && corte.h > nh - 0.5;
      const valorNovo = inteira ? null : [pct(corte.x, nw), pct(corte.y, nh), pct(corte.w, nw), pct(corte.h, nh)].join(" ");
      if (!r.html && url !== r.estado.url && url !== r.srcPagina && url !== (r.el.currentSrc || r.el.src)) r.urlOriginal = url;
      r.estado.attrs = Fonte.definir(r.estado.attrs, "recorte", valorNovo);
      pintar(r);
      confirmar(antes);
      fechar();
      setTimeout(desenharSelecao, 50);
      atualizarBarra();
      if (!SUPORTA_RECORTE_CSS && !r.html) mensagem(t("crop.noted"), "info");
    };
    const teclas = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); fechar(); }
      else if (e.key === "Enter") { e.preventDefault(); e.stopImmediatePropagation(); aplicar(); }
      else e.stopImmediatePropagation();
    };
    document.addEventListener("keydown", teclas, true);
    $(".ed-cancelar", modal).onclick = fechar;
    $(".ed-ok", modal).onclick = aplicar;
    window.addEventListener("resize", ajustar);
    if (!n) selProp.value = "livre";
    requestAnimationFrame(ajustar);
  }

