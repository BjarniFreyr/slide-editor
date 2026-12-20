// Testes da v0.5.0: formas (+ Forma), rotação e opacidade no style= e
// copiar/colar estilo (contas puras do Fonte).
// Run from the repository root:
//   node --test tests/*.test.js
"use strict";

const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const Fonte = require(path.join(__dirname, "..", "_extensions", "slide-editor", "slide-editor.js"));

const qmd = (...ls) => ls.join("\n");
const tk = (s) => Fonte.lerAtributos(s);

// ---------------------------------------------------------------------------
describe("formas", () => {
  test("atributosForma: .absolute .se-shape .se-<tipo> e caixa centrada", () => {
    assert.deepEqual(Fonte.atributosForma("retangulo", { cx: 800, cy: 450 }),
      [".absolute", ".se-shape", ".se-rect", "left=600px", "top=330px", "width=400px", "height=240px"]);
    assert.deepEqual(Fonte.atributosForma("circulo", { left: 10, top: 20 }),
      [".absolute", ".se-shape", ".se-circle", "left=10px", "top=20px", "width=240px", "height=240px"]);
    assert.deepEqual(Fonte.atributosForma("seta", { left: 0, top: 0, width: 300.4, height: 30 }).slice(3),
      ["left=0px", "top=0px", "width=300px", "height=30px"]);
    assert.throws(() => Fonte.atributosForma("estrela"));
  });

  test("markdownForma: bloco ::: curto e sem nada dentro", () => {
    for (const f of Fonte.FORMAS) {
      const ls = Fonte.markdownForma(f, { left: 100, top: 50 });
      assert.equal(ls.length, 2);
      assert.match(ls[0], new RegExp(`^::: \\{\\.absolute \\.se-shape \\.${Fonte.CLASSE_FORMA[f]} left=100px top=50px width=\\d+px height=\\d+px\\}$`));
      assert.equal(ls[1], ":::");
      // a abertura é lida de volta como bloco, com a mesma forma
      const c = Fonte.cerca(ls[0]);
      assert.ok(c);
      assert.equal(Fonte.formaDe(c.tokens), f);
    }
  });

  test("formaDe: só com .se-shape (ou .ed-forma) e uma classe de forma conhecida", () => {
    assert.equal(Fonte.formaDe(tk(".absolute .se-shape .se-line")), "linha");
    assert.equal(Fonte.formaDe(tk(".absolute .ed-forma .ed-linha")), "linha");
    assert.equal(Fonte.formaDe(tk(".se-rect")), null);
    assert.equal(Fonte.formaDe(tk(".se-shape")), null);
    assert.equal(Fonte.formaDe(tk(".ed-retangulo")), null);
    assert.equal(Fonte.formaDe(tk(".ed-forma")), null);
    assert.equal(Fonte.formaDe([]), null);
  });

  test("uma forma nova vai para o fim do slide pelo aplicar()", () => {
    const base = qmd("## Um", "", "Texto", "", "## Dois", "");
    const res = Fonte.aplicar(base, [{
      tipo: "inserir", id: "n1", ordem: 1, ancora: { ini: 0, bloco: ["## Um"], slide: true },
      novas: Fonte.markdownForma("circulo", { left: 1, top: 2 }),
    }]);
    assert.equal(res.falhas.length, 0);
    assert.equal(res.texto, qmd("## Um", "", "Texto", "",
      "::: {.absolute .se-shape .se-circle left=1px top=2px width=240px height=240px}", ":::", "", "## Dois", ""));
    assert.deepEqual(res.inseridos.get("n1"), { ini: 4, fim: 5 });
  });

  test("cor, espessura e preenchimento: variáveis CSS no style", () => {
    let st = Fonte.estiloCom(null, Fonte.VAR_FORMA.cor, "#ff0000");
    st = Fonte.estiloCom(st, Fonte.VAR_FORMA.espessura, "6px");
    st = Fonte.estiloCom(st, Fonte.VAR_FORMA.fundo, "transparent");
    assert.equal(st, "--se-shape-color: #ff0000; --se-shape-stroke: 6px; --se-shape-fill: transparent;");
    assert.equal(Fonte.estiloProp(st, "--se-shape-color"), "#ff0000");
    // no .qmd, o style vai entre aspas
    const t = Fonte.definir(Fonte.atributosForma("retangulo", { left: 0, top: 0 }), "style", st);
    assert.equal(t[t.length - 1], 'style="--se-shape-color: #ff0000; --se-shape-stroke: 6px; --se-shape-fill: transparent;"');
    assert.equal(Fonte.valor(Fonte.lerAtributos(Fonte.escrever(t)), "style"), st);
  });
});

// ---------------------------------------------------------------------------
describe("rotação no style (transform: rotate)", () => {
  test("rotacaoDe lê graus e outras unidades, de -180 a 180", () => {
    assert.equal(Fonte.rotacaoDe(null), 0);
    assert.equal(Fonte.rotacaoDe("color: red;"), 0);
    assert.equal(Fonte.rotacaoDe("transform: rotate(45deg);"), 45);
    assert.equal(Fonte.rotacaoDe("transform: rotate(-30.5deg);"), -30.5);
    assert.equal(Fonte.rotacaoDe("transform: rotate(270deg);"), -90);
    assert.equal(Fonte.rotacaoDe("transform: rotate(0.25turn);"), 90);
    assert.equal(Fonte.rotacaoDe("transform: scale(2) rotate(10deg);"), 10);
  });

  test("comRotacao põe, troca e tira só o rotate()", () => {
    assert.equal(Fonte.comRotacao(null, 30), "transform: rotate(30deg);");
    assert.equal(Fonte.comRotacao("opacity: 0.5;", 30), "opacity: 0.5; transform: rotate(30deg);");
    assert.equal(Fonte.comRotacao("transform: rotate(30deg); opacity: 0.5;", -45), "opacity: 0.5; transform: rotate(-45deg);");
    assert.equal(Fonte.comRotacao("transform: rotate(30deg);", 0), null);
    assert.equal(Fonte.comRotacao("z-index: 2; transform: rotate(30deg);", 0), "z-index: 2;");
    // as outras funções de transform ficam
    assert.equal(Fonte.comRotacao("transform: scale(2) rotate(10deg);", 20), "transform: scale(2) rotate(20deg);");
    assert.equal(Fonte.comRotacao("transform: scale(2);", 0), "transform: scale(2);");
    // fora da faixa: normaliza
    assert.equal(Fonte.comRotacao(null, 190), "transform: rotate(-170deg);");
    assert.equal(Fonte.comRotacao(null, 360), null);
  });

  test("opacidadeDe / comOpacidade (em %)", () => {
    assert.equal(Fonte.opacidadeDe(null), 100);
    assert.equal(Fonte.opacidadeDe("opacity: 0.35;"), 35);
    assert.equal(Fonte.opacidadeDe("opacity: 40%;"), 40);
    assert.equal(Fonte.comOpacidade(null, 50), "opacity: 0.5;");
    assert.equal(Fonte.comOpacidade("opacity: 0.5; color: red;", 100), "color: red;");
    assert.equal(Fonte.comOpacidade("opacity: 0.5;", 100), null);
    assert.equal(Fonte.comOpacidade(null, -5), "opacity: 0;");
  });
});

// ---------------------------------------------------------------------------
// (a origem é uma forma antiga, .ed-forma: copiar/colar também vale para ela)
describe("copiar e colar estilo", () => {
  const origem = tk('#fonte .absolute .r-stretch .destaque .fragment .ed-forma .ed-circulo left=10px top=20px width=300px height=200px ' +
    'style="z-index: 3; color: red; border: 2px solid blue; font-size: 30px; opacity: 0.5; transform: rotate(15deg); left: 5px; --ed-forma-cor: #00ff00;"');

  test("copiarEstilo pega só o visual", () => {
    const c = Fonte.copiarEstilo(origem);
    assert.deepEqual(c.estilo, [["color", "red"], ["border", "2px solid blue"], ["font-size", "30px"], ["opacity", "0.5"], ["--ed-forma-cor", "#00ff00"]]);
    assert.equal(c.rotacao, 15);
    assert.deepEqual(c.classes, ["destaque"]);
  });

  test("aplicarEstilo nunca mexe em id, posição, tamanho, camada, .absolute e .r-stretch", () => {
    const destino = tk('#alvo .absolute .velha left=100px top=200px width=50px height=60px style="z-index: -1; position: relative; color: black; transform: rotate(5deg);"');
    const out = Fonte.aplicarEstilo(destino, Fonte.copiarEstilo(origem));
    assert.equal(out[0], "#alvo");
    assert.ok(Fonte.temClasse(out, "absolute"));
    assert.ok(!Fonte.temClasse(out, "r-stretch"));   // não veio da origem
    assert.ok(!Fonte.temClasse(out, "fragment"));
    assert.ok(!Fonte.temClasse(out, "ed-forma") && !Fonte.temClasse(out, "ed-circulo"));
    assert.ok(!Fonte.temClasse(out, "velha"));        // o visual do destino sai
    assert.ok(Fonte.temClasse(out, "destaque"));      // e o copiado entra
    for (const [k, v] of [["left", "100px"], ["top", "200px"], ["width", "50px"], ["height", "60px"]]) assert.equal(Fonte.valor(out, k), v);
    const st = Fonte.valor(out, "style");
    assert.equal(Fonte.estiloProp(st, "z-index"), "-1");
    assert.equal(Fonte.estiloProp(st, "position"), "relative");
    assert.equal(Fonte.estiloProp(st, "left"), null);
    assert.equal(Fonte.estiloProp(st, "color"), "red");
    assert.equal(Fonte.estiloProp(st, "border"), "2px solid blue");
    assert.equal(Fonte.estiloProp(st, "font-size"), "30px");
    assert.equal(Fonte.opacidadeDe(st), 50);
    assert.equal(Fonte.rotacaoDe(st), 15);
    assert.equal(st, "z-index: -1; position: relative; color: red; border: 2px solid blue; font-size: 30px; opacity: 0.5; --ed-forma-cor: #00ff00; transform: rotate(15deg);");
  });

  test("destino .r-stretch continua .r-stretch; estilo vazio tira o visual do destino", () => {
    const destino = tk('.r-stretch .cinza style="color: gray; transform: rotate(20deg); z-index: 2;"');
    const out = Fonte.aplicarEstilo(destino, Fonte.copiarEstilo(tk(".absolute left=1px")));
    assert.deepEqual(out, [".r-stretch", 'style="z-index: 2;"']);
    const semNada = Fonte.aplicarEstilo(tk(".x style=\"color: red;\""), Fonte.copiarEstilo([]));
    assert.deepEqual(semNada, []);
  });

  test("a forma do destino fica a do destino", () => {
    const destino = tk(".absolute .ed-forma .ed-seta left=0px top=0px width=400px height=40px");
    const out = Fonte.aplicarEstilo(destino, Fonte.copiarEstilo(origem));
    assert.equal(Fonte.formaDe(out), "seta");
    assert.ok(!Fonte.temClasse(out, "ed-circulo"));
    assert.equal(Fonte.estiloProp(Fonte.valor(out, "style"), "--ed-forma-cor"), "#00ff00");
  });

  test("aplicar duas vezes dá o mesmo resultado; a origem não muda", () => {
    const antes = origem.slice();
    const c = Fonte.copiarEstilo(origem);
    const d = tk("#d .absolute left=1px top=2px");
    const uma = Fonte.aplicarEstilo(d, c);
    assert.deepEqual(Fonte.aplicarEstilo(uma, c), uma);
    assert.deepEqual(origem, antes);
    assert.deepEqual(d, tk("#d .absolute left=1px top=2px"));
  });
});
