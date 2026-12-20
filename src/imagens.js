  // [src/imagens.js] Acrescentar e trocar imagens (e HTML).
  // =========================================================================
  // Acrescentar imagem
  // =========================================================================
  async function escolherImagem() {
    if (window.showOpenFilePicker) {
      try {
        const [alca] = await window.showOpenFilePicker({
          id: "slide-editor-image",
          types: [{ description: t("img.picker"), accept: { "image/*": [".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp"], "text/html": [".html", ".htm"] } }],
        });
        return { arquivo: await alca.getFile(), alca };
      } catch (e) {
        if (e.name === "AbortError") return null;
      }
    }
    return await new Promise((ok) => {
      const inp = criar("input", null, document.body);
      inp.type = "file";
      inp.accept = "image/*,.html,.htm";
      inp.style.display = "none";
      inp.onchange = () => { ok(inp.files[0] ? { arquivo: inp.files[0], alca: null } : null); inp.remove(); };
      inp.click();
    });
  }

  // Um arquivo igual (mesmo nome e mesmos bytes) dentro da pasta do projeto.
  // Serve quando o navegador não diz de onde o arquivo veio (arrastado de
  // outro programa). Prefere o original a uma cópia antiga na pasta das
  // cópias (pasta-imagens no YAML; padrão imagens/); se o navegador disse que
  // o arquivo está fora do projeto (aceitarCopias falso), uma cópia lá não
  // serve: é justamente o que se quer evitar.
  // As pastas (a partir da pasta do projeto) onde ficam as cópias
  function partesDasCopias() {
    const partes = [...(E.qmdPartes || [])];
    for (const p of CONFIG.pastaImagens.split("/")) {
      if (p === "" || p === ".") continue;
      if (p === "..") {
        if (!partes.length) throw new Error(t("img.copies-outside", { pasta: CONFIG.pastaImagens }));
        partes.pop();
      } else partes.push(p);
    }
    return partes;
  }
  async function procurarIgual(arquivo, aceitarCopias) {
    mensagem(t("img.searching", { nome: arquivo.name }), "info", true);
    let achados;
    try { achados = await procurarArquivo(E.raiz, arquivo.name, 6); } catch { achados = []; }
    mensagem("", "info");
    if (!achados.length) return null;
    const bytes = new Uint8Array(await arquivo.arrayBuffer());
    let copias = null;
    try { copias = partesDasCopias().join("/"); } catch { /* fora do projeto: nenhuma é cópia */ }
    const iguais = [];
    for (const a of achados) {
      const f = await a.alca.getFile();
      if (f.size !== arquivo.size) continue;
      const x = new Uint8Array(await f.arrayBuffer());
      if (x.every((v, i) => v === bytes[i])) iguais.push([...a.partes, arquivo.name]);
    }
    const ehCopia = (p) => (p.slice(0, -1).join("/") === copias ? 1 : 0);
    if (!aceitarCopias) iguais.splice(0, iguais.length, ...iguais.filter((p) => !ehCopia(p)));
    iguais.sort((p, q) => ehCopia(p) - ehCopia(q) || p.length - q.length);
    return iguais[0] || null;
  }

  async function caminhoParaImagem(arquivo, alca) {
    let errada = null; // nome de uma pasta escolhida que não continha o .qmd
    while (TEM_PASTAS) {
      if (!(await alcaDoQmd(true))) return null;
      // 1) a imagem está dentro do projeto: usa o caminho dela (fica ligada
      //    ao original, ex.: ../figuras/grafico.svg)
      if (alca) {
        try {
          const partes = await E.raiz.resolve(alca);
          if (partes) return relativoAoQmd(partes);
        } catch { /* fora do projeto */ }
      }
      // 2) o navegador não disse de onde veio: procura o mesmo arquivo no projeto
      const igual = await procurarIgual(arquivo, !alca);
      if (igual) return relativoAoQmd(igual);
      // 3) fora do projeto: copiar só com o consentimento de quem edita
      const raso = !(E.qmdPartes || []).length; // a pasta escolhida é a do .qmd
      const pastaQmd = E.qmdPartes && E.qmdPartes.length ? E.qmdPartes[E.qmdPartes.length - 1] : E.raiz.name;
      const escolha = await perguntar(t("img.outside.title"),
        (errada ? t("img.outside.wrong", { pasta: errada, arquivo: D.arquivo }) : "") +
        t("img.outside.text", { nome: arquivo.name, raiz: E.raiz.name, pastaQmd, copias: CONFIG.pastaImagens }), [
          { valor: "pasta", rotulo: t("img.outside.choose"), principal: raso },
          { valor: "copiar", rotulo: t("img.outside.copy", { pasta: CONFIG.pastaImagens }), principal: !raso },
          { valor: null, rotulo: t("ui.cancel") },
        ]);
      if (escolha === "copiar") return await copiarParaImagens(arquivo);
      if (escolha !== "pasta") return null;
      const r = await escolherPastaDoProjeto();
      if (r === "cancelou") return null;
      errada = r === "ok" ? null : r;
    }
    // sem acesso a pastas (Firefox): pergunta
    const c = window.prompt(t("img.prompt-path"), CONFIG.pastaImagens + "/" + arquivo.name);
    return c || null;
  }

  async function copiarParaImagens(arquivo) {
    // a pasta das cópias (pasta-imagens no YAML), criada se faltar
    let pasta = E.raiz;
    for (const p of partesDasCopias()) pasta = await pasta.getDirectoryHandle(p, { create: true });
    const destinoRel = CONFIG.pastaImagens + "/";
    let nome = arquivo.name.replace(/[^\w.\-À-ÿ]+/g, "_");
    const [base, ext] = /^(.*?)(\.[^.]*)?$/.exec(nome).slice(1);
    const bytes = new Uint8Array(await arquivo.arrayBuffer());
    const iguais = (x) => x.length === bytes.length && x.every((v, i) => v === bytes[i]);
    for (let n = 2; ; n++) {
      let existente;
      try { existente = await (await pasta.getFileHandle(nome)).getFile(); } catch { break; }
      if (existente.size === arquivo.size && iguais(new Uint8Array(await existente.arrayBuffer()))) {
        return destinoRel + nome; // já está lá
      }
      nome = `${base}-${n}${ext || ""}`;
    }
    const destino = await pasta.getFileHandle(nome, { create: true });
    const w = await destino.createWritable();
    await w.write(arquivo);
    await w.close();
    mensagem(t("img.copied", { caminho: destinoRel + nome }), "info");
    return destinoRel + nome;
  }

  async function inserirImagem(arquivo, alca, ponto) {
    const sec = slideAtual();
    const rs = regDoSlide(sec);
    if (!rs) { avisarSlideSemLigacao(sec); return; }
    let caminho;
    try { caminho = await caminhoParaImagem(arquivo, alca); } catch (e) { mensagem(t("img.error", { erro: e.message }), "erro"); return; }
    if (!caminho) return;
    let url, img, nat;
    if (ehHtml(arquivo.name)) {
      const aj = await htmlAjustado(arquivo);
      url = aj.url;
      nat = aj.tam;
      img = document.createElement("span");
      img.className = "html-img";
      img.dataset.largura = nat[0];
      img.dataset.altura = nat[1];
      img.innerHTML = '<span class="html-img-caixa"><iframe scrolling="no"></iframe></span>';
    } else {
      url = criarUrl(arquivo);
      img = new Image();
      img.src = url;
      try { await img.decode(); } catch { /* SVG sem tamanho: usa o padrão */ }
      nat = [img.naturalWidth, img.naturalHeight];
    }
    const W = Reveal.getConfig().width, H = Reveal.getConfig().height;
    let w = Math.min(nat[0] || 600, W * 0.5);
    const h = nat[0] ? w * nat[1] / nat[0] : w * 0.75;
    let x = W / 2 - w / 2, y = H / 2 - h / 2;
    if (ponto) { x = ponto.x - w / 2; y = ponto.y - h / 2; }
    img.dataset.ed = "";
    sec.appendChild(img);
    const r = novoRegistro({
      tipo: "img", el: img, sec, html: img.tagName !== "IMG",
      estado: { attrs: [".absolute", `left=${redondo(x)}px`, `top=${redondo(y)}px`, `width=${redondo(w)}px`], corpo: null, apagado: false },
      orig: { attrs: [], corpo: null, apagado: true },
      ancora: { slide: rs },
      srcFonte: Fonte.srcEscrito(caminho), alt: "", urlOriginal: url,
    });
    img.dataset.ed = r.id;
    pintar(r);
    confirmar([[r, Object.assign(clonar(r.estado), { apagado: true })]]);
    selecionar(r);
  }

  // =========================================================================
  // Trocar imagem
  // =========================================================================
  // Pergunta com botões; devolve o `valor` escolhido (ou null com Esc).
  // `extraHtml`: conteúdo já escapado, posto depois do texto (ex.: uma lista)
  function perguntar(titulo, texto, opcoes, extraHtml = "") {
    return new Promise((ok) => {
      const esc = Fonte.escaparHtml;
      const m = criar("div", "ed-ui ed-modal", document.body, `
        <div class="ed-dialogo">
          <b>${esc(titulo)}</b>
          <p>${esc(texto)}</p>${extraHtml}
          <div class="ed-dialogo-botoes">${opcoes.map((o, i) =>
            `<button data-i="${i}" class="${o.principal ? "ed-ok" : ""}">${esc(o.rotulo)}</button>`).join("")}</div>
        </div>`);
      E.modal = m;
      const fim = (v) => { m.remove(); E.modal = null; document.removeEventListener("keydown", teclas, true); ok(v); };
      const teclas = (e) => {
        if (e.key === "Escape") { e.preventDefault(); fim(null); }
        else if (e.key === "Enter") { e.preventDefault(); const p = opcoes.find((o) => o.principal) || opcoes[0]; fim(p.valor); }
        e.stopImmediatePropagation();
      };
      document.addEventListener("keydown", teclas, true);
      m.querySelectorAll("button[data-i]").forEach((b) => { b.onclick = () => fim(opcoes[+b.dataset.i].valor); });
      const principal = m.querySelector("button.ed-ok");
      if (principal) principal.focus();
    });
  }

  async function trocarImagem(r, arquivo, alca) {
    if (!r || r.tipo !== "img" || E.modal) return;
    fecharPopup(true);
    const novoHtml = ehHtml(arquivo.name);
    if (!!r.html !== novoHtml) {
      mensagem(r.html ? t("img.is-html") : t("img.not-html"), "aviso");
      return;
    }
    let caminho;
    try { caminho = await caminhoParaImagem(arquivo, alca); } catch (e) { mensagem(t("img.replace-error", { erro: e.message }), "erro"); return; }
    if (!caminho) return;
    let url, nat;
    if (novoHtml) {
      ({ url, tam: nat } = await htmlAjustado(arquivo));
    } else {
      url = criarUrl(arquivo);
      const teste = new Image();
      teste.src = url;
      try { await teste.decode(); } catch { /* SVG sem tamanho */ }
      nat = [teste.naturalWidth, teste.naturalHeight];
    }

    const antes = antesDe([r]);
    let undefined = r.estado.attrs;
    // o recorte era em % da imagem antiga
    let recortarDepois = false;
    const recorte = Fonte.valor(undefined, "recorte");
    if (recorte !== null) {
      const escolha = await perguntar(t("img.cropped.title"), t("img.cropped.text", { recorte }), [
          { valor: "recortar", rotulo: t("img.cropped.again"), principal: true },
          { valor: "tirar", rotulo: t("img.cropped.remove") },
          { valor: "manter", rotulo: t("img.cropped.keep") },
        ]);
      if (escolha === null) { revogarUrl(url); return; }
      if (escolha !== "manter") undefined = Fonte.definir(undefined, "recorte", null);
      recortarDepois = escolha === "recortar";
    }
    // altura fixa: acompanha a proporção da imagem nova
    let aviso = "", alerta = false;
    const alt = Fonte.valor(undefined, "height"), larg = Fonte.valor(undefined, "width");
    if (alt !== null && nat[0] && nat[1]) {
      const n = numerosDoRecorte(Fonte.valor(undefined, "recorte")) || [0, 0, 100, 100];
      const razao = (nat[0] * n[2]) / (nat[1] * n[3]);
      const w = larg !== null && /^\d+(\.\d+)?(px)?$/.test(larg) ? parseFloat(larg) : null;
      if (w !== null) {
        const h = Math.round(w / razao);
        if (Math.abs(h - parseFloat(alt)) > 1) {
          undefined = Fonte.definir(undefined, "height", /px$/.test(alt) ? h + "px" : String(h));
          aviso = t("img.height-adjusted");
        }
      } else {
        aviso = t("img.fixed-height", { alt });
        alerta = true;
      }
    }
    r.estado.attrs = undefined;
    r.estado.src = Fonte.srcEscrito(caminho);
    r.estado.url = url;
    if (novoHtml) r.estado.tam = nat;
    pintar(r);
    confirmar(antes);
    selecionar(r);
    setTimeout(desenharSelecao, 100);
    mensagem(t("img.replaced", { caminho }) + aviso, alerta ? "aviso" : "info");
    if (recortarDepois) abrirRecorte(r);
  }

