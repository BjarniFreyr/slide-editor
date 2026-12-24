  // [src/tabelas-r.js] Tabelas do R: o catálogo (JSON) e a janela "Do R...".
  // ---- tabelas do R: o catálogo (JSON gravado por um script R do projeto) ----
  // O caminho vem do YAML (slide-editor: r-tables-catalog:; sem padrão);
  // sem catálogo, o botão "From R…" não aparece. Formato:
  //   { "rds": "origem dos dados (só para mostrar)",
  //     "funcao": "tab",              função que busca a tabela (padrão: tab)
  //     "funcao_tabela": "kable",     função que a formata (padrão: a 1.ª de funcoes-tabela-r)
  //     "tabelas": [{ "secao", "titulo", "trecho", "n_linhas", "colunas",
  //                   "alinh", "linhas",
  //                   "tipos", "valores" }],   opcionais: para a prévia das casas e da ordem
  //     "decimal": ",", "milhar": ".", "na": "—",   como os números são escritos
  //     "locale": "pt" }              arrange(.locale =) das colunas de texto
  // (tipos e valores: ver Fonte.aplicarEncadeamento)
  // O chunk gerado é  funcao("secao"[, "trecho"]) |> funcao_tabela(align = ...).
  // Uma tabela do R acrescentada aqui fica no registro como o chunk inteiro
  // (```{r} ... ```), seguido, se for o caso, da nota [...]{.fonte}. Enquanto
  // o .qmd não é renderizado de novo, a prévia vem do catálogo.
  const CATALOGO_R = CONFIG.catalogoTabelas;
  async function lerCatalogoR(avisar) {
    if (E.catalogoR) return E.catalogoR;
    E.catalogoTentado = true;
    if (!CATALOGO_R) {
      if (avisar) mensagem(t("rcat.none"), "erro");
      return null;
    }
    let txt = null;
    try {
      const resp = await fetch(new URL(CATALOGO_R, location.href), { cache: "no-store" });
      if (resp.ok) txt = await resp.text();
    } catch { /* aberto como arquivo: lê pela pasta do projeto */ }
    if (txt === null && TEM_PASTAS) {
      try { txt = await (await arquivoDoProjeto(CATALOGO_R)).text(); } catch { /* não há */ }
    }
    let cat = null;
    try { cat = txt ? JSON.parse(txt) : null; } catch { cat = null; }
    if (!cat || !Array.isArray(cat.tabelas)) {
      if (avisar) mensagem(t("rcat.missing", { arquivo: CATALOGO_R }), "erro");
      return null;
    }
    E.catalogoR = cat;
    return cat;
  }
  const chamadaTab = (it) => `${funcaoDadosR()}(${literalR(it.secao)}${it.trecho ? ", " + literalR(it.trecho) : ""})`;
  // a tabela do catálogo que o tab("2a") (ou tab("9", "Pares")) do código chama
  function itemDoCodigo(cod) {
    const cat = E.catalogoR, x = argsDeTab(cod);
    if (!cat || !x || !x.literais.length) return null;
    const [secao, trecho] = x.literais;
    const achadas = cat.tabelas.filter((it) => it.secao === secao && (trecho === undefined || it.titulo.includes(trecho)));
    return achadas.length === 1 ? achadas[0] : null;
  }
  // kable põe à esquerda o que não é número no R ("41%", por exemplo)
  const pareceNumero = (c) => /^[-+−]?[\d.,]+\s*%?$|^[—–-]?$/.test(String(c).trim());
  // tipo de uma coluna do catálogo; sem `tipos`, pelo alinhamento
  const tipoDaColuna = (it, j) => (it.tipos ? it.tipos[j] : it.alinh[j] === "r" ? "numero" : "texto");
  function alinhSugerido(it) {
    return [...it.alinh].map((a, j) => (a === "l" && it.linhas.length &&
      it.linhas.every((l) => pareceNumero(l[j])) && it.linhas.some((l) => /\d/.test(l[j])) ? "r" : a)).join("");
  }
  // thead e tbody montados do catálogo: as n primeiras linhas (todas, sem n),
  // até `max` delas; o resto vira uma linha "… mais X linhas"
  function tabelaDoCatalogo(it, n, max = 30) {
    const total = n ? Math.min(n, it.n_linhas) : it.n_linhas;
    const mostradas = it.linhas.slice(0, Math.min(total, max));
    const al = (j) => ` style="text-align: ${ALINH_CSS[it.alinh[j]] || "left"};"`;
    const tab = document.createElement("table");
    tab.innerHTML = "<thead><tr>" + it.colunas.map((c, j) => `<th${al(j)}>${Fonte.celulaHtml(c)}</th>`).join("") + "</tr></thead><tbody>" +
      mostradas.map((l) => "<tr>" + l.map((c, j) => `<td${al(j)}>${Fonte.celulaHtml(c)}</td>`).join("") + "</tr>").join("") +
      (total > mostradas.length ? `<tr class="ed-tab-mais"><td colspan="${it.colunas.length}">${Fonte.escaparHtml(t("rcat.more", { n: total - mostradas.length }))}</td></tr>` : "") +
      "</tbody>";
    return [...tab.childNodes];
  }
  function chunkDaTabelaR(it, n, nota) {
    let cod = "```{r}\n" + chamadaTab(it) + " |>\n" + (n ? `  head(${n}) |>\n` : "") +
      `  ${funcaoTabelaR()}(align = "${alinhSugerido(it)}", escape = FALSE)\n` + "```";
    if (nota) cod += "\n\n[" + it.titulo.replace(/([[\]])/g, "\\$1") + "]{.fonte}";
    return cod;
  }
  // a nota (.fonte) que vem com uma tabela do R acrescentada aqui
  function pintarNota(r) {
    const st = r.estado;
    let html = r.notaSalva || null;
    if (st.corpo !== null) {
      const resto = ehChunk(st.corpo) ? depoisDoChunk(st.corpo).trim() : "";
      html = resto ? Fonte.blocosHtml(Fonte.linhasDe(resto), r.imagensConhecidas) : null;
    }
    if (!html) { if (r.notaEl) { r.notaEl.remove(); r.notaEl = null; } return; }
    if (!r.notaEl) { r.notaEl = document.createElement("div"); r.notaEl.className = "ed-nota-previa"; }
    if (r.el.nextSibling !== r.notaEl) r.el.after(r.notaEl);
    r.notaEl.innerHTML = html;
    r.notaEl.classList.toggle("ed-apagado", !!st.apagado);
  }

  // Escolher uma das tabelas do catálogo. → { it, n, nota } ou null
  function escolherTabelaR(notaPadrao) {
    return new Promise((resolver) => { lerCatalogoR(true).then((cat) => {
      if (!cat) { resolver(null); return; }
      const esc = Fonte.escaparHtml;
      const modal = criar("div", "ed-ui ed-modal", document.body, `
        <div class="ed-modal-caixa ed-tabr">
          <div class="ed-modal-topo">
            <b>${esc(t("rcat.title"))}</b>
            <span class="ed-modal-arquivo">${esc(t("rcat.info", { n: cat.tabelas.length, de: cat.rds || cat.origem ? t("rcat.info.from", { origem: cat.rds || cat.origem }) : "", dados: funcaoDadosR(), tabela: funcaoTabelaR() }))}</span>
          </div>
          <div class="ed-tabr-corpo">
            <div class="ed-tabr-esquerda">
              <input class="ed-tabr-busca" placeholder="${esc(t("rcat.search"))}" spellcheck="false">
              <div class="ed-tabr-lista"></div>
            </div>
            <div class="ed-tabr-direita">
              <div class="ed-tabr-titulo"></div>
              <code class="ed-tabr-chamada"></code>
              <div class="ed-tabr-previa"><table></table></div>
            </div>
          </div>
          <div class="ed-modal-pe">
            <label><input type="checkbox" class="ed-tabr-limitar"> ${esc(t("rcat.limit.before"))} <input type="number" class="ed-tabr-n" min="1" value="10" style="width: 5em"> ${esc(t("rcat.limit.after"))}</label>
            <label><input type="checkbox" class="ed-tabr-nota"> ${esc(t("rcat.note"))}</label>
            <span class="ed-flex"></span>
            <span class="ed-dica">${esc(t("rcat.keys"))}</span>
            <button class="ed-cancelar">${esc(t("ui.cancel"))}</button>
            <button class="ed-ok">${esc(t("rcat.use"))}</button>
          </div>
        </div>`);
      E.modal = modal;
      const busca = $(".ed-tabr-busca", modal), lista = $(".ed-tabr-lista", modal);
      const limitar = $(".ed-tabr-limitar", modal), campoN = $(".ed-tabr-n", modal), nota = $(".ed-tabr-nota", modal);
      nota.checked = !!notaPadrao;
      const sem = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      let vistos = cat.tabelas, k = 0;
      const nAtual = () => (limitar.checked ? Math.max(1, parseInt(campoN.value, 10) || 1) : null);
      function mostrar() {
        const it = vistos[k];
        modal.querySelectorAll(".ed-tabr-item").forEach((b, j) => b.classList.toggle("ed-escolhido", j === k));
        const b = modal.querySelector(`.ed-tabr-item[data-k="${k}"]`);
        if (b) b.scrollIntoView({ block: "nearest" });
        $(".ed-ok", modal).disabled = !it;
        if (!it) { $(".ed-tabr-titulo", modal).textContent = t("rcat.no-match"); $(".ed-tabr-previa table", modal).replaceChildren(); return; }
        $(".ed-tabr-titulo", modal).textContent = `${it.secao} · ${it.titulo} (${it.n_linhas} × ${it.colunas.length})`;
        $(".ed-tabr-chamada", modal).textContent = chamadaTab(it) + (nAtual() && nAtual() < it.n_linhas ? ` |> head(${nAtual()})` : "");
        $(".ed-tabr-previa table", modal).replaceChildren(...tabelaDoCatalogo(Object.assign({}, it, { alinh: alinhSugerido(it) }), nAtual(), 12));
      }
      function escolher(i, mudouTabela = true) {
        k = Math.max(0, Math.min(vistos.length - 1, i));
        if (mudouTabela && vistos[k]) limitar.checked = vistos[k].n_linhas > 15;
        mostrar();
      }
      function filtrar() {
        const q = sem(busca.value).split(/\s+/).filter(Boolean);
        vistos = cat.tabelas.filter((it) => { const tx = sem(it.secao + " " + it.titulo); return q.every((p) => tx.includes(p)); });
        lista.innerHTML = vistos.map((it, j) => `<button class="ed-tabr-item" data-k="${j}" tabindex="-1">
          <span class="ed-tabr-secao">${esc(it.secao)}</span><span class="ed-tabr-nome">${esc(it.titulo)}</span><span class="ed-tabr-dim">${it.n_linhas} × ${it.colunas.length}</span></button>`).join("");
        escolher(0);
      }
      const fechar = (res) => { modal.remove(); E.modal = null; document.removeEventListener("keydown", teclas, true); resolver(res); };
      const usar = () => { const it = vistos[k]; if (!it) return; const n = nAtual(); fechar({ it, n: n && n < it.n_linhas ? n : null, nota: nota.checked }); };
      const teclas = (e) => {
        if (e.key === "Escape") { e.preventDefault(); fechar(null); }
        else if (e.key === "Enter") { e.preventDefault(); usar(); }
        else if (e.key === "ArrowDown") { e.preventDefault(); escolher(k + 1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); escolher(k - 1); }
        else { e.stopImmediatePropagation(); return; } // digitar na busca e no número
        e.stopImmediatePropagation();
      };
      document.addEventListener("keydown", teclas, true);
      busca.addEventListener("input", filtrar);
      lista.addEventListener("click", (e) => { const b = e.target.closest(".ed-tabr-item"); if (b) escolher(+b.dataset.k); });
      lista.addEventListener("dblclick", (e) => { const b = e.target.closest(".ed-tabr-item"); if (b) { escolher(+b.dataset.k); usar(); } });
      limitar.addEventListener("change", mostrar);
      campoN.addEventListener("input", () => { limitar.checked = true; mostrar(); });
      $(".ed-cancelar", modal).onclick = () => fechar(null);
      $(".ed-ok", modal).onclick = usar;
      filtrar();
      busca.focus();
    }); });
  }

