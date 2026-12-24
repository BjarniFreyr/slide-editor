  // [src/tabela-janela.js] Janela de edição de tabelas.
  // devolve false quando não sabe editar esta tabela (aí abre o markdown)
  // `herdado`: veio da troca por uma tabela do R ({ antes } da janela anterior)
  function abrirTabela(r, novo, herdado) {
    // Dá para escolher colunas e ordem? Só se o catálogo tem a tabela, se o
    // encadeamento do chunk é todo conhecido e se os argumentos por coluna
    // (col.names, align, digits) são textos e números, não variáveis.
    function organizacao(cod, ths, info) {
      const e = lerEncadeamento(cod), it = e && itemDoCodigo(cod);
      if (!it || info.nomesFixos || (info.trechoNomes && !info.nomesLiterais) || info.alinhFixo || lerCasas(cod).fixo) return null;
      const v = Fonte.aplicarEncadeamento(it, e.passos, null, E.catalogoR);
      if (!v || v.indices.length !== ths.length || (info.nomes && info.nomes.length !== ths.length)) return null;
      // catálogo de outra versão da tabela: os títulos da página não batem
      const limpo = (s) => String(s).replace(/[^\p{L}\p{N}]/gu, "");
      if (!info.nomes && ths.some((th, j) => limpo(textoDaCelula(th)) !== limpo(v.colunas[j]))) return null;
      const arr = e.passos.find((p) => p.tipo === "arrange");
      return { it, cols: v.indices, ordem: arr ? arr.ordem : null, titulos: it.colunas, alinh: [...it.alinh] };
    }
    fecharPopup(true);
    const textoAtual = r.estado.corpo !== null ? r.estado.corpo : corpoDaFonte(r);
    const ehR = r.tipo === "tabela-r" || ehChunk(textoAtual);
    const tiraBarra = (c) => c.replace(/\\\|/g, "|");
    let tb, nomesIniciais = null, alinhInicial = "", info = null;
    const headInicial = ehR ? lerHead(textoAtual) : null;
    let headN = headInicial;
    const comHead = ehR && montarHead(textoAtual, 5) !== null;
    // tabela do R que dá para reorganizar: { it, passos, cols, casas, ordem }
    // (cols: as colunas que aparecem, como índices em it.colunas)
    let org = null, casasInfo = null;
    if (ehR) {
      info = lerChunkTabela(textoAtual);
      if (!info.chamada) return false;
      // a acrescentada aqui só existe no catálogo
      if (r.tipo === "tabela" && !E.catalogoR) {
        lerCatalogoR(true).then((cat) => { if (cat) abrirTabela(r, novo, herdado); });
        return true;
      }
      // o catálogo diz que colunas a tabela tem: lê antes de abrir (uma vez)
      if (CATALOGO_R && comHead && !E.catalogoR && !E.catalogoTentado) {
        lerCatalogoR(false).then(() => { if (E.ativo && !E.popup && !E.modal) abrirTexto(r, novo); });
        return true;
      }
      const tab = document.createElement("table");
      const doCodigo = r.tipo === "tabela" || assinaturaDados(textoAtual) !== assinaturaDados(corpoDaFonte(r)) ? tabelaDoCodigo(textoAtual) : null;
      if (r.tipo === "tabela" && !doCodigo) return false;
      tab.append(...(doCodigo ? tabelaDoCatalogo(doCodigo, null, 60) : (r.filhosOriginais || [...r.el.childNodes]).map((n) => n.cloneNode(true))));
      const ths = [...tab.querySelectorAll("thead th")];
      if (!ths.length) return false;
      const corpoT = [...tab.querySelectorAll("tbody tr:not(.ed-tab-mais)")].slice(0, 60).map((tr) => [...tr.children].map(textoDaCelula));
      const primeira = tab.querySelector("tbody tr:not(.ed-tab-mais)");
      nomesIniciais = info.nomes && info.nomes.length === ths.length ? info.nomes : ths.map(textoDaCelula);
      const alinh = ths.map((th, j) => (info.alinh && info.alinh[j]) || alinhDaCelula(primeira ? primeira.children[j] : th));
      alinhInicial = alinh.join("");
      tb = { antes: [], cab: nomesIniciais.slice(), alinh, linhas: corpoT, depois: [] };
      casasInfo = lerCasas(textoAtual);
      org = organizacao(textoAtual, ths, info);
      // casas decimais por coluna que aparece (null: como vem dos dados)
      const casaDe = (j) => {
        const c = casasInfo.casas ? casasInfo.casas[j % casasInfo.casas.length] : null;
        return c === null || c === Fonte.CASAS_PADRAO_R || (org && !Fonte.temCasas(tipoDaColuna(org.it, org.cols[j]))) ? null : c;
      };
      tb.casas = ths.map((_, j) => casaDe(j));
      if (org) {
        tb.cols = org.cols.slice();
        tb.ordem = org.ordem;
        // sem col.names, o título é o nome da coluna no R, não o que a página fez dele
        if (!info.nomes) { nomesIniciais = org.cols.map((c) => org.titulos[c]); tb.cab = nomesIniciais.slice(); }
      }
    } else {
      tb = Fonte.lerTabela(Fonte.linhasDe(textoAtual));
      if (!tb) return false;
      tb.cab = tb.cab.map(tiraBarra);
      tb.linhas = tb.linhas.map((l) => l.map(tiraBarra));
    }
    const inicial = JSON.stringify(tb);
    const casasIniciais = JSON.stringify(tb.casas), colsIniciais = JSON.stringify(tb.cols), ordemInicial = JSON.stringify(tb.ordem);
    // título e alinhamento de cada coluna do R, para quando ela volta a aparecer
    const guardadas = new Map();
    const lembrar = () => tb.cols.forEach((c, j) => guardadas.set(c, { cab: tb.cab[j], alinh: tb.alinh[j], casas: tb.casas[j] }));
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
        ${ehR ? (org ? ferramenta("col-esq") + ferramenta("col-dir") : "") +
          `<label class="ed-tab-casas" title="${esc(t("tab.digits.tip"))}">${esc(t("tab.digits"))} <input type="number" min="0" max="6" placeholder="${esc(t("tab.digits.auto"))}"></label>` : ""}
        ${ehR ? (comHead ? `<span class="ed-sep"></span>
        <label class="ed-tab-head" title="${esc(t("tab.head.tip"))}">${esc(t("tab.head"))} <input type="number" min="1" placeholder="${esc(t("tab.head.all"))}" value="${headN || ""}"></label>` : "") +
        (org ? `<span class="ed-sep"></span>
        <label class="ed-tab-ordem" title="${esc(t("tab.sort.tip"))}">${esc(t("tab.sort"))} <select><option value="">${esc(t("tab.sort.none"))}</option>${
          org.it.colunas.map((c, j) => `<option value="${j}">${esc(c)}</option>`).join("")}</select></label>
        ${ferramenta("sentido")}` : "")
        : CATALOGO_R ? `<span class="ed-sep"></span>
        <button data-f="do-r" title="${esc(t("tab.from-r.tip", { arquivo: CATALOGO_R }))}">${esc(t("tab.from-r"))}</button>` : ""}
      </div>
      ${org ? `<div class="ed-tab-colunas" title="${esc(t("tab.columns.tip"))}"><span>${esc(t("tab.columns"))}</span>${
        org.it.colunas.map((c, j) => `<button class="ed-chip" data-col="${j}">${esc(c)}</button>`).join("")}</div>`
      : ehR && CATALOGO_R ? `<div class="ed-tab-aviso">${t("tab.no-columns")}</div>` : ""}
      <div class="ed-tab-grade"><table></table></div>
      ${ehR ? `<div class="ed-tab-aviso ed-tab-parcial" hidden>${esc(t("tab.partial"))}</div>` : ""}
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
        `<td><input data-i="${i}" data-j="${j}" spellcheck="${i < 0 ? "true" : "false"}"${ehR && (i >= 0 || info.nomesFixos) ? " readonly tabindex=\"-1\"" : ""}></td>`).join("") + "</tr>";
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
      if (!ehR) return;
      if (campoCasas !== document.activeElement) campoCasas.value = tb.casas[foco.j] ?? "";
      campoCasas.disabled = casasInfo.fixo || (!!org && !Fonte.temCasas(tipoDaColuna(org.it, tb.cols[foco.j])));
      if (!org) return;
      so("col-esq", foco.j > 0);
      so("col-dir", foco.j < n() - 1);
      so("sentido", !!tb.ordem);
      const sentido = el.querySelector('[data-f="sentido"]');
      sentido.textContent = t(tb.ordem && tb.ordem.desc ? "tab.sort.desc" : "tab.sort.asc");
      campoOrdem.value = tb.ordem ? String(org.it.colunas.indexOf(tb.ordem.coluna)) : "";
      el.querySelectorAll(".ed-tab-colunas [data-col]").forEach((b) => {
        const ver = tb.cols.includes(+b.dataset.col);
        b.classList.toggle("ed-ativo", ver);
        b.setAttribute("aria-pressed", String(ver));
        b.disabled = ver && n() === 1;
      });
    }
    const focar = (i, j) => {
      const inp = grade.querySelector(`input[data-i="${i}"][data-j="${j}"]`);
      if (inp) { inp.focus(); inp.select(); }
      foco = { i, j };
      marcarFoco();
    };
    function previa() {
      if (ehR) {
        r.estado.corpo = codigoNovo();
      } else r.estado.corpo = Fonte.montarTabela(tb).join("\n");
      pintar(r);
      desenharSelecao();
      if (org) atualizarCelulas();
      else if (ehR) $(".ed-tab-parcial", el).hidden = JSON.stringify(tb.casas) === casasIniciais;
    }
    // o código do chunk com o que mudou aqui; o que não mudou fica igual
    function codigoNovo() {
      const alinh = tb.alinh.map((a) => a || "l").join("");
      const mudouCols = !!org && JSON.stringify(tb.cols) !== colsIniciais;
      let nomes = JSON.stringify(tb.cab) !== JSON.stringify(nomesIniciais) ? tb.cab : null;
      // sem col.names no chunk, só é preciso pô-lo se algum título não é o do R
      if (mudouCols) nomes = info.nomes || tb.cab.some((c, j) => c !== org.titulos[tb.cols[j]]) ? tb.cab : null;
      let cod = montarChunkTabela(textoAtual, nomes, alinh !== alinhInicial && (!mudouCols || info.alinh || alinhMudou()) ? alinh : null);
      if (JSON.stringify(tb.casas) !== casasIniciais || (mudouCols && casasInfo.casas)) {
        // onde não há casas a escolher, 0 não muda nada (texto e inteiros)
        const casas = tb.casas.map((c, j) => c ?? (org && !Fonte.temCasas(tipoDaColuna(org.it, tb.cols[j])) ? 0 : Fonte.CASAS_PADRAO_R));
        cod = Fonte.montarCasas(cod, tb.casas.some((c) => c !== null) ? casas : null, CONFIG.funcoesTabelaR);
      }
      if (org) {
        const quer = { locale: E.catalogoR.locale };
        if (mudouCols) quer.colunas = tb.cols.every((c, j) => c === j) && n() === org.it.colunas.length ? null : tb.cols.map((c) => org.it.colunas[c]);
        if (headN !== headInicial) quer.n = headN;
        if (JSON.stringify(tb.ordem) !== ordemInicial) quer.ordem = tb.ordem && Object.assign({ tipo: tipoDaColuna(org.it, org.it.colunas.indexOf(tb.ordem.coluna)) }, tb.ordem);
        cod = Fonte.montarEncadeamento(cod, quer, funcaoDadosR(), CONFIG.funcoesTabelaR) ?? cod;
      } else if (headN !== headInicial) cod = montarHead(cod, headN) ?? cod;
      return cod;
    }
    // alguma coluna com alinhamento diferente do que o R daria sozinho?
    const alinhMudou = () => tb.alinh.some((a, j) => (a || "l") !== org.alinh[tb.cols[j]]);
    // as células da janela acompanham colunas, ordem, linhas e casas
    function atualizarCelulas() {
      const mudou = assinaturaDados(r.estado.corpo) !== assinaturaDados(textoAtual);
      const it = mudou ? tabelaDoCodigo(r.estado.corpo) : null;
      $(".ed-tab-parcial", el).hidden = !(it && it.parcial);
      tb.linhas = it ? it.linhas.slice(0, 60) : JSON.parse(inicial).linhas;
      const foraDoCab = grade.querySelectorAll("tr:not(.ed-tab-cab)");
      if (foraDoCab.length !== tb.linhas.length || (foraDoCab[0] && foraDoCab[0].children.length !== n())) { desenhar(); return; }
      foraDoCab.forEach((tr, i) => [...tr.children].forEach((td, j) => { td.firstChild.value = tb.linhas[i][j]; }));
    }
    // mostrar ou esconder uma coluna: ela volta ao lado das vizinhas de origem
    function alternarColuna(c) {
      lembrar();
      const j = tb.cols.indexOf(c);
      if (j >= 0) {
        if (n() === 1) return;
        for (const lista of [tb.cols, tb.cab, tb.alinh, tb.casas]) lista.splice(j, 1);
        foco = { i: -1, j: Math.min(foco.j > j ? foco.j - 1 : foco.j, n() - 1) };
      } else {
        const g = guardadas.get(c) || { cab: org.titulos[c], alinh: org.alinh[c], casas: null };
        let k = 0;
        tb.cols.forEach((x, i) => { if (x < c) k = i + 1; });
        tb.cols.splice(k, 0, c); tb.cab.splice(k, 0, g.cab); tb.alinh.splice(k, 0, g.alinh); tb.casas.splice(k, 0, g.casas);
        foco = { i: -1, j: k };
      }
      previa();
      desenhar();
      focar(-1, foco.j);
    }
    function moverColuna(passo) {
      const de = foco.j, para = de + passo;
      if (para < 0 || para >= n()) return;
      for (const lista of [tb.cols, tb.cab, tb.alinh, tb.casas]) lista.splice(para, 0, lista.splice(de, 1)[0]);
      foco = { i: -1, j: para };
      previa();
      desenhar();
      focar(-1, para);
    }
    const campoCasas = $(".ed-tab-casas input", el), campoOrdem = $(".ed-tab-ordem select", el);
    if (campoCasas) {
      campoCasas.addEventListener("input", () => {
        const v = parseInt(campoCasas.value, 10);
        tb.casas[foco.j] = v >= 0 ? Math.min(6, v) : null;
        previa();
      });
    }
    if (campoOrdem) {
      campoOrdem.addEventListener("change", () => {
        const j = campoOrdem.value === "" ? -1 : +campoOrdem.value;
        // números começam do maior para o menor; texto, de A a Z
        tb.ordem = j < 0 ? null : { coluna: org.it.colunas[j], desc: /^(numero|inteiro|porcento)$/.test(tipoDaColuna(org.it, j)) };
        previa();
        marcarFoco();
      });
      $(".ed-tab-colunas", el).addEventListener("mousedown", (e) => { if (e.target.closest("button")) e.preventDefault(); });
      $(".ed-tab-colunas", el).addEventListener("click", (e) => { const b = e.target.closest("[data-col]"); if (b && !b.disabled) alternarColuna(+b.dataset.col); });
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
      const bloco = Fonte.celulasColadas(txt);
      if (!bloco) return; // texto comum: entra onde está o cursor
      e.preventDefault();
      if (ehR) {
        if (foco.i >= 0 || info.nomesFixos) return;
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
      if (b.dataset.f === "col-esq" || b.dataset.f === "col-dir") { moverColuna(b.dataset.f === "col-esq" ? -1 : 1); return; }
      if (b.dataset.f === "sentido") {
        tb.ordem = Object.assign({}, tb.ordem, { desc: !tb.ordem.desc });
        previa();
        marcarFoco();
        return;
      }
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

