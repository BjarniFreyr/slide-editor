# Slide Editor for Quarto Reveal.js

A visual editor that runs **inside your rendered Quarto Reveal.js presentation**.
Press **E** in the browser, then drag, resize, crop, align and restyle
elements, edit text, tables and slide order — and press **Ctrl+S** to write
the changes **back into your `.qmd`**, surgically: only the lines you touched
change; comments, line endings, attribute order and everything else stay as
they were.

No server, no build step for users, no dependencies: one Lua filter, one
JavaScript file and one CSS file.

- Interface in **English** and **Portuguese (Brazil)**, chosen from your document's `lang:`.
- Works in **Edge and Chrome** (they can write to local folders). Other browsers
  can edit and then download the updated `.qmd`.
- Turn it off for the final version with `slide-editor: false`: nothing of the
  editor goes into the page (shapes keep working, see below).

> **How it was made:** the author decided what the editor should do and used it in
> their own presentations. The code was written by AI, with
> [Claude Code](https://claude.com/claude-code), from Anthropic.

## Contents

- [Installation](#installation)
- [Quick start](#quick-start)
- [Features](#features)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Configuration (YAML)](#configuration-yaml)
- [Shapes](#shapes)
- [Production mode: `slide-editor: false`](#production-mode-slide-editor-false)
- [Rendering from the browser](#rendering-from-the-browser)
- [Tables made by R](#tables-made-by-r)
- [Safety: how your `.qmd` is written](#safety-how-your-qmd-is-written)
- [Known limitations](#known-limitations)
- [Development](#development)
- [Português](#português)
- [License](#license)

## Installation

```bash
quarto add gsteiners/slide-editor
```

This copies `_extensions/slide-editor/` into your project (Quarto ≥ 1.6).
Then add the filter to your presentation:

```yaml
---
title: "My talk"
format: revealjs
filters:
  - slide-editor
---
```

If you use other filters that change images or `:::` blocks, list
`slide-editor` **first**, so it can link elements to their source lines
before they are transformed.

## Quick start

1. Render the presentation (`quarto preview talk.qmd`, or Render in Positron/RStudio/VS Code).
2. Open it in **Edge or Chrome** and press **E**. A toolbar appears.
3. Click an element to select it; drag it; double-click text to edit it.
4. Press **Ctrl+S**. The first time, the browser asks for a folder: choose the
   folder that contains your `.qmd` **and** the images it uses (usually your
   project folder). It is remembered.
5. Render again to see the final result.

A complete example is in [`example/slides.qmd`](example/slides.qmd)
(render it from a clone of this repository: `quarto render example/slides.qmd`).

## Features

| Feature | How |
|---|---|
| Select | click (Alt+click: innermost element; Esc: enclosing block) |
| Multiple selection | Shift+click, or drag a box on the slide background |
| Move | drag `.absolute` elements (snaps to the slide and other elements; Alt disables; Shift: only across or only down); arrow keys = 1 px, Shift = 10 px |
| Resize | selection handles, with the same snapping; images keep their aspect ratio, other elements with Shift on a corner. With several selected, the handles around the group resize them together: corners keep the proportion, sides stretch (not with images or rotated elements); text does not change font size |
| Rotate | the round handle (Shift: every 15°; it sticks to right angles, Alt disables) |
| Edit text | double-click or Enter: edits the markdown of that paragraph, list, quote, title or block, with a live preview |
| Detach | takes an element out of the slide flow (makes it `.absolute`, where it is) |
| Inspector (**I**) | side panel: position, size, layer, framing, classes, opacity and rotation; with several selected: align, distribute and match size; with nothing selected: the slide's classes and `data-state` |
| Layers | bring to front / send to back (Ctrl+Shift+] / [), one step (Ctrl+] / [) |
| **+ Text**, **+ Image** | add to the current slide; you can also drop an image file on the slide |
| Replace image | Replace button, or drop a file **onto** an image: keeps position, size and classes |
| Crop | double-click an image (see [limitations](#known-limitations)) |
| **+ Shape** | draw a rectangle, circle, line or arrow with the mouse ([Shapes](#shapes)) |
| Copy / paste style | Ctrl+Alt+C / Ctrl+Alt+V: colors, border, font, opacity, rotation and visual classes; never position, size, layer or id |
| **+ Table** | adds a table; double-click any table to edit it cell by cell (paste cells straight from a spreadsheet); in a [table made by R](#tables-made-by-r), choose columns, order and decimals |
| **+ Slide** (**N**) | inserts a slide from your templates file ([`templates:`](#configuration-yaml)) or a blank one |
| **Organize** (**O**) | thumbnails of all slides: drag to reorder, duplicate or delete |
| Copy / cut / paste | Ctrl+C / Ctrl+X / Ctrl+V, on the same slide or another one, in the same position; also copied as Markdown, to paste into the `.qmd`. A copy drops the `#id` and the R chunk label while the original exists |
| Duplicate / Delete | Ctrl+D / Delete (everything selected, one undo step) |
| Undo / Redo | Ctrl+Z / Ctrl+Y |
| Save | Ctrl+S (Shift+click on Save: choose another project folder) |
| Render | Ctrl+Shift+K ([Rendering from the browser](#rendering-from-the-browser)) |
| Interface theme | ◐ / ☀ / ☾ button: Auto, Light, Dark (only the editor UI changes) |

While editing, all fragments are visible. With nothing selected, arrow keys
still change slides. Slides may start at a `#` or `##` heading, or at a lone
`---` line surrounded by blank lines (an untitled slide); Organize, + Slide and
Duplicate work with all of them.

Images inside the chosen project folder stay linked to the original file
(for example `../figures/chart.svg`). An image from outside the project is
only copied (to `images-dir`) after asking you.

## Keyboard shortcuts

| Key | Action |
|---|---|
| **E** | enter / leave edit mode |
| click / Shift+click | select / add or remove from the selection |
| drag on the background | box selection (Shift: add) |
| arrow keys | move 1 px (Shift: 10 px); with nothing selected, change slides |
| Enter, double-click | edit the text (on an image: crop) |
| Esc | select the enclosing block; again, clear the selection |
| Delete | delete |
| Ctrl+D | duplicate |
| Ctrl+C / Ctrl+X / Ctrl+V | copy / cut / paste elements, also across slides |
| **I** | inspector |
| Ctrl+Alt+C / Ctrl+Alt+V | copy / paste style |
| Ctrl+Shift+] / [ | bring to front / send to back (Ctrl+] / [: one layer) |
| **N** | new slide from a template |
| **O** | organize slides |
| Ctrl+Z / Ctrl+Y | undo / redo |
| Ctrl+S | save to the `.qmd` |
| Ctrl+Shift+K | save and render |
| **?** | the shortcuts window |

## Configuration (YAML)

All options are optional and live under the `slide-editor:` key:

```yaml
slide-editor:
  lang: auto                     # auto | en | pt
  templates: templates.qmd       # slide templates for "+ Slide"
  r-tables-catalog: tables.json  # catalog for the "From R…" button
  images-dir: images             # where copies of outside images go
  r-table-functions: [kable]     # R functions that make tables in chunks
```

| Option | Default | Meaning |
|---|---|---|
| `lang` | `auto` | Interface language. `auto` reads the document's `lang:`: `pt`, `pt-BR`, `pt-PT` → Portuguese; anything else (or none) → English. |
| `templates` | none | A `.qmd` whose slides are offered by **+ Slide**. A comment `<!-- ===== NAME ===== -->` right above a slide names it. Render it once so the gallery shows previews. Without it, + Slide offers a blank slide. |
| `r-tables-catalog` | none | JSON catalog of R tables ([Tables made by R](#tables-made-by-r)). Without it, the **From R…** button does not appear. `false` also disables it. |
| `images-dir` | `images` (`imagens` with the Portuguese interface) | Folder, relative to the `.qmd`, for copies of images from outside the project. |
| `r-table-functions` | `[kable]` | R functions whose chunks are treated as editable tables (column titles and alignment). |

Paths are relative to the `.qmd`. `slide-editor: false` turns the editor off.

**Debugging.** `SLIDE_EDITOR_DEBUG=1 quarto render talk.qmd` prints how many
slides and elements were linked to source lines; `SLIDE_EDITOR_DEBUG=2` also
lists each element left unlinked (usually divs generated by Quarto itself,
such as the footer, or the output of R chunks — they are simply not editable).

## Shapes

Choose a shape in **+ Shape** and drag on the slide to draw it. Rectangles and
circles go from corner to corner (Shift: equal sides); lines and arrows from
one end to the other (Shift: every 15°). A click without dragging, or Enter,
adds one in the default size, and Esc cancels. Afterwards, drag a line or
arrow by its **ends**; the others have resize handles and a round one to rotate.

Shapes are `.absolute`. In the `.qmd` a shape is just an empty `:::` block:

```markdown
::: {.absolute .se-shape .se-rect left=180px top=260px width=420px height=240px style="--se-shape-color: #2563eb; --se-shape-fill: #dbeafe;"}
Optional text inside
:::
```

| Class | Shape |
|---|---|
| `.se-rect` | rectangle |
| `.se-circle` | circle / ellipse |
| `.se-line` | horizontal line through the middle of the box (rotate it to tilt) |
| `.se-arrow` | arrow pointing right (rotate it to point elsewhere) |

| Variable (in `style=`) | Default |
|---|---|
| `--se-shape-color` | the slide's text color (stroke) |
| `--se-shape-stroke` | `4px` (stroke width) |
| `--se-shape-fill` | transparent (rectangle and circle) |

Opacity and rotation are plain CSS (`opacity`, `transform: rotate(…)`), also
available in the inspector. Shapes are drawn by the extension's CSS, identically in
edit mode, in the slideshow and in `?print-pdf`; a rotated shape that is also
a `.fragment` keeps its rotation while editing.

## Production mode: `slide-editor: false`

```yaml
slide-editor: false
```

Nothing of the editor is added to the page — no JavaScript, no interface CSS,
no source data. If the document contains shapes (`.se-shape`), a minimal
`<style>` with just the shape rules (about 3 KB) is added so they still render;
documents without shapes get nothing at all.

## Rendering from the browser

The **Render** button (Ctrl+Shift+K) saves pending changes and asks the
running `quarto preview` server to render again (its `/quarto-render/`
endpoint); the page reloads by itself when the new version is ready, back in
edit mode on the same slide. It only works when the presentation is opened
through `quarto preview` (`http://localhost:…`), for example from Positron's
Viewer "open in browser" button. Opened as a file, render from your editor.

## Tables made by R

A chunk that calls one of `r-table-functions` (default `kable`) is linked to
the table it produces. Double-clicking that table edits how it is shown, and
the change goes into the chunk as ordinary R code. The numbers come from your
data and are never edited here.

| In the window | In the chunk |
|---|---|
| column titles | `col.names = c(...)` |
| alignment | `align = "lrr"` |
| **decimals** of a column | `digits = 1` or `digits = c(0, 1)` (at most that many places, as `kable` does) |
| **rows** | `head(n)` |
| **columns**: show, hide, ◀ move ▶ | `dplyr::select(...)` |
| **sort by**, ascending or descending | `dplyr::arrange(...)` |

Choosing columns and sorting need the catalog below (that is how the editor
knows which columns exist) and the dplyr package. They are offered only when
the chunk just fetches the table and formats it, such as
`tab("2a") |> head(10) |> kable(...)`: with a `filter()`, a comment or a
variable in between, the editor cannot tell which columns arrive at the end
and leaves the code alone. Sorting goes before `head(n)`, so "the first 10
rows" are the first 10 after sorting, and you can sort by a hidden column.
If the table is formatted by your own function, it must accept `digits`
(passing `...` on to `kable` is enough).

With `r-tables-catalog`, the **From R…** button in the table editor replaces
a markdown table with a chunk built from a catalog that your own R code
writes, for example on every render:

```json
{
  "origem": "data/tables.rds",
  "funcao": "tab",
  "funcao_tabela": "kable",
  "tabelas": [
    { "secao": "2a", "titulo": "Visitors by month", "trecho": null,
      "n_linhas": 12, "colunas": ["month", "visitors"], "alinh": "lr",
      "linhas": [["January", "1,200"]],
      "tipos": ["texto", "inteiro"], "valores": [null, [1200]] }
  ],
  "decimal": ".", "milhar": ",", "na": "NA", "locale": "en"
}
```

- `funcao`: the R function that fetches a table by section (default `tab`);
  `head(n)` goes right after it. The chunk becomes
  `tab("2a") |> kable(align = "lr", escape = FALSE)`.
- `funcao_tabela`: the function that formats it (default: the first of `r-table-functions`).
- `linhas`: the first rows, formatted, for the preview; `n_linhas` is the
  total. Send all rows of small tables (up to 200, say): the preview can only
  sort a table it has in full.
- Optional, so the preview shows new decimals and order before rendering:
  - `tipos`: one per column: `numero` (with decimals), `inteiro`, `ano` (no
    thousands separator), `porcento` (text such as `"41%"`, sorted by its
    number), `texto`, `fator`, `data` or `logico`;
  - `valores`: per column, the raw numbers of `linhas` (or a factor's integer
    codes), `null` for the others;
  - `decimal`, `milhar`, `na`: how your function writes numbers and `NA`;
  - `locale`: used in `arrange(..., .locale = )` for text columns (needs the
    stringi package; without it, dplyr sorts "Á" after "Z").
- `origem` (or `rds`): only shown in the dialog.

## Safety: how your `.qmd` is written

- Only the passages you changed are rewritten; the rest of the file is kept
  byte for byte (including CRLF/LF line endings and attribute order).
- Before writing, the `.qmd` is read again from disk. If you edited it in
  another program after rendering, each change looks for its passage where it
  moved to; if it cannot be found, that change is **rejected**, listed with
  the reason, and **stays pending** (with its undo) — nothing is lost.
- Writing happens in two steps: the new text is prepared first, and the
  editor only considers changes saved after the file was actually written. If
  writing fails (a file locked by a sync client, for instance), every change
  stays pending and you get **Try again** and **Download a copy of the .qmd**.
- Closing the tab with unsaved changes asks for confirmation.

## Known limitations

- **Cropping** writes `recorte="left top width height"` (percent of the whole
  image) on the image and previews it live in the editor, but Quarto does not
  apply it by itself: the rendered output needs a crop filter that reads that
  attribute. Without one, the full image is shown.
- **Interactive HTML as an image** (`![](chart.html)`) is edited like an image
  (move, resize, layer); turning it into a scaled `<iframe>` in the output is
  the job of a separate filter.
- Writing to disk needs the File System Access API (Edge, Chrome). In other
  browsers **Save** downloads the updated `.qmd`.
- The text preview while editing is approximate; the final result is Quarto's.

## Development

```
_extensions/slide-editor/   what `quarto add` installs
  _extension.yml
  slide-editor.lua          links elements to source lines; options; shapes-only mode
  slide-editor.js           GENERATED bundle (do not edit)
  slide-editor.css          editor UI + the shapes block (@slide-editor-shapes-begin/-end)
src/                        JavaScript source, one scope split by topic
  i18n.js                   dictionary (English + Portuguese) and t()
  fonte*.js                 pure text layer (no DOM), tested in Node
  editor.js … inicio.js     the interface
tests/                      node --test suites
build.mjs                   joins src/ into the bundle
example/                    demo presentation and templates
```

```bash
node build.mjs              # build _extensions/slide-editor/slide-editor.js
node build.mjs --check      # fail if the bundle is out of date
node --test tests/*.test.js # run the tests
quarto render example/slides.qmd
```

Plain Node (≥ 18), no npm packages. The files in `src/` are not modules: they
are pasted, in the order of `PARTES` in `build.mjs`, into one scope. At render
time the Lua filter writes ASCII-only copies (`*.ascii.js`, `*.ascii.css`)
that are what goes into the page (they avoid broken accents when
`embed-resources: true` puts scripts before `<meta charset>`); they are
generated, and ignored by git.

**Adding a translation.** Every interface text lives in `src/i18n.js` as
`"key": ["English", "Português"]`. Add a column for a new language, list it in
`IDIOMAS` and teach `resolverIdioma()` (and `resolver_idioma()` in the Lua
filter) to pick it. The tests check that every key used in `src/` exists, that
every language has every key, and that placeholders such as `{n}` match.

Source comments and identifiers are in Portuguese (the project started as a
Portuguese-only tool); the interface, the documentation and the YAML options
are in English.

## Português

A interface fica em **português do Brasil** quando o documento tem
`lang: pt-BR` (ou `pt`, `pt-PT`), ou com `slide-editor: lang: pt`. As opções
antigas, em português, continuam aceitas como sinônimos: `editor-de-slides:`
(chave), `idioma`, `modelos`, `catalogo-tabelas`, `pasta-imagens`,
`funcoes-tabela-r`, e a variável `EDITOR_DE_SLIDES_DEBUG`. As formas antigas
(`.ed-forma` com `.ed-retangulo`, `.ed-circulo`, `.ed-linha`, `.ed-seta` e as
variáveis `--ed-forma-cor`, `--ed-forma-espessura`, `--ed-forma-fundo`)
continuam sendo desenhadas e editadas; formas novas usam `.se-shape`.

O autor decidiu o que o editor deveria fazer e o usou nas próprias
apresentações. O código foi escrito por IA, com o
[Claude Code](https://claude.com/claude-code), da Anthropic.

## License

[MIT](LICENSE)
