  // [src/fonte-exportar.js] Fonte: o que fica público e o module.exports (testes no Node param aqui).

    return {
      linhasDe, eolDe, vazia,
      lerAtributos, escrever, valor, definir, classes, temClasse, porClasse, tirarClasse,
      estiloLer, estiloProp, estiloCom,
      cerca, imagens, montarImagem, srcLimpo, srcEscrito, titulo, montarTitulo,
      linhasDeSlide, varrerSlides, ehLinhaHorizontal, fimDoSlide, inicioDoSlide, relocar, aplicar, modelos, reordenar,
      emLinha, blocosHtml, escaparHtml, atributosHtml,
      lerTabela, montarTabela, tabelaHtml, celulaHtml,
      RE_CHUNK_R, ehChunk, depoisDoChunk, RE_LITERAL_R, lerLiteralR, literalR, fechaParentese,
      lerChunkTabela, inserirArgumento, montarChunkTabela, argsDeTab, lerHead, montarHead,
      nomeR, lerNomeR, argumentosR, lerEncadeamento, montarEncadeamento, CASAS_PADRAO_R, lerCasas, montarCasas,
      arredondarR, formatarColunaR, temCasas, aplicarEncadeamento, celulasColadas,
      FUNCOES_TABELA_R, FUNCAO_DADOS_R, reChamada,
      MODOS_ALINHAR, caixaEnvolvente, alinhar, distribuir, igualarTamanho,
      extremos, caixaDoGrupo, ladosDoGrupo, escalarGrupo, semRecuo, semNomesDeChunk,
      FORMAS, CLASSE_FORMA, CLASSE_FORMA_ANTIGA, nomeForma, TAMANHO_FORMA, VAR_FORMA, VAR_FORMA_ANTIGA,
      formaDe, formaAntiga, varsForma, varFormaDe, atributosForma, markdownForma,
      caixaDoArrasto, travarAngulo, pontasDaLinha, caixaDaLinha, girarAte,
      rotacaoDe, comRotacao, opacidadeDe, comOpacidade, copiarEstilo, aplicarEstilo,
      I18N, t: I18N.t,
    };
  })();

  if (typeof module === "object" && module.exports) {
    module.exports = Fonte;
    return;
  }
