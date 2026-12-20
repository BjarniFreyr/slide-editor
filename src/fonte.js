  // [src/fonte.js] Fonte: atributos, imagens, títulos, slides (#, ## e ---), aplicar(), reordenar(), modelos, prévia de markdown e tabelas em markdown. Sem DOM.
  // =========================================================================
  // 1. Fonte — o texto do .qmd
  // =========================================================================
  const Fonte = (() => {
    const linhasDe = (t) => t.split(/\r?\n/);
    const eolDe = (t) => (/\r\n/.test(t) ? "\r\n" : "\n");
    const vazia = (l) => l === undefined || /^\s*$/.test(l);

    // ---- atributos: {#id .classe chave=valor chave="com espaço"} ----------
    const RE_TOKEN = /#[^\s]+|\.[^\s]+|[^\s=]+=(?:"(?:[^"\\]|\\.)*"|'[^']*'|[^\s]*)|[^\s]+/g;
    const lerAtributos = (dentro) => (dentro || "").match(RE_TOKEN) || [];
    const escrever = (tokens) => tokens.join(" ");
    function chaveDe(t) {
      if (/^[#.]/.test(t)) return null;
      const i = t.indexOf("=");
      return i > 0 ? t.slice(0, i) : null;
    }
    function valor(tokens, chave) {
      for (const t of tokens) {
        if (chaveDe(t) !== chave) continue;
        let v = t.slice(chave.length + 1);
        if (/^"[\s\S]*"$/.test(v)) v = v.slice(1, -1).replace(/\\"/g, '"');
        else if (/^'[\s\S]*'$/.test(v)) v = v.slice(1, -1);
        return v;
      }
      return null;
    }
    function definir(tokens, chave, v) {
      const out = tokens.slice();
      const i = out.findIndex((t) => chaveDe(t) === chave);
      if (v === null || v === undefined) {
        if (i >= 0) out.splice(i, 1);
        return out;
      }
      v = String(v);
      const tok = chave + "=" + (v === "" || /[\s"'{}]/.test(v) ? '"' + v.replace(/"/g, '\\"') + '"' : v);
      if (i >= 0) out[i] = tok;
      else out.push(tok);
      return out;
    }
    // ---- style="a: 1; b: 2;" ---------------------------------------------
    // Sempre termina com ";": o Quarto cola o style de um .absolute com
    // "top: ...; left: ..." sem separador ("z-index: 2top: 10px" não vale).
    const estiloLer = (s) => String(s || "").split(";").map((x) => x.trim()).filter(Boolean).map((x) => {
      const i = x.indexOf(":");
      return i < 0 ? [x.toLowerCase(), ""] : [x.slice(0, i).trim().toLowerCase(), x.slice(i + 1).trim()];
    });
    const estiloProp = (s, prop) => { const e = estiloLer(s).find(([k]) => k === prop); return e ? e[1] : null; };
    function estiloCom(s, prop, v) {
      const d = estiloLer(s).filter(([k]) => k !== prop);
      if (v !== null && v !== undefined && v !== "") d.push([prop, String(v)]);
      return d.length ? d.map(([k, x]) => (x === "" ? k : `${k}: ${x}`)).join("; ") + ";" : null;
    }
    const classes = (tokens) => tokens.filter((t) => t.startsWith(".")).map((t) => t.slice(1));
    const temClasse = (tokens, c) => tokens.includes("." + c);
    function porClasse(tokens, c) {
      if (temClasse(tokens, c)) return tokens.slice();
      const out = tokens.slice();
      let j = 0;
      out.forEach((t, i) => { if (/^[#.]/.test(t)) j = i + 1; });
      out.splice(j, 0, "." + c);
      return out;
    }
    const tirarClasse = (tokens, c) => tokens.filter((t) => t !== "." + c);

    // ---- abertura de bloco ::: {...} ou ::: nome ---------------------------
    const RE_CERCA = /^(\s*:{3,}[ \t]*)(?:\{([^}]*)\}|([^\s{}:]+))([ \t]*:*[ \t]*)$/;
    function cerca(linha) {
      const m = RE_CERCA.exec(linha || "");
      if (!m) return null;
      const tokens = m[2] !== undefined ? lerAtributos(m[2]) : ["." + m[3]];
      return { tokens, montar: (tk) => `${m[1]}{${escrever(tk)}}${m[4]}` };
    }

    // ---- imagens ![alt](src "título"){attrs} -------------------------------
    const RE_IMG = /!\[((?:\\.|[^[\]\\]|\[(?:\\.|[^[\]\\])*\])*)\]\(\s*(<[^>]*>|[^\s)]+)((?:\s+(?:"[^"]*"|'[^']*'))?)\s*\)(?:\{([^}]*)\})?/g;
    function imagens(linha) {
      const out = [];
      const re = new RegExp(RE_IMG.source, "g");
      let m;
      while ((m = re.exec(linha || ""))) {
        out.push({
          ini: m.index, fim: m.index + m[0].length, alt: m[1], src: m[2], titulo: m[3],
          tokens: lerAtributos(m[4]), chaves: m[4] !== undefined,
        });
      }
      return out;
    }
    function montarImagem(im, tokens, src) {
      const s = src !== undefined ? src : im.src;
      return `![${im.alt}](${s}${im.titulo || ""})` + (tokens.length || im.chaves ? `{${escrever(tokens)}}` : "");
    }
    const srcLimpo = (s) => s.replace(/^<([\s\S]*)>$/, "$1");
    const srcEscrito = (s) => (/[\s()]/.test(s) ? `<${s}>` : s);

    // ---- título de slide: "## Texto {attrs}" -------------------------------
    // `attrs` é o trecho "{...}" como está escrito; `tokens`, os atributos
    // lidos dele (#id, .classes, chave=valor).
    const RE_TITULO = /^(#{1,2}[ \t]+)(.*?)([ \t]*\{[^}]*\})?[ \t]*$/;
    function titulo(linha) {
      const m = RE_TITULO.exec(linha || "");
      if (!m) return null;
      const attrs = (m[3] || "").trim();
      return { prefixo: m[1], texto: m[2], attrs, tokens: lerAtributos(attrs.replace(/^\{|\}$/g, "")) };
    }
    // Remonta a linha do título. `texto` null/undefined: mantém o texto;
    // `tokens` null/undefined: mantém os atributos como estão escritos (uma
    // lista vazia tira o "{...}"). Linha que não é título "#"/"##" (um "---",
    // por exemplo) volta intacta.
    function montarTitulo(linha, texto, tokens) {
      const t = titulo(linha);
      if (!t) return linha;
      texto = texto === null || texto === undefined ? t.texto : String(texto).replace(/\s*\n\s*/g, " ").trim();
      let attrs = t.attrs;
      if (Array.isArray(tokens) && escrever(tokens) !== escrever(t.tokens)) attrs = tokens.length ? `{${escrever(tokens)}}` : "";
      return t.prefixo + texto + (attrs ? (texto ? " " : "") + attrs : "");
    }

    // ---- onde começa cada slide -------------------------------------------
    // Um slide começa numa linha "#" ou "##" ou num separador "---" (a linha
    // horizontal, que no Reveal.js abre um slide sem título). Para não
    // confundir com outras coisas, um "---" só é separador de slide quando:
    //   - está fora do cabeçalho YAML, de código, de comentários <!-- --> e
    //     de blocos ::: (lá dentro ele é só uma linha);
    //   - tem linha em branco antes (ou o fim de um ::: ou de um comentário):
    //     "Texto" seguido de "---" é um título sublinhado, não separador;
    //   - tem linha em branco depois (ou o fim do arquivo): "---" seguido de
    //     texto pode ser um bloco YAML no meio do documento.
    // Um "---" seguido (só com linhas em branco entre eles) de um "##" não
    // abre slide: o Pandoc junta os dois num slide só, o do "##". Esse "---"
    // vai junto com o slide do "##" (ao reordenar, apagar ou inserir antes).
    // (editor-de-slides.lua segue as mesmas regras.)
    const abreComentario = (l) => /^\s*<!--/.test(l || "");
    const fechaComentario = (l) => /-->\s*$/.test(l || "");
    const ehTitulo = (l) => /^##?(\s|$)/.test(l || "");
    const ehLinhaHorizontal = (l) => /^---\s*$/.test(l || "");
    const RE_DOIS_PONTOS = /^\s*(:{3,})\s*(.*?)\s*$/;
    function separadorPossivel(linhas, i) {
      if (!ehLinhaHorizontal(linhas[i])) return false;
      const antes = linhas[i - 1];
      const antesOk = i === 0 || vazia(antes) || /^\s*:{3,}\s*$/.test(antes) || fechaComentario(antes);
      return antesOk && (i + 1 >= linhas.length || vazia(linhas[i + 1]));
    }
    // linha depois do cabeçalho YAML (0 se não há)
    function depoisDoYaml(linhas) {
      if (!/^---\s*$/.test(linhas[0] || "")) return 0;
      let i = 1;
      while (i < linhas.length && !/^(---|\.\.\.)\s*$/.test(linhas[i])) i++;
      return i + 1;
    }
    // { inicios: linhas onde começa cada slide, juntos: linhas de "---" que
    //   vão junto com o "##" seguinte }
    function varrerSlides(linhas) {
      const inicios = [], juntos = [];
      let codigo = null, nivel = 0;
      for (let i = depoisDoYaml(linhas); i < linhas.length; i++) {
        const l = linhas[i];
        const m = /^\s*(`{3,}|~{3,})/.exec(l);
        if (codigo) {
          if (m && m[1][0] === codigo[0] && m[1].length >= codigo.length && /^\s*[`~]+\s*$/.test(l)) codigo = null;
          continue;
        }
        if (m) { codigo = m[1]; continue; }
        if (abreComentario(l)) {
          while (i < linhas.length && !linhas[i].includes("-->")) i++;
          continue;
        }
        if (ehTitulo(l)) { inicios.push(i); nivel = 0; continue; }
        const dp = RE_DOIS_PONTOS.exec(l);
        if (dp) {
          if (dp[2].replace(/:+$/, "").trim()) nivel++;
          else if (nivel > 0) nivel--;
          continue;
        }
        if (nivel === 0 && separadorPossivel(linhas, i)) {
          let j = i + 1;
          while (j < linhas.length && vazia(linhas[j])) j++;
          if (/^##(\s|$)/.test(linhas[j] || "")) juntos.push(i);
          else inicios.push(i);
        }
      }
      return { inicios, juntos };
    }
    const linhasDeSlide = (linhas) => varrerSlides(linhas).inicios;
    // o "---" que vai junto com o slide que começa na linha h (ou -1)
    function separadorJunto(linhas, h, juntos) {
      let k = h - 1;
      while (k >= 0 && vazia(linhas[k])) k--;
      return k >= 0 && juntos.includes(k) ? k : -1;
    }
    // início do comentário que termina na linha i (ou -1), sem passar de `limite`
    function inicioDoComentario(linhas, i, limite) {
      for (let j = i; j > limite; j--) {
        if (ehTitulo(linhas[j])) return -1;
        if (abreComentario(linhas[j])) return j;
      }
      return -1;
    }
    // ponto de inserção no fim do slide que começa na linha h; os comentários
    // do fim ficam de fora (no arquivo de modelos, eles são do slide seguinte)
    function fimDoSlide(linhas, h) {
      const { inicios, juntos } = varrerSlides(linhas);
      const prox = inicios.find((x) => x > h);
      let q = prox === undefined ? linhas.length : prox;
      // o "---" que vai junto com o próximo "##" fica com ele
      if (prox !== undefined) { const s = separadorJunto(linhas, prox, juntos); if (s > h) q = s; }
      for (;;) {
        while (q - 1 > h && vazia(linhas[q - 1])) q--;
        if (q - 1 > h && fechaComentario(linhas[q - 1])) {
          const i = inicioDoComentario(linhas, q - 1, h);
          if (i > h) { q = i; continue; }
        }
        return q;
      }
    }
    // ponto de inserção antes do slide que começa na linha h (antes dos
    // comentários que o precedem e do "---" que vai junto com ele)
    function inicioDoSlide(linhas, h) {
      const { inicios, juntos } = varrerSlides(linhas);
      const anterior = [-1, ...inicios].filter((x) => x < h).pop();
      let p = h;
      const s = separadorJunto(linhas, h, juntos);
      if (s > anterior) p = s;
      for (;;) {
        let q = p;
        while (q - 1 > anterior && vazia(linhas[q - 1])) q--;
        if (q - 1 > anterior && fechaComentario(linhas[q - 1])) {
          const i = inicioDoComentario(linhas, q - 1, anterior);
          if (i > anterior) { p = i; continue; }
        }
        return p;
      }
    }

    // ---- reordenar slides ------------------------------------------------------
    // `ordem`: as linhas de título dos slides, na ordem nova. Cada slide leva
    // junto os comentários que vêm antes dele e as linhas até o próximo.
    // Devolve { linhas, mapa(linhaAntiga) -> linhaNova } ou null se nada muda.
    function reordenar(linhas, ordem) {
      const emTexto = ordem.slice().sort((a, b) => a - b);
      if (emTexto.every((h, i) => h === ordem[i])) return null;
      const inicios = emTexto.map((h) => inicioDoSlide(linhas, h));
      for (let i = 1; i < inicios.length; i++) if (inicios[i] <= inicios[i - 1]) return null;
      const pedacos = new Map(emTexto.map((h, i) => [h, { a: inicios[i], b: i + 1 < inicios.length ? inicios[i + 1] : linhas.length }]));
      const out = linhas.slice(0, inicios[0]);
      for (const h of ordem) {
        const c = pedacos.get(h);
        c.novo = out.length;
        out.push(...linhas.slice(c.a, c.b));
        if (!vazia(out[out.length - 1])) out.push(""); // separa do próximo (e termina o arquivo)
      }
      while (out.length > 1 && vazia(out[out.length - 1]) && vazia(out[out.length - 2])) out.pop();
      out[out.length - 1] = "";
      const lista = [...pedacos.values()];
      const mapa = (x) => {
        if (x < inicios[0]) return x;
        const c = lista.find((p) => x >= p.a && x < p.b);
        return c ? c.novo + (x - c.a) : x;
      };
      return { linhas: out, mapa };
    }

    // ---- modelos de slide (o arquivo da opção templates:) ------------------------------
    // Cada slide do arquivo é um modelo. O nome vem do comentário
    // "<!-- ===== NOME ===== -->" que fica antes dele (ou logo abaixo do título).
    function modelos(texto) {
      const linhas = linhasDe(texto);
      const cabecas = linhasDeSlide(linhas);
      const textoDe = (ls) => ls.join("\n").replace(/<!--|-->/g, " ").split("\n").map((l) => l.trim()).filter(Boolean);
      const capitalizar = (t) => {
        // siglas de formatos de arquivo ficam em maiúsculas ("gráfico svg" → "Gráfico SVG")
        const m = t.toLocaleLowerCase("pt-BR").replace(/\b(gif|svg|html|pdf|png|jpe?g|webp|csv|qmd)\b/g, (x) => x.toUpperCase());
        return m.charAt(0).toLocaleUpperCase("pt-BR") + m.slice(1);
      };
      const lista = [];
      let doProximo = [];
      cabecas.forEach((ini, indice) => {
        const fimBruto = indice + 1 < cabecas.length ? cabecas[indice + 1] : linhas.length;
        let corpo = linhas.slice(ini, fimBruto);
        // comentários no fim: são do slide seguinte
        const comentarios = [];
        let fim = corpo.length;
        for (;;) {
          while (fim > 0 && vazia(corpo[fim - 1])) fim--;
          if (fim === 0 || !fechaComentario(corpo[fim - 1])) break;
          let i = fim - 1;
          while (i >= 0 && !abreComentario(corpo[i])) i--;
          if (i <= 0) break;
          comentarios.unshift(...corpo.slice(i, fim));
          fim = i;
        }
        corpo = corpo.slice(0, fim);
        // comentários logo abaixo do título
        const doInicio = [];
        for (let j = 1, dentro = false; j < corpo.length; j++) {
          const l = corpo[j];
          if (dentro) { doInicio.push(l); if (fechaComentario(l)) dentro = false; continue; }
          if (vazia(l)) continue;
          if (abreComentario(l)) { doInicio.push(l); dentro = !fechaComentario(l); continue; }
          break;
        }
        const notas = textoDe(doProximo.length ? doProximo : doInicio);
        doProximo = comentarios;
        const t = titulo(corpo[0]) || { texto: "", attrs: "" };
        const cls = classes(lerAtributos(t.attrs.replace(/^\{|\}$/g, ""))).map((c) => "." + c).join(" ");
        let nome = "";
        const outras = [];
        for (const n of notas) {
          const m = /^=+\s*(.+?)\s*=+$/.exec(n);
          if (m && !nome) nome = capitalizar(m[1]);
          else outras.push(n);
        }
        lista.push({
          rotulo: nome || t.texto || cls || "Slide",
          descricao: [cls, t.texto && nome ? `“${t.texto}”` : ""].filter(Boolean).join("  "),
          detalhe: outras.join(" "),
          linhas: corpo.filter((l) => !/^\s*<!--\s*=+.*=+\s*-->\s*$/.test(l)),
          indice,
        });
      });
      return lista;
    }

    // ---- achar um trecho no texto atual -------------------------------------
    function igual(linhas, p, bloco) {
      for (let j = 0; j < bloco.length; j++) if (linhas[p + j] !== bloco[j]) return false;
      return true;
    }
    function relocar(linhas, ini, bloco) {
      if (ini >= 0 && igual(linhas, ini, bloco)) return ini;
      let melhor = -1;
      for (let p = 0; p + bloco.length <= linhas.length; p++) {
        if (igual(linhas, p, bloco) && (melhor < 0 || Math.abs(p - ini) < Math.abs(melhor - ini))) melhor = p;
      }
      return melhor;
    }

    /*
      Aplica as mudanças no texto `base` (o .qmd como está no disco agora).
      Cada mudança diz qual trecho do .qmd ela altera e traz uma cópia do
      trecho original (`bloco`). Se o trecho não estiver mais na mesma linha
      (o arquivo mudou depois de renderizar), ele é procurado; se não for
      achado, a mudança é recusada (vai para `falhas`) e nada é estragado.

      Mudanças:
        {tipo:"linha",   ini, bloco:[linha], nova: (linhaAtual) => linhaNova}
        {tipo:"titulo",  ini, bloco:[linha], texto?, tokens?}
                         texto e/ou atributos {...} de um título "#"/"##"
                         (montarTitulo); recusada se a linha não for título
                         (um slide que começa em "---" não tem {...})
        {tipo:"trocar",  ini, fim, bloco, novas:[...]}   troca as linhas ini..fim
        {tipo:"corpo",   ini, fim, bloco, novas:[...]}   troca o miolo de um ::: (ini+1..fim-1)
        {tipo:"apagar",  ini, fim, bloco}
        {tipo:"inserir", ancora:{ini, bloco, slide?}, novas:[...], ordem}
                         depois do trecho âncora, ou no fim do slide (slide: true)
      `acompanhar`: [{id, ini, fim, bloco}] — devolve onde cada trecho foi parar.
    */
    function aplicar(base, mudancas, acompanhar = []) {
      const eol = eolDe(base);
      const linhas = linhasDe(base);
      const falhas = [];
      const falhar = (m, motivo) => { m.falhou = motivo; falhas.push(m); };

      // 1) achar os trechos
      for (const m of mudancas) {
        m.falhou = null;
        if (m.tipo === "inserir") {
          const a = m.ancora;
          const p = relocar(linhas, a.ini, a.bloco);
          if (p < 0) { falhar(m, I18N.t("apply.no-anchor")); continue; }
          m._p = a.slide ? (a.antes ? inicioDoSlide(linhas, p) : fimDoSlide(linhas, p)) : p + a.bloco.length;
        } else {
          const p = relocar(linhas, m.ini, m.bloco);
          if (p < 0) { falhar(m, I18N.t("apply.changed")); continue; }
          m._ini = p;
          m._fim = p + m.bloco.length - 1;
        }
      }
      const posicoesBase = new Map();
      for (const t of acompanhar) {
        const p = relocar(linhas, t.ini, t.bloco);
        posicoesBase.set(t.id, p < 0 ? null : { ini: p, fim: p + t.bloco.length - 1 });
      }

      // 2) mudanças dentro de uma linha (não mudam o número de linhas)
      for (const m of mudancas) {
        if (m.falhou) continue;
        if (m.tipo === "linha") linhas[m._ini] = m.nova(linhas[m._ini]);
        else if (m.tipo === "titulo") {
          if (!titulo(linhas[m._ini])) { falhar(m, I18N.t("apply.not-heading")); continue; }
          linhas[m._ini] = montarTitulo(linhas[m._ini], m.texto, m.tokens);
        }
      }

      // 3) trocas de trechos
      let edicoes = [];
      for (const m of mudancas) {
        if (m.falhou || m.tipo === "linha" || m.tipo === "titulo") continue;
        let a, b, novas;
        if (m.tipo === "trocar") { a = m._ini; b = m._fim + 1; novas = m.novas; }
        else if (m.tipo === "corpo") { a = m._ini + 1; b = m._fim; novas = m.novas; }
        else if (m.tipo === "apagar") {
          a = m._ini; b = m._fim + 1; novas = [];
          // leva junto uma linha em branco, para não acumular espaços
          if (b < linhas.length && vazia(linhas[b]) && (a === 0 || vazia(linhas[a - 1]))) b++;
        } else if (m.tipo === "inserir") {
          a = b = m._p;
          novas = m.novas;
        }
        edicoes.push({ a, b, novas, m });
      }
      // inserir logo depois de algo apagado: vai para o lugar dele;
      // depois, linhas em branco em volta do que é inserido, se faltarem
      for (const e of edicoes) {
        if (e.m.tipo !== "inserir") continue;
        const f = edicoes.find((f) => f.b > f.a && f.novas.length === 0 && e.a > f.a && e.a < f.b);
        if (f) e.a = e.b = f.a;
        const seguinte = f ? f.b : e.a;
        e.lider = e.a > 0 && !vazia(linhas[e.a - 1]) ? 1 : 0;
        e.novas = [...(e.lider ? [""] : []), ...e.novas];
        if (seguinte < linhas.length && !vazia(linhas[seguinte])) e.novas.push("");
      }
      // conflitos: algo dentro de um trecho que também muda (o de fora vence)
      edicoes.sort((x, y) => x.a - y.a || (y.b - y.a) - (x.b - x.a));
      const aceitas = [];
      for (const e of edicoes) {
        const choca = aceitas.some((f) => (e.b > e.a)
          ? (f.b > f.a ? e.a < f.b && f.a < e.b : f.a > e.a && f.a < e.b)
          : (f.b > f.a && e.a > f.a && e.a < f.b));
        if (choca) falhar(e.m, I18N.t("apply.overlap"));
        else aceitas.push(e);
      }
      edicoes = aceitas;
      const delta = (e) => e.novas.length - (e.b - e.a);
      // no mesmo ponto: primeiro o que vai dentro de um slide, depois os slides novos
      const ordem = (e) => (e.m.peso || 0) * 1e6 + (e.m.ordem || 0);
      const aplicadas = edicoes.slice().sort((x, y) =>
        y.a - x.a || ((x.a === x.b) - (y.a === y.b)) || ordem(y) - ordem(x));
      for (const e of aplicadas) linhas.splice(e.a, e.b - e.a, ...e.novas);

      // 4) onde cada coisa foi parar
      // (uma inserção exatamente em x empurra x para baixo)
      const mapIni = (x) => x + edicoes.reduce((s, e) => s + (e.b <= x ? delta(e) : 0), 0);
      const mapFimExcl = (y) => y + edicoes.reduce((s, e) => s + ((e.b < y || (e.b === y && e.a < e.b)) ? delta(e) : 0), 0);
      const posicoes = new Map();
      for (const t of acompanhar) {
        const p = posicoesBase.get(t.id);
        if (!p) { posicoes.set(t.id, null); continue; }
        const coberto = edicoes.some((e) => e.b > e.a && e.a <= p.ini && e.b >= p.fim + 1 && e.m.id !== t.id)
          || edicoes.some((e) => e.m.id === t.id && e.m.tipo === "apagar");
        posicoes.set(t.id, coberto ? null : { ini: mapIni(p.ini), fim: mapFimExcl(p.fim + 1) - 1 });
      }
      const inseridos = new Map();
      for (const e of edicoes) {
        if (e.m.tipo !== "inserir") continue;
        const antes = edicoes.reduce((s, f) => s + ((f.b < e.a || (f.b === e.a && f.a < f.b) ||
          (f.a === e.a && f.b === e.a && f !== e && ordem(f) < ordem(e))) ? delta(f) : 0), 0);
        const ini = e.a + antes + e.lider;
        inseridos.set(e.m.id, { ini, fim: ini + e.m.novas.length - 1 });
      }
      return { texto: linhas.join(eol), falhas, posicoes, inseridos };
    }

    // ---- prévia de markdown (aproximada; o resultado final vem do Quarto) --
    const escaparHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    // atributos de markdown -> atributos HTML (como o Quarto faz)
    function atributosHtml(tokens, ehImagem) {
      const id = tokens.find((t) => t.startsWith("#"));
      const cls = classes(tokens);
      const est = [];
      const st = valor(tokens, "style");
      if (st) est.push(st.replace(/;?\s*$/, ";"));
      const chaves = temClasse(tokens, "absolute") ? ["left", "top", "right", "bottom", "width", "height"]
        : ehImagem ? ["width", "height"] : [];
      for (const k of chaves) {
        const v = valor(tokens, k);
        if (v !== null) est.push(`${k}: ${/^-?[\d.]+$/.test(v) ? v + "px" : v};`);
      }
      let out = (id ? ` id="${escaparHtml(id.slice(1))}"` : "") +
        (cls.length ? ` class="${escaparHtml(cls.join(" "))}"` : "") +
        (est.length ? ` style="${escaparHtml(est.join(" "))}"` : "");
      for (const t of tokens) {
        const k = chaveDe(t);
        if (k && k.startsWith("data-")) out += ` ${k}="${escaparHtml(valor(tokens, k))}"`;
      }
      return out;
    }

    function emLinha(s, imagensConhecidas) {
      const guardados = [];
      const guardar = (html) => { guardados.push(html); return `\u0000${guardados.length - 1}\u0000`; };
      let h = s;
      h = h.replace(/!\[([^\]]*)\]\(\s*(<[^>]*>|[^\s)]+)[^)]*\)(\{[^}]*\})?/g, (_, alt, src, attrs) => {
        const conhecida = imagensConhecidas && imagensConhecidas.get(srcLimpo(src));
        if (conhecida) return guardar(conhecida);
        const tk = lerAtributos(attrs ? attrs.slice(1, -1) : "");
        return guardar(`<img src="${escaparHtml(srcLimpo(src))}" alt="${escaparHtml(alt)}"${atributosHtml(tk, true)}>`);
      });
      h = h.replace(/`([^`]+)`/g, (_, c) => guardar(`<code>${escaparHtml(c)}</code>`));
      // [texto]{#id .classe style="..."} e [texto](url "título"): as tags vão
      // guardadas antes de escapar o resto (senão as aspas do style viram
      // &quot; e depois aspas curvas); o texto de dentro segue o caminho normal
      h = h.replace(/(?<![\\!])\[([^\]]*)\]\{([^}]*)\}/g, (_, t, at) =>
        guardar(`<span${atributosHtml(lerAtributos(at), false)}>`) + t + guardar("</span>"));
      h = h.replace(/(?<![\\!])\[([^\]]*)\]\(\s*(<[^>]*>|[^\s)]*)(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g, (_, t, url) => {
        const u = srcLimpo(url);
        const href = u && !/^\s*(javascript|vbscript|data):/i.test(u) ? ` href="${escaparHtml(u)}"` : "";
        return guardar(`<a${href}>`) + t + guardar("</a>");
      });
      h = escaparHtml(h);
      h = h.replace(/&quot;([^\n]*?)&quot;/g, "\u201c$1\u201d");
      h = h.replace(/\\\n/g, "<br>").replace(/\n/g, " ");
      h = h.replace(/\\([\\`*_{}[\]()#+\-.!|~^])/g, (_, c) => guardar(c));
      h = h.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/__([^_]+)__/g, "<strong>$1</strong>");
      h = h.replace(/\*([^*]+)\*/g, "<em>$1</em>").replace(/(^|[^\w])_([^_]+)_(?![\w])/g, "$1<em>$2</em>");
      h = h.replace(/\^([^^\s]+)\^/g, "<sup>$1</sup>").replace(/~([^~\s]+)~/g, "<sub>$1</sub>");
      h = h.replace(/---/g, "—").replace(/--/g, "–");
      return h.replace(/\u0000(\d+)\u0000/g, (_, i) => guardados[+i]);
    }
    // ---- tabelas em markdown (pipe tables) ------------------------------------
    //   | Livro | Indivíduos |
    //   |:------|-----------:|
    //   | A     |        120 |
    const RE_SEP_TABELA = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
    // células de uma linha da tabela ("\|" é uma barra dentro da célula)
    function celulasDe(l) {
      let t = l.trim();
      if (t.startsWith("|")) t = t.slice(1);
      if (t.endsWith("|") && !t.endsWith("\\|")) t = t.slice(0, -1);
      const out = [];
      let cel = "";
      for (let i = 0; i < t.length; i++) {
        if (t[i] === "\\" && t[i + 1] === "|") { cel += "\\|"; i++; continue; }
        if (t[i] === "|") { out.push(cel.trim()); cel = ""; continue; }
        cel += t[i];
      }
      out.push(cel.trim());
      return out;
    }
    const ehSepTabela = (l) => typeof l === "string" && l.includes("-") && RE_SEP_TABELA.test(l);
    const inicioDeTabela = (ls, i) => typeof ls[i] === "string" && ls[i].includes("|") && ehSepTabela(ls[i + 1]);
    // { antes, cab, alinh: ["l"|"c"|"r"|""], linhas: [[...]], depois } ou null
    function lerTabela(ls) {
      const h = ls.findIndex((_, i) => inicioDeTabela(ls, i));
      if (h < 0) return null;
      const cab = celulasDe(ls[h]);
      const n = cab.length;
      const alinh = celulasDe(ls[h + 1]).map((x) => {
        const e = x.startsWith(":"), d = x.endsWith(":");
        return e && d ? "c" : d ? "r" : e ? "l" : "";
      });
      while (alinh.length < n) alinh.push("");
      alinh.length = n;
      const linhasT = [];
      let i = h + 2;
      for (; i < ls.length && !vazia(ls[i]) && ls[i].includes("|"); i++) {
        const c = celulasDe(ls[i]);
        while (c.length < n) c.push("");
        linhasT.push(c.slice(0, n));
      }
      return { antes: ls.slice(0, h), cab, alinh, linhas: linhasT, depois: ls.slice(i) };
    }
    const larguraTexto = (t) => [...t].length;
    function montarTabela(t) {
      const n = t.cab.length;
      // "|" vira "\|"; um "\|" que já vem escapado fica como está (número
      // ímpar de barras invertidas antes). Uma passada só: "a||b" → "a\|\|b".
      const esc = (c) => String(c || "").replace(/\s*\n\s*/g, " ")
        .replace(/(\\*)\|/g, (m, barras) => (barras.length % 2 ? m : barras + "\\|")).trim();
      const cab = t.cab.map(esc), corpo = t.linhas.map((l) => l.map(esc));
      const larg = [];
      for (let j = 0; j < n; j++) larg[j] = Math.max(3, larguraTexto(cab[j] || ""), ...corpo.map((l) => larguraTexto(l[j] || "")));
      const encher = (c, j) => {
        const falta = " ".repeat(larg[j] - larguraTexto(c));
        return t.alinh[j] === "r" ? falta + c : c + falta;
      };
      const linha = (cs) => "| " + cs.map((c, j) => encher(c || "", j)).join(" | ") + " |";
      const sep = "|" + larg.map((w, j) => {
        const a = t.alinh[j];
        if (a === "l") return ":" + "-".repeat(w + 1);
        if (a === "r") return "-".repeat(w + 1) + ":";
        if (a === "c") return ":" + "-".repeat(w) + ":";
        return "-".repeat(w + 2);
      }).join("|") + "|";
      return [...(t.antes || []), linha(cab), sep, ...corpo.map(linha), ...(t.depois || [])];
    }
    // célula: markdown em linha, mais <br> (aceito pelo Pandoc dentro da tabela)
    const celulaHtml = (c, imgs) => emLinha(String(c || ""), imgs).replace(/&lt;br\s*\/?&gt;/gi, "<br>");
    function tabelaHtml(t, imgs) {
      const al = (j) => (t.alinh[j] ? ` style="text-align: ${{ l: "left", r: "right", c: "center" }[t.alinh[j]]}"` : "");
      return "<table><thead><tr>" + t.cab.map((c, j) => `<th${al(j)}>${celulaHtml(c, imgs)}</th>`).join("") + "</tr></thead><tbody>" +
        t.linhas.map((l) => "<tr>" + l.map((c, j) => `<td${al(j)}>${celulaHtml(c, imgs)}</td>`).join("") + "</tr>").join("") +
        "</tbody></table>";
    }

    const RE_ITEM = /^\s*(?:[-*+]|\d+[.)])\s+/;
    function blocosHtml(linhas, imagensConhecidas) {
      let html = "";
      let i = 0;
      while (i < linhas.length) {
        const l = linhas[i];
        if (vazia(l)) { i++; continue; }
        if (abreComentario(l)) {
          while (i < linhas.length && !fechaComentario(linhas[i])) i++;
          i++;
          continue;
        }
        if (/^\s*>/.test(l)) {
          const citacao = [];
          while (i < linhas.length && !vazia(linhas[i]) && (/^\s*>/.test(linhas[i]) || citacao.length)) {
            citacao.push(linhas[i].replace(/^\s*> ?/, ""));
            i++;
            // linha em branco seguida de outra linha com ">": continua a citação
            if (vazia(linhas[i]) && /^\s*>/.test(linhas[i + 1] || "")) { citacao.push(""); i++; }
          }
          html += `<blockquote>${blocosHtml(citacao, imagensConhecidas)}</blockquote>`;
          continue;
        }
        const c = cerca(l);
        if (c) {
          let nivel = 1, j = i + 1;
          for (; j < linhas.length; j++) {
            if (/^\s*:{3,}\s*$/.test(linhas[j])) { if (--nivel === 0) break; }
            else if (cerca(linhas[j])) nivel++;
          }
          html += `<div${atributosHtml(c.tokens, false)}>` +
            blocosHtml(linhas.slice(i + 1, j), imagensConhecidas) + "</div>";
          i = j + 1;
          continue;
        }
        if (RE_ITEM.test(l)) {
          const ordenada = /^\s*\d/.test(l);
          const itens = [];
          while (i < linhas.length) {
            if (vazia(linhas[i])) {
              if (RE_ITEM.test(linhas[i + 1] || "")) { i++; continue; }
              break;
            }
            if (RE_ITEM.test(linhas[i])) itens.push(linhas[i].replace(RE_ITEM, ""));
            else if (itens.length) itens[itens.length - 1] += "\n" + linhas[i].trim();
            i++;
          }
          const tag = ordenada ? "ol" : "ul";
          html += `<${tag}>` + itens.map((t) => `<li>${emLinha(t, imagensConhecidas)}</li>`).join("") + `</${tag}>`;
          continue;
        }
        if (inicioDeTabela(linhas, i)) {
          let j = i;
          while (j < linhas.length && !vazia(linhas[j]) && linhas[j].includes("|")) j++;
          const t = lerTabela(linhas.slice(i, j));
          if (t) { html += tabelaHtml(t, imagensConhecidas); i = j; continue; }
        }
        const h = /^(#{1,6})\s+(.*?)(\s*\{[^}]*\})?\s*$/.exec(l);
        if (h) { html += `<h${h[1].length}>${emLinha(h[2], imagensConhecidas)}</h${h[1].length}>`; i++; continue; }
        const par = [];
        while (i < linhas.length && !vazia(linhas[i]) && !cerca(linhas[i]) && !/^\s*:{3,}\s*$/.test(linhas[i]) && !abreComentario(linhas[i])) par.push(linhas[i++]);
        if (!par.length) { i++; continue; }
        html += `<p>${emLinha(par.join("\n"), imagensConhecidas)}</p>`;
      }
      return html;
    }

