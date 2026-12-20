  // [src/tabela-janela.js] Janela de edição de tabelas.
  // devolve false quando não sabe editar esta tabela (aí abre o markdown)
  // `herdado`: veio da troca por uma tabela do R ({ antes } da janela anterior)
  function abrirTabela(r, novo, herdado) {
    fecharPopup(true);
    const textoAtual = r.estado.corpo !== null ? r.estado.corpo : corpoDaFonte(r);
    const ehR = r.tipo === "tabela-r" || ehChunk(textoAtual);
    const tiraBarra = (c) => c.replace(/\\\|/g, "|");
    let tb, nomesIniciais = null, alinhInicial = "", info = null;
    const headInicial = ehR ? lerHead(textoAtual) : null;
    let headN = headInicial;
    const comHead = ehR && montarHead(textoAtual, 5) !== null;
    if (ehR) {
      info = lerChunkTabela(textoAtual);
      if (!info.chamada) return false;
      // a acrescentada aqui só existe no catálogo
      if (r.tipo === "tabela" && !E.catalogoR) {
        lerCatalogoR(true).then((cat) => { if (cat) abrirTabela(r, novo, herdado); });
        return true;
      }
      if (!E.catalogoR && comHead) lerCatalogoR(false); // para mudar o head depois
      const tab = document.createElement("table");
      const it = r.tipo === "tabela" ? itemDoCodigo(textoAtual) : null;
      if (r.tipo === "tabela" && !it) return false;
      tab.append(...(it ? tabelaDoCatalogo(it, headInicial) : (r.filhosOriginais || [...r.el.childNodes]).map((n) => n.cloneNode(true))));
      const ths = [...tab.querySelectorAll("thead th")];
      if (!ths.length) return false;
      const corpoT = [...tab.querySelectorAll("tbody tr:not(.ed-tab-mais)")].slice(0, 60).map((tr) => [...tr.children].map(textoDaCelula));
      const primeira = tab.querySelector("tbody tr:not(.ed-tab-mais)");
      nomesIniciais = info.nomes && info.nomes.length === ths.length ? info.nomes : ths.map(textoDaCelula);
      const alinh = ths.map((th, j) => (info.alinh && info.alinh[j]) || alinhDaCelula(primeira ? primeira.children[j] : th));
      alinhInicial = alinh.join("");
      tb = { antes: [], cab: nomesIniciais.slice(), alinh, linhas: corpoT, depois: [] };
    } else {
      tb = Fonte.lerTabela(Fonte.linhasDe(textoAtual));
      if (!tb) return false;
      tb.cab = tb.cab.map(tiraBarra);
      tb.linhas = tb.linhas.map((l) => l.map(tiraBarra));
    }
    const inicial = JSON.stringify(tb);
    const antes = herdado ? herdado.antes : antesDe([r]);
    const itR = ehR ? itemDoCodigo(textoAtual) : null;
    const esc = Fonte.escaparHtml;
    // botão de ferramenta: dica e rótulo em tab.tool.<f>(.tip)
    const ferramenta = (f) => `<button data-f="${f}" title="${esc(t("tab.tool." + f + ".tip"))}">${esc(t("tab.tool." + f))}</button>`;
    const el = criar("div", "ed-ui ed-popup ed-popup-tabela", document.body, `
      <div class="ed-popup-titulo">${ehR ? esc(t("tab.title.r")) + (itR ? ` <span class="ed-tab-origem">${esc(chamadaTab(itR))} · ${esc(itR.titulo)}</span>` : "") : esc(t("tab.title"))}</div>
      ${ehR ? `<div class="ed-tab-aviso">${t("tab.r-note")}</div>` : ""}
      <div class="ed-tab-ferramentas">
        ${ehR ? "" : `${ferramenta("linha-antes")}
        ${ferramenta("linha-depois")}
        ${ferramenta("sem-linha")}
        <span class="ed-sep"></span>
        ${ferramenta("coluna-antes")}
        ${ferramenta("coluna-depois")}
        ${ferramenta("sem-coluna")}
        <span class="ed-sep"></span>`}
        <span>${esc(t("tab.column"))}</span>
        ${ferramenta("al-l")}
        ${ferramenta("al-c")}
        ${ferramenta("al-r")}
        ${ehR ? (comHead ? `<span class="ed-sep"></span>
        <label class="ed-tab-head" title="${esc(t("tab.head.tip"))}">${esc(t("tab.head"))} <input type="number" min="1" placeholder="${esc(t("tab.head.all"))}" value="${headN || ""}"></label>` : "")
        : CATALOGO_R ? `<span class="ed-sep"></span>
        <button data-f="do-r" title="${esc(t("tab.from-r.tip", { arquivo: CATALOGO_R }))}">${esc(t("tab.from-r"))}</button>` : ""}
      </div>
      <div class="ed-tab-grade"><table></table></div>
      <div class="ed-popup-pe">
        <span>${t("tab.keys")}</span>
        <button class="ed-cancelar">${esc(t("ui.cancel"))}</button>
        <button class="ed-ok">${esc(t("ui.apply"))}</button>
      </div>`);
    const grade = $(".ed-tab-grade table", el);
    let foco = { i: -1, j: 0 };
    const n = () => tb.cab.length;
    function desenhar() {
      const linhaHtml = (cels, i) => `<tr${i < 0 ? ' class="ed-tab-cab"' : ""}>` + cels.map((c, j) =>
        `<td><input data-i="${i}" data-j="${j}" spellcheck="${i < 0 ? "true" : "false"}"${ehR && i >= 0 ? " readonly tabindex=\"-1\"" : ""}></td>`).join("") + "</tr>";
      grade.innerHTML = linhaHtml(tb.cab, -1) + tb.linhas.map((l, i) => linhaHtml(l, i)).join("");
      grade.querySelectorAll("input").forEach((inp) => {
        const i = +inp.dataset.i, j = +inp.dataset.j;
        inp.value = i < 0 ? tb.cab[j] : tb.linhas[i][j];
        inp.style.textAlign = ALINH_CSS[tb.alinh[j]] || "left";
      });
      marcarFoco();
    }
    function marcarFoco() {
      grade.querySelectorAll("td").forEach((td) => td.classList.toggle("ed-col-foco", +td.firstChild.dataset.j === foco.j));
      el.querySelectorAll("[data-f^='al-']").forEach((b) => b.classList.toggle("ed-ativo", (tb.alinh[foco.j] || "l") === b.dataset.f.slice(3)));
      const so = (f, ok) => { const b = el.querySelector(`[data-f="${f}"]`); if (b) b.disabled = !ok; };
      so("sem-linha", foco.i >= 0);
      so("sem-coluna", n() > 1);
      el.querySelectorAll("[data-f^='al-']").forEach((b) => { b.disabled = ehR && info.alinhFixo; });
    }
    const focar = (i, j) => {
      const inp = grade.querySelector(`input[data-i="${i}"][data-j="${j}"]`);
      if (inp) { inp.focus(); inp.select(); }
      foco = { i, j };
      marcarFoco();
    };
    function previa() {
      if (ehR) {
        const alinh = tb.alinh.map((a) => a || "l").join("");
        let cod = montarChunkTabela(textoAtual,
          JSON.stringify(tb.cab) !== JSON.stringify(nomesIniciais) ? tb.cab : null,
          alinh !== alinhInicial ? alinh : null);
        if (headN !== headInicial) cod = montarHead(cod, headN) ?? cod;
        r.estado.corpo = cod;
      } else r.estado.corpo = Fonte.montarTabela(tb).join("\n");
      pintar(r);
      desenharSelecao();
    }
    const campoHead = $(".ed-tab-head input", el);
    if (campoHead) {
      campoHead.addEventListener("input", () => {
        const v = parseInt(campoHead.value, 10);
        headN = v > 0 ? v : null;
        previa();
      });
    }
    // trocar pela tabela que o R gera: o registro passa a ter o chunk
    async function trocarPorR() {
      const sec = slideDe(r);
      const esc = await escolherTabelaR(!(sec && sec.querySelector(".fonte")));
      if (!esc || !E.popup || E.popup.el !== el) return;
      r.estado.corpo = chunkDaTabelaR(esc.it, esc.n, esc.nota);
      E.popup = null;
      el.remove();
      pintar(r);
      selecionar(r);
      abrirTabela(r, novo, { antes });
    }
    grade.addEventListener("focusin", (e) => {
      const inp = e.target.closest("input");
      if (!inp) return;
      foco = { i: +inp.dataset.i, j: +inp.dataset.j };
      marcarFoco();
    });
    grade.addEventListener("input", (e) => {
      const inp = e.target;
      const i = +inp.dataset.i, j = +inp.dataset.j;
      if (i < 0) tb.cab[j] = inp.value; else tb.linhas[i][j] = inp.value;
      previa();
    });
    // colar um bloco de células (Excel, LibreOffice: tabulação e quebra de linha)
    grade.addEventListener("paste", (e) => {
      const txt = (e.clipboardData && e.clipboardData.getData("text/plain")) || "";
      if (!/[\tb\n]/.test(txt.replace(/\r?\n$/, ""))) return;
      e.preventDefault();
      const bloco = txt.replace(/\r/g, "").replace(/\n$/, "").split("\n").map((l) => l.split("\t"));
      if (ehR) {
        if (foco.i >= 0) return;
        bloco[0].forEach((c, k) => { if (foco.j + k < n()) tb.cab[foco.j + k] = c.trim(); });
      } else {
        const largura = Math.max(...bloco.map((l) => l.length));
        while (n() < foco.j + largura) { tb.cab.push(""); tb.alinh.push(""); tb.linhas.forEach((l) => l.push("")); }
        bloco.forEach((l, k) => {
          const i = foco.i + k;
          if (i >= 0) while (tb.linhas.length <= i) tb.linhas.push(Array(n()).fill(""));
          l.forEach((c, m) => {
            if (i < 0) tb.cab[foco.j + m] = c.trim(); else tb.linhas[i][foco.j + m] = c.trim();
          });
        });
      }
      desenhar();
      previa();
      focar(foco.i, foco.j);
    });
    el.querySelector(".ed-tab-ferramentas").addEventListener("mousedown", (e) => { if (e.target.closest("button")) e.preventDefault(); });
    el.querySelector(".ed-tab-ferramentas").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-f]");
      if (!b || b.disabled) return;
      if (b.dataset.f === "do-r") { trocarPorR(); return; }
      const f = b.dataset.f, { i, j } = foco;
      const vazia = () => Array(n()).fill("");
      if (f === "linha-antes") { tb.linhas.splice(Math.max(0, i), 0, vazia()); foco = { i: Math.max(0, i), j }; }
      else if (f === "linha-depois") { tb.linhas.splice(i + 1, 0, vazia()); foco = { i: i + 1, j }; }
      else if (f === "sem-linha" && i >= 0) { tb.linhas.splice(i, 1); foco = { i: Math.min(i, tb.linhas.length - 1), j }; }
      else if (f === "coluna-antes" || f === "coluna-depois") {
        const k = f === "coluna-antes" ? j : j + 1;
        tb.cab.splice(k, 0, "");
        tb.alinh.splice(k, 0, "l");
        tb.linhas.forEach((l) => l.splice(k, 0, ""));
        foco = { i, j: k };
      } else if (f === "sem-coluna" && n() > 1) {
        tb.cab.splice(j, 1);
        tb.alinh.splice(j, 1);
        tb.linhas.forEach((l) => l.splice(j, 1));
        foco = { i, j: Math.min(j, n() - 1) };
      } else if (f.startsWith("al-")) tb.alinh[j] = f.slice(3);
      desenhar();
      previa();
      focar(foco.i, foco.j);
    });
    el.addEventListener("keydown", (e) => {
      const inp = e.target.closest && e.target.closest(".ed-tab-grade input");
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); fecharPopup(true); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fecharPopup(false); }
      else if (inp && (e.key === "Enter" || e.key === "ArrowDown" || e.key === "ArrowUp")) {
        e.preventDefault();
        const i = +inp.dataset.i, j = +inp.dataset.j;
        let alvo = i + (e.key === "ArrowUp" ? -1 : 1);
        if (ehR) alvo = -1;
        if (alvo >= tb.linhas.length && e.key === "Enter" && !ehR) { tb.linhas.push(Array(n()).fill("")); desenhar(); previa(); }
        focar(Math.max(-1, Math.min(alvo, tb.linhas.length - 1)), j);
      }
      e.stopPropagation();
    });
    $(".ed-ok", el).onclick = () => fecharPopup(true);
    $(".ed-cancelar", el).onclick = () => fecharPopup(false);
    // posição: abaixo da tabela, se couber; senão, acima
    const bx = r.el.getBoundingClientRect();
    el.style.left = Math.max(10, (window.innerWidth - Math.min(920, window.innerWidth - 20)) / 2) + "px";
    desenhar();
    const alt = el.offsetHeight;
    el.style.top = (bx.bottom + 8 + alt < window.innerHeight ? bx.bottom + 8 : Math.max(10, Math.min(bx.top - alt - 8, window.innerHeight - alt - 10))) + "px";
    E.popup = {
      el,
      aplicar() {
        if (!novo && !herdado && JSON.stringify(tb) === inicial && headN === headInicial) r.estado.corpo = antes[0][1].corpo;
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
    focar(ehR ? -1 : (novo ? -1 : 0), 0);
    return true;
  }

