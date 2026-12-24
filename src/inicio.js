  // [src/inicio.js] Arrastar arquivos para o slide e iniciar o editor. O build fecha editor(D) e o arquivo depois deste.
  // =========================================================================
  // Arrastar um arquivo de imagem para o slide
  // =========================================================================
  function aoArrastarArquivo(e) {
    if (!E.ativo) return;
    const temArquivo = [...(e.dataTransfer?.items || [])].some((i) => i.kind === "file");
    if (!temArquivo) return;
    e.preventDefault();
    if (e.type === "dragover") return;
    const itens = [...e.dataTransfer.items].filter((i) => i.kind === "file");
    const alcas = itens.map((i) => (i.getAsFileSystemHandle ? i.getAsFileSystemHandle() : null));
    const arquivos = itens.map((i) => i.getAsFile());
    const k = arquivos.findIndex((f) => f && (f.type.startsWith("image/") || /\.svg$/i.test(f.name) || ehHtml(f.name)));
    if (k < 0) return;
    const sec = slideAtual();
    const s = sec.getBoundingClientRect(), esc = escala();
    const ponto = { x: (e.clientX - s.left) / esc, y: (e.clientY - s.top) / esc };
    // em cima de uma imagem do slide: troca a imagem; fora: acrescenta uma nova
    const alvo = e.target && e.target.closest ? e.target.closest("img[data-ed], .html-img[data-ed]") : null;
    const rAlvo = alvo && sec.contains(alvo) ? regDe(alvo) : null;
    Promise.resolve(alcas[k]).catch(() => null).then((alca) => rAlvo
      ? trocarImagem(rAlvo, arquivos[k], alca)
      : inserirImagem(arquivos[k], alca, ponto));
  }

  // =========================================================================
  // Início
  // =========================================================================
  function iniciar() {
    iniciarRegistros();
    ORDEM.estado.ordem = unidades().map(idUnidade);
    ORDEM.orig = clonar(ORDEM.estado);
    montarInterface();
    aplicarTema(temaGuardado());
    document.addEventListener("pointerdown", aoApertar, true);
    document.addEventListener("pointermove", aoPassar, true);
    document.addEventListener("dblclick", aoDuploClique, true);
    document.addEventListener("click", (e) => {
      if (E.ativo && !e.target.closest(".ed-ui") && slideAtual()?.contains(e.target)) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    document.addEventListener("dragstart", (e) => { if (E.ativo && !e.target.closest(".ed-ui")) e.preventDefault(); }, true);
    document.addEventListener("dragover", aoArrastarArquivo, true);
    document.addEventListener("drop", aoArrastarArquivo, true);
    window.addEventListener("keydown", aoTeclar, true);
    window.addEventListener("resize", () => desenharSelecao());
    Reveal.on("slidechanged", () => { if (E.arrasto) E.arrasto.cancelar(); pararDesenho(); limparEstadosManuais(); selecionar(null); fecharPopup(true); sobre.style.display = "none"; });
    Reveal.on("resize", () => setTimeout(desenharSelecao, 0));
    window.addEventListener("beforeunload", (e) => { if (pendentes()) { e.preventDefault(); e.returnValue = ""; } });
    if (typeof Reveal.registerKeyboardShortcut === "function") Reveal.registerKeyboardShortcut("E", t("reveal.shortcut"));
    // ganchos para testes
    window.__slideEditor.api = { Fonte, E, montarMudancas, aplicar: (base) => Fonte.aplicar(base, montarMudancas(), []), ligar, desligar, acoes, fonte: () => fonte, caminhoParaImagem,
      planejarGravacao, salvar, pintar, desfazer, refazer, urls: () => [...URLS], criarUrl, coletarUrls,
      selecionar, definirSelecao, alinharSelecao, distribuirSelecao, igualarSelecao, mudarCabecalho,
      copiarSel, recortarSel, colarSel,
      inserirForma, comecarDesenho, copiarEstiloSel, colarEstiloSel, trocarTema, aplicarTema, geometria, mostrarInspetor };
    // voltou de um "Renderizar": continua no modo de edição
    let reabrir = null;
    try { reabrir = sessionStorage.getItem(CHAVE_REABRIR); sessionStorage.removeItem(CHAVE_REABRIR); } catch (e) { /* sem sessionStorage */ }
    if (reabrir === "1") { ligar(); mensagem(t("render.done"), "ok"); }
  }

  function quandoProntos() {
    if (window.Reveal && typeof Reveal.isReady === "function" && Reveal.isReady()) { iniciar(); return; }
    if (window.Reveal && typeof Reveal.on === "function") { Reveal.on("ready", iniciar); return; }
    setTimeout(quandoProntos, 100);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", quandoProntos);
  else quandoProntos();
