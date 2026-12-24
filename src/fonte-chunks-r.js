  // [src/fonte-chunks-r.js] Fonte: leitura e escrita do código de chunks do R que fazem tabela (col.names, align, head). Sem DOM.
    // ---- chunks do R que fazem tabela ---------------------------------------
    // Mexem só no texto do código; o editor usa para mudar títulos das colunas
    // (col.names), alinhamento (align) e o head(n) de um chunk.
    // `funcoes`: as funções do R que fazem a tabela (no YAML,
    // slide-editor: r-table-functions:); padrão: kable.
    // `funcaoDados`: a função que busca os dados (a do catálogo de tabelas,
    // em que o head(n) é posto logo depois); padrão: tab.
    const FUNCOES_TABELA_R = Object.freeze(["kable"]);
    const FUNCAO_DADOS_R = "tab";
    const escaparRegex = (t) => String(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // a chamada de uma das funções da lista; vale knitr::kable( e nomes com
    // ponto (minha.tabela), mas não um nome maior que termina igual (xkable)
    function reChamada(funcoes) {
      const lista = (Array.isArray(funcoes) && funcoes.length ? funcoes : FUNCOES_TABELA_R).map(escaparRegex);
      return new RegExp(`(?<![\\w.])(${lista.join("|")})\\s*\\(`);
    }
    const RE_CHUNK_R = /^\s*(`{3,})[ \t]*\{r\b[^}\n]*\}[ \t]*\n[\s\S]*?\n[ \t]*\1[ \t]*(?=\n|$)/;
    const ehChunk = (t) => typeof t === "string" && RE_CHUNK_R.test(t);
    function depoisDoChunk(t) { const m = RE_CHUNK_R.exec(t || ""); return m ? t.slice(m[0].length) : ""; }
    const RE_LITERAL_R = /"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/g;
    const lerLiteralR = (m) => (m[1] !== undefined ? m[1] : m[2]).replace(/\\(.)/g, "$1");
    const literalR = (t) => '"' + String(t).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
    const RE_ALINH_R = /\balign\s*=\s*(["'])([^"']*)\1/;
    // onde fecha o parêntese aberto em `i` (pulando os textos entre aspas)
    function fechaParentese(cod, i) {
      let nivel = 0;
      for (let k = i; k < cod.length; k++) {
        const c = cod[k];
        if (c === '"' || c === "'" || c === "`") {
          k++;
          while (k < cod.length && cod[k] !== c) { if (cod[k] === "\\") k++; k++; }
          continue;
        }
        if (c === "(") nivel++;
        else if (c === ")" && --nivel === 0) return k;
      }
      return -1;
    }
    function lerChunkTabela(cod, funcoes) {
      const res = { chamada: reChamada(funcoes).test(cod), nomes: null, nomesLiterais: false, nomesFixos: false, trechoNomes: null, alinh: null, alinhFixo: false };
      const m = /col\.names\s*=\s*c\s*\(/.exec(cod);
      if (m) {
        const a = m.index + m[0].length - 1, b = fechaParentese(cod, a);
        if (b > a) {
          const dentro = cod.slice(a + 1, b);
          res.nomes = [...dentro.matchAll(RE_LITERAL_R)].map(lerLiteralR);
          res.nomesLiterais = dentro.replace(RE_LITERAL_R, "").replace(/[\s,]/g, "") === "";
          res.trechoNomes = { a, b };
        }
      }
      // col.names = uma variável: os títulos ficam como estão
      res.nomesFixos = !res.trechoNomes && /\bcol\.names\s*=/.test(cod);
      const al = RE_ALINH_R.exec(cod);
      if (al) res.alinh = al[2];
      // align = c("l", "r") ou uma variável: o alinhamento fica como está
      else res.alinhFixo = /\balign\s*=/.test(cod);
      return res;
    }
    function inserirArgumento(cod, arg, funcoes) {
      const m = reChamada(funcoes).exec(cod);
      if (!m) return cod;
      const p = m.index + m[0].length;
      return cod.slice(0, p) + arg + (/^\s*\)/.test(cod.slice(p)) ? "" : ", ") + cod.slice(p);
    }
    // o código do chunk com os títulos e o alinhamento novos (null: não mexe)
    function montarChunkTabela(cod, nomes, alinh, funcoes) {
      let out = cod;
      if (nomes) {
        const info = lerChunkTabela(out, funcoes);
        if (info.trechoNomes && info.nomesLiterais && info.nomes.length === nomes.length) {
          // troca cada texto no lugar, mantendo as quebras de linha do código
          let k = 0;
          const { a, b } = info.trechoNomes;
          out = out.slice(0, a + 1) + out.slice(a + 1, b).replace(RE_LITERAL_R, () => literalR(nomes[k++])) + out.slice(b);
        } else if (info.trechoNomes) {
          const { a, b } = info.trechoNomes;
          out = out.slice(0, a + 1) + nomes.map(literalR).join(", ") + out.slice(b);
        } else out = inserirArgumento(out, `col.names = c(${nomes.map(literalR).join(", ")})`, funcoes);
      }
      if (alinh) {
        const al = RE_ALINH_R.exec(out);
        out = al ? out.slice(0, al.index) + `align = "${alinh}"` + out.slice(al.index + al[0].length) : inserirArgumento(out, `align = "${alinh}"`, funcoes);
      }
      return out;
    }
    function argsDeTab(cod, funcaoDados = FUNCAO_DADOS_R) {
      const m = new RegExp(`(?<![\\w.])${escaparRegex(funcaoDados || FUNCAO_DADOS_R)}\\s*\\(`).exec(cod || "");
      if (!m) return null;
      const a = m.index + m[0].length - 1, b = fechaParentese(cod, a);
      if (b < 0) return null;
      return { b, literais: [...cod.slice(a + 1, b).matchAll(RE_LITERAL_R)].map(lerLiteralR) };
    }
    const RE_HEAD_R = /\bhead\s*\(\s*(?:n\s*=\s*)?(\d+)L?\s*\)/;
    const lerHead = (cod) => { const m = RE_HEAD_R.exec(cod || ""); return m ? +m[1] : null; };
    // põe, troca ou tira o head(n) logo depois do tab(...); null: não sabe
    function montarHead(cod, n, funcaoDados) {
      const m = RE_HEAD_R.exec(cod);
      if (m) {
        if (n) return cod.slice(0, m.index) + `head(${n})` + cod.slice(m.index + m[0].length);
        const resto = cod.slice(m.index + m[0].length), p = /^\s*\|>\s*/.exec(resto);
        return p ? cod.slice(0, m.index) + resto.slice(p[0].length) : null;
      }
      const x = argsDeTab(cod, funcaoDados);
      if (!x) return null;
      const p = /^[ \t]*\|>[ \t]*(\n([ \t]*))?/.exec(cod.slice(x.b + 1));
      if (!p) return null;
      if (!n) return cod;
      const ins = x.b + 1 + p[0].length;
      return cod.slice(0, ins) + `head(${n}) |>` + (p[1] ? "\n" + p[2] : " ") + cod.slice(ins);
    }

    // ---- cópias -------------------------------------------------------------
    // tira o recuo comum a todas as linhas (um bloco que estava dentro de uma
    // lista e vai para o slide: com 4 espaços, viraria código)
    function semRecuo(texto) {
      const ls = linhasDe(texto || "");
      const n = Math.min(...ls.filter((l) => !vazia(l)).map((l) => /^ */.exec(l)[0].length));
      return Number.isFinite(n) && n > 0 ? ls.map((l) => l.slice(Math.min(n, /^ */.exec(l)[0].length))).join("\n") : ls.join("\n");
    }
    // tira o nome dos chunks ({r nome} e #| label:): dois iguais no mesmo
    // .qmd param o render
    function semNomesDeChunk(texto) {
      let cerca = null;
      const out = [];
      for (const l of linhasDe(texto || "")) {
        if (cerca) {
          if (new RegExp("^\\s*" + cerca + "`*\\s*$").test(l)) cerca = null;
          else if (/^\s*(?:#|\/\/|--|%%)\|\s*label\s*:/.test(l)) continue;
          out.push(l);
          continue;
        }
        const m = /^(\s*(`{3,})\s*\{[A-Za-z]\w*)(.*)$/.exec(l);
        if (m) { cerca = m[2]; out.push(m[1] + m[3].replace(/^(?:\s+|\s*,\s*)[^\s,=}]+\s*(?=[,}])/, "")); } else out.push(l);
      }
      return out.join("\n");
    }
