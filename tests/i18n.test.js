// Tests for the interface language (src/i18n.js): language resolution, t(),
// tn(), key fallback and dictionary completeness.
// Run from the repository root:
//   node --test tests/*.test.js
"use strict";

const { test, describe, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const Fonte = require(path.join(__dirname, "..", "_extensions", "slide-editor", "slide-editor.js"));
const { I18N } = Fonte;
const SRC = path.join(__dirname, "..", "src");

afterEach(() => I18N.definirIdioma("en"));

// ---------------------------------------------------------------------------
describe("resolverIdioma", () => {
  test("explicit option wins over the document lang", () => {
    assert.equal(I18N.resolverIdioma("pt", "en-US"), "pt");
    assert.equal(I18N.resolverIdioma("en", "pt-BR"), "en");
  });

  test("pt, pt-BR, pt-PT, pt_BR, Portuguese → pt", () => {
    for (const v of ["pt", "pt-BR", "pt-PT", "pt_BR", "PT-br", " pt ", "Portuguese", "português", "por"]) {
      assert.equal(I18N.resolverIdioma(v), "pt", v);
    }
  });

  test("auto (or nothing) uses the document lang", () => {
    assert.equal(I18N.resolverIdioma("auto", "pt-BR"), "pt");
    assert.equal(I18N.resolverIdioma(undefined, "pt-PT"), "pt");
    assert.equal(I18N.resolverIdioma(null, "pt"), "pt");
    assert.equal(I18N.resolverIdioma("", "pt-BR"), "pt");
    assert.equal(I18N.resolverIdioma("auto", "en-GB"), "en");
    assert.equal(I18N.resolverIdioma("auto", "fr"), "en", "languages without a dictionary fall back to English");
    assert.equal(I18N.resolverIdioma("auto", ""), "en");
    assert.equal(I18N.resolverIdioma("auto"), "en");
  });

  test("anything else → en", () => {
    for (const v of ["en", "en-US", "de", "es", "xyz", 42]) assert.equal(I18N.resolverIdioma(v), "en", String(v));
  });

  test("definirIdioma returns and sets the active language", () => {
    assert.equal(I18N.idiomaAtual(), "en", "English is the default");
    assert.equal(I18N.definirIdioma("auto", "pt-BR"), "pt");
    assert.equal(I18N.idiomaAtual(), "pt");
    assert.equal(I18N.definirIdioma("fr"), "en");
    assert.equal(I18N.idiomaAtual(), "en");
  });
});

// ---------------------------------------------------------------------------
describe("t and tn", () => {
  test("English by default, Portuguese after definirIdioma('pt')", () => {
    assert.equal(Fonte.t("bar.salvar"), "Save");
    I18N.definirIdioma("pt-BR");
    assert.equal(Fonte.t("bar.salvar"), "Salvar");
  });

  test("{vars} are replaced; unknown or missing vars stay as they are", () => {
    assert.equal(I18N.t("bar.salvar.count", { n: 3 }), "Save (3)");
    assert.equal(I18N.t("bar.salvar.count"), "Save ({n})");
    assert.equal(I18N.t("bar.salvar.count", { x: 1 }), "Save ({n})");
    assert.equal(I18N.t("bar.salvar.count", { n: 0 }), "Save (0)", "0 is a value, not a missing var");
    I18N.definirIdioma("pt");
    assert.equal(I18N.t("gal.inserted", { nome: "A" }).startsWith('Slide "A" inserido.'), true);
  });

  test("tn picks .1 or .n", () => {
    assert.equal(I18N.tn("act.deleted", 1), "Deleted (Ctrl+Z undoes).");
    assert.equal(I18N.tn("act.deleted", 4), "4 elements deleted (Ctrl+Z undoes).");
    assert.equal(I18N.tn("act.deleted", 0), "0 elements deleted (Ctrl+Z undoes).");
    I18N.definirIdioma("pt");
    assert.equal(I18N.tn("org.info.copies", 1), "1 cópia");
    assert.equal(I18N.tn("org.info.copies", 2), "2 cópias");
  });

  test("key fallback: missing key → the key itself; missing translation → English", () => {
    assert.equal(I18N.t("no.such.key"), "no.such.key");
    I18N.definirIdioma("pt");
    assert.equal(I18N.t("no.such.key"), "no.such.key");
    // a key with only English (empty or missing Portuguese) falls back to English
    I18N.TEXTOS["test.only-en"] = ["Only English", ""];
    I18N.TEXTOS["test.only-en-2"] = ["Only English {n}"];
    try {
      assert.equal(I18N.t("test.only-en"), "Only English");
      assert.equal(I18N.t("test.only-en-2", { n: 2 }), "Only English 2");
      assert.equal(I18N.dicionario("pt")["test.only-en"], "Only English");
    } finally {
      delete I18N.TEXTOS["test.only-en"];
      delete I18N.TEXTOS["test.only-en-2"];
    }
  });

  test("dicionario(l) has every key, in that language", () => {
    const en = I18N.dicionario("en"), pt = I18N.dicionario("pt");
    assert.equal(Object.keys(en).length, Object.keys(I18N.TEXTOS).length);
    assert.equal(en["bar.apagar"], "Delete");
    assert.equal(pt["bar.apagar"], "Apagar");
  });

  test("Fonte.aplicar() failure reasons follow the active language", () => {
    const base = "## A\n\nx\n";
    const m = () => [{ tipo: "trocar", id: "x", ini: 2, fim: 2, bloco: ["não existe"], novas: ["y"] }];
    assert.equal(Fonte.aplicar(base, m()).falhas[0].falhou, "the passage changed in the .qmd");
    I18N.definirIdioma("pt");
    assert.equal(Fonte.aplicar(base, m()).falhas[0].falhou, "o trecho mudou no .qmd");
  });
});

// ---------------------------------------------------------------------------
describe("dictionary completeness", () => {
  const entradas = Object.entries(I18N.TEXTOS);
  const vars = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

  test("every key has non-empty English and Portuguese", () => {
    for (const [k, par] of entradas) {
      assert.ok(Array.isArray(par) && par.length === 2, `${k}: [en, pt]`);
      assert.ok(typeof par[0] === "string" && par[0].trim(), `${k}: English`);
      assert.ok(typeof par[1] === "string" && par[1].trim(), `${k}: Portuguese`);
    }
  });

  test("English and Portuguese use the same {placeholders}", () => {
    for (const [k, [en, pt]] of entradas) assert.deepEqual(vars(pt), vars(en), k);
  });

  test("plural pairs (.1 / .n) are complete", () => {
    for (const k of Object.keys(I18N.TEXTOS)) {
      const m = /^(.*)\.(1|n)$/.exec(k);
      if (m) {
        assert.ok(I18N.TEXTOS[m[1] + ".1"], m[1] + ".1");
        assert.ok(I18N.TEXTOS[m[1] + ".n"], m[1] + ".n");
      }
    }
  });

  // every t("literal") / tn("literal") in src/ exists in the dictionary
  test("every literal key used in src/ exists", () => {
    const faltam = [];
    for (const f of fs.readdirSync(SRC).filter((x) => x.endsWith(".js") && x !== "i18n.js")) {
      const s = fs.readFileSync(path.join(SRC, f), "utf8");
      for (const m of s.matchAll(/(?<![\w.$])(?:I18N\.)?(t|tn)\(\s*"([^"]+)"\s*[,)]/g)) {
        const [, fn, k] = m;
        const ks = fn === "tn" ? [k + ".1", k + ".n"] : [k];
        for (const x of ks) if (!I18N.TEXTOS[x]) faltam.push(`${f}: ${x}`);
      }
    }
    assert.deepEqual(faltam, []);
  });

  // keys built at run time from a prefix + a value
  test("dynamic key families exist", () => {
    const precisa = [];
    for (const a of ["texto", "imagem", "forma", "tabela", "slide", "organizar", "editar", "trocar", "recortar", "soltar",
      "alinhar", "duplicar", "apagar", "inspetor", "salvar", "renderizar"]) precisa.push("bar." + a, "bar." + a + ".tip");
    for (const a of ["desfazer", "refazer", "ajuda", "tema", "sair"]) precisa.push("bar." + a + ".tip");
    for (const f of Fonte.FORMAS) precisa.push("shape." + f);
    for (const m of Fonte.MODOS_ALINHAR) precisa.push("align.done." + m, "align.done-slide." + m, "insp.align." + m, "insp.align." + m + ".tip");
    for (const tp of ["div", "img", "texto", "lista", "citacao", "titulo", "slide", "slide-new", "tabela", "tabela-r"]) precisa.push("type." + tp);
    for (const f of ["linha-antes", "linha-depois", "sem-linha", "coluna-antes", "coluna-depois", "sem-coluna", "al-l", "al-c", "al-r"]) {
      precisa.push("tab.tool." + f, "tab.tool." + f + ".tip");
    }
    for (const k of ["theme.auto", "theme.light", "theme.dark", "crop.ratio.free", "crop.ratio.orig", "crop.ratio.portrait",
      "insp.quick.fragment", "insp.quick.absolute", "insp.quick.r-stretch", "help.notes", "org.copy-suffix"]) precisa.push(k);
    assert.deepEqual(precisa.filter((k) => !I18N.TEXTOS[k]), []);
  });

  test("the help window has every shortcut in both languages", () => {
    const s = fs.readFileSync(path.join(SRC, "ui.js"), "utf8");
    const chaves = [...s.matchAll(/"(help\.(?:k|key)\.[\w-]+)"/g)].map((m) => m[1]);
    assert.ok(chaves.length >= 20, "at least 20 help entries");
    for (const k of chaves) assert.ok(I18N.TEXTOS[k], k);
  });
});
