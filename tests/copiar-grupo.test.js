// Testes de copiar/colar e de redimensionar vários juntos (v1.3.0).
//   node --test tests/*.test.js
"use strict";
const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const Fonte = require("../_extensions/slide-editor/slide-editor.js");

const qmd = (...ls) => ls.join("\n");
const cx = (left, top, width, height, mais) => Object.assign({ left, top, width, height, graus: 0, linha: false, imagem: false, temAltura: true }, mais);
const so = (c) => [c.left, c.top, c.width, c.height].map((v) => Math.round(v * 100) / 100);

describe("texto de uma cópia", () => {
  test("semRecuo tira só o recuo comum", () => {
    assert.equal(Fonte.semRecuo(qmd("    a", "", "      b", "    c")), qmd("a", "", "  b", "c"));
    assert.equal(Fonte.semRecuo(qmd("a", "  b")), qmd("a", "  b"));
    assert.equal(Fonte.semRecuo(""), "");
  });
  test("semNomesDeChunk: no cabeçalho e no #| label, sem tocar no resto", () => {
    const f = Fonte.semNomesDeChunk;
    assert.equal(f(qmd("```{r tbl-a, echo=FALSE}", "#| label: tbl-a", "#| tbl-cap: \"label: x\"", "tab(\"2a\")", "```")),
      qmd("```{r, echo=FALSE}", "#| tbl-cap: \"label: x\"", "tab(\"2a\")", "```"));
    assert.equal(f(qmd("```{r nome}", "1", "```")), qmd("```{r}", "1", "```"));
    assert.equal(f(qmd("```{r, nome}", "1", "```")), qmd("```{r}", "1", "```"));
    for (const x of [qmd("```{r}", "x <- 1", "```"), qmd("```{r, echo=FALSE}", "1", "```"), qmd("```{r echo=FALSE}", "1", "```"),
      qmd("```r", "#| label: x", "```"), "#| label: fora de chunk", qmd("::: {#fig-a .b}", "texto", ":::")]) assert.equal(f(x), x);
  });
});

describe("redimensionar vários juntos", () => {
  const dois = [cx(100, 100, 200, 100), cx(400, 300, 100, 100)]; // grupo: 100,100 400×300
  test("caixaDoGrupo: elementos girados e linhas valem pelo que se vê", () => {
    assert.deepEqual(so(Fonte.caixaDoGrupo(dois)), [100, 100, 400, 300]);
    assert.deepEqual(so(Fonte.caixaDoGrupo([cx(0, 50, 200, 100, { graus: 90 })])), [50, 0, 100, 200]);
    assert.deepEqual(so(Fonte.caixaDoGrupo([cx(0, 0, 200, 40, { linha: true })])), [0, 20, 200, 0]);
  });
  test("canto: na proporção, com o canto oposto parado", () => {
    assert.deepEqual(Fonte.escalarGrupo(dois, "se", 400, 0).map(so), [[100, 100, 400, 200], [700, 500, 200, 200]]);
    const nw = Fonte.escalarGrupo(dois, "nw", 200, 150);
    assert.deepEqual(nw.map(so), [[300, 250, 100, 50], [450, 350, 50, 50]]);
    const g = Fonte.caixaDoGrupo(nw);
    assert.deepEqual([g.left + g.width, g.top + g.height], [500, 400]);
  });
  test("lado: só um eixo", () => {
    assert.deepEqual(Fonte.escalarGrupo(dois, "e", 400, 99).map(so), [[100, 100, 400, 100], [700, 300, 200, 100]]);
    assert.deepEqual(Fonte.escalarGrupo(dois, "n", 99, 150).map(so), [[100, 250, 200, 50], [400, 350, 100, 50]]);
  });
  test("ninguém fica menor que o mínimo, nem vira do avesso", () => {
    for (const q of ["se", "e", "s"]) {
      for (const c of Fonte.escalarGrupo(dois, q, -5000, -5000)) assert.ok(c.width >= 12 - 1e-9 && c.height >= 12 - 1e-9);
    }
    // quem já é menor que o mínimo não é aumentado à força
    assert.deepEqual(Fonte.escalarGrupo([cx(0, 0, 5, 5), cx(50, 50, 50, 50)], "se", 0, 0).map(so), [[0, 0, 5, 5], [50, 50, 50, 50]]);
  });
  test("girado: aumenta sem mudar o ângulo e o canto oposto fica", () => {
    const itens = [cx(0, 50, 200, 100, { graus: 30 }), cx(400, 400, 100, 100)];
    const a = Fonte.caixaDoGrupo(itens), novos = Fonte.escalarGrupo(itens, "se", a.width, a.height), b = Fonte.caixaDoGrupo(novos);
    assert.equal(novos[0].graus, 30);
    assert.deepEqual(so(b), so({ left: a.left, top: a.top, width: a.width * 2, height: a.height * 2 }));
  });
  test("linhas: vão pelas pontas; a espessura da caixa não muda", () => {
    const l = Fonte.caixaDaLinha({ x: 0, y: 0 }, { x: 300, y: 300 }, 40);
    const itens = [cx(l.left, l.top, l.width, l.height, { graus: l.graus, linha: true }), cx(0, 0, 300, 300)];
    const [n] = Fonte.escalarGrupo(itens, "e", 300, 0);
    assert.equal(n.height, 40);
    const p = Fonte.pontasDaLinha(n, n.graus);
    assert.ok(Math.hypot(p.a.x, p.a.y) < 0.2 && Math.hypot(p.b.x - 600, p.b.y - 300) < 0.2);
    // duas linhas na mesma altura: o grupo não tem altura e mesmo assim cresce
    const deitadas = [cx(0, 0, 100, 40, { linha: true }), cx(200, 0, 100, 40, { linha: true })];
    assert.deepEqual(Fonte.escalarGrupo(deitadas, "se", 300, 50).map(so), [[0, 0, 200, 40], [400, 0, 200, 40]]);
  });
  test("ladosDoGrupo: sem imagem nem girado; na altura, só com height=", () => {
    assert.deepEqual(Fonte.ladosDoGrupo(dois), { h: true, v: true });
    assert.deepEqual(Fonte.ladosDoGrupo([dois[0], cx(0, 0, 9, 9, { imagem: true })]), { h: false, v: false });
    assert.deepEqual(Fonte.ladosDoGrupo([dois[0], cx(0, 0, 9, 9, { graus: 5 })]), { h: false, v: false });
    assert.deepEqual(Fonte.ladosDoGrupo([dois[0], cx(0, 0, 9, 9, { temAltura: false })]), { h: true, v: false });
  });
});
