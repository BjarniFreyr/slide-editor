  // [src/desfazer.js] Desfazer e refazer.
  // =========================================================================
  // Desfazer / refazer
  // =========================================================================
  const retrato = (r) => clonar(r.estado);
  function antesDe(regs) { return regs.map((r) => [r, retrato(r)]); }
  function confirmar(antes) {
    if (!antes || !antes.length) return;
    const mudouAlgo = antes.some(([r, st]) => JSON.stringify(st) !== JSON.stringify(r.estado));
    if (!mudouAlgo) return;
    E.pilha.push(antes);
    E.refeitos = [];
    atualizarBarra();
    coletarUrls(); // o que só o refazer usava deixou de valer
  }
  function voltar(de, para) {
    const passo = de.pop();
    if (!passo) return;
    para.push(passo.map(([r]) => [r, retrato(r)]));
    for (const [r, st] of passo) { r.estado = st; pintar(r); }
    // tira da seleção o que o passo apagou (ou o que deixou de existir)
    const vivos = E.selecao.filter((r) => !r.estado.apagado && r.el && r.el.isConnected);
    if (vivos.length !== E.selecao.length) definirSelecao(vivos);
    desenharSelecao();
    atualizarBarra();
    coletarUrls();
  }
  const desfazer = () => voltar(E.pilha, E.refeitos);
  const refazer = () => voltar(E.refeitos, E.pilha);

