// Testes da camada Fonte (texto do .qmd), sem navegador.
// Run from the repository root:
//   node --test tests/*.test.js
"use strict";

const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const Fonte = require(path.join(__dirname, "..", "_extensions", "slide-editor", "slide-editor.js"));
// as mensagens de Fonte.aplicar() conferidas aqui são as em português
// (as em inglês, o padrão, estão em i18n.test.js)
Fonte.I18N.definirIdioma("pt");

const qmd = (...ls) => ls.join("\n");

// ---------------------------------------------------------------------------
describe("atributos: lerAtributos, valor, definir", () => {
  test("lê #id, .classes, chave=valor e valores com aspas", () => {
    const t = Fonte.lerAtributos('#a .nota .absolute left=10px top="20 px" style="color: red; z-index: 2"');
    assert.deepEqual(t, ["#a", ".nota", ".absolute", "left=10px", 'top="20 px"', 'style="color: red; z-index: 2"']);
    assert.equal(Fonte.valor(t, "left"), "10px");
    assert.equal(Fonte.valor(t, "top"), "20 px");
    assert.equal(Fonte.valor(t, "style"), "color: red; z-index: 2");
    assert.equal(Fonte.valor(t, "width"), null);
  });

  test("lerAtributos de vazio ou undefined devolve lista vazia", () => {
    assert.deepEqual(Fonte.lerAtributos(""), []);
    assert.deepEqual(Fonte.lerAtributos(undefined), []);
  });

  test("valor tira aspas simples e desfaz \\\" dentro de aspas duplas", () => {
    const t = Fonte.lerAtributos("a='x y' b=\"diz \\\"oi\\\"\"");
    assert.equal(Fonte.valor(t, "a"), "x y");
    assert.equal(Fonte.valor(t, "b"), 'diz "oi"');
  });

  test("definir troca no lugar, acrescenta no fim e remove com null", () => {
    const t = [".absolute", "left=10px", "top=5px"];
    assert.deepEqual(Fonte.definir(t, "left", "30px"), [".absolute", "left=30px", "top=5px"]);
    assert.deepEqual(Fonte.definir(t, "width", 200), [".absolute", "left=10px", "top=5px", "width=200"]);
    assert.deepEqual(Fonte.definir(t, "top", null), [".absolute", "left=10px"]);
    assert.deepEqual(Fonte.definir(t, "nada", undefined), t);
    assert.deepEqual(t, [".absolute", "left=10px", "top=5px"], "não muda a lista original");
  });

  test("definir põe aspas quando o valor tem espaço, aspas, chaves ou é vazio", () => {
    assert.deepEqual(Fonte.definir([], "recorte", "1 2 3 4"), ['recorte="1 2 3 4"']);
    assert.deepEqual(Fonte.definir([], "alt", ""), ['alt=""']);
    assert.deepEqual(Fonte.definir([], "t", 'a"b'), ['t="a\\"b"']);
    const ida = Fonte.definir([], "t", 'a "b" c');
    assert.equal(Fonte.valor(ida, "t"), 'a "b" c', "ida e volta");
  });

  test("porClasse põe a classe depois do #id e das outras classes; tirarClasse tira", () => {
    assert.deepEqual(Fonte.porClasse(["#x", ".a", "left=1"], "absolute"), ["#x", ".a", ".absolute", "left=1"]);
    assert.deepEqual(Fonte.porClasse([".absolute"], "absolute"), [".absolute"]);
    assert.deepEqual(Fonte.tirarClasse([".a", ".b"], "a"), [".b"]);
  });
});

describe("estilo: estiloLer, estiloProp, estiloCom", () => {
  test("estiloCom acrescenta, troca e remove, sempre terminando com ;", () => {
    assert.equal(Fonte.estiloCom("color: red", "z-index", 2), "color: red; z-index: 2;");
    assert.equal(Fonte.estiloCom("color: red; z-index: 2;", "z-index", 5), "color: red; z-index: 5;");
    assert.equal(Fonte.estiloCom("color: red; z-index: 2;", "z-index", null), "color: red;");
    assert.equal(Fonte.estiloCom("z-index: 2", "z-index", null), null, "sem nada sobra null");
    assert.equal(Fonte.estiloCom(null, "position", "relative"), "position: relative;");
  });

  test("estiloProp acha a propriedade sem diferenciar maiúsculas no nome", () => {
    assert.equal(Fonte.estiloProp("Color: Red; Z-Index: 3", "z-index"), "3");
    assert.equal(Fonte.estiloProp("color: red", "z-index"), null);
  });
});

// ---------------------------------------------------------------------------
describe("cerca (abertura de bloco :::)", () => {
  test("lê atributos entre chaves e remonta mantendo os dois-pontos", () => {
    const c = Fonte.cerca("::: {.nota .absolute left=10px}");
    assert.deepEqual(c.tokens, [".nota", ".absolute", "left=10px"]);
    assert.equal(c.montar(Fonte.definir(c.tokens, "left", "20px")), "::: {.nota .absolute left=20px}");
  });

  test("aceita ::: nome e mais dois-pontos", () => {
    const c = Fonte.cerca(":::: transcricao");
    assert.deepEqual(c.tokens, [".transcricao"]);
    assert.equal(c.montar(c.tokens), ":::: {.transcricao}");
  });

  test("fechamento e linhas comuns não são cerca", () => {
    assert.equal(Fonte.cerca(":::"), null);
    assert.equal(Fonte.cerca("texto"), null);
    assert.equal(Fonte.cerca(undefined), null);
  });
});

// ---------------------------------------------------------------------------
describe("imagens e montarImagem", () => {
  test("acha várias imagens na linha, com posição, src, título e atributos", () => {
    const l = 'Antes ![a](x.png){width=10} meio ![b [c]](<y z.svg> "Tít"){.r-stretch} fim';
    const ims = Fonte.imagens(l);
    assert.equal(ims.length, 2);
    assert.equal(ims[0].src, "x.png");
    assert.deepEqual(ims[0].tokens, ["width=10"]);
    assert.equal(l.slice(ims[0].ini, ims[0].fim), "![a](x.png){width=10}");
    assert.equal(ims[1].alt, "b [c]");
    assert.equal(ims[1].src, "<y z.svg>");
    assert.equal(ims[1].titulo, ' "Tít"');
    assert.equal(Fonte.srcLimpo(ims[1].src), "y z.svg");
  });

  test("montarImagem troca atributos e src, mantendo alt e título", () => {
    const [im] = Fonte.imagens('![alt](a.png "t"){.r-stretch}');
    assert.equal(Fonte.montarImagem(im, [".absolute", "left=1"]), '![alt](a.png "t"){.absolute left=1}');
    assert.equal(Fonte.montarImagem(im, im.tokens, "b.png"), '![alt](b.png "t"){.r-stretch}');
  });

  test("montarImagem sem atributos: só põe {} se a imagem já tinha chaves", () => {
    const [semChaves] = Fonte.imagens("![](a.png)");
    assert.equal(Fonte.montarImagem(semChaves, []), "![](a.png)");
    const [comChaves] = Fonte.imagens("![](a.png){}");
    assert.equal(Fonte.montarImagem(comChaves, []), "![](a.png){}");
  });

  test("srcEscrito põe <> em caminho com espaço ou parênteses", () => {
    assert.equal(Fonte.srcEscrito("a b.png"), "<a b.png>");
    assert.equal(Fonte.srcEscrito("ab.png"), "ab.png");
  });
});

// ---------------------------------------------------------------------------
describe("relocar", () => {
  const linhas = ["a", "b", "c", "b", "c", "d"];
  test("acha no lugar esperado", () => {
    assert.equal(Fonte.relocar(linhas, 3, ["b", "c"]), 3);
  });
  test("procura o mais próximo quando o trecho mudou de linha", () => {
    assert.equal(Fonte.relocar(linhas, 4, ["b", "c"]), 3);
    assert.equal(Fonte.relocar(linhas, 0, ["b", "c"]), 1);
  });
  test("devolve -1 quando o trecho não existe mais", () => {
    assert.equal(Fonte.relocar(linhas, 1, ["b", "x"]), -1);
  });
});

// ---------------------------------------------------------------------------
describe("aplicar", () => {
  const base = qmd(
    "---",
    "title: x",
    "---",
    "",
    "## Um",
    "",
    "::: {.nota .absolute left=10px}",
    "Texto da nota.",
    ":::",
    "",
    "<!-- comentário que deve ficar -->",
    "",
    "Parágrafo solto.",
    "",
    "## Dois",
    "",
    "Fim.",
    "",
  );
  const L = base.split("\n");

  test("mudança de linha (atributos), sem mexer no resto", () => {
    const res = Fonte.aplicar(base, [{
      tipo: "linha", id: "d", ini: 6, bloco: [L[6]],
      nova: (x) => Fonte.cerca(x).montar([".nota", ".absolute", "left=99px"]),
    }]);
    assert.equal(res.falhas.length, 0);
    const out = res.texto.split("\n");
    assert.equal(out[6], "::: {.nota .absolute left=99px}");
    assert.equal(out.filter((l, i) => l !== L[i]).length, 1, "só uma linha mudou");
    assert.ok(res.texto.includes("<!-- comentário que deve ficar -->"));
  });

  test("corpo de um ::: e trocar um trecho, com posições acompanhadas", () => {
    const res = Fonte.aplicar(base, [
      { tipo: "corpo", id: "d", ini: 6, fim: 8, bloco: L.slice(6, 9), novas: ["Linha 1.", "", "Linha 2."] },
      { tipo: "trocar", id: "p", ini: 12, fim: 12, bloco: [L[12]], novas: ["Outro parágrafo."] },
    ], [
      { id: "d", ini: 6, fim: 8, bloco: L.slice(6, 9) },
      { id: "s2", ini: 14, fim: 14, bloco: [L[14]] },
    ]);
    assert.equal(res.falhas.length, 0);
    const out = res.texto.split("\n");
    assert.deepEqual(out.slice(6, 11), ["::: {.nota .absolute left=10px}", "Linha 1.", "", "Linha 2.", ":::"]);
    assert.deepEqual(res.posicoes.get("d"), { ini: 6, fim: 10 });
    assert.equal(out[res.posicoes.get("s2").ini], "## Dois", "o título do slide seguinte foi acompanhado");
    assert.ok(out.includes("Outro parágrafo."));
  });

  test("apagar leva junto uma linha em branco", () => {
    const res = Fonte.aplicar(base, [{ tipo: "apagar", id: "p", ini: 12, fim: 12, bloco: [L[12]] }]);
    assert.equal(res.falhas.length, 0);
    assert.ok(!res.texto.includes("Parágrafo solto."));
    assert.ok(!/\n\n\n/.test(res.texto), "sem três quebras seguidas");
  });

  test("inserir no fim do slide e antes do slide, com linhas em branco em volta", () => {
    const res = Fonte.aplicar(base, [
      { tipo: "inserir", id: "n1", ordem: 1, ancora: { ini: 4, bloco: [L[4]], slide: true }, novas: ["::: {.absolute}", "Novo", ":::"] },
      { tipo: "inserir", id: "n2", ordem: 2, peso: 1, ancora: { ini: 14, bloco: [L[14]], slide: true, antes: true }, novas: ["## Novo slide"] },
    ]);
    assert.equal(res.falhas.length, 0);
    const out = res.texto.split("\n");
    const p1 = res.inseridos.get("n1");
    assert.deepEqual(out.slice(p1.ini, p1.fim + 1), ["::: {.absolute}", "Novo", ":::"]);
    assert.ok(p1.ini < out.indexOf("## Dois"));
    assert.ok(p1.ini > out.indexOf("Parágrafo solto."), "no fim do slide Um");
    const p2 = res.inseridos.get("n2");
    assert.equal(out[p2.ini], "## Novo slide");
    assert.equal(out[p2.ini - 1], "", "linha em branco antes");
    assert.equal(out[p2.ini + 1], "", "linha em branco depois");
    assert.ok(p2.ini < out.indexOf("## Dois"));
  });

  test("trecho que mudou no .qmd vira falha e nada é estragado", () => {
    const muds = [
      { tipo: "trocar", id: "x", ini: 12, fim: 12, bloco: ["Este texto não existe."], novas: ["Novo"] },
      { tipo: "linha", id: "t", ini: 16, bloco: [L[16]], nova: () => "Fim!" },
    ];
    const res = Fonte.aplicar(base, muds);
    assert.equal(res.falhas.length, 1);
    assert.equal(res.falhas[0].id, "x");
    assert.match(res.falhas[0].falhou, /mudou/);
    assert.ok(res.texto.includes("Fim!"), "a outra mudança foi aplicada");
    assert.ok(!res.texto.includes("Novo"));
  });

  test("trecho que mudou de linha é achado pelo conteúdo", () => {
    const deslocado = "Linha nova no topo\n" + base;
    const res = Fonte.aplicar(deslocado, [{ tipo: "trocar", id: "p", ini: 12, fim: 12, bloco: [L[12]], novas: ["Trocado."] }]);
    assert.equal(res.falhas.length, 0);
    assert.equal(res.texto.split("\n")[13], "Trocado.");
  });

  test("conflito: mudança dentro de outro trecho alterado é recusada (o de fora vence)", () => {
    const res = Fonte.aplicar(base, [
      { tipo: "trocar", id: "dentro", ini: 7, fim: 7, bloco: [L[7]], novas: ["Dentro."] },
      { tipo: "trocar", id: "fora", ini: 6, fim: 8, bloco: L.slice(6, 9), novas: ["Fora."] },
    ]);
    assert.deepEqual(res.falhas.map((m) => m.id), ["dentro"]);
    assert.match(res.falhas[0].falhou, /dentro de outro trecho/);
    assert.ok(res.texto.includes("Fora."));
    assert.ok(!res.texto.includes("Dentro."));
  });

  test("inserir quando a âncora sumiu é falha", () => {
    const res = Fonte.aplicar(base, [{ tipo: "inserir", id: "n", ancora: { ini: 4, bloco: ["## Sumiu"], slide: true }, novas: ["x"] }]);
    assert.equal(res.falhas.length, 1);
    assert.match(res.falhas[0].falhou, /lugar de inserir/);
    assert.equal(res.texto, base);
  });

  test("preserva CRLF", () => {
    const crlf = base.replace(/\n/g, "\r\n");
    const res = Fonte.aplicar(crlf, [{ tipo: "trocar", id: "p", ini: 12, fim: 12, bloco: [L[12]], novas: ["A", "B"] }]);
    assert.equal(res.falhas.length, 0);
    assert.ok(!/[^\r]\n/.test(res.texto), "nenhuma quebra LF solta");
    assert.ok(res.texto.includes("A\r\nB"));
  });

  test("um trecho apagado não é acompanhado; o que está depois é", () => {
    const res = Fonte.aplicar(base, [{ tipo: "apagar", id: "d", ini: 6, fim: 8, bloco: L.slice(6, 9) }], [
      { id: "d", ini: 6, fim: 8, bloco: L.slice(6, 9) },
      { id: "p", ini: 12, fim: 12, bloco: [L[12]] },
    ]);
    assert.equal(res.posicoes.get("d"), null);
    assert.equal(res.texto.split("\n")[res.posicoes.get("p").ini], "Parágrafo solto.");
  });

  test("inserção exatamente na linha de um trecho acompanhado empurra o trecho", () => {
    // inserir "antes do slide Dois": o título acompanhado desce
    const res = Fonte.aplicar(base, [
      { tipo: "inserir", id: "n", ordem: 1, peso: 1, ancora: { ini: 14, bloco: [L[14]], slide: true, antes: true }, novas: ["## Antes"] },
    ], [{ id: "s2", ini: 14, fim: 14, bloco: [L[14]] }]);
    const out = res.texto.split("\n");
    assert.equal(out[res.posicoes.get("s2").ini], "## Dois");
  });
});

// ---------------------------------------------------------------------------
describe("reordenar", () => {
  const linhas = [
    "---", "t: 1", "---", "",
    "## A", "a", "",
    "<!-- nota de B -->", "## B", "b", "",
    "## C", "c", "",
  ];
  test("muda a ordem levando os comentários de antes de cada slide", () => {
    const res = Fonte.reordenar(linhas, [11, 4, 8]); // C, A, B
    const t = res.linhas.join("\n");
    assert.ok(t.indexOf("## C") < t.indexOf("## A"));
    assert.ok(t.indexOf("## A") < t.indexOf("<!-- nota de B -->"));
    assert.equal(res.linhas[res.linhas.indexOf("## B") - 1], "<!-- nota de B -->");
    assert.deepEqual(res.linhas.slice(0, 4), ["---", "t: 1", "---", ""], "o YAML fica no topo");
    assert.equal(res.linhas[res.linhas.length - 1], "", "termina com linha vazia");
  });
  test("o mapa leva cada linha antiga para a nova", () => {
    const res = Fonte.reordenar(linhas, [11, 4, 8]);
    for (const antiga of [4, 5, 8, 9, 11, 12]) assert.equal(res.linhas[res.mapa(antiga)], linhas[antiga]);
    assert.equal(res.mapa(1), 1);
  });
  test("ordem igual: null (nada muda)", () => {
    assert.equal(Fonte.reordenar(linhas, [4, 8, 11]), null);
  });
});

// ---------------------------------------------------------------------------
describe("tabelas em markdown: lerTabela e montarTabela", () => {
  test("lê cabeçalho, alinhamento, linhas, antes e depois", () => {
    const t = Fonte.lerTabela([
      "Antes",
      "| Livro | Indivíduos | Nota |",
      "|:------|-----------:|:----:|",
      "| A     |        120 | x    |",
      "| B     |          7 |",
      "",
      "Depois",
    ]);
    assert.deepEqual(t.antes, ["Antes"]);
    assert.deepEqual(t.cab, ["Livro", "Indivíduos", "Nota"]);
    assert.deepEqual(t.alinh, ["l", "r", "c"]);
    assert.deepEqual(t.linhas, [["A", "120", "x"], ["B", "7", ""]]);
    assert.deepEqual(t.depois, ["", "Depois"]);
  });

  test("\\| dentro da célula não divide a célula", () => {
    const t = Fonte.lerTabela(["| a | b |", "|---|---|", "| x \\| y | z |"]);
    assert.deepEqual(t.linhas, [["x \\| y", "z"]]);
  });

  test("sem tabela: null", () => {
    assert.equal(Fonte.lerTabela(["texto", "mais texto"]), null);
  });

  test("montarTabela alinha colunas e escreve o separador conforme o alinhamento", () => {
    const ls = Fonte.montarTabela({ cab: ["Livro", "N"], alinh: ["l", "r"], linhas: [["Abc", "5"], ["D", "120"]] });
    assert.deepEqual(ls, [
      "| Livro |   N |", // coluna à direita: o título também
      "|:------|----:|",
      "| Abc   |   5 |",
      "| D     | 120 |",
    ]);
  });

  test("montarTabela escapa | uma vez só, inclusive || e |no começo|", () => {
    const [, , l1, l2, l3] = Fonte.montarTabela({ cab: ["a", "b"], alinh: ["", ""], linhas: [["x|y", "||"], ["|início", "fim|"], ["já \\| escapado", "\\\\|"]] });
    assert.ok(l1.includes("x\\|y"), l1);
    assert.ok(l1.includes("\\|\\|"), l1);
    assert.ok(l2.includes("\\|início") && l2.includes("fim\\|"), l2);
    assert.ok(l3.includes("já \\| escapado") && !l3.includes("\\\\| escapado"), "não escapa de novo: " + l3);
    // "\\|" (barra invertida literal + barra): a barra vertical é escapada
    assert.ok(l3.includes("\\\\\\|"), l3);
  });

  test("ida e volta: o que montarTabela escreve, lerTabela lê igual", () => {
    const orig = { cab: ["Col | 1", "Col 2"], alinh: ["c", "r"], linhas: [["a|b", "1"], ["", "2"]] };
    const t = Fonte.lerTabela(Fonte.montarTabela(orig));
    // lerTabela devolve as células escapadas ("\|"); o editor tira o escape
    const sem = (c) => c.replace(/\\\|/g, "|");
    assert.deepEqual(t.cab.map(sem), orig.cab);
    assert.deepEqual(t.alinh, orig.alinh);
    assert.deepEqual(t.linhas.map((l) => l.map(sem)), orig.linhas);
  });

  test("montarTabela junta quebras de linha da célula e mantém antes/depois", () => {
    const ls = Fonte.montarTabela({ antes: ["x"], cab: ["a"], alinh: [""], linhas: [["um\ndois"]], depois: ["y"] });
    assert.equal(ls[0], "x");
    assert.equal(ls[3], "| um dois |");
    assert.equal(ls[4], "y");
  });
});

// ---------------------------------------------------------------------------
describe("chunks do R: lerChunkTabela, montarChunkTabela, montarHead", () => {
  const cod = 'tab("2a") |>\n  kable(col.names = c("Livro", "N"), align = "lr")';

  test("lerChunkTabela acha a chamada, os nomes e o alinhamento", () => {
    const i = Fonte.lerChunkTabela(cod);
    assert.equal(i.chamada, true);
    assert.deepEqual(i.nomes, ["Livro", "N"]);
    assert.equal(i.nomesLiterais, true);
    assert.equal(i.alinh, "lr");
    assert.equal(i.alinhFixo, false);
  });

  test("lerChunkTabela: nomes com aspas escapadas e parênteses dentro de texto", () => {
    const i = Fonte.lerChunkTabela('kable(x, col.names = c("a (b)", "diz \\"oi\\""))');
    assert.deepEqual(i.nomes, ["a (b)", 'diz "oi"']);
  });

  test("lerChunkTabela: align que não é texto fica fixo; sem chamada", () => {
    assert.equal(Fonte.lerChunkTabela('kable(x, align = c("l", "r"))').alinhFixo, true);
    assert.equal(Fonte.lerChunkTabela("print(x)").chamada, false);
  });

  test("montarChunkTabela troca os nomes no lugar e o alinhamento", () => {
    const novo = Fonte.montarChunkTabela(cod, ["Livro de bordo", 'Total "x"'], "lc");
    assert.equal(novo, 'tab("2a") |>\n  kable(col.names = c("Livro de bordo", "Total \\"x\\""), align = "lc")');
    assert.deepEqual(Fonte.lerChunkTabela(novo).nomes, ["Livro de bordo", 'Total "x"']);
  });

  test("montarChunkTabela acrescenta col.names e align quando faltam", () => {
    const novo = Fonte.montarChunkTabela('tab("3") |> kable()', ["A"], "r");
    assert.equal(novo, 'tab("3") |> kable(align = "r", col.names = c("A"))');
    const com = Fonte.montarChunkTabela('kable(x, escape = FALSE)', ["A", "B"], null);
    assert.equal(com, 'kable(col.names = c("A", "B"), x, escape = FALSE)');
  });

  test("montarChunkTabela com quantidade diferente de nomes reescreve o c(...)", () => {
    const novo = Fonte.montarChunkTabela(cod, ["Só um"], null);
    assert.ok(novo.includes('col.names = c("Só um")'), novo);
  });

  test("montarChunkTabela com null não mexe", () => {
    assert.equal(Fonte.montarChunkTabela(cod, null, null), cod);
  });

  test("lerHead e montarHead: põe, troca e tira o head(n)", () => {
    const semHead = 'tab("2a") |>\n  kable()';
    const com5 = Fonte.montarHead(semHead, 5);
    assert.equal(com5, 'tab("2a") |>\n  head(5) |>\n  kable()');
    assert.equal(Fonte.lerHead(com5), 5);
    assert.equal(Fonte.montarHead(com5, 12), 'tab("2a") |>\n  head(12) |>\n  kable()');
    assert.equal(Fonte.montarHead(com5, null), semHead);
    assert.equal(Fonte.lerHead(semHead), null);
  });

  test("montarHead numa linha só e sem tab(): null quando não sabe", () => {
    assert.equal(Fonte.montarHead('tab("1") |> kable()', 3), 'tab("1") |> head(3) |> kable()');
    assert.equal(Fonte.montarHead("kable(x)", 3), null);
    assert.equal(Fonte.montarHead('tab("1")', 3), null, "sem |> depois do tab(): não sabe onde pôr");
  });

  test("ehChunk e depoisDoChunk", () => {
    const t = "```{r}\ntab(\"1\") |> kable()\n```\n\n[Fonte]{.fonte}";
    assert.equal(Fonte.ehChunk(t), true);
    assert.equal(Fonte.depoisDoChunk(t).trim(), "[Fonte]{.fonte}");
    assert.equal(Fonte.ehChunk("| a |"), false);
  });

  test("literalR escapa barra invertida e aspas", () => {
    assert.equal(Fonte.literalR('a\\b "c"'), '"a\\\\b \\"c\\""');
  });
});

// ---------------------------------------------------------------------------
describe("prévia: emLinha e blocosHtml", () => {
  test("[texto]{...} mantém #id, classes e style", () => {
    const h = Fonte.emLinha('[3]{#r1 .rotulo style="color: red; font-size: 2em"} depois');
    assert.equal(h, '<span id="r1" class="rotulo" style="color: red; font-size: 2em;">3</span> depois');
  });

  test("[texto]{...} lado a lado e com formatação dentro", () => {
    const h = Fonte.emLinha("[**a**]{.x}[b]{.y}");
    assert.equal(h, '<span class="x"><strong>a</strong></span><span class="y">b</span>');
  });

  test("[texto](url) vira link com href; javascript: não", () => {
    assert.equal(Fonte.emLinha('ver [o site](https://a.b/c?d=1&e=2 "Título")'), 'ver <a href="https://a.b/c?d=1&amp;e=2">o site</a>');
    assert.equal(Fonte.emLinha("[x](javascript:alert(1))"), "<a>x</a>)");
    assert.equal(Fonte.emLinha("[x](<a b.html>)"), '<a href="a b.html">x</a>');
  });

  test("colchetes escapados e imagens não viram span nem link", () => {
    assert.equal(Fonte.emLinha("\\[ilegível\\]"), "[ilegível]");
    assert.match(Fonte.emLinha("![](a.png){.x}"), /^<img src="a.png"/);
  });

  test("aspas retas viram curvas fora dos atributos", () => {
    assert.equal(Fonte.emLinha('"Chegou"'), "\u201cChegou\u201d");
  });

  test("blocosHtml monta a citação (> ...)", () => {
    const h = Fonte.blocosHtml(["> **\"Chegou a Montevidéo\"**", "> em 1866."]);
    assert.equal(h, "<blockquote><p><strong>\u201cChegou a Montevidéo\u201d</strong> em 1866.</p></blockquote>");
  });
});

// ---------------------------------------------------------------------------
// v0.3.0: slides separados por #, ## e --- (linha horizontal)
describe("slides com #, ## e ---", () => {
  const L = [
    "---", "title: x", "---", "",              // 0-3   YAML: não conta
    "# Parte", "",                             // 4
    "## A", "", "a", "",                       // 6
    "---", "", "Sem título.", "",              // 10    slide sem título
    "```{r}", "---", "```", "",                // 14    --- dentro de código
    "::: {.nota}", "x", "", "---", "", "y", ":::", "", // 18  --- dentro de :::
    "<!--", "---", "-->", "",                  // 26    --- dentro de comentário
    "---", "", "## B", "", "b", "",            // 30/32 --- junto com o ## seguinte
    "<!-- nota de C -->", "---", "", "c", "",  // 36/37 slide sem título com comentário antes
  ];

  test("linhasDeSlide: #, ## e --- que abre slide; nada do YAML, de código, de ::: ou de comentário", () => {
    assert.deepEqual(Fonte.linhasDeSlide(L), [4, 6, 10, 32, 37]);
    assert.deepEqual(Fonte.varrerSlides(L).juntos, [30], "o --- logo antes do ## B vai junto com ele");
  });

  test("--- sem linha em branco em volta não separa (título sublinhado, bloco YAML)", () => {
    assert.deepEqual(Fonte.linhasDeSlide(["## A", "", "Texto", "---", "", "x"]), [0]);
    assert.deepEqual(Fonte.linhasDeSlide(["## A", "", "---", "a: 1", "---", "", "x"]), [0]);
    assert.deepEqual(Fonte.linhasDeSlide(["## A", "", "x", "", "---"]), [0, 4], "no fim do arquivo vale");
    assert.deepEqual(Fonte.linhasDeSlide(["## A", "", "::: {.x}", "y", ":::", "---", "", "z"]), [0, 5], "logo depois de :::");
  });

  test("inicioDoSlide leva o --- que vai junto e os comentários de antes", () => {
    assert.equal(Fonte.inicioDoSlide(L, 32), 26, "comentário + --- + ## B");
    assert.equal(Fonte.inicioDoSlide(L, 37), 36, "o comentário antes do ---");
    assert.equal(Fonte.inicioDoSlide(L, 10), 10);
    assert.equal(Fonte.inicioDoSlide(L, 4), 4, "o --- do YAML não é do slide");
  });

  test("fimDoSlide para antes do --- que vai com o ## seguinte (e dos comentários)", () => {
    assert.equal(Fonte.fimDoSlide(L, 10), 25);
    assert.equal(Fonte.fimDoSlide(L, 6), 9);
    assert.equal(Fonte.fimDoSlide(L, 37), L.length - 1, "antes da linha em branco do fim");
  });

  test("reordenar mistura #, ## e --- levando separadores e comentários", () => {
    const res = Fonte.reordenar(L, [4, 32, 6, 10, 37]); // B antes de A
    const novas = res.linhas;
    assert.deepEqual(Fonte.linhasDeSlide(novas).map((i) => novas[i]), ["# Parte", "## B", "## A", "---", "---"]);
    assert.deepEqual(novas.slice(0, 4), ["---", "title: x", "---", ""], "o YAML fica no topo");
    const j = Fonte.varrerSlides(novas).juntos;
    assert.equal(j.length, 1);
    assert.equal(novas[j[0] + 2], "## B", "o --- continua logo antes do ## B");
    for (const antiga of [10, 12, 30, 32, 37, 39]) assert.equal(novas[res.mapa(antiga)], L[antiga]);
    assert.equal(novas[res.mapa(37) - 1], "<!-- nota de C -->");
  });

  test("reordenar um slide --- para o começo", () => {
    const res = Fonte.reordenar(L, [37, 4, 6, 10, 32]);
    const novas = res.linhas;
    assert.deepEqual(Fonte.linhasDeSlide(novas).map((i) => novas[i]), ["---", "# Parte", "## A", "---", "## B"]);
    assert.equal(novas[Fonte.linhasDeSlide(novas)[0] + 2], "c");
  });

  test("aplicar: inserir antes do ## B vai antes do comentário e do ---", () => {
    const base = L.join("\n");
    const res = Fonte.aplicar(base, [
      { tipo: "inserir", id: "n", ordem: 1, peso: 1, ancora: { ini: 32, bloco: ["## B"], slide: true, antes: true }, novas: ["## Novo"] },
    ]);
    assert.equal(res.falhas.length, 0);
    const out = res.texto.split("\n");
    const p = res.inseridos.get("n");
    assert.equal(out[p.ini], "## Novo");
    assert.equal(out[p.ini + 2], "<!--");
    assert.deepEqual(Fonte.linhasDeSlide(out).map((i) => out[i]), ["# Parte", "## A", "---", "## Novo", "## B", "---"]);
  });

  test("aplicar: inserir no fim de um slide --- fica antes do slide seguinte", () => {
    const res = Fonte.aplicar(L.join("\n"), [
      { tipo: "inserir", id: "n", ordem: 1, ancora: { ini: 10, bloco: ["---"], slide: true }, novas: ["Novo parágrafo."] },
    ]);
    assert.equal(res.falhas.length, 0);
    const out = res.texto.split("\n");
    const p = res.inseridos.get("n");
    assert.equal(out[p.ini], "Novo parágrafo.");
    assert.equal(out[p.ini - 2], ":::", "depois do bloco ::: do slide");
    assert.ok(p.ini < out.indexOf("<!--"));
    assert.deepEqual(Fonte.linhasDeSlide(out), [4, 6, 10, 34, 39], "os slides seguintes só descem");
  });

  test("aplicar: âncora --- que mudou de linha é achada pela mais próxima", () => {
    const res = Fonte.aplicar("Linha nova\n" + L.join("\n"), [
      { tipo: "inserir", id: "n", ordem: 1, ancora: { ini: 10, bloco: ["---"], slide: true }, novas: ["Z"] },
    ]);
    const out = res.texto.split("\n");
    assert.equal(out[res.inseridos.get("n").ini - 2], ":::");
  });

  test("aplicar: apagar um slide --- inteiro (com o comentário de antes)", () => {
    const res = Fonte.aplicar(L.join("\n"), [{ tipo: "apagar", id: "c", ini: 36, fim: 40, bloco: L.slice(36, 41) }]);
    assert.equal(res.falhas.length, 0);
    const out = res.texto.split("\n");
    assert.ok(!out.includes("c") && !out.includes("<!-- nota de C -->"));
    assert.deepEqual(Fonte.linhasDeSlide(out), [4, 6, 10, 32]);
  });

  test("modelos: slide --- vira modelo com o nome do comentário", () => {
    const ms = Fonte.modelos(qmd("## A", "", "x", "", "<!-- ===== GRÁFICO SVG ===== -->", "---", "", "Texto", ""));
    assert.equal(ms.length, 2);
    assert.equal(ms[1].rotulo, "Gráfico SVG");
    assert.deepEqual(ms[1].linhas, ["---", "", "Texto"]);
  });
});

describe("chunks do R com funções configuradas (funcoes-tabela-r)", () => {
  test("lerChunkTabela e montarChunkTabela com outra função", () => {
    const cod = 'dados |> minha_tabela(col.names = c("A", "B"))';
    assert.equal(Fonte.lerChunkTabela(cod).chamada, false, "padrão: só kable");
    const i = Fonte.lerChunkTabela(cod, ["minha_tabela"]);
    assert.equal(i.chamada, true);
    assert.deepEqual(i.nomes, ["A", "B"]);
    assert.equal(Fonte.montarChunkTabela("x |> minha_tabela()", ["C"], "r", ["minha_tabela"]), 'x |> minha_tabela(align = "r", col.names = c("C"))');
  });

  test("knitr::kable vale; um nome maior que termina igual não", () => {
    assert.equal(Fonte.lerChunkTabela("knitr::kable(x)").chamada, true);
    assert.equal(Fonte.lerChunkTabela("xkable(x)").chamada, false);
    assert.equal(Fonte.lerChunkTabela("minha.tabela(x)", ["minha.tabela"]).chamada, true);
    assert.equal(Fonte.lerChunkTabela("minhaXtabela(x)", ["minha.tabela"]).chamada, false, "o ponto é literal");
  });

  test("argsDeTab e montarHead com outra função de dados", () => {
    assert.deepEqual(Fonte.argsDeTab('busca("3", "Pares") |> kable()', "busca").literais, ["3", "Pares"]);
    assert.equal(Fonte.argsDeTab('busca("3") |> kable()'), null, "padrão: tab");
    assert.equal(Fonte.montarHead('busca("1") |> kable()', 4, "busca"), 'busca("1") |> head(4) |> kable()');
  });
});
