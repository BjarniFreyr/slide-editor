  // [src/editor.js] Início de editor(D): configuração, estado E, utilidades, URLs blob: e banco do navegador.
  if (/print-pdf|receiver/.test(location.search)) return;
  if (window.self !== window.top && /speaker|receiver/.test(document.referrer + location.hash)) return;

  // idioma da interface: o slide-editor.lua já resolve "auto" pelo lang: do
  // documento; aqui só se aplica (padrão: inglês)
  I18N.definirIdioma(D.config && D.config.lang, document.documentElement.lang);
  // textos que o CSS mostra (content:) vêm de variáveis, no idioma ativo
  document.documentElement.style.setProperty("--ed-txt-slide-novo", JSON.stringify(t("type.slide-new")));
  document.documentElement.style.setProperty("--ed-txt-copia", JSON.stringify(t("org.copy-suffix")));
  const decodificar = (b64) => new TextDecoder("utf-8").decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
  const fonteInicial = decodificar(D.fonte);
  // modelos de slide (do arquivo da opção templates:), para o "+ Slide"
  let MODELOS = null;
  try {
    if (D.modelos) MODELOS = Object.assign({}, D.modelos, { lista: Fonte.modelos(decodificar(D.modelos.texto)) });
  } catch (e) { console.warn("slide-editor: could not read the templates", e); }
  // opções do YAML (slide-editor: ...), lidas pelo slide-editor.lua
  //   lang             "en" | "pt" (já resolvido)
  //   catalogoTabelas  caminho do JSON das tabelas do R (null: sem "From R…")
  //   pastaImagens     subpasta (a partir do .qmd) das cópias de imagens de fora
  //   funcoesTabelaR   funções do R que fazem tabela nos chunks
  const PASTA_PADRAO = I18N.idiomaAtual() === "pt" ? "imagens" : "images";
  const CONFIG = Object.assign({ catalogoTabelas: null, pastaImagens: PASTA_PADRAO, funcoesTabelaR: Fonte.FUNCOES_TABELA_R.slice() }, D.config || {});
  CONFIG.pastaImagens = String(CONFIG.pastaImagens || PASTA_PADRAO).replace(/\\/g, "/").replace(/^\.\/|\/+$/g, "") || PASTA_PADRAO;
  if (!Array.isArray(CONFIG.funcoesTabelaR) || !CONFIG.funcoesTabelaR.length) CONFIG.funcoesTabelaR = Fonte.FUNCOES_TABELA_R.slice();
  const { ehChunk, depoisDoChunk, literalR, lerHead } = Fonte;
  // os parsers de chunk do R com as funções do YAML e, para o head(n), a
  // função de dados do catálogo (padrão: tab)
  const funcaoDadosR = () => (E.catalogoR && E.catalogoR.funcao) || Fonte.FUNCAO_DADOS_R;
  const funcaoTabelaR = () => (E.catalogoR && E.catalogoR.funcao_tabela) || CONFIG.funcoesTabelaR[0];
  const lerChunkTabela = (cod) => Fonte.lerChunkTabela(cod, CONFIG.funcoesTabelaR);
  const montarChunkTabela = (cod, nomes, alinh) => Fonte.montarChunkTabela(cod, nomes, alinh, CONFIG.funcoesTabelaR);
  const argsDeTab = (cod) => Fonte.argsDeTab(cod, funcaoDadosR());
  const montarHead = (cod, n) => Fonte.montarHead(cod, n, funcaoDadosR());
  const lerEncadeamento = (cod) => Fonte.lerEncadeamento(cod, funcaoDadosR(), CONFIG.funcoesTabelaR);
  const lerCasas = (cod) => Fonte.lerCasas(cod, CONFIG.funcoesTabelaR);
  const BRANCO = { rotulo: t("gal.blank"), descricao: t("gal.blank.desc"), detalhe: "", linhas: ["## " + t("gal.blank.title"), ""] };
  let fonte = fonteInicial;
  let linhas = Fonte.linhasDe(fonte);

  const SUPORTA_RECORTE_CSS = typeof CSS !== "undefined" && CSS.supports && CSS.supports("object-view-box", "inset(0% 0% 0% 0%)");
  const TEM_PASTAS = "showDirectoryPicker" in window;
  const BORDA_IMA = 8; // px do slide

  const E = {
    ativo: false,
    sel: null,       // o elemento selecionado (com vários, o primeiro: a âncora)
    selecao: [],     // todos os selecionados, do mesmo slide, na ordem em que entraram
    inspetor: false, // painel lateral aberto?
    regs: new Map(),
    pilha: [],
    refeitos: [],
    proximoNovo: 0,
    raiz: null,
    qmd: null,
    qmdPartes: null,
    popup: null,
    desenho: null,   // forma escolhida no + Forma, à espera do arrasto no slide
    copiados: null,  // Ctrl+C: { lista, vezes } (ver copiar.js)
    arrasto: null,   // { cancelar } enquanto se desenha, gira ou puxa uma ponta
  };

  // ---- utilidades -----------------------------------------------------------
  const $ = (s, el = document) => el.querySelector(s);
  function criar(tag, classe, pai, html) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (html !== undefined) el.innerHTML = html;
    if (pai) pai.appendChild(el);
    return el;
  }
  // número com a vírgula decimal em português ("12,5"); os campos aceitam os dois
  const decimal = (x) => (I18N.idiomaAtual() === "pt" ? String(x).replace(".", ",") : String(x));
  const clonar = (o) => JSON.parse(JSON.stringify(o));
  const redondo = (v) => Math.round(v);
  const emCampo = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  const slideAtual = () => (window.Reveal ? Reveal.getCurrentSlide() : null);
  const escala = () => (window.Reveal ? Reveal.getScale() : 1);

  // ---- Object URLs (blob:) das prévias ---------------------------------------
  // Toda prévia blob: (imagem escolhida, HTML ajustado, recorte, original lido
  // do disco) é criada por criarUrl(). coletarUrls() revoga as que mais nada
  // usa: nenhum registro (estado.url, urlOriginal), nenhum passo de desfazer
  // ou refazer e nenhum <img>/<iframe> da página. Assim, substituir ou apagar
  // uma prévia libera a memória dela sem estragar o Ctrl+Z.
  const URLS = new Set();
  function criarUrl(blob) {
    const u = URL.createObjectURL(blob);
    URLS.add(u);
    return u;
  }
  function revogarUrl(u) {
    if (!u || !URLS.delete(u)) return;
    URL.revokeObjectURL(u);
    esquecerRecorte(u);
  }
  function urlsEmUso() {
    const vivas = new Set();
    const ver = (st) => { if (st && st.url) vivas.add(st.url); };
    for (const r of E.regs.values()) {
      ver(r.estado); ver(r.orig);
      if (r.urlOriginal) vivas.add(r.urlOriginal);
    }
    for (const pilha of [E.pilha, E.refeitos]) {
      for (const passo of pilha) for (const [r, st] of passo) { ver(st); if (r.urlOriginal) vivas.add(r.urlOriginal); }
    }
    for (const c of (E.copiados && E.copiados.lista) || []) {
      ver(c.estado);
      if (c.urlOriginal) vivas.add(c.urlOriginal);
      [c.el, ...c.el.querySelectorAll("[src]")].forEach((x) => { if (x.hasAttribute("src")) vivas.add(x.getAttribute("src")); });
    }
    document.querySelectorAll("img[src^='blob:'], iframe[src^='blob:']").forEach((x) => vivas.add(x.getAttribute("src")));
    return vivas;
  }
  let coletaMarcada = null;
  function coletarUrls() {
    if (coletaMarcada) return;
    // depois do que estiver sendo pintado agora
    coletaMarcada = setTimeout(() => {
      coletaMarcada = null;
      if (!URLS.size) return;
      const vivas = urlsEmUso();
      for (const u of [...URLS]) if (!vivas.has(u)) revogarUrl(u);
    }, 0);
  }
  // baixa um texto como arquivo; a URL é revogada depois que o download começa
  // (no Firefox, revogar na hora cancela o download)
  function baixarTexto(texto, nome) {
    const u = URL.createObjectURL(new Blob([texto], { type: "text/plain;charset=utf-8" }));
    const a = criar("a", null, document.body);
    a.href = u;
    a.download = nome;
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 30000);
  }

  // ---- banco do navegador (guarda a pasta escolhida) -----------------------
  // (o nome antigo, "editor-de-slides", ainda é lido: a pasta escolhida na
  // v0.x continua lembrada)
  function abrirBanco(nome = "slide-editor") {
    return new Promise((ok, erro) => {
      const r = indexedDB.open(nome, 1);
      r.onupgradeneeded = () => r.result.createObjectStore("coisas");
      r.onsuccess = () => ok(r.result);
      r.onerror = () => erro(r.error);
    });
  }
  async function bancoLer(chave) {
    const v = await bancoLerDe("slide-editor", chave);
    return v !== null && v !== undefined ? v : bancoLerDe("editor-de-slides", chave);
  }
  async function bancoLerDe(nome, chave) {
    try {
      const bd = await abrirBanco(nome);
      return await new Promise((ok, erro) => {
        const r = bd.transaction("coisas").objectStore("coisas").get(chave);
        r.onsuccess = () => ok(r.result);
        r.onerror = () => erro(r.error);
      });
    } catch { return null; }
  }
  async function bancoGravar(chave, valor) {
    try {
      const bd = await abrirBanco();
      await new Promise((ok, erro) => {
        const tx = bd.transaction("coisas", "readwrite");
        tx.objectStore("coisas").put(valor, chave);
        tx.oncomplete = () => ok();
        tx.onerror = () => erro(tx.error);
      });
    } catch { /* sem banco: pede a pasta de novo da próxima vez */ }
  }

