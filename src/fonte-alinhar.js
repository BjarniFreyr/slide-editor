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

    // ---- redimensionar vários juntos ----------------------------------------
    // item: caixa + { graus, linha, imagem, temAltura }. O que se vê dele: numa
    // linha, as pontas; num elemento girado, a caixa em volta do desenho.
    function extremos(it) {
      if (it.linha) {
        const { a, b } = pontasDaLinha(it, it.graus);
        return { left: Math.min(a.x, b.x), top: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
      }
      const r = (it.graus || 0) * Math.PI / 180, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
      const width = it.width * c + it.height * s, height = it.width * s + it.height * c;
      return { left: it.left + (it.width - width) / 2, top: it.top + (it.height - height) / 2, width, height };
    }
    const caixaDoGrupo = (itens) => caixaEnvolvente(itens.map(extremos));
    // Esticar só na largura (h) ou só na altura (v) deformaria uma imagem e
    // entortaria um elemento girado; na altura, também não vale para quem não
    // tem height=. Pelos cantos (na proporção), sempre dá.
    function ladosDoGrupo(itens) {
      const b = caixaDoGrupo(itens), reto = (it) => !it.graus && !it.imagem;
      return {
        h: b.width >= 1 && itens.every((it) => it.linha || reto(it)),
        v: b.height >= 1 && itens.every((it) => it.linha || (reto(it) && it.temAltura)),
      };
    }
    // qual: n s e w ne nw se sw; dx, dy: quanto a alça andou. O lado oposto
    // fica parado e ninguém fica menor que TAMANHO_MINIMO.
    const TAMANHO_MINIMO = 12;
    function escalarGrupo(itens, qual, dx, dy) {
      const b = caixaDoGrupo(itens);
      const fx = b.width >= 1 ? (b.width + (qual.includes("w") ? -dx : dx)) / b.width : null;
      const fy = b.height >= 1 ? (b.height + (qual.includes("n") ? -dy : dy)) / b.height : null;
      const caixas = itens.filter((it) => !it.linha), linhas = itens.filter((it) => it.linha);
      const piso = (...ks) => Math.min(1, Math.max(0.05, ...caixas.flatMap((it) => ks.map((k) => TAMANHO_MINIMO / Math.max(1, it[k])))));
      let sx = 1, sy = 1;
      if (qual.length === 2) {
        const fs = [fx, fy].filter((f) => f !== null);
        sx = sy = Math.max(piso("width", "height"), ...linhas.map((it) => Math.min(1, TAMANHO_MINIMO / Math.max(1, it.width))), ...(fs.length ? fs : [1]));
      } else if (/[ew]/.test(qual)) sx = fx === null ? 1 : Math.max(piso("width"), fx);
      else sy = fy === null ? 1 : Math.max(piso("height"), fy);
      const ox = qual.includes("w") ? b.left + b.width : b.left, oy = qual.includes("n") ? b.top + b.height : b.top;
      const ponto = (x, y) => ({ x: ox + (x - ox) * sx, y: oy + (y - oy) * sy });
      return itens.map((it) => {
        if (it.linha) {
          const { a, b: z } = pontasDaLinha(it, it.graus);
          return Object.assign({}, it, caixaDaLinha(ponto(a.x, a.y), ponto(z.x, z.y), it.height));
        }
        const c = ponto(it.left + it.width / 2, it.top + it.height / 2), width = it.width * sx, height = it.height * sy;
        return Object.assign({}, it, { left: c.x - width / 2, top: c.y - height / 2, width, height });
      });
    }
