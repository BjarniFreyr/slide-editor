  // [src/ui.js] Barra, seleção, alças, guias, janela de ajuda, mensagens; ligar e desligar.
  // =========================================================================
  // Camada de seleção, alças e guias
  // =========================================================================
  let camada, caixa, sobre, guiaV, guiaH, laco, barra, status, ajuda;
  const caixasMulti = []; // destaques da seleção múltipla (reaproveitados)

  function montarInterface() {
    camada = criar("div", "ed-ui ed-camada", document.body);
    sobre = criar("div", "ed-sobre", camada);
    caixa = criar("div", "ed-caixa", camada);
    for (const a of ["n", "s", "e", "w", "ne", "nw", "se", "sw"]) {
      const h = criar("div", "ed-alca ed-alca-" + a, caixa);
      h.dataset.alca = a;
    }
    // girar (redonda, fora da caixa) e as pontas de uma linha ou seta
    for (const a of ["girar", "ponta-a", "ponta-b"]) {
      const h = criar("div", "ed-alca ed-alca-" + a, caixa);
      h.dataset.alca = a;
      h.title = t(a === "girar" ? "rotate.tip" : "shape.end.tip");
    }
    criar("div", "ed-rotulo", caixa);
    guiaV = criar("div", "ed-guia ed-guia-v", camada);
    guiaH = criar("div", "ed-guia ed-guia-h", camada);
    laco = criar("div", "ed-laco", camada);

    barra = criar("div", "ed-ui ed-barra", document.body);
    const esc = Fonte.escaparHtml;
    // botão da barra: rótulo e dica vêm do dicionário (bar.<acao>, bar.<acao>.tip)
    const bt = (acao, extra = "", vars, rotulo) =>
      `<button data-acao="${acao}"${extra} title="${esc(t("bar." + acao + ".tip", vars))}">${rotulo !== undefined ? rotulo : esc(t("bar." + acao))}</button>`;
    barra.innerHTML = `
      <span class="ed-nome" title="${esc(t("bar.name.tip"))}">✎</span>
      ${bt("texto")}
      ${bt("imagem")}
      ${bt("forma")}
      ${bt("tabela", "", { r: CONFIG.catalogoTabelas ? t("bar.tabela.tip.r") : "" })}
      ${bt("slide", "", { de: MODELOS ? t("bar.slide.tip.from", { arquivo: MODELOS.arquivo }) : "" })}
      ${bt("organizar")}
      <span class="ed-sep ed-sep-ctx"></span>
      <span class="ed-ctx">
        ${bt("editar")}
        ${bt("trocar")}
        ${bt("recortar")}
        ${bt("soltar")}
        ${bt("alinhar")}
        ${bt("duplicar")}
        ${bt("apagar")}
      </span>
      <span class="ed-sep"></span>
      ${bt("inspetor", ' class="ed-alternar"')}
      ${bt("desfazer", "", null, "↶")}
      ${bt("refazer", "", null, "↷")}
      ${bt("salvar", ' class="ed-salvar"')}
      ${bt("renderizar")}
      ${bt("ajuda", "", null, "?")}
      ${bt("tema", ' class="ed-tema"', { tema: t("theme.auto"), prox: t("theme.light") }, "◐")}
      ${bt("sair", "", null, "✕")}
      <div class="ed-status"></div>`;
    status = $(".ed-status", barra);
    barra.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-acao]");
      if (!b || b.disabled) return;
      if (b.dataset.acao === "salvar" && e.shiftKey) trocarPastaDoProjeto();
      else if (b.dataset.acao === "forma") abrirMenuFormas(b);
      else acoes[b.dataset.acao]();
    });

    // atalhos: [tecla, chave da descrição] (o texto pode ter HTML do dicionário)
    const ATALHOS = [
      ["E", "help.k.e"], ["help.key.click", "help.k.click"], ["help.key.shiftclick", "help.k.shiftclick"],
      ["help.key.lasso", "help.k.lasso"], ["help.key.drag", "help.k.drag"], ["help.key.handles", "help.k.handles"], ["help.key.arrows", "help.k.arrows"],
      ["help.key.enter", "help.k.enter"], ["Esc", "help.k.esc"], ["Delete", "help.k.delete"], ["Ctrl+D", "help.k.dup"],
      ["Ctrl+C / X / V", "help.k.clip"],
      ["I", "help.k.i"], ["bar.forma", "help.k.shape"], ["Ctrl+Alt+C", "help.k.copystyle"], ["Ctrl+Alt+V", "help.k.pastestyle"],
      ["Ctrl+Shift+] / [", "help.k.layers"], ["N", "help.k.newslide"], ["O", "help.k.o"], ["Ctrl+Z / Ctrl+Y", "help.k.undo"],
      ["Ctrl+S", "help.k.save"], ["Ctrl+Shift+K", "help.k.render"],
    ];
    const tecla = (k) => (/^(help|bar)\./.test(k) ? esc(t(k)) : esc(k));
    ajuda = criar("div", "ed-ui ed-ajuda", document.body, `
      <b>${esc(t("help.title"))}</b>${D.versao ? ` <span class="ed-ajuda-versao">v${esc(String(D.versao))}</span>` : ""}
      <table>
        ${ATALHOS.map(([k, d]) => `<tr><td>${tecla(k)}</td><td>${t(d)}</td></tr>`).join("\n        ")}
      </table>
      ${t("help.notes")}`);
    ajuda.hidden = true;
  }

  function desenharSelecao() {
    const vivo = (r) => r && r.el && r.el.isConnected && !r.estado.apagado;
    const lista = E.ativo ? E.selecao.filter(vivo) : [];
    // vários: um destaque por elemento, a âncora (o primeiro) com traço mais
    // forte, e uma caixa em volta de todos, com as alças
    caixasMulti.forEach((c, i) => { if (lista.length < 2 || i >= lista.length) c.style.display = "none"; });
    if (lista.length > 1) {
      const grupo = desenharCaixaDoGrupo(lista);
      caixa.classList.toggle("ed-grupo", grupo);
      if (!grupo) caixa.style.display = "none";
      lista.forEach((r, i) => {
        const c = caixasMulti[i] || (caixasMulti[i] = criar("div", "ed-caixa-multi", camada));
        const b = r.el.getBoundingClientRect();
        Object.assign(c.style, { display: "block", left: b.left + "px", top: b.top + "px", width: b.width + "px", height: b.height + "px" });
        c.classList.toggle("ed-ancora", i === 0);
        c.classList.toggle("ed-movel", ehPosicionado(r));
        if (i === 0) {
          const rot = c.firstChild || criar("div", "ed-rotulo", c);
          rot.textContent = t("sel.count", { n: lista.length });
        } else if (c.firstChild) c.firstChild.remove();
      });
      return;
    }
    caixa.classList.remove("ed-grupo");
    const r = lista[0];
    if (!r) { caixa.style.display = "none"; return; }
    // girado: a caixa gira junto (alças no eixo do elemento)
    const graus = (r.tipo === "div" || r.tipo === "img") ? Fonte.rotacaoDe(Fonte.valor(r.estado.attrs, "style")) : 0;
    let b = r.el.getBoundingClientRect();
    if (graus) {
      const g = geometria(r), s = slideDe(r).getBoundingClientRect(), k = escala();
      const ml = parseFloat(getComputedStyle(r.el).marginLeft) || 0, mt = parseFloat(getComputedStyle(r.el).marginTop) || 0;
      b = { left: s.left + (g.left + ml) * k, top: s.top + (g.top + mt) * k, width: g.width * k, height: g.height * k };
    }
    Object.assign(caixa.style, { display: "block", left: b.left + "px", top: b.top + "px", width: b.width + "px", height: b.height + "px", transform: graus ? `rotate(${graus}deg)` : "" });
    const pos = ehPosicionado(r);
    const temAltura = Fonte.valor(r.estado.attrs, "height") !== null;
    caixa.classList.toggle("ed-movel", pos);
    const linha = pos && ehLinha(r);
    // perto do alto da janela a alça de girar ficaria embaixo da barra
    const rad = graus * Math.PI / 180, cy = b.top + b.height / 2;
    caixa.classList.toggle("ed-girar-embaixo", cy - Math.cos(rad) * (b.height / 2 + 30) < barra.getBoundingClientRect().bottom + 8 && Math.cos(rad) > 0);
    for (const h of caixa.querySelectorAll(".ed-alca")) {
      const a = h.dataset.alca;
      let ver = pos;
      if (a === "n" || a === "s") ver = pos && temAltura;
      if (a.length === 2) ver = pos && (r.tipo === "img" || temAltura);
      if (a === "girar") ver = podeGirar(r);
      else if (a.startsWith("ponta")) ver = linha;
      else if (linha) ver = false; // o comprimento e o ângulo vão pelas pontas
      h.style.display = ver ? "block" : "none";
    }
    const rot = $(".ed-rotulo", caixa);
    rot.textContent = descrever(r, true);
  }

  function descrever(r, curto) {
    const forma = r.estado && Fonte.formaDe(r.estado.attrs);
    if (forma) {
      let s = t("desc.shape", { forma: Fonte.nomeForma(forma) });
      const z = camadaDe(r);
      if (z !== null) s += curto ? `  [${z}]` : t("desc.layer", { z });
      const rot = Fonte.rotacaoDe(Fonte.valor(r.estado.attrs, "style"));
      if (rot) s += curto ? `  ${rot}°` : t("desc.rotation", { graus: rot });
      if (ehPosicionado(r)) {
        const g = geometria(r);
        s += curto ? `  ${redondo(g.left)}, ${redondo(g.top)}` : t("desc.pos", { x: redondo(g.left), y: redondo(g.top), w: redondo(g.width - g.extraW) });
      }
      return s;
    }
    const cls = Fonte.classes(r.estado.attrs).filter((c) => c !== "absolute").map((c) => "." + c).join(" ");
    const tipo = r.tipo === "tabela" && ehChunk(r.estado.corpo) ? "tabela-r" : r.tipo;
    let s = (r.html ? "HTML" : nomeTipo(tipo, r.novo)) + (cls ? " " + cls : "");
    const z = camadaDe(r);
    if (z !== null) s += curto ? `  [${z}]` : t("desc.layer", { z });
    if (ehPosicionado(r)) {
      const g = geometria(r);
      s += curto ? `  ${redondo(g.left)}, ${redondo(g.top)}` : t("desc.pos", { x: redondo(g.left), y: redondo(g.top), w: redondo(g.width - g.extraW) });
    }
    return s;
  }
  // nome de um tipo de registro (bloco, imagem, parágrafo...) no idioma ativo
  function nomeTipo(tipo, novo) {
    if (tipo === "slide" && novo) return t("type.slide-new");
    return t("type." + tipo);
  }

  // ---- seleção (uma ou várias, sempre do mesmo slide) -----------------------
  function definirSelecao(lista) {
    const vistos = new Set();
    E.selecao = (lista || []).filter((r) => r && r.el && !vistos.has(r) && vistos.add(r));
    E.sel = E.selecao[0] || null;
    desenharSelecao();
    atualizarBarra();
  }
  function selecionar(r) { definirSelecao(r ? [r] : []); }
  const multipla = () => E.selecao.length > 1;
  // o selecionado, se for um só (ações que não valem para vários)
  const unico = () => (E.selecao.length === 1 ? E.sel : null);
  // junta `novos` à seleção: só do mesmo slide e sem um dentro do outro
  // (apagar um bloco e um elemento de dentro dele ao mesmo tempo daria
  // conflito ao gravar); o que entra por último vence
  function somarSelecao(base, novos) {
    let lista = base.filter((x) => x.el && x.el.isConnected && !x.estado.apagado);
    for (const r of novos) {
      const sec = slideDe(r);
      lista = lista.filter((x) => x !== r && slideDe(x) === sec && !x.el.contains(r.el) && !r.el.contains(x.el));
      lista.push(r);
    }
    return lista;
  }
  function alternarNaSelecao(r) {
    if (!r || !r.el) return;
    if (E.selecao.includes(r)) definirSelecao(E.selecao.filter((x) => x !== r));
    else definirSelecao(somarSelecao(E.selecao, [r]));
  }

  function atualizarBarra() {
    if (!barra) return;
    const lista = E.selecao;
    const r = unico();
    const n = pendentes();
    const blocos = lista.filter((x) => x.tipo === "div" || x.tipo === "img");
    const soltos = lista.filter(ehPosicionado);
    const pode = {
      editar: !!r && ["div", "texto", "lista", "citacao", "titulo", "slide", "tabela", "tabela-r"].includes(r.tipo),
      recortar: !!r && r.tipo === "img",
      trocar: !!r && r.tipo === "img",
      soltar: !!r && (r.tipo === "div" || r.tipo === "img") && !ehPosicionado(r),
      alinhar: lista.length > 1 && soltos.length > 0,
      duplicar: blocos.length > 0,
      apagar: lista.some((x) => x.tipo !== "titulo"),
      desfazer: E.pilha.length > 0,
      refazer: E.refeitos.length > 0,
    };
    // ações do que está selecionado: só aparecem quando valem (barra curta)
    for (const [acao, ok] of Object.entries(pode)) {
      const b = $(`button[data-acao="${acao}"]`, barra);
      b.disabled = !ok;
      if (b.closest(".ed-ctx")) b.hidden = !ok;
    }
    $(".ed-sep-ctx", barra).hidden = !$(".ed-ctx button:not([hidden])", barra);
    $('button[data-acao="inspetor"]', barra).classList.toggle("ed-ligado", !!E.inspetor);
    const salvar = $('button[data-acao="salvar"]', barra);
    salvar.textContent = n ? t("bar.salvar.count", { n }) : t("bar.salvar");
    salvar.classList.toggle("ed-tem", n > 0);
    if (lista.length > 1) {
      const fora = lista.length - soltos.length;
      mensagem(t("sel.count", { n: lista.length }) + (soltos.length ? t("sel.multi.free", { n: soltos.length }) : t("sel.multi.none")) +
        (fora && soltos.length ? t("sel.multi.flow", { n: fora }) : "") + t("sel.multi.hint"), "info", true);
    } else if (r) mensagem(descrever(r, false) + (ehPosicionado(r) ? "" : (pode.soltar ? t("sel.flow") : "")), "info", true);
    atualizarInspetor();
  }

  let tempoMensagem = null;
  function mensagem(texto, tipo = "info", fixa = false) {
    if (!status) return;
    status.textContent = texto;
    status.dataset.tipo = tipo;
    clearTimeout(tempoMensagem);
    if (!fixa) tempoMensagem = setTimeout(() => { status.textContent = ""; atualizarBarra(); }, tipo === "erro" ? 9000 : 4500);
  }

  // =========================================================================
  // Ligar e desligar
  // =========================================================================
  function ligar() {
    E.ativo = true;
    aplicarTema(E.tema || temaGuardado());
    document.documentElement.classList.add("ed-editando");
    barra.classList.add("ed-visivel");
    if (E.inspetor) mostrarInspetor(true);
    mensagem(t("msg.edit-on"), "info");
    atualizarBarra();
  }
  function desligar() {
    E.ativo = false;
    if (E.arrasto) E.arrasto.cancelar();
    pararDesenho();
    selecionar(null);
    document.documentElement.classList.remove("ed-editando");
    barra.classList.remove("ed-visivel");
    ajuda.hidden = true;
    fecharPopup();
    fecharMenuFormas();
    sobre.style.display = "none";
    laco.style.display = "none";
    mostrarInspetor(false, true);
    if (pendentes()) mensagem(t("msg.unsaved"), "aviso");
  }

