// Testes das tabelas do R (v1.1.0): colunas, ordem, linhas e casas decimais no
// código do chunk, e a prévia a partir do catálogo.
//   node --test tests/*.test.js
const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const Fonte = require("../_extensions/slide-editor/slide-editor.js");

const base = 'tab("2a") |>\n  kable(align = "lr")';
const montar = (cod, quer) => Fonte.montarEncadeamento(cod, quer);

describe("encadeamento do chunk", () => {
  test("põe arrange, head e select no lugar certo e na mesma forma", () => {
    const cod = montar(base, { colunas: ["livro", "n"], n: 10, ordem: { coluna: "n", desc: true, tipo: "inteiro" } });
    assert.equal(cod, 'tab("2a") |>\n  dplyr::arrange(dplyr::desc(n)) |>\n  head(10) |>\n  dplyr::select(livro, n) |>\n  kable(align = "lr")');
    const e = Fonte.lerEncadeamento(cod);
    assert.deepEqual(e.passos.map((p) => p.tipo), ["arrange", "head", "select"]);
    assert.deepEqual(e.passos[0].ordem, { coluna: "n", desc: true });
    assert.equal(e.passos[1].n, 10);
    assert.deepEqual(e.passos[2].colunas, ["livro", "n"]);
  });
  test("tirar os passos devolve o código de antes, byte por byte", () => {
    for (const c of [base, base.replace(/\n/g, "\r\n"), 'tab("2a") |> kable()', 'tab("2a") %>%\n    knitr::kable()']) {
      const com = montar(c, { colunas: ["a"], n: 3, ordem: { coluna: "b", desc: false, tipo: "texto" } });
      assert.notEqual(com, c);
      assert.equal(montar(com, { colunas: null, n: null, ordem: null }), c);
    }
  });
  test("chave ausente não mexe; um passo mudado vai para o lugar canônico", () => {
    const c = 'tab("1") |> select(a, b) |> head(5) |> kable()';
    assert.equal(montar(c, {}), c);
    assert.equal(montar(c, { ordem: { coluna: "z", desc: false, tipo: "inteiro" } }), 'tab("1") |> dplyr::arrange(z) |> select(a, b) |> head(5) |> kable()');
    assert.equal(montar(c, { colunas: ["b"] }), 'tab("1") |> head(5) |> dplyr::select(b) |> kable()');
  });
  test("não reconhece (e não mexe) quando há outros passos, comentários ou seleção não literal", () => {
    for (const c of ['tab("1") |> filter(n > 1) |> kable()', 'tab("1") |> # nota\n  kable()', 'tab("1") |> select(-a) |> kable()',
      'tab("1") |> select(novo = a) |> kable()', 'tab("1") |> select(starts_with("a")) |> kable()', 'tab("1") |> arrange(a, b) |> kable()',
      'tab("1") |> head(-2) |> kable()', 'tab("1") |> head(5) |> head(2) |> kable()', "kable(x)", 'tab("1")']) {
      assert.equal(Fonte.lerEncadeamento(c), null, c);
      assert.equal(montar(c, { n: 2 }), null, c);
    }
  });
  test("nomes que não são sintáticos vão entre crases, e voltam", () => {
    const nomes = ["0–2", "Capitania do Porto", "id.x", "if", "presidência", "a`b", "_x", ".2a"];
    const cod = montar(base, { colunas: nomes });
    assert.ok(cod.includes("`0–2`, `Capitania do Porto`, id.x, `if`, `presidência`, `a\\`b`, `_x`, `.2a`"), cod);
    assert.deepEqual(Fonte.lerEncadeamento(cod).passos[0].colunas, nomes);
    assert.equal(Fonte.lerNomeR("província"), "província");
    assert.equal(Fonte.lerNomeR("a:b"), null);
  });
  test("ordem: porcentagem em texto pelo número; texto com o locale do catálogo", () => {
    const p = montar(base, { ordem: { coluna: "prop", desc: true, tipo: "porcento" }, locale: "pt" });
    assert.ok(p.includes('dplyr::arrange(dplyr::desc(as.numeric(sub("%", "", prop))))'), p);
    assert.deepEqual(Fonte.lerEncadeamento(p).passos[0].ordem, { coluna: "prop", desc: true });
    const tx = montar(base, { ordem: { coluna: "livro", desc: false, tipo: "texto" }, locale: "pt" });
    assert.ok(tx.includes('dplyr::arrange(livro, .locale = "pt")'), tx);
    assert.deepEqual(Fonte.lerEncadeamento(tx).passos[0].ordem, { coluna: "livro", desc: false });
  });
});

describe("casas decimais (digits=)", () => {
  test("lê número, vetor e o que não é literal", () => {
    assert.deepEqual(Fonte.lerCasas("kable(x, digits = 2)"), { casas: [2], fixo: false });
    assert.deepEqual(Fonte.lerCasas("kable(x, digits = c(0, 1L))"), { casas: [0, 1], fixo: false });
    assert.deepEqual(Fonte.lerCasas("kable(x, digits = casas)"), { casas: null, fixo: true });
    assert.deepEqual(Fonte.lerCasas("kable(format(x, digits = 2))"), { casas: null, fixo: false }, "o digits de outra função não conta");
  });
  test("põe, troca e tira", () => {
    const c = 'x |> kable(col.names = c("a", "b"), escape = FALSE)';
    const com = Fonte.montarCasas(c, [0, 1]);
    assert.equal(com, 'x |> kable(digits = c(0, 1), col.names = c("a", "b"), escape = FALSE)');
    assert.equal(Fonte.montarCasas(com, [2, 2]), 'x |> kable(digits = 2, col.names = c("a", "b"), escape = FALSE)');
    assert.equal(Fonte.montarCasas(com, null), c);
    assert.equal(Fonte.montarCasas("kable(x,\n  digits = 3)", null), "kable(x)");
    assert.equal(Fonte.montarCasas("kable(digits = 3)", null), "kable()");
    assert.equal(Fonte.montarCasas(c, null), c);
  });
  test("col.names numa variável fica marcado como fixo", () => {
    assert.equal(Fonte.lerChunkTabela("kable(x, col.names = nomes)").nomesFixos, true);
    assert.equal(Fonte.lerChunkTabela('kable(x, col.names = c("a"))').nomesFixos, false);
  });
});

describe("prévia a partir do catálogo", () => {
  const cat = { decimal: ",", milhar: ".", na: "—", locale: "pt" };
  const it = {
    colunas: ["livro", "n", "media", "prop", "ano"], alinh: "lrrlr", n_linhas: 4,
    tipos: ["texto", "inteiro", "numero", "porcento", "ano"],
    linhas: [["Zebra", "1.200", "12,50", "9%", "1852"], ["Água", "3", "—", "100%", "1860"], ["Barco", "20", "0,25", "—", "1855"], ["—", "7", "3,00", "41%", "1851"]],
    valores: [null, [1200, 3, 20, 7], [12.5, null, 0.25, 3], null, [1852, 1860, 1855, 1851]],
  };
  const ver = (cod) => Fonte.aplicarEncadeamento(it, Fonte.lerEncadeamento(cod).passos, Fonte.lerCasas(cod).casas, cat);
  const col = (v, j) => v.linhas.map((l) => l[j]);

  test("sem passos, é a própria tabela", () => {
    assert.deepEqual(ver('tab("1") |> kable()').linhas, it.linhas);
  });
  test("colunas, ordem por coluna escondida e head", () => {
    const v = ver('tab("1") |> arrange(desc(n)) |> head(2) |> select(ano, livro) |> kable()');
    assert.deepEqual(v.linhas, [["1852", "Zebra"], ["1855", "Barco"]]);
    assert.equal(v.n_linhas, 2);
    assert.equal(v.alinh, "rl");
    assert.deepEqual(v.indices, [4, 0]);
    assert.equal(v.parcial, false);
  });
  test("NA fica no fim nos dois sentidos; acentos e porcentagens na ordem certa", () => {
    assert.deepEqual(col(ver('tab("1") |> arrange(livro) |> kable()'), 0), ["Água", "Barco", "Zebra", "—"]);
    assert.deepEqual(col(ver('tab("1") |> arrange(desc(livro)) |> kable()'), 0), ["Zebra", "Barco", "Água", "—"]);
    assert.deepEqual(col(ver('tab("1") |> arrange(desc(as.numeric(sub("%", "", prop)))) |> kable()'), 3), ["100%", "41%", "9%", "—"]);
  });
  test("casas decimais como no R: empate vai para o par; ano sem ponto de milhar", () => {
    assert.deepEqual(col(ver('tab("1") |> kable(digits = 1)'), 2), ["12,5", "—", "0,2", "3,0"]);
    assert.deepEqual(col(ver('tab("1") |> kable(digits = 0)'), 2), ["12", "—", "0", "3"]);
    assert.deepEqual(col(ver('tab("1") |> kable(digits = 0)'), 1), ["1.200", "3", "20", "7"]);
    assert.deepEqual(col(ver('tab("1") |> kable(digits = 0)'), 4), ["1852", "1860", "1855", "1851"]);
  });
  test("arredondarR nos casos que o toFixed erra (conferidos no R 4.6)", () => {
    const casos = [[46.65, 1, 46.6], [46.650000000000006, 1, 46.7], [0.15, 1, 0.1], [2.5, 0, 2], [3.5, 0, 4], [-0.05, 1, 0], [-1.25, 1, -1.2], [1864, 0, 1864], [24.177419, 7, 24.177419]];
    for (const [v, c, r] of casos) assert.equal(Fonte.arredondarR(v, c), r, `round(${v}, ${c})`);
  });
  test("catálogo incompleto ou antigo: não inventa a ordem, avisa", () => {
    const cod = 'tab("1") |> arrange(n) |> kable()', passos = Fonte.lerEncadeamento(cod).passos;
    const longa = Fonte.aplicarEncadeamento(Object.assign({}, it, { n_linhas: 50 }), passos, null, cat);
    assert.equal(longa.parcial, true);
    assert.deepEqual(longa.linhas, it.linhas);
    const { tipos, valores, ...antigo } = it;
    assert.equal(Fonte.aplicarEncadeamento(antigo, passos, null, {}).parcial, true);
    assert.equal(Fonte.aplicarEncadeamento(antigo, [], [1], {}).parcial, true);
  });
  test("coluna que não existe mais: null", () => {
    assert.equal(ver('tab("1") |> select(sumiu) |> kable()'), null);
  });
});

describe("colar células", () => {
  test("texto comum (mesmo com a letra b) não é um bloco de células", () => {
    assert.equal(Fonte.celulasColadas("bordo"), null);
    assert.equal(Fonte.celulasColadas("bordo\r\n"), null);
    assert.equal(Fonte.celulasColadas(""), null);
  });
  test("tabulação ou quebra de linha: matriz", () => {
    assert.deepEqual(Fonte.celulasColadas("a\tb\r\nc\td\r\n"), [["a", "b"], ["c", "d"]]);
    assert.deepEqual(Fonte.celulasColadas("a\nb"), [["a"], ["b"]]);
  });
});
