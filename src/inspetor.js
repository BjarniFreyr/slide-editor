  // [src/inspetor.js] Inspetor: painel lateral (tecla I) com posição, tamanho, camada, classes, alinhamento e atributos do slide.
  // =========================================================================
  // Inspetor
  // =========================================================================
  // Mostra o que vale para a seleção atual:
  //   - um elemento: left/top/width/height/camada, object-position (imagem
  //     com object-fit: cover), classes;
  //   - vários: alinhar, distribuir, igualar tamanho;
  //   - nada (ou o título): classes e data-state do cabeçalho do slide.
  // Cada mudança é um passo de desfazer. Os campos valem ao apertar Enter ou
  // ao sair deles; Esc desfaz o que foi digitado.
  // (Os textos vêm do dicionário: insp.*; aqui `t` é sempre a função do
  // i18n — os atributos de um elemento se chamam `tk`.)
  let insp = null, inspSujo = false;
  const CHAVE_INSPETOR = "slide-editor:inspetor";
  try {
    const v = localStorage.getItem(CHAVE_INSPETOR);
    E.inspetor = (v !== null ? v : localStorage.getItem("editor-de-slides:inspetor")) === "1";
  } catch { /* sem localStorage */ }
  // [classe, chave da dica]
  const CLASSES_RAPIDAS = [
    ["fragment", "insp.quick.fragment"],
    ["absolute", "insp.quick.absolute"],
    ["r-stretch", "insp.quick.r-stretch"],
  ];
  const RE_CLASSE = /^[^\s{}.#="']+$/;

  function mostrarInspetor(abrir, soEsconder) {
    if (!soEsconder) {
      E.inspetor = !!abrir;
      try { localStorage.setItem(CHAVE_INSPETOR, E.inspetor ? "1" : "0"); } catch { /* sem localStorage */ }
    }
    const ver = !!abrir && E.ativo;
    if (ver && !insp) montarInspetor();
    if (insp) insp.hidden = !ver;
    const html = document.documentElement;
    const antes = html.classList.contains("ed-com-inspetor");
    html.classList.toggle("ed-com-inspetor", ver);
    // o slide encolhe para o lado, em vez de ficar embaixo do painel
    if (antes !== ver && window.Reveal) { Reveal.layout(); setTimeout(desenharSelecao, 0); }
    if (barra) $('button[data-acao="inspetor"]', barra).classList.toggle("ed-ligado", E.inspetor);
    if (ver) atualizarInspetor();
  }

  function montarInspetor() {
    insp = criar("div", "ed-ui ed-inspetor", document.body, `
      <div class="ed-insp-topo"><b>${esc(t("bar.inspetor"))}</b><button class="ed-insp-fechar" title="${esc(t("insp.close.tip"))}">✕</button></div>
      <div class="ed-insp-corpo"></div>`);
    insp.hidden = true;
    $(".ed-insp-fechar", insp).onclick = () => mostrarInspetor(false);
    insp.addEventListener("click", (e) => {
      const b = e.target.closest("[data-cmd]");
      if (!b || b.disabled || b.tagName === "SELECT" || b.tagName === "INPUT") return;
      executarNoInspetor(b.dataset.cmd, b.dataset.valor);
    });
    // cor, opacidade e rotação: a prévia acompanha o controle (input) e o
    // passo de desfazer fica para quando ele é solto (change)
    insp.addEventListener("input", (e) => { if (e.target.dataset && e.target.dataset.vivo) aplicarVivo(e.target, false); });
    insp.addEventListener("change", (e) => {
      const c = e.target;
      if (c.dataset.vivo) { aplicarVivo(c, true); return; }
      if (c.tagName === "SELECT" && c.dataset.cmd) { executarNoInspetor(c.dataset.cmd, c.value); return; }
      if (c.dataset.campo) aplicarCampo(c);
    });
    insp.addEventListener("keydown", (e) => {
      const c = e.target;
      if (!c.dataset || !c.dataset.campo) return;
      if (e.key === "Enter") { e.preventDefault(); aplicarCampo(c); c.blur(); }
      else if (e.key === "Escape") { e.preventDefault(); c.value = c.dataset.valor || ""; c.blur(); }
      e.stopPropagation();
    });
    // enquanto um campo tem o foco, o painel não é refeito (perderia o que
    // foi digitado); ao sair dele, refaz
    insp.addEventListener("focusout", () => setTimeout(() => { if (inspSujo) atualizarInspetor(); }, 0));
  }

  // ---- montar o conteúdo -----------------------------------------------------
  const esc = (s) => Fonte.escaparHtml(String(s === null || s === undefined ? "" : s));
  const botao = (cmd, valor, rotulo, titulo, extra = "") =>
    `<button data-cmd="${cmd}"${valor !== null && valor !== undefined ? ` data-valor="${esc(valor)}"` : ""} title="${esc(titulo || "")}" ${extra}>${rotulo}</button>`;
  const campo = (nome, rotulo, valor, dica, desligado, titulo) =>
    `<label class="ed-insp-campo${desligado ? " ed-desligado" : ""}" title="${esc(titulo || "")}"><span>${rotulo}</span>` +
    `<input data-campo="${nome}" data-valor="${esc(valor)}" value="${esc(valor)}" placeholder="${esc(dica)}" spellcheck="false" inputmode="decimal"${desligado ? " disabled" : ""}></label>`;
  const secao = (titulo, html) => `<section class="ed-insp-secao"><h4>${titulo}</h4>${html}</section>`;
  const chip = (cmd, valor, rotulo, ativo, titulo) =>
    `<button class="ed-chip${ativo ? " ed-ativo" : ""}" data-cmd="${cmd}" data-valor="${esc(valor)}" title="${esc(titulo || "")}">${esc(rotulo)}</button>`;

  function atualizarInspetor() {
    if (!insp || insp.hidden) return;
    const foco = document.activeElement;
    if (foco && insp.contains(foco) && emCampo(foco)) { inspSujo = true; return; }
    inspSujo = false;
    const lista = E.selecao.filter((r) => r.el && !r.estado.apagado);
    let html;
    if (lista.length > 1) html = htmlVarios(lista);
    else if (lista.length === 1 && lista[0].tipo !== "titulo") html = htmlUm(lista[0]);
    else html = htmlSlide(lista[0] || regDoSlide(slideAtual()));
    $(".ed-insp-corpo", insp).innerHTML = html;
  }

  // botões de alinhar: [modo, ícone]; rótulo em insp.align.<modo> e dica em
  // insp.align.<modo>.tip (com {ref}: do slide / do grupo)
  const BOTOES_ALINHAR = [["esquerda", "⇤"], ["centro", "↔"], ["direita", "⇥"], ["topo", "⤒"], ["meio", "↕"], ["base", "⤓"]];
  function htmlAlinhar(nSoltos, umSo) {
    const d = nSoltos < 1 ? "disabled" : "";
    const ref = umSo ? t("insp.ref.slide") : t("insp.ref.group");
    return `<div class="ed-insp-grade3">` +
      BOTOES_ALINHAR.map(([m, ic]) => botao("alinhar", m, `${ic} ${esc(t("insp.align." + m))}`, t("insp.align." + m + ".tip", { ref }), d)).join("") +
      "</div>";
  }

  function htmlVarios(lista) {
    const soltos = lista.filter(ehPosicionado);
    const fora = lista.length - soltos.length;
    let h = `<p class="ed-insp-titulo">${esc(t("sel.count", { n: lista.length }))}</p>` +
      `<p class="ed-insp-nota">${t("insp.multi.abs", { n: soltos.length })}` + (fora ? esc(t("insp.multi.flow", { n: fora })) : "") + ".</p>";
    h += secao(esc(t(soltos.length === 1 ? "insp.sec.align-slide" : "insp.sec.align")), htmlAlinhar(soltos.length, soltos.length === 1));
    const d3 = soltos.length < 3 ? "disabled" : "";
    h += secao(esc(t("insp.sec.distribute")), `<div class="ed-insp-grade2">` +
      botao("distribuir", "h", "↔ " + esc(t("insp.dist.h")), t("insp.dist.h.tip"), d3) +
      botao("distribuir", "v", "↕ " + esc(t("insp.dist.v")), t("insp.dist.v.tip"), d3) + "</div>" +
      (soltos.length < 3 ? `<p class="ed-insp-nota">${t("insp.dist.need")}</p>` : ""));
    const d2 = soltos.length < 2 ? "disabled" : "";
    h += secao(esc(t("insp.sec.size")), `<div class="ed-insp-grade3">` +
      botao("igualar", "largura", esc(t("insp.size.w")), t("insp.size.w.tip"), d2) +
      botao("igualar", "altura", esc(t("insp.size.h")), t("insp.size.h.tip"), d2) +
      botao("igualar", "ambos", esc(t("insp.size.both")), t("insp.size.both.tip"), d2) + "</div>" +
      `<p class="ed-insp-nota">${t("insp.size.note")}</p>`);
    h += secao(esc(t("insp.sec.selection")), `<div class="ed-insp-grade2">` +
      botao("acao", "duplicar", esc(t("bar.duplicar")), t("insp.dup-all.tip")) + botao("acao", "apagar", esc(t("bar.apagar")), t("insp.del-all.tip")) + "</div>");
    return h;
  }

  function htmlUm(r) {
    const nome = nomeDoRegistro(r);
    let h = `<p class="ed-insp-titulo">${esc(nome)}</p>`;
    if (!(r.tipo === "div" || r.tipo === "img")) return h + `<p class="ed-insp-nota">${t("insp.no-attrs")}</p>`;
    const pos = ehPosicionado(r);
    const g = geometria(r);
    const val = (k) => {
      const v = Fonte.valor(r.estado.attrs, k);
      if (v !== null) return /^-?[\d.]+(px)?$/.test(v) ? String(redondo(parseFloat(v))) : v;
      if (!pos) return "";
      if (k === "left") return String(redondo(g.left));
      if (k === "top") return String(redondo(g.top));
      if (k === "width") return String(redondo(g.width - g.extraW));
      return "";
    };
    const dica = { left: redondo(g.left), top: redondo(g.top), width: redondo(g.width - g.extraW), height: redondo(g.height - g.extraH) };
    const tamanhoLivre = pos || r.tipo === "img";
    const z = camadaDe(r);
    h += secao(esc(t("insp.sec.pos")), `<div class="ed-insp-grade2">` +
      campo("left", "x", val("left"), dica.left, !pos, "left=") +
      campo("top", "y", val("top"), dica.top, !pos, "top=") +
      campo("width", esc(t("insp.width")), val("width"), dica.width, !tamanhoLivre, t("insp.width.tip")) +
      campo("height", esc(t("insp.height")), val("height"), dica.height, !tamanhoLivre, t("insp.height.tip")) +
      "</div>" +
      (pos ? "" : `<p class="ed-insp-nota">${t("insp.flow")} ${botao("acao", "soltar", esc(t("bar.soltar")), t("insp.detach.tip"))}</p>`) +
      `<div class="ed-insp-linha">` + campo("z", esc(t("insp.layer")), z === null ? "" : String(z), "0", false, t("insp.layer.tip")) +
      botao("acao", "frente", esc(t("insp.front")), t("insp.front.tip")) + botao("acao", "tras", esc(t("insp.back")), t("insp.back.tip")) + "</div>");
    if (pos) h += secao(esc(t("insp.sec.align-to-slide")), htmlAlinhar(1, true));
    h += htmlForma(r) + htmlAparencia(r);
    if (r.tipo === "img" && !r.html) {
      const estilo = Fonte.valor(r.estado.attrs, "style");
      const op = Fonte.estiloProp(estilo, "object-position");
      const fit = getComputedStyle(r.el).objectFit;
      if (op !== null || fit === "cover" || fit === "none") {
        const [x, y] = posicaoDoObjeto(op || getComputedStyle(r.el).objectPosition);
        h += secao(esc(t("insp.sec.framing")), `<div class="ed-insp-grade2">` +
          campo("objx", "X %", x, "50", false, t("insp.objx.tip")) +
          campo("objy", "Y %", y, "50", false, t("insp.objy.tip")) + "</div>" +
          `<p class="ed-insp-nota">${t("insp.framing.note", { fit: esc(fit) })}</p>`);
      }
    }
    h += secao(esc(t("insp.sec.classes")), htmlClasses(Fonte.classes(r.estado.attrs), "classe", true));
    h += htmlEstilo();
    return h;
  }

  // ---- forma: traço, espessura e preenchimento ---------------------------------
  const corInput = (nome, valor, titulo) =>
    `<input type="color" class="ed-insp-cor" data-vivo="${nome}" value="${esc(valor)}" title="${esc(titulo)}">`;
  function htmlForma(r) {
    const forma = Fonte.formaDe(r.estado.attrs);
    if (!forma) return "";
    const VAR = Fonte.varsForma(r.estado.attrs);
    const cs = getComputedStyle(r.el);
    const cor = Fonte.varFormaDe(r.estado.attrs, "cor");
    const fundo = Fonte.varFormaDe(r.estado.attrs, "fundo");
    const esp = Fonte.varFormaDe(r.estado.attrs, "espessura");
    const temFundo = forma === "retangulo" || forma === "circulo";
    const semBorda = !!cor && transparente(cor);
    const semFundo = transparente(fundo);
    let h = `<div class="ed-insp-linha"><span class="ed-insp-rot">${esc(t("insp.stroke"))}</span>` +
      corInput("forma-cor", corHex(cor && !semBorda ? cor : cs.color), t("insp.stroke.tip", { v: VAR.cor })) +
      (temFundo ? chip("forma-sem-borda", "", t("insp.no-border"), semBorda, t("insp.no-border.tip")) : "") + "</div>";
    h += `<div class="ed-insp-linha">` + campo("forma-espessura", esc(t("insp.stroke-w")), esp ? String(parseFloat(esp)) : "", "4", false,
      t("insp.stroke-w.tip", { v: VAR.espessura })) + "</div>";
    if (temFundo) {
      h += `<div class="ed-insp-linha"><span class="ed-insp-rot">${esc(t("insp.fill"))}</span>` +
        corInput("forma-fundo", corHex(semFundo ? "#dbeafe" : fundo), t("insp.fill.tip", { v: VAR.fundo })) +
        chip("forma-fundo-transparente", "", t("insp.transparent"), semFundo, t("insp.transparent.tip")) + "</div>";
    }
    return secao(esc(t("insp.sec.shape", { forma: Fonte.nomeForma(forma) })), h);
  }
  // ---- aparência (qualquer bloco ou imagem): opacidade e rotação ---------------
  function htmlAparencia(r) {
    const estilo = Fonte.valor(r.estado.attrs, "style");
    const op = Fonte.opacidadeDe(estilo);
    const rot = Fonte.rotacaoDe(estilo);
    return secao(esc(t("insp.sec.appearance")),
      `<div class="ed-insp-linha"><span class="ed-insp-rot">${esc(t("insp.opacity"))}</span>` +
      `<input type="range" class="ed-insp-faixa" min="0" max="100" step="1" data-vivo="opacidade" value="${op}" title="${esc(t("insp.opacity.tip"))}">` +
      `<span class="ed-insp-num" data-mostra="opacidade">${op}%</span></div>` +
      `<div class="ed-insp-linha"><span class="ed-insp-rot">${esc(t("insp.rotation"))}</span>` +
      `<input type="range" class="ed-insp-faixa" min="-180" max="180" step="1" data-vivo="rotacao" value="${rot}" title="${esc(t("insp.rotation.tip"))}">` +
      `<span class="ed-insp-num" data-mostra="rotacao">${rot}°</span></div>` +
      `<div class="ed-insp-linha">` + campo("rotacao", esc(t("insp.degrees")), rot ? String(rot) : "", "0", false, t("insp.degrees.tip")) +
      botao("rotacao-zero", null, "0°", t("insp.no-rotation"), rot ? "" : "disabled") + "</div>");
  }
  // ---- copiar e colar estilo ---------------------------------------------------
  function htmlEstilo() {
    return secao(esc(t("insp.sec.style")), `<div class="ed-insp-grade2">` +
      botao("acao", "copiarEstilo", esc(t("insp.copy-style")), t("insp.copy-style.tip")) +
      botao("acao", "colarEstilo", esc(t("insp.paste-style")), t("insp.paste-style.tip"), E.estiloCopiado ? "" : "disabled") +
      "</div>");
  }
  // um controle "ao vivo" (cor, opacidade, rotação)
  function aplicarVivo(c, final) {
    const r = unico();
    if (!ehBlocoOuImagem(r)) return;
    const v = c.value;
    const nome = c.dataset.vivo;
    const VAR = Fonte.varsForma(r.estado.attrs);
    const mostrar = (txt) => { const m = $(`[data-mostra="${nome}"]`, insp); if (m) m.textContent = txt; };
    if (nome === "forma-cor") estiloAoVivo(r, (s) => Fonte.estiloCom(s, VAR.cor, v), final, t("insp.msg.stroke", { v }));
    else if (nome === "forma-fundo") estiloAoVivo(r, (s) => Fonte.estiloCom(s, VAR.fundo, v), final, t("insp.msg.fill", { v }));
    else if (nome === "opacidade") { mostrar(v + "%"); estiloAoVivo(r, (s) => Fonte.comOpacidade(s, Number(v)), final, t("insp.msg.opacity", { v })); }
    else if (nome === "rotacao") { mostrar(v + "°"); estiloAoVivo(r, (s) => Fonte.comRotacao(s, Number(v)), final, Number(v) ? t("insp.msg.rotation", { v }) : t("insp.msg.no-rotation")); }
  }

  // "30% 70%", "left top", "center"… -> ["30", "70"] (vazio se não for %)
  function posicaoDoObjeto(v) {
    const nomes = { left: "0", top: "0", center: "50", right: "100", bottom: "100" };
    const p = String(v || "").trim().split(/\s+/).filter(Boolean).map((x) => (nomes[x] !== undefined ? nomes[x] : /^-?[\d.]+%$/.test(x) ? String(+parseFloat(x).toFixed(2)) : ""));
    if (p.length === 1) p.push("50");
    return [p[0] || "", p[1] || ""];
  }

  // chips das classes de sempre + as que o elemento tem (com ×) + campo livre
  function htmlClasses(atuais, alvo, rapidas) {
    let h = "";
    if (rapidas) {
      h += `<div class="ed-insp-chips">` + CLASSES_RAPIDAS.map(([c, dica]) => chip(alvo + "-alternar", c, "." + c, atuais.includes(c), t(dica))).join("") + "</div>";
    }
    const outras = rapidas ? atuais.filter((c) => !CLASSES_RAPIDAS.some(([x]) => x === c)) : atuais;
    h += outras.length
      ? `<div class="ed-insp-chips">` + outras.map((c) => `<span class="ed-chip ed-ativo ed-chip-fixo">.${esc(c)}` +
        `<button data-cmd="${alvo}-tirar" data-valor="${esc(c)}" title="${esc(t("insp.class.remove.tip", { c }))}">×</button></span>`).join("") + "</div>"
      : (rapidas ? "" : `<p class="ed-insp-nota">${esc(t("insp.no-classes"))}</p>`);
    h += `<div class="ed-insp-linha">` + campo(alvo + "+", esc(t("insp.class.new")), "", t("insp.class.placeholder"), false, t("insp.class.new.tip")) + "</div>";
    return h;
  }

  // ---- slide atual: atributos do cabeçalho ----------------------------------
  // classes de layout: as dos cabeçalhos dos modelos (+ Slide) e, depois, as
  // usadas nos cabeçalhos deste .qmd; data-state: os valores já usados
  function usosNosCabecalhos() {
    const layouts = new Map(), estados = new Set();
    const dosModelos = new Set();
    const ver = (l, modelo) => {
      const tit = Fonte.titulo(l);
      if (!tit) return;
      for (const c of Fonte.classes(tit.tokens)) { layouts.set(c, (layouts.get(c) || 0) + 1); if (modelo) dosModelos.add(c); }
      for (const s of String(Fonte.valor(tit.tokens, "data-state") || "").split(/\s+/)) if (s) estados.add(s);
    };
    if (MODELOS && MODELOS.lista) for (const m of MODELOS.lista) { const l = (m.linhas || []).find((x) => /^#/.test(x)); if (l) ver(l, true); }
    for (const h of Fonte.linhasDeSlide(linhas)) ver(linhas[h], false);
    document.querySelectorAll(".reveal .slides section[data-state]").forEach((s) => { for (const x of s.getAttribute("data-state").split(/\s+/)) if (x) estados.add(x); });
    const lista = [...layouts.keys()].sort((a, b) => (dosModelos.has(b) - dosModelos.has(a)) || a.localeCompare(b));
    return { lista, dosModelos, estados: [...estados].sort() };
  }

  function htmlSlide(rs) {
    const sec = slideAtual();
    const n = sec && window.Reveal ? Reveal.getIndices(sec).h + 1 : "";
    let h = `<p class="ed-insp-titulo">${esc(t("insp.slide.current"))}${n ? " (" + n + ")" : ""}</p>`;
    if (!rs) {
      return h + `<p class="ed-insp-nota">${esc(sec && sec.classList.contains("ed-slide-novo") ? t("insp.slide.new") : t("act.slide-unlinked"))}</p>` +
        `<p class="ed-insp-nota">${esc(t("insp.slide.hint"))}</p>`;
    }
    if (!temCabecalho(rs)) {
      const estado = rs.sec && rs.sec.getAttribute("data-state");
      return h + `<p class="ed-insp-aviso">${t("insp.slide.no-heading")}</p>` +
        (estado ? `<p class="ed-insp-nota">data-state: <code>${esc(estado)}</code></p>` : "");
    }
    const tk = rs.estado.attrs;
    const atuais = Fonte.classes(tk);
    const usos = usosNosCabecalhos();
    const linhaNova = Fonte.montarTitulo(linhas[rs.ini], rs.estado.corpo, tk);
    h += `<pre class="ed-insp-cabecalho">${esc(linhaNova)}</pre>`;
    h += secao(esc(t("insp.sec.slide-classes")), htmlClasses(atuais, "slide-classe", false));
    if (usos.lista.length) {
      let l = `<div class="ed-insp-chips">` + usos.lista.map((c) => chip("slide-classe-alternar", c, "." + c, atuais.includes(c),
        usos.dosModelos.has(c) ? t("insp.layout.from-template") : t("insp.layout.from-file"))).join("") + "</div>";
      const deModelos = usos.lista.filter((c) => usos.dosModelos.has(c));
      if (deModelos.length) {
        l += `<label class="ed-insp-campo ed-insp-largo"><span>${esc(t("insp.layout.switch"))}</span><select data-cmd="slide-layout">` +
          `<option value="">${esc(t("insp.layout.choose"))}</option>` + deModelos.map((c) => `<option value="${esc(c)}">.${esc(c)}</option>`).join("") +
          `<option value="-">${esc(t("insp.layout.none"))}</option></select></label>` +
          `<p class="ed-insp-nota">${esc(t("insp.layout.note"))}</p>`;
      }
      h += secao(esc(t("insp.sec.layouts")), l);
    }
    const estado = Fonte.valor(tk, "data-state") || "";
    const palavrasEstado = estado.split(/\s+/).filter(Boolean);
    const sugestoes = [...new Set([...usos.estados, ...palavrasEstado])];
    h += secao("data-state", `<div class="ed-insp-linha">` + campo("slide-estado", esc(t("insp.state.value")), estado, t("insp.state.none"), false, t("insp.state.tip")) + "</div>" +
      (sugestoes.length ? `<div class="ed-insp-chips">` + sugestoes.map((s) => chip("slide-estado-alternar", s, s, palavrasEstado.includes(s), t("insp.state.toggle"))).join("") + "</div>" : "") +
      `<p class="ed-insp-nota">${t("insp.state.note")}</p>`);
    return h;
  }

  // ---- aplicar ---------------------------------------------------------------
  // muda os atributos de um elemento num passo de desfazer
  function mudarAttrs(r, f, msg) {
    const antes = antesDe([r]);
    r.estado.attrs = f(r.estado.attrs.slice());
    pintar(r);
    confirmar(antes);
    desenharSelecao();
    atualizarBarra();
    if (msg) mensagem(msg, "info");
  }
  // muda os atributos {…} do cabeçalho do slide (só "#"/"##": num slide que
  // começa em "---" não há onde pô-los, e nada muda)
  function mudarCabecalho(rs, f, msg) {
    if (!temCabecalho(rs)) {
      mensagem(t("insp.msg.no-heading"), "aviso");
      return false;
    }
    const antes = antesDe([rs]);
    rs.estado.attrs = f(rs.estado.attrs.slice());
    pintar(rs);
    confirmar(antes);
    atualizarBarra();
    if (msg) mensagem(msg, "info");
    return true;
  }
  const classesDigitadas = (s) => String(s || "").split(/[\s,]+/).map((c) => c.replace(/^\./, "")).filter(Boolean);
  // volta ao fluxo do slide: sem .absolute e sem posição
  const semPosicao = (tk) => ["left", "top", "right", "bottom"].reduce((x, k) => Fonte.definir(x, k, null), Fonte.tirarClasse(tk, "absolute"));
  const listaClasses = (cs) => cs.map((x) => "." + x).join(" ");

  function alternarClasse(r, c) {
    const tem = Fonte.temClasse(r.estado.attrs, c);
    if (c === "absolute") {
      if (!tem) { acoes.soltar(); return; }
      mudarAttrs(r, semPosicao, t("insp.msg.back-to-flow"));
      return;
    }
    if (c === "r-stretch" && !tem) {
      // .r-stretch só vale para o que segue o fluxo; numa imagem, a altura é a que sobra no slide
      mudarAttrs(r, (tk) => {
        tk = Fonte.porClasse(semPosicao(tk), "r-stretch");
        if (r.tipo === "img") { tk = Fonte.definir(tk, "width", null); tk = Fonte.definir(tk, "height", null); }
        return tk;
      }, t("insp.msg.r-stretch"));
      return;
    }
    mudarAttrs(r, (tk) => (tem ? Fonte.tirarClasse(tk, c) : Fonte.porClasse(tk, c)), t(tem ? "insp.msg.class-off" : "insp.msg.class-on", { c: "." + c }));
  }

  function executarNoInspetor(cmd, valor) {
    const r = unico();
    const rs = (r && r.tipo === "titulo") ? r : regDoSlide(slideAtual());
    if (cmd === "acao") { if (acoes[valor]) acoes[valor](); return; }
    if (cmd === "alinhar") { alinharSelecao(valor); return; }
    if (cmd === "distribuir") { distribuirSelecao(valor); return; }
    if (cmd === "igualar") { igualarSelecao(valor); return; }
    if (cmd === "classe-alternar" && r) { alternarClasse(r, valor); return; }
    if (cmd === "rotacao-zero" && r) { mudarEstilo(r, (s) => Fonte.comRotacao(s, 0), t("insp.msg.no-rotation")); return; }
    if (cmd === "forma-sem-borda" && r) {
      const VAR = Fonte.varsForma(r.estado.attrs);
      const atual = Fonte.varFormaDe(r.estado.attrs, "cor");
      const sem = !!atual && transparente(atual);
      mudarEstilo(r, (s) => Fonte.estiloCom(s, VAR.cor, sem ? null : "transparent"), sem ? t("insp.msg.border-back") : t("insp.msg.no-border"));
      return;
    }
    if (cmd === "forma-fundo-transparente" && r) {
      const VAR = Fonte.varsForma(r.estado.attrs);
      const atual = Fonte.varFormaDe(r.estado.attrs, "fundo");
      const entrada = $('[data-vivo="forma-fundo"]', insp);
      if (transparente(atual)) mudarEstilo(r, (s) => Fonte.estiloCom(s, VAR.fundo, entrada ? entrada.value : "#dbeafe"), t("insp.msg.fill-on"));
      else mudarEstilo(r, (s) => Fonte.estiloCom(s, VAR.fundo, null), t("insp.msg.fill-off"));
      return;
    }
    if (cmd === "classe-tirar" && r) {
      if (valor === "absolute") alternarClasse(r, "absolute");
      else mudarAttrs(r, (tk) => Fonte.tirarClasse(tk, valor), t("insp.msg.class-off", { c: "." + valor }));
      return;
    }
    if (!rs) return;
    if (cmd === "slide-classe-alternar" || cmd === "slide-classe-tirar") {
      const tem = Fonte.temClasse(rs.estado.attrs, valor);
      mudarCabecalho(rs, (tk) => (tem ? Fonte.tirarClasse(tk, valor) : Fonte.porClasse(tk, valor)),
        t(tem ? "insp.msg.slide-class-off" : "insp.msg.slide-class-on", { c: "." + valor }));
      return;
    }
    if (cmd === "slide-layout") {
      if (!valor) return;
      const { lista, dosModelos } = usosNosCabecalhos();
      const layouts = lista.filter((c) => dosModelos.has(c));
      mudarCabecalho(rs, (tk) => {
        for (const c of layouts) tk = Fonte.tirarClasse(tk, c);
        return valor === "-" ? tk : Fonte.porClasse(tk, valor);
      }, valor === "-" ? t("insp.msg.no-layout") : t("insp.msg.layout", { c: "." + valor }));
      return;
    }
    if (cmd === "slide-estado-alternar") {
      const atual = String(Fonte.valor(rs.estado.attrs, "data-state") || "").split(/\s+/).filter(Boolean);
      const novo = atual.includes(valor) ? atual.filter((x) => x !== valor) : [...atual, valor];
      mudarCabecalho(rs, (tk) => Fonte.definir(tk, "data-state", novo.length ? novo.join(" ") : null),
        `data-state: ${novo.join(" ") || t("insp.state.none")}.`);
    }
  }

  // um campo do painel (Enter ou ao sair dele)
  function aplicarCampo(c) {
    const nome = c.dataset.campo;
    const s = c.value.trim();
    if (s === (c.dataset.valor || "")) return;
    c.dataset.valor = s; // não aplica de novo no blur que vem depois do Enter
    const r = unico();
    const rs = (r && r.tipo === "titulo") ? r : regDoSlide(slideAtual());
    const recusar = (msg) => { mensagem(msg, "erro"); inspSujo = true; };
    if (nome === "slide-classe+" || nome === "slide-estado") {
      if (!rs) return;
      if (nome === "slide-estado") {
        if (/["{}]/.test(s)) return recusar(t("insp.err.state"));
        mudarCabecalho(rs, (tk) => Fonte.definir(tk, "data-state", s || null), s ? `data-state: ${s}.` : t("insp.msg.state-off"));
        return;
      }
      const cs = classesDigitadas(s);
      if (!cs.length) return;
      if (!cs.every((x) => RE_CLASSE.test(x))) return recusar(t("insp.err.class"));
      mudarCabecalho(rs, (tk) => cs.reduce((x, k) => Fonte.porClasse(x, k), tk), t("insp.msg.slide-class-on", { c: listaClasses(cs) }));
      return;
    }
    if (!r || !(r.tipo === "div" || r.tipo === "img")) return;
    if (nome === "classe+") {
      const cs = classesDigitadas(s);
      if (!cs.length) return;
      if (!cs.every((x) => RE_CLASSE.test(x))) return recusar(t("insp.err.class"));
      if (cs.includes("absolute") && !ehPosicionado(r)) { acoes.soltar(); cs.splice(cs.indexOf("absolute"), 1); if (!cs.length) return; }
      mudarAttrs(r, (tk) => cs.reduce((x, k) => Fonte.porClasse(x, k), tk), t("insp.msg.class-on", { c: listaClasses(cs) }));
      return;
    }
    if (nome === "rotacao") {
      const g = s === "" ? 0 : Number(s.replace(",", "."));
      if (!Number.isFinite(g) || g < -180 || g > 180) return recusar(t("insp.err.rotation"));
      mudarEstilo(r, (x) => Fonte.comRotacao(x, g), g ? t("insp.msg.rotation", { v: Fonte.rotacaoDe(Fonte.comRotacao("", g)) }) : t("insp.msg.no-rotation"));
      return;
    }
    if (nome === "forma-espessura") {
      const n = s === "" ? null : Number(s.replace(",", "."));
      if (n !== null && (!Number.isFinite(n) || n < 0 || n > 200)) return recusar(t("insp.err.stroke"));
      const VAR = Fonte.varsForma(r.estado.attrs);
      mudarEstilo(r, (x) => Fonte.estiloCom(x, VAR.espessura, n === null ? null : n + "px"), n === null ? t("insp.msg.stroke-default") : t("insp.msg.stroke-w", { n }));
      return;
    }
    if (nome === "z") {
      const z = s === "" ? 0 : Number(s);
      if (!Number.isInteger(z)) return recusar(t("insp.err.layer"));
      definirCamada(r, z);
      return;
    }
    if (nome === "objx" || nome === "objy") {
      const x = $('[data-campo="objx"]', insp).value.trim(), y = $('[data-campo="objy"]', insp).value.trim();
      const num = (v) => v === "" || /^-?\d+(?:[.,]\d+)?$/.test(v);
      if (!num(x) || !num(y)) return recusar(t("insp.err.objpos"));
      const op = x === "" && y === "" ? null : `${(x || "50").replace(",", ".")}% ${(y || "50").replace(",", ".")}%`;
      mudarAttrs(r, (tk) => Fonte.definir(tk, "style", Fonte.estiloCom(Fonte.valor(tk, "style"), "object-position", op)),
        op ? `object-position: ${op}.` : t("insp.msg.objpos-off"));
      return;
    }
    if (["left", "top", "width", "height"].includes(nome)) {
      let v;
      const n = s.replace(",", ".");
      if (s === "") v = null;
      else if (/^-?\d+(?:\.\d+)?$/.test(n)) v = comUnidade(r.estado.attrs, nome, parseFloat(n));
      else if (/^-?\d+(?:\.\d+)?(?:px|%|em|rem|vw|vh|pt)$/.test(n)) v = n;
      else return recusar(t("insp.err.value", { nome }));
      if ((nome === "left" || nome === "top") && !ehPosicionado(r)) return recusar(t("insp.err.flow"));
      mudarAttrs(r, (tk) => {
        tk = Fonte.definir(tk, nome, v);
        if (v !== null && nome === "left") tk = Fonte.definir(tk, "right", null);
        if (v !== null && nome === "top") tk = Fonte.definir(tk, "bottom", null);
        return tk;
      }, v === null ? t("insp.msg.attr-off", { nome }) : `${nome}=${v}.`);
    }
  }
