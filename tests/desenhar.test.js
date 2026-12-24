// Testes das contas de desenhar, girar e puxar pontas (v1.2.0).
//   node --test tests/*.test.js
"use strict";
const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const Fonte = require("../_extensions/slide-editor/slide-editor.js");

const perto = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg || ""} ${a} != ${b}`);
const pontoPerto = (p, x, y) => { perto(p.x, x, "x"); perto(p.y, y, "y"); };

describe("desenhar", () => {
  test("caixaDoArrasto: em qualquer direção, e com os lados iguais", () => {
    assert.deepEqual(Fonte.caixaDoArrasto({ x: 100, y: 50 }, { x: 300, y: 150 }), { left: 100, top: 50, width: 200, height: 100 });
    assert.deepEqual(Fonte.caixaDoArrasto({ x: 300, y: 150 }, { x: 100, y: 50 }), { left: 100, top: 50, width: 200, height: 100 });
    assert.deepEqual(Fonte.caixaDoArrasto({ x: 300, y: 150 }, { x: 100, y: 100 }, true), { left: 100, top: -50, width: 200, height: 200 });
    assert.deepEqual(Fonte.caixaDoArrasto({ x: 0, y: 0 }, { x: 10, y: 30 }, true), { left: 0, top: 0, width: 30, height: 30 });
  });
  test("travarAngulo: múltiplo de 15° mais próximo", () => {
    pontoPerto(Fonte.travarAngulo({ x: 0, y: 0 }, { x: 100, y: 5 }), 100, 0);
    pontoPerto(Fonte.travarAngulo({ x: 10, y: 10 }, { x: 8, y: -90 }), 10, -90);
    const p = Fonte.travarAngulo({ x: 0, y: 0 }, { x: 100, y: 98 });
    perto(p.x, p.y);
  });
});

describe("linhas e setas pelas pontas", () => {
  test("caixaDaLinha e pontasDaLinha são inversas, em todas as direções", () => {
    for (const [ax, ay, bx, by] of [[100, 100, 500, 100], [500, 100, 100, 100], [200, 600, 200, 100], [50, 80, 700, 430], [700, 430, 50, 80]]) {
      const c = Fonte.caixaDaLinha({ x: ax, y: ay }, { x: bx, y: by }, 60);
      assert.equal(c.height, 60);
      const p = Fonte.pontasDaLinha(c, c.graus);
      // os graus são gravados com duas casas: erro bem menor que 1 px
      for (const [q, x, y] of [[p.a, ax, ay], [p.b, bx, by]]) assert.ok(Math.hypot(q.x - x, q.y - y) < 0.2);
    }
  });
  test("a seta aponta para onde o arrasto terminou", () => {
    assert.equal(Fonte.caixaDaLinha({ x: 0, y: 0 }, { x: 10, y: 0 }).graus, 0);
    assert.equal(Fonte.caixaDaLinha({ x: 0, y: 0 }, { x: 0, y: 10 }).graus, 90);
    assert.equal(Fonte.caixaDaLinha({ x: 0, y: 0 }, { x: -10, y: 0 }).graus, 180);
    assert.equal(Fonte.caixaDaLinha({ x: 0, y: 0 }, { x: 0, y: -10 }).graus, -90);
  });
});

describe("girar", () => {
  const c = { x: 0, y: 0 }, topo = { x: 0, y: -100 };
  const em = (g) => ({ x: 100 * Math.sin(g * Math.PI / 180), y: -100 * Math.cos(g * Math.PI / 180) });
  test("segue o ponteiro em graus inteiros e gruda nos ângulos retos", () => {
    assert.equal(Fonte.girarAte(0, c, topo, em(37.3)), 37);
    assert.equal(Fonte.girarAte(0, c, topo, em(88)), 90);
    assert.equal(Fonte.girarAte(0, c, topo, em(88), "livre"), 88);
    assert.equal(Fonte.girarAte(37, c, em(37), em(1)), 0);
    assert.equal(Fonte.girarAte(20, c, topo, topo), 20, "sem mover, não muda");
  });
  test("com Shift, de 15 em 15; o resultado fica entre -180 e 180", () => {
    assert.equal(Fonte.girarAte(0, c, topo, em(37.3), "passo"), 30);
    assert.equal(Fonte.girarAte(7, c, topo, em(37.3), "passo"), 45);
    assert.equal(Fonte.girarAte(170, c, topo, em(40)), -150);
  });
});
