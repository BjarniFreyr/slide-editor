// build.mjs — builds _extensions/slide-editor/slide-editor.js from src/ (plain Node, no npm)
//
// Usage (from any folder):
//   node build.mjs            writes the bundle
//   node build.mjs --check    only checks that the bundle is up to date (alias: --checar)
//
// The files in src/ are NOT independent modules: they are pieces of one
// scope, pasted in the order of the PARTES list below (an editor function
// freely uses the `E` state, `linhas`, `mensagem()`, `t()` etc. from another
// file). Order matters: a `const` can only be used by code that runs after
// it. Functions declared with `function` are visible in the whole scope.
//
// Shape of the result:
//   (function () {
//     "use strict";
//     const I18N = (() => { ... })();           i18n.js (en + pt, t())
//     const Fonte = (() => { ... })();          fonte*.js (no DOM)
//     if (module) { module.exports = Fonte; return; }   (tests in Node)
//     function esperarDados() { ... }           entrada.js
//     function editor(D) { ... }                editor.js ... inicio.js
//   })();
// At render time, slide-editor.lua writes an ASCII-only copy
// (slide-editor.ascii.js) next to it, which is what goes into the page.

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(RAIZ, "src");
const SAIDA = path.join(RAIZ, "_extensions", "slide-editor", "slide-editor.js");
const NOME = "slide-editor.js";

// [file, text pasted before it]
const PARTES = [
  // 0. Language (pure, before Fonte so its messages are translated too)
  "i18n.js",
  // 1. Fonte: the .qmd text, no browser (tested in Node)
  "fonte.js",
  "fonte-chunks-r.js",
  "fonte-tabelas-r.js",
  "fonte-alinhar.js",
  "fonte-formas.js",
  "fonte-exportar.js",
  // 2. Editor: the interface inside the presentation
  "entrada.js",
  ["editor.js", "  function editor(D) {\n"],
  "tema.js",
  "registros.js",
  "pintar.js",
  "desfazer.js",
  "geometria.js",
  "ui.js",
  "interacao.js",
  "acoes.js",
  "copiar.js",
  "formas.js",
  "desenhar.js",
  "grupo.js",
  "popup.js",
  "tabelas.js",
  "tabelas-r.js",
  "tabela-janela.js",
  "texto.js",
  "arquivos.js",
  "imagens.js",
  "recorte.js",
  "galeria.js",
  "organizar.js",
  "inspetor.js",
  "salvar.js",
  "renderizar.js",
  "inicio.js",
];

const CABECALHO = `/*
  slide-editor.js — visual editor for Quarto + Reveal.js presentations

  GENERATED FILE: do not edit it here. The source code is in src/ at the
  root of the slide-editor repository; after changing something there, run
      node build.mjs
  (the list and order of the files are in build.mjs).

  Press E in the presentation to enter edit mode. See README.md.

  Three parts:
    0. I18N: the interface texts (English and Portuguese) and t().
    1. Fonte: changes the .qmd text (attributes, images, passages). It does
       not use the page, so it can be tested in Node (module.exports).
    2. Editor: the interface inside the presentation.
*/
(function () {
  "use strict";

`;
const RODAPE = "  }\n})();\n";

const lerParte = (nome) => {
  let texto = fs.readFileSync(path.join(SRC, nome), "utf8").replace(/\r\n/g, "\n");
  if (texto.charCodeAt(0) === 0xfeff) texto = texto.slice(1);
  return texto;
};

function montar() {
  let saida = CABECALHO;
  for (const p of PARTES) {
    const [nome, antes] = Array.isArray(p) ? p : [p, ""];
    let texto = lerParte(nome);
    if (!texto.endsWith("\n")) texto += "\n";
    saida += antes + texto;
  }
  return saida + RODAPE;
}

// every file of src/ must be in PARTES (a forgotten file would silently be left out)
const fora = fs.readdirSync(SRC).filter((f) => f.endsWith(".js") && !PARTES.some((p) => (Array.isArray(p) ? p[0] : p) === f));
if (fora.length) {
  console.error(`build: files in src/ missing from PARTES in build.mjs: ${fora.join(", ")}`);
  process.exit(1);
}

const codigo = montar();

// syntax error: point to the src/ file the line came from
try {
  new vm.Script(codigo, { filename: NOME });
} catch (e) {
  const m = new RegExp(NOME.replace(".", "\\.") + ":(\\d+)").exec(e.stack || "");
  let onde = "";
  if (m) {
    let linha = Number(m[1]) - CABECALHO.split("\n").length + 1;
    for (const p of PARTES) {
      const [nome, antes] = Array.isArray(p) ? p : [p, ""];
      const n = antes.split("\n").length - 1 + lerParte(nome).replace(/\n$/, "").split("\n").length;
      if (linha <= n) { onde = ` (near src/${nome}:${linha - (antes.split("\n").length - 1)})`; break; }
      linha -= n;
    }
  }
  console.error(`build: syntax error${onde}: ${e.message}`);
  process.exit(1);
}

const atual = fs.existsSync(SAIDA) ? fs.readFileSync(SAIDA, "utf8").replace(/\r\n/g, "\n") : null; // git may check it out with CRLF
if (process.argv.includes("--check") || process.argv.includes("--checar")) {
  if (atual === codigo) { console.log(`build: ${NOME} is up to date with src/.`); process.exit(0); }
  console.error(`build: ${NOME} is out of date; run node build.mjs`);
  process.exit(1);
}
if (atual === codigo) {
  console.log(`build: ${NOME} was already up to date (${PARTES.length} files from src/).`);
} else {
  fs.mkdirSync(path.dirname(SAIDA), { recursive: true });
  fs.writeFileSync(SAIDA, codigo);
  console.log(`build: ${NOME} built from ${PARTES.length} files of src/ (${codigo.split("\n").length - 1} lines).`);
}
