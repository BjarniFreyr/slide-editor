  // [src/salvar.js] Salvar: montar as mudanças e gravar no .qmd (em duas etapas).
  // =========================================================================
  // Salvar
  // =========================================================================
  function linhasNovas(r) {
    if (["tabela", "texto", "lista", "citacao"].includes(r.tipo)) return Fonte.linhasDe(r.estado.corpo || "");
    if (r.tipo === "slide") {
      const ls = Fonte.linhasDe(r.estado.corpo || "");
      while (ls.length && Fonte.vazia(ls[ls.length - 1])) ls.pop();
      while (ls.length && Fonte.vazia(ls[0])) ls.shift();
      return ls;
    }
    if (r.tipo === "img") {
      return [Fonte.montarImagem({ alt: r.alt || "", src: r.estado.src || r.srcFonte, titulo: "", chaves: true }, r.estado.attrs)];
    }
    // bloco sem nada dentro (uma forma): só a abertura e o fechamento
    const corpo = r.estado.corpo ? Fonte.linhasDe(r.estado.corpo) : [];
    let colons = 3;
    for (const l of corpo) { const m = /^\s*(:{3,})/.exec(l); if (m) colons = Math.max(colons, m[1].length + 1); }
    const c = ":".repeat(colons);
    return [`${c} {${Fonte.escrever(r.estado.attrs)}}`, ...corpo, c];
  }

  function trecho(r) { return { ini: r.ini, fim: r.fim, bloco: linhas.slice(r.ini, r.fim + 1) }; }

  function montarMudancas() {
    const mudancas = [];
    for (const r of E.regs.values()) {
      if (!mudou(r)) continue;
      const st = r.estado, o = r.orig;
      if (r.novo) {
        const a = r.ancora;
        const ancora = a.slide ? { ini: a.slide.ini, bloco: [linhas[a.slide.ini]], slide: true, antes: !!a.antes } : (() => { const tr = trecho(a.reg); return { ini: tr.ini, bloco: tr.bloco }; })();
        mudancas.push({ tipo: "inserir", id: r.id, ordem: r.ordem, peso: r.tipo === "slide" ? 1 : 0, ancora, novas: linhasNovas(r) });
        continue;
      }
      const base = trecho(r);
      if (st.apagado) {
        if (r.tipo === "img") {
          const l = linhas[r.ini];
          const im = Fonte.imagens(l)[r.k];
          const sozinha = im && (l.slice(0, im.ini) + l.slice(im.fim)).trim() === "";
          if (!sozinha) {
            mudancas.push({ tipo: "linha", id: r.id, ini: r.ini, bloco: [l], nova: (x) => {
              const i2 = Fonte.imagens(x)[r.k];
              return i2 ? (x.slice(0, i2.ini) + x.slice(i2.fim)).replace(/ {2,}/g, " ") : x;
            } });
            continue;
          }
        }
        mudancas.push({ tipo: "apagar", id: r.id, ...base });
        continue;
      }
      const attrsMudaram = Fonte.escrever(st.attrs) !== Fonte.escrever(o.attrs);
      if (attrsMudaram && r.tipo === "div") {
        mudancas.push({ tipo: "linha", id: r.id, ini: r.ini, bloco: [linhas[r.ini]], nova: (x) => { const c = Fonte.cerca(x); return c ? c.montar(st.attrs) : x; } });
      }
      const srcMudou = r.tipo === "img" && (st.src || null) !== (o.src || null);
      if ((attrsMudaram || srcMudou) && r.tipo === "img") {
        mudancas.push({ tipo: "linha", id: r.id, ini: r.ini, bloco: [linhas[r.ini]], nova: (x) => {
          const im = Fonte.imagens(x)[r.k];
          return im ? x.slice(0, im.ini) + Fonte.montarImagem(im, st.attrs, st.src || undefined) + x.slice(im.fim) : x;
        } });
      }
      if (r.tipo === "titulo") {
        // texto e atributos {...} do cabeçalho numa mudança só
        const textoMudou = st.corpo !== null && st.corpo !== corpoDaFonte(r);
        if (textoMudou || attrsMudaram) {
          mudancas.push({ tipo: "titulo", id: r.id, ini: r.ini, bloco: [linhas[r.ini]],
            texto: textoMudou ? st.corpo : null, tokens: attrsMudaram ? st.attrs.slice() : null });
        }
        continue;
      }
      if (st.corpo !== null && st.corpo !== corpoDaFonte(r)) {
        if (r.tipo === "div") mudancas.push({ tipo: "corpo", id: r.id, ...base, novas: Fonte.linhasDe(st.corpo) });
        else mudancas.push({ tipo: "trocar", id: r.id, ...base, novas: Fonte.linhasDe(st.corpo) });
      }
    }
    return mudancas;
  }

  // ---- gravação em duas etapas ------------------------------------------------
  // 1. planejarGravacao(): monta o texto novo do .qmd sem mexer em nada do
  //    editor (fonte, linhas, registros, desfazer).
  // 2. Só depois que o arquivo foi gravado (await close()), concluirGravacao()
  //    faz o que foi gravado valer como o original.
  // Se a gravação falhar, nada muda: as alterações continuam pendentes e o
  // Ctrl+Z continua funcionando.
  function planejarGravacao(base) {
    const mudancas = montarMudancas();
    const acompanhar = [...E.regs.values()].filter((r) => !r.novo && !r.perdido).map((r) => ({ id: r.id, ...trecho(r) }));
    const res = Fonte.aplicar(base, mudancas, acompanhar);
    // a ordem nova dos slides (também acerta a posição de slides novos que
    // você moveu), aplicada sobre o texto já com as mudanças
    const reord = Fonte.reordenar(Fonte.linhasDe(res.texto), ordemNoTexto(res));
    const texto = reord ? reord.linhas.join(Fonte.eolDe(res.texto)) : res.texto;
    // retrato de cada registro, para saber depois o que mudou enquanto gravava
    const estados = new Map([...E.regs.values()].map((r) => [r, JSON.stringify(r.estado)]));
    return { base, mudancas, res, reord, texto, estados, ordemIds: unidades().map(idUnidade) };
  }

  // estado "como está no disco" de um registro que acabou de ser gravado
  function normalizarGravado(r, st) {
    if (r.tipo !== "slide") st.attrs = estadoInicial(r).attrs;
    st.corpo = null;
    return st;
  }

  // Depois de gravar: o que foi para o disco passa a valer como "original".
  // Ficam pendentes (com o estado e os passos de desfazer):
  //   - os registros cuja mudança foi recusada por Fonte.aplicar (falhas);
  //   - os que você mexeu enquanto o arquivo era gravado.
  function assentar(plano) {
    const res = plano.res;
    const falhos = new Set(res.falhas.map((m) => E.regs.get(m.id)).filter(Boolean));
    const mexidos = new Set([...E.regs.values()].filter((r) => plano.estados.has(r) && JSON.stringify(r.estado) !== plano.estados.get(r)));
    const planejado = (r) => JSON.parse(plano.estados.get(r));
    fonte = res.texto;
    linhas = Fonte.linhasDe(fonte);
    const titulos = [], slidesNovos = [], saiu = new Set();
    for (const r of [...E.regs.values()]) {
      const falhou = falhos.has(r), mexido = mexidos.has(r);
      const fixo = !falhou && !mexido; // vai ficar exatamente como foi gravado
      // o que está na página passa a ser o "original" (desfazer uma edição
      // futura volta a ele, não ao que o Quarto gerou antes de gravar)
      if (fixo && r.estado.corpo !== null && r.filhosOriginais) r.filhosOriginais = null;
      if ((r.tipo === "tabela" || r.tipo === "tabela-r") && fixo) r.notaSalva = r.notaEl && !r.estado.apagado ? r.notaEl.innerHTML : null;
      if (r.novo) {
        const p = res.inseridos.get(r.id);
        if (!p) {
          // não foi para o disco: se está apagado, sai; senão, continua pendente
          if (r.estado.apagado && !falhou) {
            E.regs.delete(r.id); saiu.add(r);
            if (r.el) r.el.remove();
            if (r.notaEl) r.notaEl.remove();
            if (r.lugar) r.lugar.remove();
          }
          continue;
        }
        r.novo = false;
        if (r.tipo !== "slide") r.clonado = undefined; // o que está na página passa a valer
        r.ini = p.ini; r.fim = p.fim; r.k = 0;
        if (r.tipo === "img") { const im = Fonte.imagens(linhas[r.ini])[0]; r.srcFonte = im ? im.src : r.srcFonte; }
        if (r.tipo === "slide") {
          // agora o slide existe no .qmd: dá para acrescentar texto e imagem nele
          r.el.dataset.edSlide = String(r.ini);
          slidesNovos.push(r);
        }
        if (mexido) r.orig = normalizarGravado(r, planejado(r));
        else { r.estado.corpo = null; r.orig = clonar(r.estado); }
        continue;
      }
      const p = res.posicoes.get(r.id);
      if (!p) {
        if (r.estado.apagado && !falhou) { E.regs.delete(r.id); saiu.add(r); continue; }
        r.perdido = true; // não está mais no .qmd do jeito esperado
        continue;
      }
      r.ini = p.ini; r.fim = p.fim;
      if (r.tipo === "titulo") { if (r.sec) r.sec.dataset.edSlide = String(r.ini); titulos.push(r); }
      if (falhou) continue;
      if (mexido) { r.orig = normalizarGravado(r, planejado(r)); continue; }
      normalizarGravado(r, r.estado);
      r.orig = clonar(r.estado);
    }
    renomearTitulos(titulos);
    for (const r of slidesNovos) {
      const idT = "s" + r.ini;
      if (E.regs.has(idT)) continue;
      const rt = { id: idT, tipo: "titulo", ini: r.ini, fim: r.ini, k: 0, el: null, sec: r.el };
      rt.estado = estadoInicial(rt);
      rt.orig = clonar(rt.estado);
      // a <section> já tem as classes do markdown (pintarSlide): valem como pintadas
      rt.classesPintadas = Fonte.classes(rt.estado.attrs);
      E.regs.set(idT, rt);
    }
    // desfazer/refazer: só os passos do que continua pendente
    const fica = (r) => !saiu.has(r) && E.regs.get(r.id) === r && (falhos.has(r) || mexidos.has(r) || !plano.estados.has(r));
    const filtrar = (pilha) => pilha.map((passo) => passo.filter(([r]) => fica(r))).filter((passo) => passo.length);
    E.pilha = filtrar(E.pilha);
    E.refeitos = filtrar(E.refeitos);
  }

  function concluirGravacao(plano) {
    assentar(plano);
    assentarOrdem(plano);
    if (fonte !== plano.texto) console.warn("slide-editor: the settled text differs from the saved one; render again.");
    atualizarBarra();
    coletarUrls();
  }

  // nome curto do que uma mudança altera (para as mensagens)
  function nomeDoRegistro(r) {
    if (!r) return t("save.change");
    const forma = r.estado && r.estado.attrs && Fonte.formaDe(r.estado.attrs);
    if (forma) return t("desc.shape", { forma: Fonte.nomeForma(forma) }) + (r.novo ? t("save.new-f") : "");
    const cls = Fonte.classes((r.estado && r.estado.attrs) || []).filter((c) => c !== "absolute").map((c) => "." + c).join(" ");
    return (r.html ? "HTML" : nomeTipo(r.tipo)) + (r.novo ? t("save.new-m") : "") + (cls ? " " + cls : "");
  }
  function descreverFalhas(plano) {
    return plano.res.falhas.map((m) => {
      const ehInsercao = m.tipo === "inserir";
      const ini = ehInsercao ? m.ancora.ini : m.ini;
      const amostra = ((ehInsercao ? m.novas : m.bloco) || []).find((l) => !Fonte.vazia(l)) || "";
      return {
        oQue: nomeDoRegistro(E.regs.get(m.id)),
        linha: Number.isFinite(ini) ? ini + 1 : null,
        amostra: amostra.trim().length > 90 ? amostra.trim().slice(0, 89) + "…" : amostra.trim(),
        motivo: m.falhou,
      };
    });
  }
  const nomeDaCopia = () => {
    const d = new Date(), z = (n) => String(n).padStart(2, "0");
    return D.arquivo.replace(/\.qmd$/i, "") + `.${t("save.copy-name")}-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.qmd`;
  };

  // Diálogo: o que não foi para o .qmd e por quê
  async function mostrarFalhas(falhas, texto, onde) {
    const esc = Fonte.escaparHtml;
    const lista = "<ul class=\"ed-falhas\">" + falhas.map((f) =>
      `<li><b>${esc(f.oQue)}</b>${f.linha ? esc(t("save.line", { n: f.linha })) : ""}: ${esc(f.motivo || t("save.rejected"))}` +
      (f.amostra ? `<code>${esc(f.amostra)}</code>` : "") + "</li>").join("") + "</ul>";
    const escolha = await perguntar(tn("save.pending", falhas.length), t("save.pending.text", { onde }), [
        { valor: "baixar", rotulo: t("save.download-saved") },
        { valor: null, rotulo: t("ui.close"), principal: true },
      ], lista);
    if (escolha === "baixar") baixarTexto(texto, nomeDaCopia());
  }

  // a gravação no disco falhou (arquivo bloqueado, sem permissão…): nada do
  // editor mudou; oferece tentar de novo ou baixar o que seria gravado
  async function erroAoGravar(e, onde, plano) {
    console.error("slide-editor: error while saving", e);
    const motivos = {
      NoModificationAllowedError: t("save.err.locked"),
      NotAllowedError: t("save.err.permission"),
      NotFoundError: t("save.err.notfound"),
      NotReadableError: t("save.err.unreadable"),
      QuotaExceededError: t("save.err.quota"),
      InvalidStateError: t("save.err.changed"),
    };
    const motivo = (e && motivos[e.name]) || (e && e.message) || String(e);
    mensagem(t("save.failed.msg", { onde, motivo }), "erro", true);
    const opcoes = [{ valor: "tentar", rotulo: t("save.retry"), principal: true }];
    if (plano) opcoes.push({ valor: "baixar", rotulo: t("save.download") });
    opcoes.push({ valor: null, rotulo: t("ui.close") });
    const escolha = await perguntar(t("save.failed.title"),
      t("save.failed.text", { onde, motivo }) + (plano ? t("save.failed.download") : ""), opcoes);
    if (escolha === "baixar") baixarTexto(plano.texto, nomeDaCopia());
    if (escolha === "tentar") { gravando = false; return await salvar(); }
    mensagem(t("save.still-pending"), "aviso", true);
    return false;
  }

  async function gravarNoDisco(alca, texto) {
    const w = await alca.createWritable();
    try {
      await w.write(texto);
      await w.close(); // só aqui o arquivo é substituído
    } catch (e) {
      try { await w.abort(); } catch { /* já fechado */ }
      throw e;
    }
  }

  let gravando = false;
  async function salvar() {
    if (gravando) { mensagem(t("save.busy"), "info"); return false; }
    fecharPopup(true);
    if (!montarMudancas().length && !ordemMudou()) { mensagem(t("save.nothing"), "info"); return true; }
    gravando = true;
    try { return await gravar(); } finally { gravando = false; }
  }

  async function gravar() {
    if (!TEM_PASTAS && !E.qmd) {
      // Firefox: baixa o .qmd inteiro
      const plano = planejarGravacao(fonte);
      const falhas = descreverFalhas(plano);
      baixarTexto(plano.texto, D.arquivo);
      concluirGravacao(plano);
      mensagem(t("save.downloaded", { arquivo: D.arquivo }), "aviso");
      if (falhas.length) mostrarFalhas(falhas, plano.texto, t("save.downloaded-file"));
      return false;
    }

    const alca = await alcaDoQmd(true);
    if (!alca) return false;
    const caminho = [...(E.qmdPartes || []), D.arquivo].join("/");
    let plano = null;
    try {
      const base = await (await alca.getFile()).text();
      plano = planejarGravacao(base);
      if (plano.texto !== base) await gravarNoDisco(alca, plano.texto);
    } catch (e) {
      return await erroAoGravar(e, caminho, plano);
    }
    // gravado: agora sim o editor passa a considerar isso o original
    const falhas = descreverFalhas(plano);
    concluirGravacao(plano);
    if (falhas.length) {
      mensagem(t("save.partial", { caminho, pendentes: tn("save.pending", falhas.length) }), "erro", true);
      mostrarFalhas(falhas, plano.texto, caminho);
      return false;
    }
    mensagem(t("save.done", { caminho }), "ok");
    return true;
  }

