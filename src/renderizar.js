  // [src/renderizar.js] Renderizar pelo preview do Positron.
  // =========================================================================
  // Renderizar
  // =========================================================================
  // O navegador não roda o Quarto, mas o preview do Positron (quarto preview)
  // tem um endereço que manda renderizar de novo: /quarto-render/. Funciona
  // quando os slides estão abertos por ele (http://localhost:porta/...);
  // quando termina, o próprio preview recarrega a página.
  const CHAVE_REABRIR = "slide-editor:reabrir";
  let renderizando = false;
  async function renderizar() {
    if (renderizando) return;
    fecharPopup(true);
    const local = /^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
    const semPreview = () => mensagem(t("render.no-preview"), "aviso");
    if (!local) { semPreview(); return; }
    if (pendentes()) {
      if (!TEM_PASTAS && !E.qmd) { mensagem(t("render.no-fs"), "aviso"); return; }
      if (!(await salvar())) return;
    }
    renderizando = true;
    const botao = $('button[data-acao="renderizar"]', barra);
    const pagina = location.origin + location.pathname;
    // versão do .html no servidor: ETag e Last-Modified (que mudam mesmo
    // quando o tamanho em bytes fica igual) e, se o servidor não manda esses
    // cabeçalhos, o content-length. null: não deu para perguntar.
    const versao = async () => {
      try {
        const r = await fetch(pagina, { method: "HEAD", cache: "no-store" });
        if (!r.ok) return null;
        const tam = Number(r.headers.get("content-length"));
        return {
          assinatura: [r.headers.get("etag") || "", r.headers.get("last-modified") || "", Number.isFinite(tam) ? tam : ""].join("|"),
          tam: Number.isFinite(tam) && tam > 0 ? tam : null,
        };
      } catch (e) { return null; }
    };
    const v0 = await versao();
    let resposta = "";
    try {
      const r = await fetch(location.origin + "/quarto-render/", { cache: "no-store" });
      resposta = r.ok ? (await r.text()).trim() : "";
    } catch (e) { resposta = ""; }
    if (resposta !== "rendered") { renderizando = false; semPreview(); return; }
    if (botao) { botao.disabled = true; botao.textContent = t("render.running"); }
    mensagem(t("render.running.msg"), "info", true);
    // O preview do Positron nem sempre avisa a página quando termina. Durante
    // a renderização o .html é regravado (às vezes passando por versões
    // pequenas, sem os recursos embutidos); quando a versão muda e depois
    // fica igual por 3 s numa versão completa, terminou.
    const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const completo = async (tam) => {
      if (tam !== null && tam > 2e6) return true;
      if (tam !== null && tam < 2000) return false;
      try { return !/_files\/libs\//.test(await (await fetch(pagina, { cache: "no-store" })).text()); } catch (e) { return false; }
    };
    const a0 = v0 ? v0.assinatura : null;
    let mudou = false, ultimo = a0, iguais = 0;
    const fim = Date.now() + 10 * 60 * 1000;
    while (Date.now() < fim) {
      await espera(1000);
      const v = await versao();
      if (!v) continue;
      if (a0 === null || v.assinatura !== a0) mudou = true;
      iguais = v.assinatura === ultimo ? iguais + 1 : 0;
      ultimo = v.assinatura;
      if (mudou && iguais >= 3 && (await completo(v.tam))) {
        // volta para o modo de edição depois de recarregar
        try { sessionStorage.setItem(CHAVE_REABRIR, E.ativo ? "1" : "0"); } catch (e) { /* sem sessionStorage */ }
        location.reload();
        return;
      }
    }
    renderizando = false;
    if (botao) { botao.disabled = false; botao.textContent = t("bar.renderizar"); }
    mensagem(t("render.timeout"), "erro");
  }

