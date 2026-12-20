  // [src/popup.js] Janelas de edição: fechar e o texto atual de um bloco.
  // =========================================================================
  // Editor de texto (popup)
  // =========================================================================
  function fecharPopup(aplicar) {
    if (!E.popup) return;
    const p = E.popup;
    E.popup = null;
    if (aplicar === false) p.cancelar();
    else p.aplicar();
    p.el.remove();
  }

  // Elementos editáveis por dentro de um bloco ::: (parágrafos, imagens,
  // blocos internos). Cada um pode ter mudanças próprias ainda não gravadas.
  function internosDe(r) {
    if (r.tipo !== "div" || r.novo) return [];
    return [...E.regs.values()].filter((q) => q !== r && !q.novo && !q.perdido &&
      q.tipo !== "titulo" && q.tipo !== "slide" && q.tipo !== "ordem" && q.ini > r.ini && q.fim < r.fim);
  }
  // O texto do bloco como ele está agora: o do .qmd com as mudanças dos
  // elementos de dentro. (Sem isso, editar o bloco depois de mudar, por
  // exemplo, a referência dentro dele trazia o texto antigo e a mudança se
  // perdia ao gravar.)
  function corpoAtual(r) {
    if (r.estado.corpo !== null) return r.estado.corpo;
    const internos = internosDe(r).filter(mudou);
    if (!internos.length) return corpoDaFonte(r);
    const ids = new Set(internos.map((q) => q.id));
    const muds = montarMudancas().filter((m) => ids.has(m.id));
    const res = Fonte.aplicar(fonte, muds, [{ id: r.id, ...trecho(r) }]);
    const p = res.posicoes.get(r.id);
    if (!p || res.falhas.length) return corpoDaFonte(r);
    return Fonte.linhasDe(res.texto).slice(p.ini + 1, p.fim).join("\n");
  }

