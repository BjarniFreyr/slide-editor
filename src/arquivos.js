  // [src/arquivos.js] Pasta do projeto e arquivos (File System Access, Edge e Chrome).
  // =========================================================================
  // Pasta do projeto e arquivos (Edge e Chrome)
  // =========================================================================
  async function permissao(alca, pedir) {
    try {
      if ((await alca.queryPermission({ mode: "readwrite" })) === "granted") return true;
      return pedir && (await alca.requestPermission({ mode: "readwrite" })) === "granted";
    } catch { return false; }
  }

  const NFC = (s) => (s.normalize ? s.normalize("NFC") : s);

  async function procurarArquivo(raiz, nome, nivelMax) {
    const achados = [];
    const alvo = NFC(nome);
    const pular = /^\.|^(node_modules|renv|venv|env|_freeze|_ajustados)$/i;
    async function varrer(pasta, partes, nivel) {
      try {
        for await (const [n, alca] of pasta.entries()) {
          if (alca.kind === "file" && NFC(n) === alvo) achados.push({ alca, partes });
          else if (alca.kind === "directory" && nivel < nivelMax && !pular.test(n) && !/_files$/.test(n)) {
            await varrer(alca, [...partes, n], nivel + 1);
          }
        }
      } catch { /* pasta que o navegador não deixa ler: segue sem ela */ }
    }
    await varrer(raiz, [], 0);
    return achados;
  }

  // Onde está o .qmd dentro de "raiz": { alca, partes } ou null.
  // Primeiro pela alça já conhecida (resolve não depende do nome), depois pelo nome.
  async function localizarQmd(raiz) {
    if (E.qmd) {
      try {
        const partes = await raiz.resolve(E.qmd);
        if (partes) return { alca: E.qmd, partes: partes.slice(0, -1) };
      } catch { /* outra pasta */ }
    }
    mensagem(t("files.searching", { arquivo: D.arquivo, pasta: raiz.name }), "info", true);
    const achados = await procurarArquivo(raiz, D.arquivo, 5);
    mensagem("", "info");
    if (!achados.length) return null;
    if (achados.length > 1) {
      for (const a of achados) {
        const tx = await (await a.alca.getFile()).text();
        if (tx === fonte || tx === fonteInicial) return a;
      }
    }
    return achados[0];
  }

  // Abre o seletor de pastas e só aceita (e lembra) uma pasta que contenha o
  // .qmd. Devolve "ok", "cancelou" ou o nome da pasta errada.
  async function escolherPastaDoProjeto() {
    let raiz;
    try {
      raiz = await window.showDirectoryPicker({ id: "slide-editor", mode: "readwrite" });
    } catch (e) {
      if (e.name !== "AbortError") mensagem(t("files.folder-error", { erro: e.message }), "erro");
      return "cancelou";
    }
    const achado = await localizarQmd(raiz);
    if (!achado) {
      mensagem(t("files.wrong-folder", { pasta: raiz.name, arquivo: D.arquivo }), "erro");
      return raiz.name;
    }
    await bancoGravar("raiz", raiz);
    E.raiz = raiz;
    E.qmd = achado.alca;
    E.qmdPartes = achado.partes;
    return "ok";
  }

  async function pastaDoProjeto(pedir) {
    if (!TEM_PASTAS) return null;
    let raiz = E.raiz || (await bancoLer("raiz"));
    if (raiz && !(await permissao(raiz, pedir))) raiz = null;
    if (!raiz && pedir) {
      const ok = window.confirm(t("files.ask-folder"));
      if (!ok || (await escolherPastaDoProjeto()) !== "ok") return null;
      raiz = E.raiz;
    }
    E.raiz = raiz;
    return raiz;
  }

  async function trocarPastaDoProjeto() {
    if (!TEM_PASTAS) { mensagem(t("files.no-fs"), "aviso"); return; }
    if ((await escolherPastaDoProjeto()) === "ok") {
      mensagem(t("files.project", { pasta: E.raiz.name, caminho: [...E.qmdPartes, D.arquivo].join("/") }), "ok");
    }
  }

  async function alcaDoQmd(pedir = true) {
    if (E.qmd && E.qmdPartes && (await permissao(E.qmd, pedir))) return E.qmd;
    const raiz = await pastaDoProjeto(pedir);
    if (!raiz) return null;
    if (E.qmd && E.qmdPartes) return E.qmd; // acabou de ser escolhida
    const achado = await localizarQmd(raiz);
    if (!achado) {
      // a pasta lembrada não serve (por exemplo, escolhida por engano antes)
      if (pedir && window.confirm(t("files.remembered-wrong", { pasta: raiz.name, arquivo: D.arquivo })) &&
          (await escolherPastaDoProjeto()) === "ok") return E.qmd;
      mensagem(t("files.not-found", { pasta: raiz.name, arquivo: D.arquivo }), "erro");
      return null;
    }
    E.qmd = achado.alca;
    E.qmdPartes = achado.partes;
    return E.qmd;
  }

  // caminho relativo à pasta do .qmd → arquivo dentro da pasta do projeto
  async function arquivoDoProjeto(caminho) {
    if (!(await alcaDoQmd(true))) throw new Error(t("files.no-access"));
    const partes = [...E.qmdPartes];
    for (const p of decodeURI(caminho).split("/")) {
      if (p === "" || p === ".") continue;
      if (p === "..") {
        if (!partes.length) throw new Error(t("files.outside", { caminho, pasta: E.raiz.name }));
        partes.pop();
      } else partes.push(p);
    }
    const nome = partes.pop();
    let pasta = E.raiz;
    for (const p of partes) pasta = await pasta.getDirectoryHandle(p);
    return await (await pasta.getFileHandle(nome)).getFile();
  }

  // pastas (a partir da raiz) → caminho visto da pasta do .qmd
  function relativoAoQmd(partesArquivo) {
    const q = E.qmdPartes || [];
    let i = 0;
    while (i < partesArquivo.length - 1 && i < q.length && partesArquivo[i] === q[i]) i++;
    return "../".repeat(q.length - i) + partesArquivo.slice(i).join("/");
  }

