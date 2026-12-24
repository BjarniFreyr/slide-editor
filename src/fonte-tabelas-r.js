  // [src/fonte-tabelas-r.js] Fonte: colunas, ordem e casas decimais das tabelas do R (o encadeamento do chunk e a prévia a partir do catálogo). Sem DOM.
    // ---- o encadeamento do chunk ----------------------------------------------
    //   tab("2a") |>
    //     dplyr::arrange(dplyr::desc(n)) |>      ordem das linhas
    //     head(10) |>                            quantas linhas
    //     dplyr::select(livro, n) |>             colunas, na ordem
    //     kable(digits = c(0, 1))                casas decimais (até)
    // O editor só mexe quando reconhece TODOS os passos entre a função de dados
    // e a que faz a tabela; com um filter(), um mutate() ou um comentário no
    // meio, não dá para saber que colunas chegam ao fim, e o código fica como está.
    const RESERVADAS_R = new Set(["if", "else", "repeat", "while", "function", "for", "next", "break",
      "TRUE", "FALSE", "NULL", "Inf", "NaN", "NA", "NA_integer_", "NA_real_", "NA_character_", "in"]);
    const RE_NOME_R = "(?:`(?:[^`\\\\]|\\\\.)+`|(?:[\\p{L}]|\\.(?!\\d))[\\p{L}\\p{N}._]*)";
    // nome de coluna como se escreve no R: livro, `0–2`, `Capitania do Porto`
    const nomeR = (n) => (/^(?:[A-Za-z]|\.(?![0-9]))[A-Za-z0-9._]*$/.test(n) && !RESERVADAS_R.has(n) ? n
      : "`" + String(n).replace(/\\/g, "\\\\").replace(/`/g, "\\`") + "`");
    function lerNomeR(txt) {
      const s = String(txt).trim();
      if (!new RegExp(`^${RE_NOME_R}$`, "u").test(s)) return null;
      return s[0] === "`" ? s.slice(1, -1).replace(/\\(.)/g, "$1") : (RESERVADAS_R.has(s) ? null : s);
    }

    // os argumentos entre os parênteses `a` e `b`: [{ nome, valor, ini, fim }]
    // (posições no código; nome null: argumento sem nome)
    function argumentosR(cod, a, b) {
      const out = [];
      let nivel = 0, ini = a + 1;
      const fechar = (fim) => {
        const bruto = cod.slice(ini, fim);
        if (bruto.trim()) {
          const m = /^\s*([\p{L}.][\p{L}\p{N}._]*)\s*=(?!=)\s*/u.exec(bruto);
          out.push({ nome: m ? m[1] : null, valor: bruto.slice(m ? m[0].length : 0).trim(), ini, fim });
        }
        ini = fim + 1;
      };
      for (let k = a + 1; k < b; k++) {
        const c = cod[k];
        if (c === '"' || c === "'" || c === "`") {
          k++;
          while (k < b && cod[k] !== c) { if (cod[k] === "\\") k++; k++; }
        } else if ("([{".includes(c)) nivel++;
        else if (")]}".includes(c)) nivel--;
        else if (c === "," && nivel === 0) fechar(k);
      }
      fechar(b);
      return out;
    }

    // ---- arrange(): uma coluna só, crescente ou decrescente ---------------------
    // Porcentagem guardada como texto ("41%") é ordenada pelo número:
    //   arrange(desc(as.numeric(sub("%", "", prop))))
    // e texto, com o locale do catálogo (sem ele, o dplyr põe "Á" depois do "Z").
    function lerOrdemR(args) {
      const soltos = args.filter((x) => x.nome === null), nomeados = args.filter((x) => x.nome !== null);
      if (soltos.length !== 1 || nomeados.some((x) => x.nome !== ".locale")) return null;
      let v = soltos[0].valor, desc = false;
      const d = /^(?:dplyr::)?desc\s*\(([\s\S]*)\)$/.exec(v);
      if (d) { desc = true; v = d[1].trim(); }
      const p = /^as\.numeric\s*\(\s*sub\s*\(\s*"%"\s*,\s*""\s*,([\s\S]*)\)\s*\)$/.exec(v);
      const coluna = lerNomeR(p ? p[1] : v);
      return coluna === null ? null : { coluna, desc };
    }
    // ordem: { coluna, desc, tipo } (tipo da coluna no catálogo)
    function escreverOrdemR(ordem, locale) {
      let x = nomeR(ordem.coluna);
      if (ordem.tipo === "porcento") x = `as.numeric(sub("%", "", ${x}))`;
      if (ordem.desc) x = `dplyr::desc(${x})`;
      return `dplyr::arrange(${x}${ordem.tipo === "texto" && locale ? `, .locale = ${literalR(locale)}` : ""})`;
    }

    // Lê o encadeamento. null: não reconhece tudo. Senão:
    //   { fimDados, passos: [{ tipo, ini, fim, n | colunas | ordem }], tabela: { ini, a, b } }
    // (`ini` de um passo é onde começa o " |> " que o liga ao anterior)
    function lerEncadeamento(cod, funcaoDados, funcoes) {
      const x = argsDeTab(cod, funcaoDados);
      if (!x) return null;
      const lista = (Array.isArray(funcoes) && funcoes.length ? funcoes : FUNCOES_TABELA_R);
      const passos = [], vistos = new Set();
      let p = x.b + 1;
      for (;;) {
        const m = /^\s*(?:\|>|%>%)\s*(?:([\p{L}\p{N}._]+)::)?([\p{L}.][\p{L}\p{N}._]*)\s*\(/u.exec(cod.slice(p));
        if (!m) return null;
        const a = p + m[0].length - 1, b = fechaParentese(cod, a);
        if (b < 0) return null;
        if (lista.includes(m[2])) return { fimDados: x.b + 1, passos, tabela: { ini: p, a, b } };
        const args = argumentosR(cod, a, b), passo = { tipo: m[2], ini: p, fim: b + 1 };
        if (vistos.has(m[2])) return null;
        vistos.add(m[2]);
        if (m[2] === "head") {
          if (args.length !== 1 || (args[0].nome !== null && args[0].nome !== "n") || !/^\d+L?$/.test(args[0].valor)) return null;
          passo.n = parseInt(args[0].valor, 10);
        } else if (m[2] === "select") {
          passo.colunas = args.map((y) => (y.nome === null ? lerNomeR(y.valor) : null));
          if (!passo.colunas.length || passo.colunas.includes(null) || new Set(passo.colunas).size !== passo.colunas.length) return null;
        } else if (m[2] === "arrange") {
          passo.ordem = lerOrdemR(args);
          if (!passo.ordem) return null;
        } else return null;
        passos.push(passo);
        p = b + 1;
      }
    }
    // Muda os passos pedidos; o resto do código fica igual. Em `quer`, uma
    // chave ausente não mexe; null tira o passo:
    //   { ordem: {coluna, desc, tipo}, n: 10, colunas: ["livro", "n"], locale }
    // Um passo mudado vai para o lugar canônico (arrange, head, select): assim
    // dá para ordenar por uma coluna escondida e o head() pega as primeiras
    // linhas já ordenadas.
    function montarEncadeamento(cod, quer, funcaoDados, funcoes) {
      const ler = (c) => lerEncadeamento(c, funcaoDados, funcoes);
      if (!ler(cod)) return null;
      let out = cod;
      const por = (tipo, texto) => {
        let e = ler(out);
        const velho = e.passos.find((s) => s.tipo === tipo);
        if (velho) { out = out.slice(0, velho.ini) + out.slice(velho.fim); e = ler(out); }
        if (texto === null) return;
        const arr = e.passos.find((s) => s.tipo === "arrange");
        const pos = tipo === "arrange" ? e.fimDados : tipo === "head" ? (arr ? arr.fim : e.fimDados) : e.tabela.ini;
        // a mesma ligação (quebra de linha e recuo) do passo que vem depois
        const liga = /^\s*(?:\|>|%>%)\s*/.exec(out.slice(pos))[0];
        out = out.slice(0, pos) + liga + texto + out.slice(pos);
      };
      if (quer.colunas !== undefined) por("select", quer.colunas && `dplyr::select(${quer.colunas.map(nomeR).join(", ")})`);
      if (quer.n !== undefined) por("head", quer.n ? `head(${quer.n})` : null);
      if (quer.ordem !== undefined) por("arrange", quer.ordem && escreverOrdemR(quer.ordem, quer.locale));
      return out;
    }

    // ---- digits = 1 ou digits = c(0, 1): casas decimais, até tantas ------------
    const CASAS_PADRAO_R = 7; // getOption("digits"): sem digits=, o kable arredonda para 7
    function argDigits(cod, funcoes) {
      const m = reChamada(funcoes).exec(cod);
      if (!m) return null;
      const a = m.index + m[0].length - 1, b = fechaParentese(cod, a);
      if (b < 0) return null;
      const args = argumentosR(cod, a, b), k = args.findIndex((x) => x.nome === "digits");
      return { a, b, args, k };
    }
    // { casas: [1] | [0, 1, ...] | null (não há), fixo: há, mas não são só números }
    function lerCasas(cod, funcoes) {
      const x = argDigits(cod, funcoes);
      if (!x || x.k < 0) return { casas: null, fixo: false };
      const m = /^(?:c\s*\(([\d\sL,]*)\)|(\d+)L?)$/.exec(x.args[x.k].valor);
      const casas = m ? (m[2] !== undefined ? [m[2]] : m[1].split(",")).map((s) => parseInt(s, 10)) : [];
      return casas.length && casas.every(Number.isFinite) ? { casas, fixo: false } : { casas: null, fixo: true };
    }
    // casas: uma por coluna que aparece; null tira o digits=
    function montarCasas(cod, casas, funcoes) {
      const x = argDigits(cod, funcoes);
      if (!x) return cod;
      const txt = casas && casas.length
        ? "digits = " + (casas.every((c) => c === casas[0]) ? String(casas[0]) : `c(${casas.join(", ")})`) : null;
      if (x.k < 0) return txt ? inserirArgumento(cod, txt, funcoes) : cod;
      const arg = x.args[x.k];
      if (txt) {
        const bruto = cod.slice(arg.ini, arg.fim);
        return cod.slice(0, arg.ini) + /^\s*/.exec(bruto)[0] + txt + /\s*$/.exec(bruto)[0] + cod.slice(arg.fim);
      }
      // tira também uma das vírgulas (a de antes ou, no primeiro, a de depois)
      if (x.k > 0) return cod.slice(0, arg.ini - 1) + cod.slice(arg.fim);
      if (cod[arg.fim] === ",") return cod.slice(0, arg.ini) + cod.slice(arg.fim + 1).replace(/^\s+/, "");
      return cod.slice(0, arg.ini) + cod.slice(arg.fim);
    }

    // ---- a prévia: o que o R faria com esses passos ------------------------------
    // Catálogo (campos opcionais; sem eles a prévia espera o próximo render):
    //   tabela.tipos    por coluna: numero, inteiro, ano, texto, porcento, fator, data, logico
    //   tabela.valores  por coluna: os números crus (ou o código do fator); null nas outras
    //   catalogo.decimal, .milhar, .na, .locale
    // round() do R (>= 4.0): dos dois candidatos com essas casas, o mais perto;
    // no empate, o de último algarismo par (12,5 → 12)
    function arredondarR(v, casas) {
      const x = Math.abs(v), f = 10 ** casas, i = Math.floor(x * f);
      const baixo = i / f, cima = Math.ceil(x * f) / f;
      const db = x - baixo, dc = cima - x;
      const r = db < dc || (db === dc && i % 2 === 0) ? baixo : cima;
      return v < 0 && r ? -r : r;
    }
    const casasDe = (v) => { const m = /\.(\d+)$/.exec(Number(v.toPrecision(7)).toFixed(12).replace(/0+$/, "")); return m ? m[1].length : 0; };
    // uma coluna de números como o kable a escreve: todas as células com as
    // casas de que a mais longa precisa (até 7 algarismos significativos)
    function formatarColunaR(valores, casas, marcas = {}) {
      const arred = valores.map((v) => (v === null ? null : arredondarR(v, casas)));
      const n = Math.max(0, ...arred.filter((v) => v !== null).map(casasDe));
      return arred.map((v) => {
        if (v === null) return marcas.na !== undefined ? marcas.na : "NA";
        const [int, dec] = Math.abs(v).toFixed(n).split(".");
        return (v < 0 ? "-" : "") + (marcas.milhar ? int.replace(/\B(?=(\d{3})+$)/g, marcas.milhar) : int) + (dec ? (marcas.decimal || ".") + dec : "");
      });
    }
    const temCasas = (tipo) => tipo === "numero" || tipo === "ano";
    // A tabela do catálogo com a ordem, as linhas, as colunas e as casas do
    // código. → outra tabela no mesmo formato, com `indices` (as colunas de
    // origem) e `parcial` (algo só aparece certo depois de renderizar).
    function aplicarEncadeamento(it, passos, casas, cat = {}) {
      let linhas = it.linhas.map((_, i) => i), total = it.n_linhas, parcial = false;
      let indices = it.colunas.map((_, j) => j);
      const tipos = it.tipos || [], valores = it.valores || [];
      for (const p of passos) {
        if (p.tipo === "head") { total = Math.min(total, p.n); linhas = linhas.slice(0, p.n); }
        else if (p.tipo === "select") {
          indices = p.colunas.map((c) => it.colunas.indexOf(c));
          if (indices.includes(-1)) return null;
        } else if (p.tipo === "arrange") {
          const j = it.colunas.indexOf(p.ordem.coluna);
          if (j < 0) return null;
          // sem os tipos ou sem todas as linhas, não dá para saber a ordem
          if (!it.tipos || linhas.length < total) { parcial = true; continue; }
          const cel = (i) => it.linhas[i][j];
          const chave = valores[j] ? (i) => valores[j][i] : tipos[j] === "porcento"
            ? (i) => (/\d/.test(cel(i)) ? parseFloat(cel(i)) : null)
            : (i) => (cel(i) === cat.na ? null : cel(i));
          const comparar = (x, y) => (typeof x === "string" ? (cat.locale && tipos[j] === "texto" ? x.localeCompare(y, cat.locale) : x < y ? -1 : x > y ? 1 : 0) : x - y);
          const s = p.ordem.desc ? -1 : 1;
          linhas = linhas.slice().sort((a, b) => {
            const x = chave(a), y = chave(b);
            if (x === null || y === null) return (x === null) - (y === null); // NA no fim, sempre
            return s * comparar(x, y);
          });
        }
      }
      const cols = indices.map((j, k) => {
        const casa = casas ? casas[k % casas.length] : CASAS_PADRAO_R;
        if (valores[j] && ["numero", "inteiro", "ano"].includes(tipos[j])) {
          return formatarColunaR(linhas.map((i) => valores[j][i]), casa, tipos[j] === "ano" ? Object.assign({}, cat, { milhar: "" }) : cat);
        }
        if (casas && !it.tipos) parcial = true;
        return linhas.map((i) => it.linhas[i][j]);
      });
      return Object.assign({}, it, {
        indices, parcial, n_linhas: total,
        colunas: indices.map((j) => it.colunas[j]),
        alinh: indices.map((j) => it.alinh[j] || "l").join(""),
        tipos: it.tipos ? indices.map((j) => tipos[j]) : undefined,
        valores: undefined,
        linhas: linhas.map((_, i) => cols.map((c) => c[i])),
      });
    }

    // ---- colar células (Excel, LibreOffice) ---------------------------------------
    // a matriz de células do texto colado, ou null se é um texto comum (sem
    // tabulação nem quebra de linha), que deve entrar onde está o cursor
    function celulasColadas(txt) {
      const limpo = String(txt || "").replace(/\r/g, "").replace(/\n$/, "");
      return /[\t\n]/.test(limpo) ? limpo.split("\n").map((l) => l.split("\t")) : null;
    }
