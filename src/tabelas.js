  // [src/tabelas.js] Tabelas: prévia na página (markdown e chunk do R).
  // =========================================================================
  // Tabelas
  // =========================================================================
  // Duas origens: a tabela escrita em markdown no .qmd (| a | b |), que se
  // edita célula a célula, e a que sai de um chunk do R (kable
  // ou as funções de funcoes-tabela-r no YAML): ali os números vêm dos
  // dados, e daqui se mudam os títulos das colunas (col.names = c(...)) e o
  // alinhamento (align = "lrr") no código do chunk.
  const ALINH_CSS = { l: "left", r: "right", c: "center" };
  function pintarTabela(r, corpo) {
    const el = r.el;
    if (r.tipo === "tabela" && !ehChunk(corpo)) {
      const tab = Fonte.lerTabela(Fonte.linhasDe(corpo));
      if (!tab) return;
      const d = document.createElement("div");
      d.innerHTML = Fonte.tabelaHtml(tab, r.imagensConhecidas);
      el.replaceChildren(...d.firstChild.childNodes);
      return;
    }
    // tabela do R: os números ficam; mudam títulos e alinhamento. A que foi
    // acrescentada aqui (ou mudou de head) ainda não existe na página: vem
    // do catálogo.
    const it = itemDoCodigo(corpo), n = lerHead(corpo);
    if (it && (r.tipo === "tabela" || n !== lerHead(corpoDaFonte(r)))) el.replaceChildren(...tabelaDoCatalogo(it, n));
    else if (r.tipo === "tabela-r" && r.filhosOriginais) {
      el.replaceChildren(...r.filhosOriginais.map((x) => x.cloneNode(true)));
      if (n) el.querySelectorAll("tbody tr").forEach((tr, i) => { if (i >= n) tr.remove(); });
    } else {
      el.innerHTML = '<tbody><tr class="ed-tab-mais"><td>' + Fonte.escaparHtml(t("table.r-pending")) + '</td></tr></tbody>';
      return;
    }
    const info = lerChunkTabela(corpo);
    if (info.nomes) el.querySelectorAll("thead th").forEach((th, j) => { if (j < info.nomes.length) th.innerHTML = Fonte.celulaHtml(info.nomes[j]); });
    if (info.alinh) {
      el.querySelectorAll("tr").forEach((tr) => [...tr.children].forEach((c, j) => {
        const a = ALINH_CSS[info.alinh[j]];
        if (a) c.style.textAlign = a;
      }));
    }
  }
  // texto de uma célula da página, com <br> escrito
  function textoDaCelula(c) {
    const x = c.cloneNode(true);
    x.querySelectorAll("br").forEach((b) => b.replaceWith("<br>"));
    return x.textContent.replace(/\s+/g, " ").trim();
  }
  const alinhDaCelula = (c) => {
    const a = c ? (c.style.textAlign || getComputedStyle(c).textAlign) : "";
    return a === "right" || a === "end" ? "r" : a === "center" ? "c" : "l";
  };

