// Tests for v1.0.0 shapes: the new .se-shape classes and variables, the old
// (v0.x) .ed-forma ones still working, and the configuration around them
// (the shapes block of slide-editor.css, the .fragment rule, the YAML
// aliases in slide-editor.lua).
// Run from the repository root:
//   node --test tests/*.test.js
"use strict";

const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const EXT = path.join(__dirname, "..", "_extensions", "slide-editor");
const Fonte = require(path.join(EXT, "slide-editor.js"));
const tk = (s) => Fonte.lerAtributos(s);

// ---------------------------------------------------------------------------
describe("new shapes (.se-shape)", () => {
  test("each shape has its own class", () => {
    assert.deepEqual(Fonte.CLASSE_FORMA, { retangulo: "se-rect", circulo: "se-circle", linha: "se-line", seta: "se-arrow" });
    for (const f of Fonte.FORMAS) {
      const a = Fonte.atributosForma(f, { left: 0, top: 0 });
      assert.deepEqual(a.slice(0, 3), [".absolute", ".se-shape", "." + Fonte.CLASSE_FORMA[f]]);
      assert.equal(Fonte.formaDe(a), f);
      assert.equal(Fonte.formaAntiga(a), false);
    }
  });

  test("formaDe needs both the base class and a known shape class", () => {
    assert.equal(Fonte.formaDe(tk(".se-shape .se-arrow")), "seta");
    assert.equal(Fonte.formaDe(tk(".se-shape .se-star")), null);
    assert.equal(Fonte.formaDe(tk(".se-arrow")), null);
    assert.equal(Fonte.formaDe(tk(".se-shape .ed-seta")), null, "an old shape class needs the old base class");
  });

  test("varsForma: the new variables on a new shape", () => {
    const a = Fonte.atributosForma("retangulo");
    assert.deepEqual(Fonte.varsForma(a), { cor: "--se-shape-color", espessura: "--se-shape-stroke", fundo: "--se-shape-fill" });
  });

  test("nomeForma follows the language", () => {
    assert.equal(Fonte.nomeForma("circulo"), "circle");
    Fonte.I18N.definirIdioma("pt");
    try { assert.equal(Fonte.nomeForma("circulo"), "círculo"); } finally { Fonte.I18N.definirIdioma("en"); }
  });
});

// ---------------------------------------------------------------------------
describe("old shapes (.ed-forma, v0.x) keep working", () => {
  const antiga = tk('.absolute .ed-forma .ed-retangulo left=1px top=2px width=3px height=4px style="--ed-forma-cor: red; --ed-forma-espessura: 6px;"');

  test("formaDe reads all four old shapes", () => {
    const antigas = { retangulo: "ed-retangulo", circulo: "ed-circulo", linha: "ed-linha", seta: "ed-seta" };
    assert.deepEqual(Fonte.CLASSE_FORMA_ANTIGA, antigas);
    for (const [f, c] of Object.entries(antigas)) {
      assert.equal(Fonte.formaDe(tk(`.absolute .ed-forma .${c}`)), f);
      assert.equal(Fonte.formaAntiga(tk(`.absolute .ed-forma .${c}`)), true);
    }
  });

  test("varsForma gives the old variables, so the inspector does not mix families", () => {
    assert.deepEqual(Fonte.varsForma(antiga), { cor: "--ed-forma-cor", espessura: "--ed-forma-espessura", fundo: "--ed-forma-fundo" });
  });

  test("varFormaDe reads the shape's own family first, then the other one", () => {
    assert.equal(Fonte.varFormaDe(antiga, "cor"), "red");
    assert.equal(Fonte.varFormaDe(antiga, "espessura"), "6px");
    assert.equal(Fonte.varFormaDe(antiga, "fundo"), null);
    const nova = tk('.se-shape .se-rect style="--se-shape-color: blue; --ed-forma-cor: red; --ed-forma-fundo: #eee;"');
    assert.equal(Fonte.varFormaDe(nova, "cor"), "blue", "own family wins");
    assert.equal(Fonte.varFormaDe(nova, "fundo"), "#eee", "the other family is a fallback");
  });

  test("a shape with both base classes counts as new", () => {
    const ambas = tk(".se-shape .ed-forma .se-line .ed-linha");
    assert.equal(Fonte.formaDe(ambas), "linha");
    assert.equal(Fonte.formaAntiga(ambas), false);
  });

  test("an old shape inserted with aplicar() is left as it is", () => {
    const base = ["## A", "", "::: {.absolute .ed-forma .ed-seta left=0px top=0px width=400px height=40px}", ":::", ""].join("\n");
    const res = Fonte.aplicar(base, [{
      tipo: "linha", id: "x", ini: 2, bloco: [base.split("\n")[2]],
      nova: (l) => l.replace("left=0px", "left=10px"),
    }]);
    assert.equal(res.falhas.length, 0);
    assert.ok(res.texto.includes("::: {.absolute .ed-forma .ed-seta left=10px top=0px"));
  });
});

// ---------------------------------------------------------------------------
describe("copy and paste style between shape families", () => {
  test("shape classes (new and old) are structure, never copied", () => {
    const c = Fonte.copiarEstilo(tk(".absolute .se-shape .se-circle .destaque .ed-forma .ed-circulo"));
    assert.deepEqual(c.classes, ["destaque"]);
  });

  test("style from an old shape onto a new one: the destination keeps its shape", () => {
    const origem = tk('.ed-forma .ed-circulo style="--ed-forma-cor: #00ff00; opacity: 0.5;"');
    const destino = tk(".absolute .se-shape .se-arrow left=0px top=0px width=400px height=40px");
    const out = Fonte.aplicarEstilo(destino, Fonte.copiarEstilo(origem));
    assert.equal(Fonte.formaDe(out), "seta");
    assert.ok(Fonte.temClasse(out, "se-shape") && Fonte.temClasse(out, "se-arrow"));
    assert.ok(!Fonte.temClasse(out, "ed-circulo"));
    // the copied old variable still colors the new shape (the CSS reads both)
    assert.equal(Fonte.varFormaDe(out, "cor"), "#00ff00");
    assert.equal(Fonte.opacidadeDe(Fonte.valor(out, "style")), 50);
  });
});

// ---------------------------------------------------------------------------
describe("configuration: slide-editor.css and slide-editor.lua", () => {
  const css = fs.readFileSync(path.join(EXT, "slide-editor.css"), "utf8");
  const lua = fs.readFileSync(path.join(EXT, "slide-editor.lua"), "utf8");
  const ini = css.indexOf("/* @slide-editor-shapes-begin");
  const fim = css.indexOf("/* @slide-editor-shapes-end */");
  const bloco = css.slice(ini, fim);

  test("the shapes block is marked once, at the end, and has no editor UI", () => {
    assert.ok(ini > 0 && fim > ini);
    assert.equal(css.split("/* @slide-editor-shapes-begin").length, 2, "one begin marker");
    assert.equal(css.split("/* @slide-editor-shapes-end */").length, 2, "one end marker");
    assert.equal(css.slice(fim).trim(), "/* @slide-editor-shapes-end */", "the block closes the file");
    assert.ok(!/\.ed-ui|ed-editando|\.ed-menu/.test(bloco), "UI rules must not go into the slides-only block");
  });

  test("the shapes block draws new and old classes with both variable families", () => {
    for (const c of ["se-shape", "se-rect", "se-circle", "se-line", "se-arrow", "ed-forma", "ed-retangulo", "ed-circulo", "ed-linha", "ed-seta"]) {
      assert.ok(bloco.includes("." + c), c);
    }
    for (const v of ["--se-shape-color", "--se-shape-stroke", "--se-shape-fill", "--ed-forma-cor", "--ed-forma-espessura", "--ed-forma-fundo"]) {
      assert.ok(bloco.includes(v), v);
    }
  });

  test("in edit mode and in Organize, .fragment no longer resets a shape's transform", () => {
    assert.match(css, /html\.ed-editando \.reveal \.slides section \.fragment:not\(\.se-shape\):not\(\.ed-forma\) \{ transform: none !important; \}/);
    assert.match(css, /\.ed-mini-reveal \.fragment:not\(\.se-shape\):not\(\.ed-forma\) \{ transform: none !important; \}/);
    const regraGeral = /html\.ed-editando \.reveal \.slides section \.fragment \{([^}]*)\}/.exec(css);
    assert.ok(regraGeral && !/transform/.test(regraGeral[1]), "the general .fragment rule has no transform");
  });

  test("the Lua filter accepts the English options and the old Portuguese names", () => {
    for (const [novo, antigo] of [["lang", "idioma"], ["templates", "modelos"], ["r-tables-catalog", "catalogo-tabelas"],
      ["images-dir", "pasta-imagens"], ["r-table-functions", "funcoes-tabela-r"]]) {
      assert.ok(lua.includes(`opcao(m, "${novo}", "${antigo}")`), novo);
    }
    assert.ok(lua.includes('meta["slide-editor"]') && lua.includes('meta["editor-de-slides"]'));
    assert.ok(lua.includes('"SLIDE_EDITOR_DEBUG"') && lua.includes('"EDITOR_DE_SLIDES_DEBUG"'));
    assert.match(lua, /local VERSAO = "1\.0\.0"/);
  });

  test("Lua and JS resolve the language with the same rules", () => {
    // the Lua function: pt / por prefixes → pt; "auto" or empty → the document lang
    assert.match(lua, /if v == "" or v == "auto" then v = \(lang_doc or ""\):lower\(\) end/);
    assert.match(lua, /if v:match\("\^pt"\) or v:match\("\^por"\) then return "pt" end/);
    for (const [v, d, r] of [["auto", "pt-BR", "pt"], ["", "pt", "pt"], ["por", "", "pt"], ["auto", "en", "en"], ["de", "pt", "en"]]) {
      assert.equal(Fonte.I18N.resolverIdioma(v, d), r, `${v}/${d}`);
    }
  });

  test("default R table function is kable only", () => {
    assert.deepEqual([...Fonte.FUNCOES_TABELA_R], ["kable"]);
    assert.match(lua, /funcoes = \{ "kable" \}/);
  });
});
