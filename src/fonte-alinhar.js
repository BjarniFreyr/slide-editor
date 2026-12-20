    // [src/fonte-alinhar.js] Fonte: alinhar, distribuir e igualar tamanho (contas puras, sem DOM).
    // ---- alinhar, distribuir, igualar tamanho -------------------------------
    // Trabalham com caixas {left, top, width, height} (px do slide) e devolvem
    // caixas novas, na mesma ordem, sem mudar as de entrada. O editor depois
    // escreve só o que mudou (left/top ou width/height) no .qmd.
    const MODOS_ALINHAR = ["esquerda", "centro", "direita", "topo", "meio", "base"];
    const copiaCaixa = (c) => ({ left: c.left, top: c.top, width: c.width, height: c.height });
    // caixa que envolve todas
    function caixaEnvolvente(caixas) {
      if (!caixas.length) return null;
      const l = Math.min(...caixas.map((c) => c.left)), t = Math.min(...caixas.map((c) => c.top));
      const r = Math.max(...caixas.map((c) => c.left + c.width)), b = Math.max(...caixas.map((c) => c.top + c.height));
      return { left: l, top: t, width: r - l, height: b - t };
    }
    // modo: esquerda | centro | direita | topo | meio | base.
    // Com 2+ caixas, alinha pela caixa envolvente do grupo; com 1, pelo slide
    // (`area` = {width, height}, origem em 0,0).
    function alinhar(caixas, modo, area) {
      const out = caixas.map(copiaCaixa);
      if (!out.length || !MODOS_ALINHAR.includes(modo)) return out;
      const ref = out.length === 1
        ? { left: 0, top: 0, width: (area && area.width) || 0, height: (area && area.height) || 0 }
        : caixaEnvolvente(out);
      for (const c of out) {
        if (modo === "esquerda") c.left = ref.left;
        else if (modo === "centro") c.left = ref.left + (ref.width - c.width) / 2;
        else if (modo === "direita") c.left = ref.left + ref.width - c.width;
        else if (modo === "topo") c.top = ref.top;
        else if (modo === "meio") c.top = ref.top + (ref.height - c.height) / 2;
        else if (modo === "base") c.top = ref.top + ref.height - c.height;
      }
      return out;
    }
    // eixo "h" (horizontal) ou "v" (vertical). Com 3+ caixas: as dos dois
    // extremos ficam paradas e as do meio ficam com o mesmo espaço entre uma
    // e outra (na ordem em que estão no slide). Com menos, nada muda.
    function distribuir(caixas, eixo) {
      const out = caixas.map(copiaCaixa);
      if (out.length < 3) return out;
      const [pos, tam] = eixo === "v" ? ["top", "height"] : ["left", "width"];
      const ordem = out.map((c, i) => i).sort((a, b) => out[a][pos] - out[b][pos] || a - b);
      const primeira = out[ordem[0]], ultima = out[ordem[ordem.length - 1]];
      const fim = ultima[pos] + ultima[tam];
      const ocupado = out.reduce((s, c) => s + c[tam], 0);
      const espaco = (fim - primeira[pos] - ocupado) / (out.length - 1);
      let x = primeira[pos];
      for (const i of ordem) {
        if (i === ordem[0]) { x += out[i][tam] + espaco; continue; }
        if (i === ordem[ordem.length - 1]) break;
        out[i][pos] = x;
        x += out[i][tam] + espaco;
      }
      return out;
    }
    // qual: "largura" | "altura" | "ambos". Todas ficam com a medida da
    // primeira caixa (a âncora: o primeiro elemento selecionado). A posição
    // (canto de cima à esquerda) fica.
    function igualarTamanho(caixas, qual) {
      const out = caixas.map(copiaCaixa);
      if (out.length < 2) return out;
      const a = out[0];
      for (const c of out.slice(1)) {
        if (qual === "largura" || qual === "ambos") c.width = a.width;
        if (qual === "altura" || qual === "ambos") c.height = a.height;
      }
      return out;
    }

