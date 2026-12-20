// Testes da v0.4.0: alinhar/distribuir/igualar tamanho (contas puras) e
// atributos {...} nos cabeçalhos "#"/"##" (titulo, montarTitulo, aplicar).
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
const cx = (left, top, width, height) => ({ left, top, width, height });

// ---------------------------------------------------------------------------
describe("alinhar", () => {
  const area = { width: 1600, height: 900 };

  test("um elemento alinha pelo slide (W × H)", () => {
    const [c] = [cx(100, 200, 400, 100)];
    assert.deepEqual(Fonte.alinhar([c], "esquerda", area), [cx(0, 200, 400, 100)]);
    assert.deepEqual(Fonte.alinhar([c], "centro", area), [cx(600, 200, 400, 100)]);
    assert.deepEqual(Fonte.alinhar([c], "direita", area), [cx(1200, 200, 400, 100)]);
    assert.deepEqual(Fonte.alinhar([c], "topo", area), [cx(100, 0, 400, 100)]);
    assert.deepEqual(Fonte.alinhar([c], "meio", area), [cx(100, 400, 400, 100)]);
    assert.deepEqual(Fonte.alinhar([c], "base", area), [cx(100, 800, 400, 100)]);
  });

  test("dois ou mais alinham pela caixa envolvente do grupo", () => {
    const cs = [cx(100, 100, 200, 50), cx(400, 300, 100, 150)];
    // grupo: left 100, top 100, right 500, bottom 450
    assert.deepEqual(Fonte.alinhar(cs, "esquerda", area).map((c) => c.left), [100, 100]);
    assert.deepEqual(Fonte.alinhar(cs, "direita", area).map((c) => c.left), [300, 400]);
    assert.deepEqual(Fonte.alinhar(cs, "centro", area).map((c) => c.left), [200, 250]);
    assert.deepEqual(Fonte.alinhar(cs, "topo", area).map((c) => c.top), [100, 100]);
    assert.deepEqual(Fonte.alinhar(cs, "base", area).map((c) => c.top), [400, 300]);
    assert.deepEqual(Fonte.alinhar(cs, "meio", area).map((c) => c.top), [250, 200]);
  });

  test("só muda o eixo do alinhamento e não mexe nas caixas de entrada", () => {
    const cs = [cx(100, 100, 200, 50), cx(400, 300, 100, 150)];
    const copia = JSON.parse(JSON.stringify(cs));
    const out = Fonte.alinhar(cs, "esquerda", area);
    assert.deepEqual(out.map((c) => [c.top, c.width, c.height]), [[100, 200, 50], [300, 100, 150]]);
    assert.deepEqual(cs, copia);
  });

  test("modo desconhecido ou lista vazia: nada muda", () => {
    const cs = [cx(1, 2, 3, 4)];
    assert.deepEqual(Fonte.alinhar(cs, "diagonal", area), cs);
    assert.deepEqual(Fonte.alinhar([], "esquerda", area), []);
  });

  test("caixaEnvolvente", () => {
    assert.deepEqual(Fonte.caixaEnvolvente([cx(10, 20, 30, 40), cx(0, 50, 5, 5)]), cx(0, 20, 40, 40));
    assert.equal(Fonte.caixaEnvolvente([]), null);
  });
});

describe("distribuir", () => {
  test("horizontal: extremos parados, o mesmo espaço entre todos (na ordem do slide)", () => {
    // fora de ordem na entrada: a ordem vem da posição
    const cs = [cx(900, 0, 100, 10), cx(0, 50, 100, 10), cx(200, 99, 200, 10)];
    const out = Fonte.distribuir(cs, "h");
    // de 0 a 1000, ocupado 400: 2 espaços de 300
    assert.deepEqual(out.map((c) => c.left), [900, 0, 400]);
    assert.deepEqual(out.map((c) => c.top), [0, 50, 99], "não mexe no outro eixo");
  });

  test("vertical com quatro", () => {
    const cs = [cx(0, 0, 10, 100), cx(0, 150, 10, 50), cx(0, 210, 10, 50), cx(0, 700, 10, 100)];
    // de 0 a 800, ocupado 300: 3 espaços de 500/3
    const out = Fonte.distribuir(cs, "v");
    const e = 500 / 3;
    assert.equal(out[0].top, 0);
    assert.ok(Math.abs(out[1].top - (100 + e)) < 1e-9);
    assert.ok(Math.abs(out[2].top - (100 + e + 50 + e)) < 1e-9);
    assert.equal(out[3].top, 700);
  });

  test("menos de 3: nada muda", () => {
    const cs = [cx(0, 0, 10, 10), cx(500, 0, 10, 10)];
    assert.deepEqual(Fonte.distribuir(cs, "h"), cs);
  });
});

describe("igualarTamanho", () => {
  test("pela primeira caixa (âncora); a posição fica", () => {
    const cs = [cx(10, 10, 300, 200), cx(500, 40, 100, 50), cx(0, 0, 20, 900)];
    assert.deepEqual(Fonte.igualarTamanho(cs, "largura"), [cx(10, 10, 300, 200), cx(500, 40, 300, 50), cx(0, 0, 300, 900)]);
    assert.deepEqual(Fonte.igualarTamanho(cs, "altura"), [cx(10, 10, 300, 200), cx(500, 40, 100, 200), cx(0, 0, 20, 200)]);
    assert.deepEqual(Fonte.igualarTamanho(cs, "ambos"), [cx(10, 10, 300, 200), cx(500, 40, 300, 200), cx(0, 0, 300, 200)]);
  });

  test("uma caixa só: nada muda", () => {
    assert.deepEqual(Fonte.igualarTamanho([cx(1, 2, 3, 4)], "largura"), [cx(1, 2, 3, 4)]);
  });
});

// ---------------------------------------------------------------------------
describe("cabeçalhos: atributos {...} em # e ##", () => {
  test("titulo lê o texto, o {...} como está escrito e os tokens", () => {
    const t = Fonte.titulo('## Resultados {.duas-colunas data-state="sem-numero" #res}');
    assert.equal(t.prefixo, "## ");
    assert.equal(t.texto, "Resultados");
    assert.equal(t.attrs, '{.duas-colunas data-state="sem-numero" #res}');
    assert.deepEqual(t.tokens, [".duas-colunas", 'data-state="sem-numero"', "#res"]);
    assert.deepEqual(Fonte.titulo("# Seção").tokens, []);
    assert.deepEqual(Fonte.titulo("## {.so-atributos}").tokens, [".so-atributos"]);
    assert.equal(Fonte.titulo("## {.so-atributos}").texto, "");
  });

  test("titulo de linha que não é cabeçalho: null", () => {
    assert.equal(Fonte.titulo("---"), null);
    assert.equal(Fonte.titulo("### Nível 3"), null);
    assert.equal(Fonte.titulo("Texto"), null);
  });

  test("montarTitulo troca só o texto (atributos ficam como estão escritos)", () => {
    assert.equal(Fonte.montarTitulo("## Antes {.a  key='x y'}", "Depois"), "## Depois {.a  key='x y'}");
    assert.equal(Fonte.montarTitulo("## Antes", "Depois\ncom quebra"), "## Depois com quebra");
  });

  test("montarTitulo troca só os atributos (texto fica)", () => {
    const l = "## Resultados *importantes* {.a}";
    assert.equal(Fonte.montarTitulo(l, null, [".a", ".b"]), "## Resultados *importantes* {.a .b}");
    assert.equal(Fonte.montarTitulo(l, undefined, [".b", 'data-state="sem-numero"']), '## Resultados *importantes* {.b data-state="sem-numero"}');
    assert.equal(Fonte.montarTitulo("# Seção", null, [".x"]), "# Seção {.x}");
  });

  test("montarTitulo com lista vazia tira o {...}; tokens iguais mantêm a escrita original", () => {
    assert.equal(Fonte.montarTitulo("## Título {.a}", null, []), "## Título");
    const l = "## Título {.a   .b}";
    assert.equal(Fonte.montarTitulo(l, null, [".a", ".b"]), l, "espaços originais preservados");
    assert.equal(Fonte.montarTitulo("## {.a}", null, [".b"]), "## {.b}");
  });

  test("montarTitulo troca texto e atributos de uma vez", () => {
    assert.equal(Fonte.montarTitulo("## A {.x}", "B", [".y"]), "## B {.y}");
  });

  test("montarTitulo não mexe numa linha --- (slide sem cabeçalho)", () => {
    assert.equal(Fonte.montarTitulo("---", "Texto", [".a"]), "---");
  });
});

describe("aplicar: mudança do tipo titulo", () => {
  const base = qmd(
    "---", "title: Teste", "---", "",
    "## Primeiro {.a}", "", "Texto.", "",
    "---", "", "Slide sem título.", "",
    "## Terceiro", "", "Fim.", ""
  );

  test("grava classes e data-state no cabeçalho, sem tocar no resto", () => {
    const res = Fonte.aplicar(base, [
      { tipo: "titulo", id: "s4", ini: 4, bloco: ["## Primeiro {.a}"], texto: null, tokens: [".a", ".b", 'data-state="sem-numero"'] },
      { tipo: "titulo", id: "s12", ini: 12, bloco: ["## Terceiro"], texto: null, tokens: [".layout"] },
    ]);
    assert.equal(res.falhas.length, 0);
    const ls = res.texto.split("\n");
    assert.equal(ls[4], '## Primeiro {.a .b data-state="sem-numero"}');
    assert.equal(ls[12], "## Terceiro {.layout}");
    assert.deepEqual(ls.filter((_, i) => i !== 4 && i !== 12), base.split("\n").filter((_, i) => i !== 4 && i !== 12));
  });

  test("texto e atributos numa mudança só", () => {
    const res = Fonte.aplicar(base, [{ tipo: "titulo", id: "s4", ini: 4, bloco: ["## Primeiro {.a}"], texto: "Novo", tokens: [] }]);
    assert.equal(res.texto.split("\n")[4], "## Novo");
  });

  test("preserva CRLF", () => {
    const crlf = base.replace(/\n/g, "\r\n");
    const res = Fonte.aplicar(crlf, [{ tipo: "titulo", id: "s4", ini: 4, bloco: ["## Primeiro {.a}"], tokens: [".c"] }]);
    assert.equal(res.texto, crlf.replace("## Primeiro {.a}", "## Primeiro {.c}"));
  });

  test("acha o cabeçalho se ele mudou de linha", () => {
    // duas linhas a mais antes do slide (o .qmd mudou depois do render)
    const ls = base.split("\n");
    const mudado = [...ls.slice(0, 4), "<!-- comentário novo -->", "", ...ls.slice(4)].join("\n");
    const res = Fonte.aplicar(mudado, [{ tipo: "titulo", id: "s4", ini: 4, bloco: ["## Primeiro {.a}"], tokens: [".z"] }]);
    assert.equal(res.falhas.length, 0);
    assert.equal(res.texto.split("\n")[6], "## Primeiro {.z}");
  });

  test("slide que começa em ---: a mudança é recusada e a linha fica intacta", () => {
    const res = Fonte.aplicar(base, [{ tipo: "titulo", id: "s8", ini: 8, bloco: ["---"], texto: null, tokens: [".a"] }]);
    assert.equal(res.falhas.length, 1);
    assert.match(res.falhas[0].falhou, /não é um título/);
    assert.equal(res.texto, base);
  });

  test("varrerSlides continua vendo os três slides depois de gravar atributos", () => {
    const res = Fonte.aplicar(base, [{ tipo: "titulo", id: "s4", ini: 4, bloco: ["## Primeiro {.a}"], tokens: [".a", 'data-state="x y"'] }]);
    assert.deepEqual(Fonte.varrerSlides(res.texto.split("\n")).inicios, [4, 8, 12]);
  });
});
