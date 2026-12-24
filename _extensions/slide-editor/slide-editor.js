/*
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

  // [src/i18n.js] Idioma da interface: dicionário inglês (padrão) + português (BR) e a função t().
  // =========================================================================
  // 0. Idioma (i18n)
  // =========================================================================
  // Puro (sem DOM): vem antes do Fonte, para as mensagens de Fonte.aplicar()
  // também saírem no idioma ativo, e fica público em Fonte.I18N (testes).
  //
  //   t("chave", { n: 3 })   o texto da chave no idioma ativo; {n} vira 3
  //   I18N.definirIdioma(l)  "en" | "pt" | "pt-BR" | "auto"... (ver resolverIdioma)
  //
  // Cada chave guarda [inglês, português]. Sem tradução no idioma ativo, vale
  // o inglês; sem a chave, a própria chave (fácil de achar na tela).
  // Os textos podem ter HTML (ajuda, dicas com <code>): quem os põe numa
  // página com innerHTML confia no dicionário, nunca em {vars} sem escapar.
  const I18N = (() => {
    const IDIOMAS = ["en", "pt"];
    let idioma = "en";

    const TEXTOS = {
      // ---- barra --------------------------------------------------------------
      "bar.name.tip": ["Slide editor — edit mode (E exits)", "Editor de slides — modo de edição (E sai)"],
      "bar.texto": ["+ Text", "+ Texto"],
      "bar.texto.tip": ["Add a text box to this slide", "Acrescentar uma caixa de texto neste slide"],
      "bar.imagem": ["+ Image", "+ Imagem"],
      "bar.imagem.tip": ["Add an image to this slide (or drop a file onto the slide)", "Acrescentar uma imagem neste slide (ou arraste um arquivo para o slide)"],
      "bar.forma": ["+ Shape", "+ Forma"],
      "bar.forma.tip": ["Add a shape to this slide: rectangle, circle, line or arrow", "Acrescentar uma forma neste slide: retângulo, círculo, linha ou seta"],
      "bar.tabela": ["+ Table", "+ Tabela"],
      "bar.tabela.tip": ["Add a table at the end of this slide: typed here{r} (double-click a table to edit its cells)", "Acrescentar uma tabela no fim deste slide: escrita aqui{r} (duplo clique numa tabela edita as células)"],
      "bar.tabela.tip.r": [" or, with the From R… button, one of the R tables", " ou, pelo botão Do R…, uma das tabelas do R"],
      "bar.slide": ["+ Slide", "+ Slide"],
      "bar.slide.tip": ["Add a slide from a template{de} (N)", "Acrescentar um slide a partir de um modelo{de} (N)"],
      "bar.slide.tip.from": [" in {arquivo}", " do {arquivo}"],
      "bar.organizar": ["Organize", "Organizar"],
      "bar.organizar.tip": ["See all slides as thumbnails and drag to reorder them (O)", "Ver todos os slides em miniatura e arrastar para mudar a ordem (O)"],
      "bar.editar": ["Edit", "Editar"],
      "bar.editar.tip": ["Edit the text and attributes (Enter or double-click)", "Editar o texto e os atributos (Enter ou duplo clique)"],
      "bar.trocar": ["Replace", "Trocar"],
      "bar.trocar.tip": ["Replace the image file, keeping position and size (or drop a file onto the image)", "Trocar o arquivo da imagem, mantendo posição e tamanho (ou arraste um arquivo sobre a imagem)"],
      "bar.recortar": ["Crop", "Recortar"],
      "bar.recortar.tip": ["Crop the image (double-click the image)", "Recortar a imagem (duplo clique na imagem)"],
      "bar.soltar": ["Detach", "Soltar"],
      "bar.soltar.tip": ["Take it out of the slide flow so it can be dragged freely (becomes .absolute)", "Tirar do fluxo do slide para poder arrastar livremente (vira .absolute)"],
      "bar.alinhar": ["Align", "Alinhar"],
      "bar.alinhar.tip": ["Align, distribute and match the size of the selection (opens the inspector)", "Alinhar, distribuir e igualar o tamanho dos selecionados (abre o inspetor)"],
      "bar.duplicar": ["Duplicate", "Duplicar"],
      "bar.duplicar.tip": ["Duplicate (Ctrl+D)", "Duplicar (Ctrl+D)"],
      "bar.apagar": ["Delete", "Apagar"],
      "bar.apagar.tip": ["Delete (Delete)", "Apagar (Delete)"],
      "bar.inspetor": ["Inspector", "Inspetor"],
      "bar.inspetor.tip": ["Inspector: position, size, layer, classes, alignment and slide attributes (I)", "Inspetor: posição, tamanho, camada, classes, alinhamento e atributos do slide (I)"],
      "bar.desfazer.tip": ["Undo (Ctrl+Z)", "Desfazer (Ctrl+Z)"],
      "bar.refazer.tip": ["Redo (Ctrl+Y)", "Refazer (Ctrl+Y)"],
      "bar.salvar": ["Save", "Salvar"],
      "bar.salvar.count": ["Save ({n})", "Salvar ({n})"],
      "bar.salvar.tip": ["Write to the .qmd (Ctrl+S). Shift + click: choose another project folder", "Gravar no .qmd (Ctrl+S). Shift + clique: escolher outra pasta do projeto"],
      "bar.renderizar": ["Render", "Renderizar"],
      "bar.renderizar.tip": ["Save and render again through the Positron/Quarto preview (Ctrl+Shift+K); the page reloads by itself when done", "Gravar e renderizar de novo pelo preview do Positron/Quarto (Ctrl+Shift+K); a página recarrega sozinha quando terminar"],
      "bar.ajuda.tip": ["Shortcuts", "Atalhos"],
      "bar.tema.tip": ["Editor interface theme: {tema}. Click to switch to {prox} (slides do not change)", "Tema da interface do editor: {tema}. Clique para mudar para {prox} (os slides não mudam)"],
      "bar.sair.tip": ["Leave edit mode (E)", "Sair do modo de edição (E)"],

      // ---- tema da interface --------------------------------------------------
      "theme.auto": ["Auto (follows the system)", "Auto (segue o sistema)"],
      "theme.light": ["Light", "Claro"],
      "theme.dark": ["Dark", "Escuro"],
      "theme.msg": ["Interface theme: {tema}.", "Tema da interface: {tema}."],

      // ---- seleção e descrições ------------------------------------------------
      "sel.count": ["{n} selected", "{n} selecionados"],
      "sel.multi.free": [" — drag or use the arrow keys to move the {n} detached ones together, and the handles to resize them", " — arraste ou use as setas para mover os {n} soltos juntos, e as alças para mudar o tamanho"],
      "sel.multi.none": [" — none is .absolute: use Detach on each one to move it", " — nenhum é .absolute: use Soltar em cada um para mover"],
      "sel.multi.flow": [" ({n} in the flow stay put)", " ({n} no fluxo ficam parados)"],
      "sel.multi.hint": ["; Shift+click adds or removes; I: align and distribute", "; Shift+clique põe ou tira; I: alinhar e distribuir"],
      "sel.flow": [" — follows the slide flow; use Detach to drag it", " — segue o fluxo do slide; use Soltar para arrastar"],
      "desc.shape": ["shape: {forma}", "forma: {forma}"],
      "desc.layer": [" — layer {z}", " — camada {z}"],
      "desc.rotation": [" — rotation {graus}°", " — rotação {graus}°"],
      "desc.pos": [" — x {x} · y {y} · width {w}", " — x {x} · y {y} · largura {w}"],
      "type.div": ["block", "bloco"],
      "type.img": ["image", "imagem"],
      "type.texto": ["paragraph", "parágrafo"],
      "type.lista": ["list", "lista"],
      "type.citacao": ["quote", "citação"],
      "type.titulo": ["title", "título"],
      "type.slide": ["slide", "slide"],
      "type.slide-new": ["new slide", "slide novo"],
      "type.tabela": ["table", "tabela"],
      "type.tabela-r": ["table (made by R)", "tabela (feita pelo R)"],
      "shape.retangulo": ["rectangle", "retângulo"],
      "shape.circulo": ["circle", "círculo"],
      "shape.linha": ["line", "linha"],
      "shape.seta": ["arrow", "seta"],
      "shape.draw": ["Drag on the slide to draw the {forma} (Shift: equal sides). A click or Enter adds one in the default size; Esc cancels.", "Arraste no slide para desenhar: {forma} (Shift: lados iguais). Um clique ou Enter põe uma do tamanho padrão; Esc cancela."],
      "shape.draw-line": ["Drag from one end to the other to draw the {forma} (Shift: every 15°). A click or Enter adds one in the default size; Esc cancels.", "Arraste de uma ponta à outra para desenhar: {forma} (Shift: de 15° em 15°). Um clique ou Enter põe uma do tamanho padrão; Esc cancela."],
      "shape.end.tip": ["Drag this end (Shift: every 15°; Alt: no snapping)", "Arraste esta ponta (Shift: de 15° em 15°; Alt: sem ímã)"],
      "rotate.tip": ["Rotate (Shift: every 15°; Alt: no snapping)", "Girar (Shift: de 15° em 15°; Alt: sem ímã)"],
      "rotate.live": ["rotation: {graus}°", "rotação: {graus}°"],

      // ---- mensagens gerais ------------------------------------------------------
      "msg.edit-on": ["Edit mode: click an element to select it. E to leave, ? for shortcuts.", "Modo de edição: clique num elemento para selecionar. E para sair, ? para os atalhos."],
      "msg.unsaved": ["There are unsaved changes.", "Há alterações não salvas."],

      // ---- ajuda (?) -------------------------------------------------------------
      "help.title": ["Slide editor", "Editor de slides"],
      "help.key.click": ["click", "clique"],
      "help.key.shiftclick": ["Shift+click", "Shift+clique"],
      "help.key.lasso": ["drag on the background", "arrastar no fundo"],
      "help.key.drag": ["drag", "arrastar"],
      "help.key.arrows": ["arrow keys", "setas"],
      "help.key.enter": ["Enter, double-click", "Enter, duplo clique"],
      "help.k.e": ["enters and leaves edit mode", "entra e sai do modo de edição"],
      "help.k.click": ["selects (Alt+click: the innermost element)", "seleciona (Alt+clique: o elemento mais interno)"],
      "help.k.shiftclick": ["adds to or removes from the selection (several elements of the same slide)", "põe ou tira da seleção (vários elementos do mesmo slide)"],
      "help.k.lasso": ["selects what the box touches (with Shift: adds to the selection)", "seleciona o que a caixa tocar (com Shift: soma à seleção)"],
      "help.k.drag": ["moves; with several, moves all the <code>.absolute</code> ones together (Shift: only across or only down; Alt: no snapping)", "move; com vários, move todos os <code>.absolute</code> juntos (Shift: só na horizontal ou na vertical; Alt: sem ímã)"],
      "help.key.handles": ["handles", "alças"],
      "help.k.handles": ["squares: resize (Shift on a corner: keeps the proportion); circle: rotate (Shift: every 15°); on a line or arrow, drag the ends; with several selected, the squares resize them together", "quadradas: mudam o tamanho (Shift num canto: mantém a proporção); redonda: gira (Shift: de 15° em 15°); numa linha ou seta, arraste as pontas; com vários selecionados, as quadradas mudam o tamanho de todos juntos"],
      "help.k.arrows": ["move 1 px (Shift: 10 px); with nothing selected, change slides", "move 1 px (Shift: 10 px); sem seleção, trocam de slide"],
      "help.k.enter": ["edits the text, list or quote (&gt; ...) (on an image: crops)", "edita o texto, a lista ou a citação (&gt; ...) (na imagem: recorta)"],
      "help.k.esc": ["selects the enclosing block; again, clears the selection", "seleciona o bloco de fora; de novo, tira a seleção"],
      "help.k.delete": ["deletes (everything selected)", "apaga (todos os selecionados)"],
      "help.k.dup": ["duplicates (everything selected)", "duplica (todos os selecionados)"],
      "help.k.i": ["inspector: position, size, layer, classes; with several, align, distribute and match size; with nothing selected, the slide's classes and <code>data-state</code>", "inspetor: posição, tamanho, camada, classes; com vários, alinhar, distribuir e igualar tamanho; sem seleção, classes e <code>data-state</code> do slide"],
      "help.k.shape": ["choose rectangle, circle, line or arrow and drag on the slide to draw it (Shift: equal sides, or every 15°; a click or Enter: default size; Esc cancels)", "escolha retângulo, círculo, linha ou seta e arraste no slide para desenhar (Shift: lados iguais, ou de 15° em 15°; clique ou Enter: tamanho padrão; Esc cancela)"],
      "help.k.clip": ["copies, cuts and pastes elements, on the same slide or another one (the copy is also available as text, to paste into the .qmd)", "copia, recorta e cola elementos, no mesmo slide ou em outro (a cópia também vale como texto, para colar no .qmd)"],
      "help.k.copystyle": ["copies the style (colors, border, font, opacity, rotation, visual classes) of the selection", "copia o estilo (cores, borda, fonte, opacidade, rotação, classes visuais) do selecionado"],
      "help.k.pastestyle": ["pastes the style onto the selection (position, size, layer and id do not change)", "cola o estilo nos selecionados (posição, tamanho, camada e id não mudam)"],
      "help.k.layers": ["bring to front / send to back (Ctrl+] / [: one layer)", "traz para a frente / envia para trás (Ctrl+] / [: uma camada)"],
      "help.k.newslide": ["new slide, from a template", "slide novo, a partir de um modelo"],
      "help.k.o": ["organize: thumbnails of all slides, to drag around", "organizar: miniaturas de todos os slides, para arrastar"],
      "help.k.undo": ["undo / redo", "desfaz / refaz"],
      "help.k.save": ["writes to the .qmd", "grava no .qmd"],
      "help.k.render": ["saves and renders (with the presentation opened by the Positron/Quarto preview)", "grava e renderiza (com os slides abertos pelo preview do Positron/Quarto)"],
      "help.notes": [
        `<p>Only elements with <code>.absolute</code> can be dragged, aligned and distributed; the others follow the slide flow (use <b>Detach</b>).
      Each group operation is a single Ctrl+Z step.
      All fragments stay visible while editing.</p>
      <p>Shapes are <code>::: {.absolute .se-shape .se-rect …}</code> blocks drawn by the extension's CSS
      (the same in the presentation and in the PDF); double-click to write text inside. The ◐ ☀ ☾ button switches the editor
      interface theme (Auto, Light, Dark); slides do not change.</p>
      <p>Each slide starts at a <code>#</code> or <code>##</code> heading or at a lone <code>---</code> line
      surrounded by blank lines (an untitled slide); Organize, + Slide and Duplicate work with all three.</p>
      <p>Double-click a table made by R to choose its columns and their order, sort the rows and set the decimals;
      the numbers always come from the data.</p>
      <p>If saving fails (a locked file, for example), nothing is lost: the changes stay pending
      and you can try again. Rejected changes are shown in a list and also stay pending.</p>`,
        `<p>Só elementos com <code>.absolute</code> podem ser arrastados, alinhados e distribuídos; os outros seguem o fluxo do slide (use <b>Soltar</b>).
      Cada operação em grupo é um passo só do Ctrl+Z.
      Os fragmentos ficam todos visíveis enquanto edita.</p>
      <p>As formas são blocos <code>::: {.absolute .se-shape .se-rect …}</code> desenhados pelo CSS da extensão
      (iguais nos slides e no PDF); duplo clique escreve texto dentro. O botão ◐ ☀ ☾ troca o tema da interface
      do editor (Auto, Claro, Escuro); os slides não mudam.</p>
      <p>Cada slide começa num título <code>#</code> ou <code>##</code> ou numa linha <code>---</code> sozinha,
      com linhas em branco em volta (slide sem título); Organizar, + Slide e Duplicar funcionam com os três.</p>
      <p>Dois cliques numa tabela feita pelo R: escolha as colunas e a ordem delas, ordene as linhas e defina as casas
      decimais; os números vêm sempre dos dados.</p>
      <p>Se a gravação falhar (arquivo bloqueado, por exemplo), nada se perde: as alterações continuam pendentes
      e dá para tentar de novo. Alterações recusadas aparecem numa lista e também continuam pendentes.</p>`,
      ],

      // ---- ações -----------------------------------------------------------------
      "layer.already-front": ["Already at the front.", "Já está na frente."],
      "layer.already-back": ["Already at the back.", "Já está atrás."],
      "layer.normal": ["Normal layer (no z-index).", "Camada normal (sem z-index)."],
      "layer.z": ["Layer {z}.", "Camada {z}."],
      "layer.z.behind": ["Layer {z} — behind the title and the text.", "Camada {z} — atrás do título e do texto."],
      "align.need-abs": ["Align only works on .absolute elements (use Detach).", "Alinhar vale só para elementos .absolute (use Soltar)."],
      "align.done.esquerda": ["Aligned left.", "Alinhado à esquerda."],
      "align.done.centro": ["Aligned to the center.", "Alinhado ao centro."],
      "align.done.direita": ["Aligned right.", "Alinhado à direita."],
      "align.done.topo": ["Aligned to the top.", "Alinhado no topo."],
      "align.done.meio": ["Aligned to the middle.", "Alinhado no meio."],
      "align.done.base": ["Aligned to the bottom.", "Alinhado na base."],
      "align.done-slide.esquerda": ["Aligned to the left of the slide.", "Alinhado à esquerda do slide."],
      "align.done-slide.centro": ["Aligned to the center of the slide.", "Alinhado ao centro do slide."],
      "align.done-slide.direita": ["Aligned to the right of the slide.", "Alinhado à direita do slide."],
      "align.done-slide.topo": ["Aligned to the top of the slide.", "Alinhado no topo do slide."],
      "align.done-slide.meio": ["Aligned to the middle of the slide.", "Alinhado no meio do slide."],
      "align.done-slide.base": ["Aligned to the bottom of the slide.", "Alinhado na base do slide."],
      "align.dist-need": ["Distribute needs 3 or more selected .absolute elements.", "Distribuir precisa de 3 ou mais elementos .absolute selecionados."],
      "align.dist.v": ["Distributed vertically.", "Distribuído na vertical."],
      "align.dist.h": ["Distributed horizontally.", "Distribuído na horizontal."],
      "align.size-need": ["Match size needs 2 or more selected .absolute elements.", "Igualar tamanho precisa de 2 ou mais elementos .absolute selecionados."],
      "align.size.done": ["Size matched to the first selected element.", "Tamanho igualado ao do primeiro selecionado."],
      "act.deleted.1": ["Deleted (Ctrl+Z undoes).", "Apagado (Ctrl+Z desfaz)."],
      "act.deleted.n": ["{n} elements deleted (Ctrl+Z undoes).", "{n} elementos apagados (Ctrl+Z desfaz)."],
      "act.duplicated.1": ["Duplicated.", "Duplicado."],
      "act.duplicated.n": ["{n} elements duplicated.", "{n} elementos duplicados."],
      "act.new-text": ["New text", "Novo texto"],
      "act.slide-new-unsaved": ["New slide: save (Ctrl+S) before adding elements to it, or edit its markdown (double-click).", "Slide novo: grave (Ctrl+S) antes de acrescentar elementos nele, ou edite o markdown dele (duplo clique)."],
      "act.slide-unlinked": ["This slide is not linked to the .qmd.", "Este slide não está ligado ao .qmd."],
      "table.col": ["Column {n}", "Coluna {n}"],

      // ---- formas e estilo ---------------------------------------------------------
      "shape.added": ["Shape added: {forma}. Drag to move, use the handles to change it; colors and stroke in the inspector (I).", "Forma acrescentada: {forma}. Arraste para mover e use as alças para mudar; cores e espessura no inspetor (I)."],
      "style.copy-need": ["Select a block, shape or image to copy its style.", "Selecione um bloco, forma ou imagem para copiar o estilo."],
      "style.copied": ["Style copied.", "Estilo copiado."],
      "style.copied-empty": ["Style copied (the element has no style of its own: pasting removes the style of the others).", "Estilo copiado (o elemento não tem estilo próprio: colar tira o estilo dos outros)."],
      "style.none": ["No style copied: select an element and use Ctrl+Alt+C.", "Nenhum estilo copiado: selecione um elemento e use Ctrl+Alt+C."],
      "style.paste-need": ["Select blocks, shapes or images to paste the style onto.", "Selecione blocos, formas ou imagens para colar o estilo."],
      "style.applied.1": ["Style applied to 1 element.", "Estilo aplicado em 1 elemento."],
      "style.applied.n": ["Style applied to {n} elements.", "Estilo aplicado em {n} elementos."],
      "style.same": ["Nothing changed: the selection already has this style.", "Nada mudou: os selecionados já têm esse estilo."],

      // ---- + Slide (galeria de modelos) -------------------------------------------
      "gal.title": ["New slide", "Novo slide"],
      "gal.from": ["templates from {arquivo}", "modelos de {arquivo}"],
      "gal.none": ["no templates file configured (slide-editor: templates:): blank slide only", "nenhum arquivo de modelos configurado (slide-editor: templates:): só o slide em branco"],
      "gal.missing": ["{arquivo} not found: blank slide only", "não achei {arquivo}: só o slide em branco"],
      "gal.preview": ["template preview", "prévia do modelo"],
      "gal.after": ["after this slide", "depois deste slide"],
      "gal.before": ["before this slide", "antes deste slide"],
      "gal.keys": ["↑↓ choose · Enter inserts · Esc cancels", "↑↓ escolhe · Enter insere · Esc cancela"],
      "gal.insert": ["Insert slide", "Inserir slide"],
      "gal.blank": ["Blank slide", "Slide em branco"],
      "gal.blank.desc": ["title only", "só o título"],
      "gal.blank.title": ["Title", "Título"],
      "gal.blank.preview": ["Blank slide: title only.", "Slide em branco: só o título."],
      "gal.no-preview": ["No preview: render {arquivo} to see the templates here.", "Sem prévia: renderize o {arquivo} para ver os modelos aqui."],
      "gal.unlinked": ["This slide is not linked to the .qmd; go to another slide to insert.", "Este slide não está ligado ao .qmd; vá para outro slide para inserir."],
      "gal.inserted": ["Slide \"{nome}\" inserted. Double-click edits its markdown; after saving and rendering, its elements become editable one by one.", "Slide \"{nome}\" inserido. Duplo clique edita o markdown dele; depois de gravar e renderizar, os elementos ficam editáveis um a um."],
      "ui.cancel": ["Cancel", "Cancelar"],
      "ui.ok": ["OK", "OK"],
      "ui.close": ["Close", "Fechar"],
      "ui.apply": ["Apply", "Aplicar"],

      // ---- pasta do projeto e arquivos ------------------------------------------------
      "files.searching": ["Looking for {arquivo} in \"{pasta}\"…", "Procurando {arquivo} em \"{pasta}\"…"],
      "files.folder-error": ["Could not use that folder: {erro}", "Não deu para usar essa pasta: {erro}"],
      "files.wrong-folder": ["The folder \"{pasta}\" does not contain {arquivo}; kept the previous one. Choose the folder that contains the presentation's folder (open it and click Select folder without selecting any subfolder).", "A pasta \"{pasta}\" não contém {arquivo}; continuei com a anterior. Escolha a pasta que contém a pasta do .qmd (entre nela e clique em Selecionar pasta sem marcar nenhuma subpasta)."],
      "files.ask-folder": ["To write to the .qmd, the browser needs access to the project folder.\n\nChoose the folder that contains the presentation's folder AND the images used in it (usually the folder right above the presentation). It is remembered in this browser.", "Para gravar no .qmd, o navegador precisa de acesso à pasta do projeto.\n\nEscolha a pasta que contém a pasta do .qmd E as figuras usadas nele (em geral, a pasta logo acima da do .qmd). Ela fica lembrada neste navegador."],
      "files.no-fs": ["This browser cannot write to folders (use Edge or Chrome).", "Este navegador não grava em pastas (use o Edge ou o Chrome)."],
      "files.project": ["Project folder: \"{pasta}\" (the .qmd is at {caminho}).", "Pasta do projeto: \"{pasta}\" (o .qmd está em {caminho})."],
      "files.remembered-wrong": ["The remembered project folder (\"{pasta}\") does not contain {arquivo}.\n\nChoose the right folder now? It is the one that contains the presentation's folder and the images folder (usually the folder right above the presentation).", "A pasta do projeto lembrada (\"{pasta}\") não contém {arquivo}.\n\nEscolher agora a pasta certa? É a que contém a pasta do .qmd e a das figuras (em geral, a pasta logo acima da do .qmd)."],
      "files.not-found": ["{arquivo} not found inside \"{pasta}\". Choose the project folder again (Shift + click on Save).", "Não achei {arquivo} dentro de \"{pasta}\". Escolha a pasta do projeto de novo (Shift + clique em Salvar)."],
      "files.no-access": ["no access to the project folder", "sem acesso à pasta do projeto"],
      "files.outside": ["\"{caminho}\" is outside the chosen folder ({pasta}). Choose a folder higher up.", "\"{caminho}\" fica fora da pasta escolhida ({pasta}). Escolha uma pasta mais acima."],

      // ---- imagens -------------------------------------------------------------------
      "img.picker": ["Images and HTML", "Imagens e HTML"],
      "img.copies-outside": ["the copies folder (\"{pasta}\") is outside the chosen project folder.", "a pasta das cópias (\"{pasta}\") fica fora da pasta do projeto escolhida."],
      "img.searching": ["Looking for {nome} in the project folder…", "Procurando {nome} na pasta do projeto…"],
      "img.outside.title": ["Image outside the project folder", "Imagem fora da pasta do projeto"],
      "img.outside.wrong": ["The folder \"{pasta}\" does not contain {arquivo}, so it cannot be used. ", "A pasta \"{pasta}\" não contém {arquivo}, então não serve. "],
      "img.outside.text": ["\"{nome}\" is not inside the chosen project folder (\"{raiz}\"), so the slide cannot point to the original file. If it is in another folder of yours, choose the folder that contains both: in the picker, go to the folder above \"{pastaQmd}\", open it and click Select folder without selecting any subfolder. Copying to {copias}/ also works, but the copy does not follow changes to the original.", "\"{nome}\" não está dentro da pasta do projeto escolhida (\"{raiz}\"), então o slide não pode apontar para o arquivo original. Se ela está em outra pasta sua, escolha a pasta que contém as duas: no seletor, vá até a pasta acima de \"{pastaQmd}\", entre nela e clique em Selecionar pasta sem marcar nenhuma subpasta. Copiar para {copias}/ também funciona, mas a cópia não acompanha as mudanças no original."],
      "img.outside.choose": ["Choose the project folder", "Escolher a pasta do projeto"],
      "img.outside.copy": ["Copy to {pasta}/", "Copiar para {pasta}/"],
      "img.prompt-path": ["Image path, relative to the .qmd folder (put the file there):", "Caminho da imagem, a partir da pasta do .qmd (ponha o arquivo lá):"],
      "img.copied": ["Copied the image to {caminho}.", "Copiei a imagem para {caminho}."],
      "img.error": ["Image: {erro}", "Imagem: {erro}"],
      "img.is-html": ["This element is HTML: replace it with another .html (to use an image, delete the HTML and insert the image).", "Este elemento é um HTML: troque por outro .html (para pôr uma imagem, apague o HTML e insira a imagem)."],
      "img.not-html": ["To put HTML in place of an image, delete the image and insert the HTML.", "Para pôr um HTML no lugar de uma imagem, apague a imagem e insira o HTML."],
      "img.replace-error": ["Replace image: {erro}", "Trocar imagem: {erro}"],
      "img.cropped.title": ["The old image was cropped", "A imagem antiga estava recortada"],
      "img.cropped.text": ["The crop ({recorte}) is in percentages of the old image. What should happen to it on the new image?", "O recorte ({recorte}) é em porcentagens da imagem antiga. O que fazer com ele na imagem nova?"],
      "img.cropped.again": ["Crop again", "Recortar de novo"],
      "img.cropped.remove": ["Remove the crop", "Tirar o recorte"],
      "img.cropped.keep": ["Keep the same percentages", "Manter as mesmas porcentagens"],
      "img.height-adjusted": [" Adjusted the height to the new image's aspect ratio.", " Ajustei a altura para a proporção da imagem nova."],
      "img.fixed-height": [" Warning: the image has a fixed height (height={alt}); if the aspect ratio differs, it will be stretched.", " Atenção: a imagem tem altura fixa (height={alt}); se a proporção for outra, ela vai ficar esticada."],
      "img.replaced": ["Image replaced with {caminho}.", "Imagem trocada por {caminho}."],

      // ---- recorte ---------------------------------------------------------------------
      "crop.need-fs": ["to re-crop an image that is already cropped, use Edge or Chrome (the original file must be read)", "para recortar de novo uma imagem já recortada, use o Edge ou o Chrome (é preciso ler o arquivo original)"],
      "crop.error": ["Crop: {erro}", "Recorte: {erro}"],
      "crop.title": ["Crop image", "Recortar imagem"],
      "crop.title.html": ["Crop HTML", "Recortar HTML"],
      "crop.ratio": ["Aspect ratio", "Proporção"],
      "crop.ratio.free": ["Free", "Livre"],
      "crop.ratio.orig": ["Original", "Original"],
      "crop.ratio.portrait": ["3:4 (portrait)", "3:4 (retrato)"],
      "crop.left": ["left", "esq."],
      "crop.top": ["top", "topo"],
      "crop.width": ["width", "larg."],
      "crop.height": ["height", "alt."],
      "crop.whole": ["Whole image", "Imagem inteira"],
      "crop.note": ["Drag the corners or draw a new rectangle. Shift keeps the aspect ratio. The original file is not changed: the crop is redone on every render.", "Arraste os cantos ou desenhe um novo retângulo. Shift mantém a proporção. O arquivo original não é alterado: o recorte é refeito a cada renderização."],
      "crop.noted": ["Crop recorded; it shows up after saving and rendering.", "Recorte anotado; ele aparece depois de salvar e renderizar."],

      // ---- Organizar --------------------------------------------------------------------
      "org.untitled": ["(untitled)", "(sem título)"],
      "org.interactive": ["interactive content", "conteúdo interativo"],
      "org.title": ["Organize slides", "Organizar slides"],
      "org.keys": ["drag to reorder · Ctrl or Shift + click selects several · Ctrl + arrows moves · Ctrl+D duplicates · Delete deletes · double-click goes to the slide", "arraste para mudar a ordem · Ctrl ou Shift + clique seleciona vários · Ctrl + setas move · Ctrl+D duplica · Delete apaga · duplo clique vai ao slide"],
      "org.dup.tip": ["Duplicate the selected slides (Ctrl+D)", "Duplicar os slides selecionados (Ctrl+D)"],
      "org.del.tip": ["Delete the selected slides (Delete)", "Apagar os slides selecionados (Delete)"],
      "org.size": ["size", "tamanho"],
      "org.cant-delete": ["One of the selected slides is not linked to the .qmd; it cannot be deleted from here.", "Um dos slides selecionados não está ligado ao .qmd; não dá para apagá-lo daqui."],
      "org.cant-delete-all": ["You cannot delete every slide.", "Não dá para apagar todos os slides."],
      "org.cant-dup": ["One of the selected slides is not linked to the .qmd; it cannot be duplicated from here.", "Um dos slides selecionados não está ligado ao .qmd; não dá para duplicá-lo daqui."],
      "org.info.slides.1": ["1 slide", "1 slide"],
      "org.info.slides.n": ["{n} slides", "{n} slides"],
      "org.info.moved.1": ["1 moved", "1 movido"],
      "org.info.moved.n": ["{n} moved", "{n} movidos"],
      "org.info.to-delete": ["{n} to delete", "{n} a apagar"],
      "org.info.copies.1": ["1 copy", "1 cópia"],
      "org.info.copies.n": ["{n} copies", "{n} cópias"],
      "org.copy-suffix": [" (copy)", " (cópia)"],
      "org.done.deleted.1": ["1 slide deleted", "1 slide apagado"],
      "org.done.deleted.n": ["{n} slides deleted", "{n} slides apagados"],
      "org.done.duplicated.1": ["1 slide duplicated", "1 slide duplicado"],
      "org.done.duplicated.n": ["{n} slides duplicated", "{n} slides duplicados"],
      "org.done.order": ["slide order changed", "ordem dos slides mudada"],
      "org.done.tail": [" (Ctrl+Z undoes). Save to write it to the .qmd.", " (Ctrl+Z desfaz). Grave para levar ao .qmd."],
      "sel.lasso-empty": ["No element inside the box.", "Nenhum elemento dentro da caixa."],
      "sel.resizing": ["{n} elements — {w} × {h}", "{n} elementos — {w} × {h}"],
      "clip.need": ["Select what you want to copy first (a slide title cannot be copied).", "Selecione antes o que quer copiar (o título do slide não pode ser copiado)."],
      "clip.none": ["Nothing copied yet: select something and press Ctrl+C.", "Nada copiado ainda: selecione algo e aperte Ctrl+C."],
      "clip.copied.1": ["Copied. Go to any slide and press Ctrl+V.", "Copiado. Vá a qualquer slide e aperte Ctrl+V."],
      "clip.copied.n": ["{n} elements copied. Go to any slide and press Ctrl+V.", "{n} elementos copiados. Vá a qualquer slide e aperte Ctrl+V."],
      "clip.cut.1": ["Cut. Go to any slide and press Ctrl+V (Ctrl+Z undoes).", "Recortado. Vá a qualquer slide e aperte Ctrl+V (Ctrl+Z desfaz)."],
      "clip.cut.n": ["{n} elements cut. Go to any slide and press Ctrl+V (Ctrl+Z undoes).", "{n} elementos recortados. Vá a qualquer slide e aperte Ctrl+V (Ctrl+Z desfaz)."],
      "clip.pasted.1": ["Pasted.", "Colado."],
      "clip.pasted.n": ["{n} elements pasted.", "{n} elementos colados."],
      "sel.moving": ["{n} elements — x {x} · y {y}", "{n} elementos — x {x} · y {y}"],

      // ---- janela de texto ---------------------------------------------------------------
      "text.title.titulo": ["Slide title", "Título do slide"],
      "text.title.slide": ["Whole slide (markdown)", "Slide inteiro (markdown)"],
      "text.title.chunk": ["Chunk code (R)", "Código do chunk (R)"],
      "text.title.citacao": ["Quote (markdown, each line starts with &gt;)", "Citação (markdown, cada linha começa com &gt;)"],
      "text.title.texto": ["Text (markdown)", "Texto (markdown)"],
      "text.attrs": ["Attributes", "Atributos"],
      "text.keys": ["Ctrl+Enter applies · Esc cancels · the preview is approximate", "Ctrl+Enter aplica · Esc cancela · a prévia é aproximada"],
      "table.r-pending": ["R table: appears when the presentation is rendered.", "Tabela do R: aparece no próximo render."],

      // ---- renderizar ---------------------------------------------------------------------
      "render.no-preview": ["To render from here, open the presentation through the Positron/Quarto preview (quarto preview; in Positron's Viewer, the open-in-browser button). Opened another way, render in your editor (Ctrl+Shift+K with the .qmd open).", "Para renderizar daqui, abra os slides pelo preview do Positron/Quarto (quarto preview; no Viewer do Positron, o botão de abrir no navegador). Abertos de outro jeito, renderize no seu editor (Ctrl+Shift+K com o .qmd aberto)."],
      "render.no-fs": ["This browser cannot write the .qmd directly: save (Ctrl+S), put the downloaded file in place of the original and render.", "Este navegador não grava direto no .qmd: grave (Ctrl+S), ponha o arquivo baixado no lugar do original e renderize."],
      "render.running": ["Rendering…", "Renderizando…"],
      "render.running.msg": ["Rendering… the page reloads by itself when done (it may take a minute). Errors show up in the terminal running the preview.", "Renderizando… a página recarrega sozinha quando terminar (pode levar um minuto). Se der erro, ele aparece no terminal do preview."],
      "render.timeout": ["Rendering did not finish within 10 minutes. Check the preview terminal and reload the page (F5) when it is done.", "A renderização não terminou em 10 minutos. Veja o que aconteceu no terminal do preview e recarregue a página (F5) quando ela terminar."],
      "render.done": ["Rendered.", "Renderizado."],
      "reveal.shortcut": ["Edit slides (slide editor)", "Editar slides (editor de slides)"],

      // ---- gravar ----------------------------------------------------------------------
      "save.change": ["change", "alteração"],
      "save.new-f": [" (new)", " (nova)"],
      "save.new-m": [" (new)", " novo"],
      "save.copy-name": ["copy", "copia"],
      "save.line": [" (line {n})", " (linha {n})"],
      "save.rejected": ["rejected", "recusada"],
      "save.pending.1": ["1 change is still pending", "1 alteração ficou pendente"],
      "save.pending.n": ["{n} changes are still pending", "{n} alterações ficaram pendentes"],
      "save.pending.text": ["The rest was written to {onde}. These did not go into the .qmd and are still pending (Ctrl+Z still undoes them). This happens when the passage changed in the .qmd after the last render, or when two changed passages overlap. Render again and redo them, or edit the .qmd by hand.", "O resto foi gravado em {onde}. Estas não foram para o .qmd e continuam pendentes (Ctrl+Z ainda as desfaz). Isso acontece quando o trecho mudou no .qmd depois da última renderização, ou quando dois trechos alterados se sobrepõem. Renderize de novo e refaça-as, ou edite o .qmd à mão."],
      "save.download-saved": ["Download a copy of the saved .qmd", "Baixar cópia do .qmd gravado"],
      "save.err.locked": ["the file is locked (open in another program or being synced by a cloud drive)", "o arquivo está bloqueado (aberto em outro programa ou sendo sincronizado pela nuvem)"],
      "save.err.permission": ["the browser did not grant permission to write to the folder", "o navegador não deu permissão para gravar na pasta"],
      "save.err.notfound": ["the file was not found (was it moved or renamed?)", "o arquivo não foi encontrado (foi movido ou renomeado?)"],
      "save.err.unreadable": ["the file cannot be read right now (sync in progress?)", "não deu para ler o arquivo agora (sincronização em andamento?)"],
      "save.err.quota": ["not enough disk space", "falta espaço em disco"],
      "save.err.changed": ["the file changed while being written", "o arquivo mudou enquanto era gravado"],
      "save.failed.msg": ["Did not write to {onde}: {motivo}. Nothing was lost: the changes are still pending.", "Não gravei em {onde}: {motivo}. Nada foi perdido: as alterações continuam pendentes."],
      "save.retry": ["Try again", "Tentar de novo"],
      "save.download": ["Download a copy of the .qmd", "Baixar cópia do .qmd"],
      "save.failed.title": ["Could not write the .qmd", "Não consegui gravar o .qmd"],
      "save.failed.text": ["Error writing {onde}: {motivo}. No change was lost: they are still pending, and Ctrl+Z still works. Close the file in other programs or wait for the sync to finish, and try again.", "Erro ao gravar {onde}: {motivo}. Nenhuma alteração foi perdida: continuam pendentes, e o Ctrl+Z continua valendo. Feche o arquivo em outros programas ou espere a sincronização terminar e tente de novo."],
      "save.failed.download": [" You can also download the .qmd as it would be, so nothing is lost.", " Também dá para baixar o .qmd como ficaria, para não perder nada."],
      "save.still-pending": ["Changes not saved yet (Ctrl+S tries again).", "Alterações ainda não gravadas (Ctrl+S tenta de novo)."],
      "save.busy": ["Still writing the .qmd…", "Ainda gravando o .qmd…"],
      "save.nothing": ["Nothing to save.", "Nada para salvar."],
      "save.downloaded": ["Downloaded {arquivo} with the changes. Put it in place of the original (this browser cannot write directly; Edge and Chrome can).", "Baixei {arquivo} com as alterações. Ponha no lugar do original (este navegador não grava direto; no Edge ou no Chrome, grava)."],
      "save.downloaded-file": ["the downloaded file", "o arquivo baixado"],
      "save.partial": ["Wrote to {caminho}, but {pendentes} (see the list).", "Gravei em {caminho}, mas {pendentes} (veja a lista)."],
      "save.done": ["Saved to {caminho}. Render again to see the final result.", "Gravado em {caminho}. Renderize de novo para ver o resultado final."],

      // ---- Fonte.aplicar(): por que uma mudança foi recusada ------------------------------
      "apply.no-anchor": ["could not find where to insert", "não achei o lugar de inserir"],
      "apply.changed": ["the passage changed in the .qmd", "o trecho mudou no .qmd"],
      "apply.not-heading": ["the line is not a # or ## heading (a slide without a heading has no {...})", "a linha não é um título # ou ## (slide sem cabeçalho não tem {...})"],
      "apply.overlap": ["it is inside another passage that was also changed", "está dentro de outro trecho que também foi alterado"],

      // ---- tabela ---------------------------------------------------------------------
      "tab.title": ["Table", "Tabela"],
      "tab.title.r": ["Table made by R", "Tabela feita pelo R"],
      "tab.r-note": ["The numbers come from the data (the R chunk): to change them, change the script. Here you change how the table is shown (titles, alignment, decimals, columns, order), and the chunk's code is updated.", "Os números vêm dos dados (o chunk do R): para mudá-los, mude o script. Aqui você muda como a tabela aparece (títulos, alinhamento, casas decimais, colunas, ordem), e o código do chunk acompanha."],
      "tab.tool.col-esq": ["◀ move", "◀ mover"],
      "tab.tool.col-esq.tip": ["Move this column to the left", "Mover esta coluna para a esquerda"],
      "tab.tool.col-dir": ["move ▶", "mover ▶"],
      "tab.tool.col-dir.tip": ["Move this column to the right", "Mover esta coluna para a direita"],
      "tab.digits": ["decimals:", "casas:"],
      "tab.digits.tip": ["Decimal places of this column, at most (digits= in the chunk). Empty: as in the data. Only for columns of numbers with decimals.", "Casas decimais desta coluna, no máximo (digits= no chunk). Vazio: como vem dos dados. Só vale para colunas de números com decimais."],
      "tab.digits.auto": ["auto", "auto"],
      "tab.columns": ["columns:", "colunas:"],
      "tab.columns.tip": ["Click to show or hide a column of the table", "Clique para mostrar ou esconder uma coluna da tabela"],
      "tab.no-columns": ["To choose columns and sort, the table must be in the catalog and the chunk must only fetch it and format it (no filter, mutate, comments or variables in between).", "Para escolher colunas e ordenar, a tabela precisa estar no catálogo e o chunk só pode buscá-la e formatá-la (sem filter, mutate, comentários ou variáveis no meio)."],
      "tab.sort": ["sort by:", "ordenar por:"],
      "tab.sort.tip": ["Sort the rows by a column, even a hidden one. With a number of rows, sorting comes first.", "Ordenar as linhas por uma coluna, mesmo escondida. Com um número de linhas, a ordem vem antes."],
      "tab.sort.none": ["(as in the data)", "(como nos dados)"],
      "tab.sort.asc": ["↑ ascending", "↑ crescente"],
      "tab.sort.desc": ["↓ descending", "↓ decrescente"],
      "tab.tool.sentido": ["↑ ascending", "↑ crescente"],
      "tab.tool.sentido.tip": ["Switch between ascending and descending", "Trocar entre crescente e decrescente"],
      "tab.partial": ["This preview does not show everything yet: the new order or decimals appear after rendering.", "Esta prévia ainda não mostra tudo: a nova ordem ou as casas decimais aparecem depois de renderizar."],
      "tab.tool.linha-antes": ["+ row above", "+ linha acima"],
      "tab.tool.linha-antes.tip": ["Row above the current cell", "Linha acima da célula atual"],
      "tab.tool.linha-depois": ["+ row below", "+ linha abaixo"],
      "tab.tool.linha-depois.tip": ["Row below the current cell", "Linha abaixo da célula atual"],
      "tab.tool.sem-linha": ["− row", "− linha"],
      "tab.tool.sem-linha.tip": ["Delete the current cell's row", "Apagar a linha da célula atual"],
      "tab.tool.coluna-antes": ["+ column left", "+ coluna à esq."],
      "tab.tool.coluna-antes.tip": ["Column to the left of the current cell", "Coluna à esquerda da célula atual"],
      "tab.tool.coluna-depois": ["+ column right", "+ coluna à dir."],
      "tab.tool.coluna-depois.tip": ["Column to the right of the current cell", "Coluna à direita da célula atual"],
      "tab.tool.sem-coluna": ["− column", "− coluna"],
      "tab.tool.sem-coluna.tip": ["Delete the current cell's column", "Apagar a coluna da célula atual"],
      "tab.column": ["column:", "coluna:"],
      "tab.tool.al-l": ["left", "esquerda"],
      "tab.tool.al-l.tip": ["Align the column left", "Alinhar a coluna à esquerda"],
      "tab.tool.al-c": ["center", "centro"],
      "tab.tool.al-c.tip": ["Center the column", "Centralizar a coluna"],
      "tab.tool.al-r": ["right", "direita"],
      "tab.tool.al-r.tip": ["Align the column right (numbers)", "Alinhar a coluna à direita (números)"],
      "tab.head": ["rows:", "linhas:"],
      "tab.head.tip": ["Show only the first rows of the table: adds head(n) to the chunk. Empty: all.", "Mostrar só as primeiras linhas da tabela: põe head(n) no chunk. Vazio: todas."],
      "tab.head.all": ["all", "todas"],
      "tab.from-r": ["From R…", "Do R…"],
      "tab.from-r.tip": ["Replace this table with one of the tables R generates ({arquivo}): the slide gets an R chunk that builds the table", "Trocar esta tabela por uma das tabelas que o R gera ({arquivo}): o slide passa a ter um chunk do R que monta a tabela"],
      "tab.keys": ["Enter moves down · paste cells from a spreadsheet · &lt;br&gt; breaks the line · Ctrl+Enter applies · Esc cancels", "Enter desce · cole células do Excel · &lt;br&gt; quebra a linha · Ctrl+Enter aplica · Esc cancela"],

      // ---- catálogo de tabelas do R ------------------------------------------------------
      "rcat.none": ["No R tables catalog configured (in the YAML, slide-editor: r-tables-catalog:).", "Não há catálogo de tabelas do R configurado (no YAML, slide-editor: r-tables-catalog:)."],
      "rcat.missing": ["Could not find {arquivo} next to the .qmd. It is written by your project's R code when the presentation renders (Render, Ctrl+Shift+K); see the README.", "Não achei o {arquivo} ao lado do .qmd. Ele é gravado pelo código R do projeto a cada render (Renderizar, Ctrl+Shift+K); veja o README."],
      "rcat.more": ["… {n} more rows", "… mais {n} linhas"],
      "rcat.title": ["R table", "Tabela do R"],
      "rcat.info": ["{n} tables{de} · the chunk calls {dados}(...) and {tabela}()", "{n} tabelas{de} · o chunk chama {dados}(...) e {tabela}()"],
      "rcat.info.from": [" from {origem}", " de {origem}"],
      "rcat.search": ["Search by section or title…", "Procurar pela seção ou pelo título…"],
      "rcat.limit.before": ["only the first", "só as primeiras"],
      "rcat.limit.after": ["rows", "linhas"],
      "rcat.note": ["with the note below (.fonte), starting with the title", "com a nota embaixo (.fonte), começando pelo título"],
      "rcat.keys": ["↑↓ choose · Enter uses · Esc cancels", "↑↓ escolhe · Enter usa · Esc cancela"],
      "rcat.use": ["Use this table", "Usar esta tabela"],
      "rcat.no-match": ["No table matches that text.", "Nenhuma tabela com esse texto."],

      // ---- inspetor ---------------------------------------------------------------------
      "insp.close.tip": ["Close the inspector (I)", "Fechar o inspetor (I)"],
      "insp.quick.fragment": ["appears on a click (fragment)", "aparece num clique (fragmento)"],
      "insp.quick.absolute": ["free position (out of the slide flow)", "posição livre (fora do fluxo do slide)"],
      "insp.quick.r-stretch": ["stretches to fill the height left on the slide", "estica para ocupar a altura que sobra no slide"],
      "insp.ref.slide": ["of the slide", "do slide"],
      "insp.ref.group": ["of the group", "do grupo"],
      "insp.align.esquerda": ["Left", "Esquerda"],
      "insp.align.esquerda.tip": ["Align to the left {ref}", "Alinhar à esquerda {ref}"],
      "insp.align.centro": ["Center", "Centro"],
      "insp.align.centro.tip": ["Center horizontally {ref}", "Centralizar na horizontal {ref}"],
      "insp.align.direita": ["Right", "Direita"],
      "insp.align.direita.tip": ["Align to the right {ref}", "Alinhar à direita {ref}"],
      "insp.align.topo": ["Top", "Topo"],
      "insp.align.topo.tip": ["Align to the top {ref}", "Alinhar no topo {ref}"],
      "insp.align.meio": ["Middle", "Meio"],
      "insp.align.meio.tip": ["Center vertically {ref}", "Centralizar na vertical {ref}"],
      "insp.align.base": ["Bottom", "Base"],
      "insp.align.base.tip": ["Align to the bottom {ref}", "Alinhar na base {ref}"],
      "insp.multi.abs": ["{n} with <code>.absolute</code>", "{n} com <code>.absolute</code>"],
      "insp.multi.flow": ["; {n} in the slide flow (they stay put: use Detach on each)", "; {n} no fluxo do slide (ficam parados: use Soltar em cada um)"],
      "insp.sec.align": ["Align", "Alinhar"],
      "insp.sec.align-slide": ["Align (to the slide)", "Alinhar (ao slide)"],
      "insp.sec.align-to-slide": ["Align to slide", "Alinhar ao slide"],
      "insp.sec.distribute": ["Distribute", "Distribuir"],
      "insp.dist.h": ["Horizontal", "Horizontal"],
      "insp.dist.h.tip": ["Same horizontal spacing between them (the outermost ones stay)", "Mesmo espaço entre eles na horizontal (os dos extremos ficam)"],
      "insp.dist.v": ["Vertical", "Vertical"],
      "insp.dist.v.tip": ["Same vertical spacing between them (the outermost ones stay)", "Mesmo espaço entre eles na vertical (os dos extremos ficam)"],
      "insp.dist.need": ["Needs 3 or more <code>.absolute</code> elements.", "Precisa de 3 ou mais elementos <code>.absolute</code>."],
      "insp.sec.size": ["Match size", "Igualar tamanho"],
      "insp.size.w": ["Width", "Largura"],
      "insp.size.w.tip": ["Same width as the first selected", "Mesma largura do primeiro selecionado"],
      "insp.size.h": ["Height", "Altura"],
      "insp.size.h.tip": ["Same height as the first selected", "Mesma altura do primeiro selecionado"],
      "insp.size.both": ["Both", "As duas"],
      "insp.size.both.tip": ["Same width and height as the first selected", "Mesma largura e altura do primeiro selecionado"],
      "insp.size.note": ["Reference: the first selected (stronger highlight). An image without <code>height=</code> keeps its aspect ratio.", "Referência: o primeiro selecionado (destaque mais forte). Imagem sem <code>height=</code> mantém a proporção."],
      "insp.sec.selection": ["Selection", "Seleção"],
      "insp.dup-all.tip": ["Duplicate all (Ctrl+D)", "Duplicar todos (Ctrl+D)"],
      "insp.del-all.tip": ["Delete all (Delete)", "Apagar todos (Delete)"],
      "insp.no-attrs": ["This element has no <code>{…}</code> attributes of its own: edit the text (Enter or double-click). To position it freely, put it inside a <code>:::</code> block.", "Este elemento não tem atributos <code>{…}</code> próprios: edite o texto (Enter ou duplo clique). Para posicionar livremente, ponha-o dentro de um bloco <code>:::</code>."],
      "insp.sec.pos": ["Position and size (slide px)", "Posição e tamanho (px do slide)"],
      "insp.width": ["width", "largura"],
      "insp.width.tip": ["width= (empty: removes)", "width= (vazio: tira)"],
      "insp.height": ["height", "altura"],
      "insp.height.tip": ["height= (empty: removes; an image without height keeps its aspect ratio)", "height= (vazio: tira; imagem sem altura mantém a proporção)"],
      "insp.flow": ["Follows the slide flow: to change the position, use <b>Detach</b>.", "Segue o fluxo do slide: para mudar a posição, use <b>Soltar</b>."],
      "insp.detach.tip": ["Take it out of the flow (becomes .absolute)", "Tirar do fluxo (vira .absolute)"],
      "insp.layer": ["layer", "camada"],
      "insp.layer.tip": ["z-index in style= (empty or 0: normal; negative: behind the title)", "z-index no style= (vazio ou 0: normal; negativo: atrás do título)"],
      "insp.front": ["Front", "Frente"],
      "insp.front.tip": ["In front of the others (Ctrl+Shift+])", "Para a frente dos outros (Ctrl+Shift+])"],
      "insp.back": ["Back", "Trás"],
      "insp.back.tip": ["Behind, even behind the title (Ctrl+Shift+[)", "Para trás, inclusive do título (Ctrl+Shift+[)"],
      "insp.sec.framing": ["Framing (object-position)", "Enquadramento (object-position)"],
      "insp.objx.tip": ["0: shows the left edge; 100: the right", "0: mostra a borda esquerda; 100: a direita"],
      "insp.objy.tip": ["0: shows the top; 100: the bottom", "0: mostra o topo; 100: a base"],
      "insp.framing.note": ["Which part of the image shows when the box crops it (<code>object-fit: {fit}</code>). Empty in both: removes.", "Qual parte da imagem aparece quando ela é cortada pela caixa (<code>object-fit: {fit}</code>). Vazio nos dois: tira."],
      "insp.sec.classes": ["Classes", "Classes"],
      "insp.stroke": ["stroke", "traço"],
      "insp.stroke.tip": ["Stroke color ({v})", "Cor do traço ({v})"],
      "insp.no-border": ["no border", "sem borda"],
      "insp.no-border.tip": ["No border (transparent stroke); again: brings the color back", "Sem borda (traço transparente); de novo: volta a cor"],
      "insp.stroke-w": ["width", "espessura"],
      "insp.stroke-w.tip": ["Stroke width in px ({v}; empty: default)", "Espessura do traço em px ({v}; vazio: padrão)"],
      "insp.fill": ["fill", "fundo"],
      "insp.fill.tip": ["Fill color ({v})", "Cor do preenchimento ({v})"],
      "insp.transparent": ["transparent", "transparente"],
      "insp.transparent.tip": ["No fill; again: fills with the color beside it", "Sem preenchimento; de novo: preenche com a cor ao lado"],
      "insp.sec.shape": ["Shape: {forma}", "Forma: {forma}"],
      "insp.sec.appearance": ["Appearance", "Aparência"],
      "insp.opacity": ["opacity", "opacidade"],
      "insp.opacity.tip": ["Opacity (opacity in style=)", "Opacidade (opacity no style=)"],
      "insp.rotation": ["rotation", "rotação"],
      "insp.rotation.tip": ["Rotation (transform: rotate(…) in style=)", "Rotação (transform: rotate(…) no style=)"],
      "insp.degrees": ["degrees", "graus"],
      "insp.degrees.tip": ["Rotation in degrees, from -180 to 180 (empty or 0: no rotation)", "Rotação em graus, de -180 a 180 (vazio ou 0: sem rotação)"],
      "insp.no-rotation": ["No rotation", "Sem rotação"],
      "insp.sec.style": ["Style", "Estilo"],
      "insp.copy-style": ["Copy style", "Copiar estilo"],
      "insp.copy-style.tip": ["Copies colors, border, font, opacity, rotation and visual classes (Ctrl+Alt+C)", "Copia cores, borda, fonte, opacidade, rotação e classes visuais (Ctrl+Alt+C)"],
      "insp.paste-style": ["Paste style", "Colar estilo"],
      "insp.paste-style.tip": ["Applies the copied style to the selection; position, size, layer and id stay (Ctrl+Alt+V)", "Aplica o estilo copiado nos selecionados; posição, tamanho, camada e id ficam (Ctrl+Alt+V)"],
      "insp.msg.stroke": ["Stroke color: {v}.", "Cor do traço: {v}."],
      "insp.msg.fill": ["Fill: {v}.", "Preenchimento: {v}."],
      "insp.msg.opacity": ["Opacity: {v}%.", "Opacidade: {v}%."],
      "insp.msg.rotation": ["Rotation: {v}°.", "Rotação: {v}°."],
      "insp.msg.no-rotation": ["No rotation.", "Sem rotação."],
      "insp.class.remove.tip": ["Remove the class .{c}", "Tirar a classe .{c}"],
      "insp.no-classes": ["No classes.", "Sem classes."],
      "insp.class.new": ["new", "nova"],
      "insp.class.placeholder": [".class", ".classe"],
      "insp.class.new.tip": ["Add classes (separate with spaces) and press Enter", "Acrescentar classes (separe com espaço) e aperte Enter"],
      "insp.slide.current": ["Current slide", "Slide atual"],
      "insp.slide.new": ["New slide: save (Ctrl+S) to edit its attributes here, or edit its markdown (double-click).", "Slide novo: grave (Ctrl+S) para editar os atributos dele aqui, ou edite o markdown dele (duplo clique)."],
      "insp.slide.hint": ["Select an element to see position, size and classes; Shift+click or drag on the background to select several.", "Selecione um elemento para ver posição, tamanho e classes; Shift+clique ou arraste no fundo para selecionar vários."],
      "insp.slide.no-heading": ["This slide starts at a <code>---</code> line, without a <code>#</code> or <code>##</code> heading. Slides without a heading have no <code>{…}</code> attributes: this is read-only. To give it classes or <code>data-state</code>, replace the <code>---</code> with a heading (<code>## Title {.class}</code>) in the slide's text.", "Este slide começa numa linha <code>---</code>, sem título <code>#</code> ou <code>##</code>. Slides sem cabeçalho não têm atributos <code>{…}</code>: aqui é só leitura. Para dar classes ou <code>data-state</code> a ele, troque o <code>---</code> por um título (<code>## Título {.classe}</code>) no texto do slide."],
      "insp.sec.slide-classes": ["Slide classes", "Classes do slide"],
      "insp.layout.from-template": ["Class from a slide template: adds or removes", "Classe de um modelo de slide: põe ou tira"],
      "insp.layout.from-file": ["Class used on another slide: adds or removes", "Classe usada em outro slide: põe ou tira"],
      "insp.layout.switch": ["switch to", "trocar por"],
      "insp.layout.choose": ["— choose a layout —", "— escolha um layout —"],
      "insp.layout.none": ["(no layout)", "(nenhum layout)"],
      "insp.layout.note": ["Switching removes the templates' layout classes and adds the chosen one; other classes stay.", "Trocar tira as classes de layout dos modelos e põe a escolhida; as outras classes ficam."],
      "insp.sec.layouts": ["Layouts (from templates and this file)", "Layouts (dos modelos e deste arquivo)"],
      "insp.state.value": ["value", "valor"],
      "insp.state.none": ["(none)", "(nenhum)"],
      "insp.state.tip": ["The slide's data-state (empty: removes)", "data-state do slide (vazio: tira)"],
      "insp.state.toggle": ["Adds or removes this state", "Põe ou tira este estado"],
      "insp.state.note": ["Reveal adds the slide's <code>data-state</code> as a class on the page while it is shown.", "O Reveal põe o <code>data-state</code> do slide como classe na página enquanto ele aparece."],
      "insp.msg.no-heading": ["This slide starts at a --- line and has no {…} heading: nothing was changed.", "Este slide começa numa linha --- e não tem cabeçalho {…}: nada foi mudado."],
      "insp.msg.back-to-flow": ["Back in the slide flow (no .absolute).", "Voltou para o fluxo do slide (sem .absolute)."],
      "insp.msg.r-stretch": [".r-stretch: fills the height left on the slide.", ".r-stretch: ocupa a altura que sobra no slide."],
      "insp.msg.class-on": ["Class {c} added.", "Classe {c} posta."],
      "insp.msg.class-off": ["Class {c} removed.", "Classe {c} tirada."],
      "insp.msg.slide-class-on": ["Class {c} added to the slide.", "Classe {c} posta no slide."],
      "insp.msg.slide-class-off": ["Class {c} removed from the slide.", "Classe {c} tirada do slide."],
      "insp.msg.border-back": ["Border back.", "Borda de volta."],
      "insp.msg.no-border": ["No border.", "Sem borda."],
      "insp.msg.fill-on": ["Fill added.", "Preenchimento posto."],
      "insp.msg.fill-off": ["No fill (transparent).", "Sem preenchimento (transparente)."],
      "insp.msg.no-layout": ["Slide without a layout class.", "Slide sem classe de layout."],
      "insp.msg.layout": ["Slide layout: {c}.", "Layout do slide: {c}."],
      "insp.msg.state-off": ["data-state removed.", "data-state tirado."],
      "insp.msg.stroke-default": ["Default stroke width.", "Espessura padrão."],
      "insp.msg.stroke-w": ["Stroke width: {n}px.", "Espessura: {n}px."],
      "insp.msg.objpos-off": ["object-position removed.", "object-position tirado."],
      "insp.msg.attr-off": ["{nome}= removed.", "{nome}= tirado."],
      "insp.err.state": ["data-state cannot contain quotes or braces.", "data-state não pode ter aspas nem chaves."],
      "insp.err.class": ["Invalid class: use letters, digits, - or _ (no spaces, quotes or braces).", "Classe inválida: use letras, números, - ou _ (sem espaço, aspas ou chaves)."],
      "insp.err.rotation": ["Rotation is a number from -180 to 180 (degrees).", "A rotação é um número de -180 a 180 (graus)."],
      "insp.err.stroke": ["Stroke width is a number from 0 to 200 (px).", "A espessura é um número de 0 a 200 (px)."],
      "insp.err.layer": ["The layer is a whole number (negative: behind the title).", "A camada é um número inteiro (negativo: atrás do título)."],
      "insp.err.objpos": ["Use numbers (percent), such as 30 and 70.", "Use números (porcentagem), como 30 e 70."],
      "insp.err.value": ["Invalid value for {nome}: use a number (px) or a value with a unit, such as 50%.", "Valor inválido para {nome}: use um número (px) ou um valor com unidade, como 50%."],
      "insp.err.flow": ["Follows the slide flow: use Detach to position it.", "Segue o fluxo do slide: use Soltar para posicionar."],
    };

    // "pt", "pt-BR", "pt_PT", "Portuguese"... → "pt"; "auto" usa o `lang` do
    // documento; o resto (ou nada) → "en"
    function resolverIdioma(opcao, langDocumento) {
      let v = String(opcao === undefined || opcao === null ? "auto" : opcao).trim().toLowerCase();
      if (v === "" || v === "auto") v = String(langDocumento || "").trim().toLowerCase();
      if (/^(pt|por|portugu)/.test(v)) return "pt";
      return "en";
    }
    function definirIdioma(opcao, langDocumento) {
      idioma = resolverIdioma(opcao, langDocumento);
      return idioma;
    }
    function texto(chave, l) {
      const par = TEXTOS[chave];
      if (!par) return null;
      const i = IDIOMAS.indexOf(l);
      const v = i >= 0 ? par[i] : undefined;
      return v === undefined || v === null || v === "" ? par[0] : v;
    }
    function t(chave, vars) {
      const s = texto(chave, idioma);
      if (s === null) return chave;
      if (!vars) return s;
      return s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] === undefined || vars[k] === null ? m : String(vars[k])));
    }
    // plural simples: chave + ".1" para 1, chave + ".n" para o resto
    function tn(chave, n, vars) {
      return t(chave + (n === 1 ? ".1" : ".n"), Object.assign({ n }, vars || {}));
    }
    // o dicionário de um idioma (chave → texto), com o inglês no que faltar
    function dicionario(l) {
      const d = {};
      for (const k of Object.keys(TEXTOS)) d[k] = texto(k, l);
      return d;
    }
    return { IDIOMAS, TEXTOS, t, tn, resolverIdioma, definirIdioma, idiomaAtual: () => idioma, dicionario };
  })();
  const { t, tn } = I18N;

  // [src/fonte.js] Fonte: atributos, imagens, títulos, slides (#, ## e ---), aplicar(), reordenar(), modelos, prévia de markdown e tabelas em markdown. Sem DOM.
  // =========================================================================
  // 1. Fonte — o texto do .qmd
  // =========================================================================
  const Fonte = (() => {
    const linhasDe = (t) => t.split(/\r?\n/);
    const eolDe = (t) => (/\r\n/.test(t) ? "\r\n" : "\n");
    const vazia = (l) => l === undefined || /^\s*$/.test(l);

    // ---- atributos: {#id .classe chave=valor chave="com espaço"} ----------
    const RE_TOKEN = /#[^\s]+|\.[^\s]+|[^\s=]+=(?:"(?:[^"\\]|\\.)*"|'[^']*'|[^\s]*)|[^\s]+/g;
    const lerAtributos = (dentro) => (dentro || "").match(RE_TOKEN) || [];
    const escrever = (tokens) => tokens.join(" ");
    function chaveDe(t) {
      if (/^[#.]/.test(t)) return null;
      const i = t.indexOf("=");
      return i > 0 ? t.slice(0, i) : null;
    }
    function valor(tokens, chave) {
      for (const t of tokens) {
        if (chaveDe(t) !== chave) continue;
        let v = t.slice(chave.length + 1);
        if (/^"[\s\S]*"$/.test(v)) v = v.slice(1, -1).replace(/\\"/g, '"');
        else if (/^'[\s\S]*'$/.test(v)) v = v.slice(1, -1);
        return v;
      }
      return null;
    }
    function definir(tokens, chave, v) {
      const out = tokens.slice();
      const i = out.findIndex((t) => chaveDe(t) === chave);
      if (v === null || v === undefined) {
        if (i >= 0) out.splice(i, 1);
        return out;
      }
      v = String(v);
      const tok = chave + "=" + (v === "" || /[\s"'{}]/.test(v) ? '"' + v.replace(/"/g, '\\"') + '"' : v);
      if (i >= 0) out[i] = tok;
      else out.push(tok);
      return out;
    }
    // ---- style="a: 1; b: 2;" ---------------------------------------------
    // Sempre termina com ";": o Quarto cola o style de um .absolute com
    // "top: ...; left: ..." sem separador ("z-index: 2top: 10px" não vale).
    const estiloLer = (s) => String(s || "").split(";").map((x) => x.trim()).filter(Boolean).map((x) => {
      const i = x.indexOf(":");
      return i < 0 ? [x.toLowerCase(), ""] : [x.slice(0, i).trim().toLowerCase(), x.slice(i + 1).trim()];
    });
    const estiloProp = (s, prop) => { const e = estiloLer(s).find(([k]) => k === prop); return e ? e[1] : null; };
    function estiloCom(s, prop, v) {
      const d = estiloLer(s).filter(([k]) => k !== prop);
      if (v !== null && v !== undefined && v !== "") d.push([prop, String(v)]);
      return d.length ? d.map(([k, x]) => (x === "" ? k : `${k}: ${x}`)).join("; ") + ";" : null;
    }
    const classes = (tokens) => tokens.filter((t) => t.startsWith(".")).map((t) => t.slice(1));
    const temClasse = (tokens, c) => tokens.includes("." + c);
    function porClasse(tokens, c) {
      if (temClasse(tokens, c)) return tokens.slice();
      const out = tokens.slice();
      let j = 0;
      out.forEach((t, i) => { if (/^[#.]/.test(t)) j = i + 1; });
      out.splice(j, 0, "." + c);
      return out;
    }
    const tirarClasse = (tokens, c) => tokens.filter((t) => t !== "." + c);

    // ---- abertura de bloco ::: {...} ou ::: nome ---------------------------
    const RE_CERCA = /^(\s*:{3,}[ \t]*)(?:\{([^}]*)\}|([^\s{}:]+))([ \t]*:*[ \t]*)$/;
    function cerca(linha) {
      const m = RE_CERCA.exec(linha || "");
      if (!m) return null;
      const tokens = m[2] !== undefined ? lerAtributos(m[2]) : ["." + m[3]];
      return { tokens, montar: (tk) => `${m[1]}{${escrever(tk)}}${m[4]}` };
    }

    // ---- imagens ![alt](src "título"){attrs} -------------------------------
    const RE_IMG = /!\[((?:\\.|[^[\]\\]|\[(?:\\.|[^[\]\\])*\])*)\]\(\s*(<[^>]*>|[^\s)]+)((?:\s+(?:"[^"]*"|'[^']*'))?)\s*\)(?:\{([^}]*)\})?/g;
    function imagens(linha) {
      const out = [];
      const re = new RegExp(RE_IMG.source, "g");
      let m;
      while ((m = re.exec(linha || ""))) {
        out.push({
          ini: m.index, fim: m.index + m[0].length, alt: m[1], src: m[2], titulo: m[3],
          tokens: lerAtributos(m[4]), chaves: m[4] !== undefined,
        });
      }
      return out;
    }
    function montarImagem(im, tokens, src) {
      const s = src !== undefined ? src : im.src;
      return `![${im.alt}](${s}${im.titulo || ""})` + (tokens.length || im.chaves ? `{${escrever(tokens)}}` : "");
    }
    const srcLimpo = (s) => s.replace(/^<([\s\S]*)>$/, "$1");
    const srcEscrito = (s) => (/[\s()]/.test(s) ? `<${s}>` : s);

    // ---- título de slide: "## Texto {attrs}" -------------------------------
    // `attrs` é o trecho "{...}" como está escrito; `tokens`, os atributos
    // lidos dele (#id, .classes, chave=valor).
    const RE_TITULO = /^(#{1,2}[ \t]+)(.*?)([ \t]*\{[^}]*\})?[ \t]*$/;
    function titulo(linha) {
      const m = RE_TITULO.exec(linha || "");
      if (!m) return null;
      const attrs = (m[3] || "").trim();
      return { prefixo: m[1], texto: m[2], attrs, tokens: lerAtributos(attrs.replace(/^\{|\}$/g, "")) };
    }
    // Remonta a linha do título. `texto` null/undefined: mantém o texto;
    // `tokens` null/undefined: mantém os atributos como estão escritos (uma
    // lista vazia tira o "{...}"). Linha que não é título "#"/"##" (um "---",
    // por exemplo) volta intacta.
    function montarTitulo(linha, texto, tokens) {
      const t = titulo(linha);
      if (!t) return linha;
      texto = texto === null || texto === undefined ? t.texto : String(texto).replace(/\s*\n\s*/g, " ").trim();
      let attrs = t.attrs;
      if (Array.isArray(tokens) && escrever(tokens) !== escrever(t.tokens)) attrs = tokens.length ? `{${escrever(tokens)}}` : "";
      return t.prefixo + texto + (attrs ? (texto ? " " : "") + attrs : "");
    }

    // ---- onde começa cada slide -------------------------------------------
    // Um slide começa numa linha "#" ou "##" ou num separador "---" (a linha
    // horizontal, que no Reveal.js abre um slide sem título). Para não
    // confundir com outras coisas, um "---" só é separador de slide quando:
    //   - está fora do cabeçalho YAML, de código, de comentários <!-- --> e
    //     de blocos ::: (lá dentro ele é só uma linha);
    //   - tem linha em branco antes (ou o fim de um ::: ou de um comentário):
    //     "Texto" seguido de "---" é um título sublinhado, não separador;
    //   - tem linha em branco depois (ou o fim do arquivo): "---" seguido de
    //     texto pode ser um bloco YAML no meio do documento.
    // Um "---" seguido (só com linhas em branco entre eles) de um "##" não
    // abre slide: o Pandoc junta os dois num slide só, o do "##". Esse "---"
    // vai junto com o slide do "##" (ao reordenar, apagar ou inserir antes).
    // (editor-de-slides.lua segue as mesmas regras.)
    const abreComentario = (l) => /^\s*<!--/.test(l || "");
    const fechaComentario = (l) => /-->\s*$/.test(l || "");
    const ehTitulo = (l) => /^##?(\s|$)/.test(l || "");
    const ehLinhaHorizontal = (l) => /^---\s*$/.test(l || "");
    const RE_DOIS_PONTOS = /^\s*(:{3,})\s*(.*?)\s*$/;
    function separadorPossivel(linhas, i) {
      if (!ehLinhaHorizontal(linhas[i])) return false;
      const antes = linhas[i - 1];
      const antesOk = i === 0 || vazia(antes) || /^\s*:{3,}\s*$/.test(antes) || fechaComentario(antes);
      return antesOk && (i + 1 >= linhas.length || vazia(linhas[i + 1]));
    }
    // linha depois do cabeçalho YAML (0 se não há)
    function depoisDoYaml(linhas) {
      if (!/^---\s*$/.test(linhas[0] || "")) return 0;
      let i = 1;
      while (i < linhas.length && !/^(---|\.\.\.)\s*$/.test(linhas[i])) i++;
      return i + 1;
    }
    // { inicios: linhas onde começa cada slide, juntos: linhas de "---" que
    //   vão junto com o "##" seguinte }
    function varrerSlides(linhas) {
      const inicios = [], juntos = [];
      let codigo = null, nivel = 0;
      for (let i = depoisDoYaml(linhas); i < linhas.length; i++) {
        const l = linhas[i];
        const m = /^\s*(`{3,}|~{3,})/.exec(l);
        if (codigo) {
          if (m && m[1][0] === codigo[0] && m[1].length >= codigo.length && /^\s*[`~]+\s*$/.test(l)) codigo = null;
          continue;
        }
        if (m) { codigo = m[1]; continue; }
        if (abreComentario(l)) {
          while (i < linhas.length && !linhas[i].includes("-->")) i++;
          continue;
        }
        if (ehTitulo(l)) { inicios.push(i); nivel = 0; continue; }
        const dp = RE_DOIS_PONTOS.exec(l);
        if (dp) {
          if (dp[2].replace(/:+$/, "").trim()) nivel++;
          else if (nivel > 0) nivel--;
          continue;
        }
        if (nivel === 0 && separadorPossivel(linhas, i)) {
          let j = i + 1;
          while (j < linhas.length && vazia(linhas[j])) j++;
          if (/^##(\s|$)/.test(linhas[j] || "")) juntos.push(i);
          else inicios.push(i);
        }
      }
      return { inicios, juntos };
    }
    const linhasDeSlide = (linhas) => varrerSlides(linhas).inicios;
    // o "---" que vai junto com o slide que começa na linha h (ou -1)
    function separadorJunto(linhas, h, juntos) {
      let k = h - 1;
      while (k >= 0 && vazia(linhas[k])) k--;
      return k >= 0 && juntos.includes(k) ? k : -1;
    }
    // início do comentário que termina na linha i (ou -1), sem passar de `limite`
    function inicioDoComentario(linhas, i, limite) {
      for (let j = i; j > limite; j--) {
        if (ehTitulo(linhas[j])) return -1;
        if (abreComentario(linhas[j])) return j;
      }
      return -1;
    }
    // ponto de inserção no fim do slide que começa na linha h; os comentários
    // do fim ficam de fora (no arquivo de modelos, eles são do slide seguinte)
    function fimDoSlide(linhas, h) {
      const { inicios, juntos } = varrerSlides(linhas);
      const prox = inicios.find((x) => x > h);
      let q = prox === undefined ? linhas.length : prox;
      // o "---" que vai junto com o próximo "##" fica com ele
      if (prox !== undefined) { const s = separadorJunto(linhas, prox, juntos); if (s > h) q = s; }
      for (;;) {
        while (q - 1 > h && vazia(linhas[q - 1])) q--;
        if (q - 1 > h && fechaComentario(linhas[q - 1])) {
          const i = inicioDoComentario(linhas, q - 1, h);
          if (i > h) { q = i; continue; }
        }
        return q;
      }
    }
    // ponto de inserção antes do slide que começa na linha h (antes dos
    // comentários que o precedem e do "---" que vai junto com ele)
    function inicioDoSlide(linhas, h) {
      const { inicios, juntos } = varrerSlides(linhas);
      const anterior = [-1, ...inicios].filter((x) => x < h).pop();
      let p = h;
      const s = separadorJunto(linhas, h, juntos);
      if (s > anterior) p = s;
      for (;;) {
        let q = p;
        while (q - 1 > anterior && vazia(linhas[q - 1])) q--;
        if (q - 1 > anterior && fechaComentario(linhas[q - 1])) {
          const i = inicioDoComentario(linhas, q - 1, anterior);
          if (i > anterior) { p = i; continue; }
        }
        return p;
      }
    }

    // ---- reordenar slides ------------------------------------------------------
    // `ordem`: as linhas de título dos slides, na ordem nova. Cada slide leva
    // junto os comentários que vêm antes dele e as linhas até o próximo.
    // Devolve { linhas, mapa(linhaAntiga) -> linhaNova } ou null se nada muda.
    function reordenar(linhas, ordem) {
      const emTexto = ordem.slice().sort((a, b) => a - b);
      if (emTexto.every((h, i) => h === ordem[i])) return null;
      const inicios = emTexto.map((h) => inicioDoSlide(linhas, h));
      for (let i = 1; i < inicios.length; i++) if (inicios[i] <= inicios[i - 1]) return null;
      const pedacos = new Map(emTexto.map((h, i) => [h, { a: inicios[i], b: i + 1 < inicios.length ? inicios[i + 1] : linhas.length }]));
      const out = linhas.slice(0, inicios[0]);
      for (const h of ordem) {
        const c = pedacos.get(h);
        c.novo = out.length;
        out.push(...linhas.slice(c.a, c.b));
        if (!vazia(out[out.length - 1])) out.push(""); // separa do próximo (e termina o arquivo)
      }
      while (out.length > 1 && vazia(out[out.length - 1]) && vazia(out[out.length - 2])) out.pop();
      out[out.length - 1] = "";
      const lista = [...pedacos.values()];
      const mapa = (x) => {
        if (x < inicios[0]) return x;
        const c = lista.find((p) => x >= p.a && x < p.b);
        return c ? c.novo + (x - c.a) : x;
      };
      return { linhas: out, mapa };
    }

    // ---- modelos de slide (o arquivo da opção templates:) ------------------------------
    // Cada slide do arquivo é um modelo. O nome vem do comentário
    // "<!-- ===== NOME ===== -->" que fica antes dele (ou logo abaixo do título).
    function modelos(texto) {
      const linhas = linhasDe(texto);
      const cabecas = linhasDeSlide(linhas);
      const textoDe = (ls) => ls.join("\n").replace(/<!--|-->/g, " ").split("\n").map((l) => l.trim()).filter(Boolean);
      const capitalizar = (t) => {
        // siglas de formatos de arquivo ficam em maiúsculas ("gráfico svg" → "Gráfico SVG")
        const m = t.toLocaleLowerCase("pt-BR").replace(/\b(gif|svg|html|pdf|png|jpe?g|webp|csv|qmd)\b/g, (x) => x.toUpperCase());
        return m.charAt(0).toLocaleUpperCase("pt-BR") + m.slice(1);
      };
      const lista = [];
      let doProximo = [];
      cabecas.forEach((ini, indice) => {
        const fimBruto = indice + 1 < cabecas.length ? cabecas[indice + 1] : linhas.length;
        let corpo = linhas.slice(ini, fimBruto);
        // comentários no fim: são do slide seguinte
        const comentarios = [];
        let fim = corpo.length;
        for (;;) {
          while (fim > 0 && vazia(corpo[fim - 1])) fim--;
          if (fim === 0 || !fechaComentario(corpo[fim - 1])) break;
          let i = fim - 1;
          while (i >= 0 && !abreComentario(corpo[i])) i--;
          if (i <= 0) break;
          comentarios.unshift(...corpo.slice(i, fim));
          fim = i;
        }
        corpo = corpo.slice(0, fim);
        // comentários logo abaixo do título
        const doInicio = [];
        for (let j = 1, dentro = false; j < corpo.length; j++) {
          const l = corpo[j];
          if (dentro) { doInicio.push(l); if (fechaComentario(l)) dentro = false; continue; }
          if (vazia(l)) continue;
          if (abreComentario(l)) { doInicio.push(l); dentro = !fechaComentario(l); continue; }
          break;
        }
        const notas = textoDe(doProximo.length ? doProximo : doInicio);
        doProximo = comentarios;
        const t = titulo(corpo[0]) || { texto: "", attrs: "" };
        const cls = classes(lerAtributos(t.attrs.replace(/^\{|\}$/g, ""))).map((c) => "." + c).join(" ");
        let nome = "";
        const outras = [];
        for (const n of notas) {
          const m = /^=+\s*(.+?)\s*=+$/.exec(n);
          if (m && !nome) nome = capitalizar(m[1]);
          else outras.push(n);
        }
        lista.push({
          rotulo: nome || t.texto || cls || "Slide",
          descricao: [cls, t.texto && nome ? `“${t.texto}”` : ""].filter(Boolean).join("  "),
          detalhe: outras.join(" "),
          linhas: corpo.filter((l) => !/^\s*<!--\s*=+.*=+\s*-->\s*$/.test(l)),
          indice,
        });
      });
      return lista;
    }

    // ---- achar um trecho no texto atual -------------------------------------
    function igual(linhas, p, bloco) {
      for (let j = 0; j < bloco.length; j++) if (linhas[p + j] !== bloco[j]) return false;
      return true;
    }
    function relocar(linhas, ini, bloco) {
      if (ini >= 0 && igual(linhas, ini, bloco)) return ini;
      let melhor = -1;
      for (let p = 0; p + bloco.length <= linhas.length; p++) {
        if (igual(linhas, p, bloco) && (melhor < 0 || Math.abs(p - ini) < Math.abs(melhor - ini))) melhor = p;
      }
      return melhor;
    }

    /*
      Aplica as mudanças no texto `base` (o .qmd como está no disco agora).
      Cada mudança diz qual trecho do .qmd ela altera e traz uma cópia do
      trecho original (`bloco`). Se o trecho não estiver mais na mesma linha
      (o arquivo mudou depois de renderizar), ele é procurado; se não for
      achado, a mudança é recusada (vai para `falhas`) e nada é estragado.

      Mudanças:
        {tipo:"linha",   ini, bloco:[linha], nova: (linhaAtual) => linhaNova}
        {tipo:"titulo",  ini, bloco:[linha], texto?, tokens?}
                         texto e/ou atributos {...} de um título "#"/"##"
                         (montarTitulo); recusada se a linha não for título
                         (um slide que começa em "---" não tem {...})
        {tipo:"trocar",  ini, fim, bloco, novas:[...]}   troca as linhas ini..fim
        {tipo:"corpo",   ini, fim, bloco, novas:[...]}   troca o miolo de um ::: (ini+1..fim-1)
        {tipo:"apagar",  ini, fim, bloco}
        {tipo:"inserir", ancora:{ini, bloco, slide?}, novas:[...], ordem}
                         depois do trecho âncora, ou no fim do slide (slide: true)
      `acompanhar`: [{id, ini, fim, bloco}] — devolve onde cada trecho foi parar.
    */
    function aplicar(base, mudancas, acompanhar = []) {
      const eol = eolDe(base);
      const linhas = linhasDe(base);
      const falhas = [];
      const falhar = (m, motivo) => { m.falhou = motivo; falhas.push(m); };

      // 1) achar os trechos
      for (const m of mudancas) {
        m.falhou = null;
        if (m.tipo === "inserir") {
          const a = m.ancora;
          const p = relocar(linhas, a.ini, a.bloco);
          if (p < 0) { falhar(m, I18N.t("apply.no-anchor")); continue; }
          m._p = a.slide ? (a.antes ? inicioDoSlide(linhas, p) : fimDoSlide(linhas, p)) : p + a.bloco.length;
        } else {
          const p = relocar(linhas, m.ini, m.bloco);
          if (p < 0) { falhar(m, I18N.t("apply.changed")); continue; }
          m._ini = p;
          m._fim = p + m.bloco.length - 1;
        }
      }
      const posicoesBase = new Map();
      for (const t of acompanhar) {
        const p = relocar(linhas, t.ini, t.bloco);
        posicoesBase.set(t.id, p < 0 ? null : { ini: p, fim: p + t.bloco.length - 1 });
      }

      // 2) mudanças dentro de uma linha (não mudam o número de linhas)
      for (const m of mudancas) {
        if (m.falhou) continue;
        if (m.tipo === "linha") linhas[m._ini] = m.nova(linhas[m._ini]);
        else if (m.tipo === "titulo") {
          if (!titulo(linhas[m._ini])) { falhar(m, I18N.t("apply.not-heading")); continue; }
          linhas[m._ini] = montarTitulo(linhas[m._ini], m.texto, m.tokens);
        }
      }

      // 3) trocas de trechos
      let edicoes = [];
      for (const m of mudancas) {
        if (m.falhou || m.tipo === "linha" || m.tipo === "titulo") continue;
        let a, b, novas;
        if (m.tipo === "trocar") { a = m._ini; b = m._fim + 1; novas = m.novas; }
        else if (m.tipo === "corpo") { a = m._ini + 1; b = m._fim; novas = m.novas; }
        else if (m.tipo === "apagar") {
          a = m._ini; b = m._fim + 1; novas = [];
          // leva junto uma linha em branco, para não acumular espaços
          if (b < linhas.length && vazia(linhas[b]) && (a === 0 || vazia(linhas[a - 1]))) b++;
        } else if (m.tipo === "inserir") {
          a = b = m._p;
          novas = m.novas;
        }
        edicoes.push({ a, b, novas, m });
      }
      // inserir logo depois de algo apagado: vai para o lugar dele;
      // depois, linhas em branco em volta do que é inserido, se faltarem
      for (const e of edicoes) {
        if (e.m.tipo !== "inserir") continue;
        const f = edicoes.find((f) => f.b > f.a && f.novas.length === 0 && e.a > f.a && e.a < f.b);
        if (f) e.a = e.b = f.a;
        const seguinte = f ? f.b : e.a;
        e.lider = e.a > 0 && !vazia(linhas[e.a - 1]) ? 1 : 0;
        e.novas = [...(e.lider ? [""] : []), ...e.novas];
        if (seguinte < linhas.length && !vazia(linhas[seguinte])) e.novas.push("");
      }
      // conflitos: algo dentro de um trecho que também muda (o de fora vence)
      edicoes.sort((x, y) => x.a - y.a || (y.b - y.a) - (x.b - x.a));
      const aceitas = [];
      for (const e of edicoes) {
        const choca = aceitas.some((f) => (e.b > e.a)
          ? (f.b > f.a ? e.a < f.b && f.a < e.b : f.a > e.a && f.a < e.b)
          : (f.b > f.a && e.a > f.a && e.a < f.b));
        if (choca) falhar(e.m, I18N.t("apply.overlap"));
        else aceitas.push(e);
      }
      edicoes = aceitas;
      const delta = (e) => e.novas.length - (e.b - e.a);
      // no mesmo ponto: primeiro o que vai dentro de um slide, depois os slides novos
      const ordem = (e) => (e.m.peso || 0) * 1e6 + (e.m.ordem || 0);
      const aplicadas = edicoes.slice().sort((x, y) =>
        y.a - x.a || ((x.a === x.b) - (y.a === y.b)) || ordem(y) - ordem(x));
      for (const e of aplicadas) linhas.splice(e.a, e.b - e.a, ...e.novas);

      // 4) onde cada coisa foi parar
      // (uma inserção exatamente em x empurra x para baixo)
      const mapIni = (x) => x + edicoes.reduce((s, e) => s + (e.b <= x ? delta(e) : 0), 0);
      const mapFimExcl = (y) => y + edicoes.reduce((s, e) => s + ((e.b < y || (e.b === y && e.a < e.b)) ? delta(e) : 0), 0);
      const posicoes = new Map();
      for (const t of acompanhar) {
        const p = posicoesBase.get(t.id);
        if (!p) { posicoes.set(t.id, null); continue; }
        const coberto = edicoes.some((e) => e.b > e.a && e.a <= p.ini && e.b >= p.fim + 1 && e.m.id !== t.id)
          || edicoes.some((e) => e.m.id === t.id && e.m.tipo === "apagar");
        posicoes.set(t.id, coberto ? null : { ini: mapIni(p.ini), fim: mapFimExcl(p.fim + 1) - 1 });
      }
      const inseridos = new Map();
      for (const e of edicoes) {
        if (e.m.tipo !== "inserir") continue;
        const antes = edicoes.reduce((s, f) => s + ((f.b < e.a || (f.b === e.a && f.a < f.b) ||
          (f.a === e.a && f.b === e.a && f !== e && ordem(f) < ordem(e))) ? delta(f) : 0), 0);
        const ini = e.a + antes + e.lider;
        inseridos.set(e.m.id, { ini, fim: ini + e.m.novas.length - 1 });
      }
      return { texto: linhas.join(eol), falhas, posicoes, inseridos };
    }

    // ---- prévia de markdown (aproximada; o resultado final vem do Quarto) --
    const escaparHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    // atributos de markdown -> atributos HTML (como o Quarto faz)
    function atributosHtml(tokens, ehImagem) {
      const id = tokens.find((t) => t.startsWith("#"));
      const cls = classes(tokens);
      const est = [];
      const st = valor(tokens, "style");
      if (st) est.push(st.replace(/;?\s*$/, ";"));
      const chaves = temClasse(tokens, "absolute") ? ["left", "top", "right", "bottom", "width", "height"]
        : ehImagem ? ["width", "height"] : [];
      for (const k of chaves) {
        const v = valor(tokens, k);
        if (v !== null) est.push(`${k}: ${/^-?[\d.]+$/.test(v) ? v + "px" : v};`);
      }
      let out = (id ? ` id="${escaparHtml(id.slice(1))}"` : "") +
        (cls.length ? ` class="${escaparHtml(cls.join(" "))}"` : "") +
        (est.length ? ` style="${escaparHtml(est.join(" "))}"` : "");
      for (const t of tokens) {
        const k = chaveDe(t);
        if (k && k.startsWith("data-")) out += ` ${k}="${escaparHtml(valor(tokens, k))}"`;
      }
      return out;
    }

    function emLinha(s, imagensConhecidas) {
      const guardados = [];
      const guardar = (html) => { guardados.push(html); return `\u0000${guardados.length - 1}\u0000`; };
      let h = s;
      h = h.replace(/!\[([^\]]*)\]\(\s*(<[^>]*>|[^\s)]+)[^)]*\)(\{[^}]*\})?/g, (_, alt, src, attrs) => {
        const conhecida = imagensConhecidas && imagensConhecidas.get(srcLimpo(src));
        if (conhecida) return guardar(conhecida);
        const tk = lerAtributos(attrs ? attrs.slice(1, -1) : "");
        return guardar(`<img src="${escaparHtml(srcLimpo(src))}" alt="${escaparHtml(alt)}"${atributosHtml(tk, true)}>`);
      });
      h = h.replace(/`([^`]+)`/g, (_, c) => guardar(`<code>${escaparHtml(c)}</code>`));
      // [texto]{#id .classe style="..."} e [texto](url "título"): as tags vão
      // guardadas antes de escapar o resto (senão as aspas do style viram
      // &quot; e depois aspas curvas); o texto de dentro segue o caminho normal
      h = h.replace(/(?<![\\!])\[([^\]]*)\]\{([^}]*)\}/g, (_, t, at) =>
        guardar(`<span${atributosHtml(lerAtributos(at), false)}>`) + t + guardar("</span>"));
      h = h.replace(/(?<![\\!])\[([^\]]*)\]\(\s*(<[^>]*>|[^\s)]*)(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g, (_, t, url) => {
        const u = srcLimpo(url);
        const href = u && !/^\s*(javascript|vbscript|data):/i.test(u) ? ` href="${escaparHtml(u)}"` : "";
        return guardar(`<a${href}>`) + t + guardar("</a>");
      });
      h = escaparHtml(h);
      h = h.replace(/&quot;([^\n]*?)&quot;/g, "\u201c$1\u201d");
      h = h.replace(/\\\n/g, "<br>").replace(/\n/g, " ");
      h = h.replace(/\\([\\`*_{}[\]()#+\-.!|~^])/g, (_, c) => guardar(c));
      h = h.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/__([^_]+)__/g, "<strong>$1</strong>");
      h = h.replace(/\*([^*]+)\*/g, "<em>$1</em>").replace(/(^|[^\w])_([^_]+)_(?![\w])/g, "$1<em>$2</em>");
      h = h.replace(/\^([^^\s]+)\^/g, "<sup>$1</sup>").replace(/~([^~\s]+)~/g, "<sub>$1</sub>");
      h = h.replace(/---/g, "—").replace(/--/g, "–");
      return h.replace(/\u0000(\d+)\u0000/g, (_, i) => guardados[+i]);
    }
    // ---- tabelas em markdown (pipe tables) ------------------------------------
    //   | Livro | Indivíduos |
    //   |:------|-----------:|
    //   | A     |        120 |
    const RE_SEP_TABELA = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
    // células de uma linha da tabela ("\|" é uma barra dentro da célula)
    function celulasDe(l) {
      let t = l.trim();
      if (t.startsWith("|")) t = t.slice(1);
      if (t.endsWith("|") && !t.endsWith("\\|")) t = t.slice(0, -1);
      const out = [];
      let cel = "";
      for (let i = 0; i < t.length; i++) {
        if (t[i] === "\\" && t[i + 1] === "|") { cel += "\\|"; i++; continue; }
        if (t[i] === "|") { out.push(cel.trim()); cel = ""; continue; }
        cel += t[i];
      }
      out.push(cel.trim());
      return out;
    }
    const ehSepTabela = (l) => typeof l === "string" && l.includes("-") && RE_SEP_TABELA.test(l);
    const inicioDeTabela = (ls, i) => typeof ls[i] === "string" && ls[i].includes("|") && ehSepTabela(ls[i + 1]);
    // { antes, cab, alinh: ["l"|"c"|"r"|""], linhas: [[...]], depois } ou null
    function lerTabela(ls) {
      const h = ls.findIndex((_, i) => inicioDeTabela(ls, i));
      if (h < 0) return null;
      const cab = celulasDe(ls[h]);
      const n = cab.length;
      const alinh = celulasDe(ls[h + 1]).map((x) => {
        const e = x.startsWith(":"), d = x.endsWith(":");
        return e && d ? "c" : d ? "r" : e ? "l" : "";
      });
      while (alinh.length < n) alinh.push("");
      alinh.length = n;
      const linhasT = [];
      let i = h + 2;
      for (; i < ls.length && !vazia(ls[i]) && ls[i].includes("|"); i++) {
        const c = celulasDe(ls[i]);
        while (c.length < n) c.push("");
        linhasT.push(c.slice(0, n));
      }
      return { antes: ls.slice(0, h), cab, alinh, linhas: linhasT, depois: ls.slice(i) };
    }
    const larguraTexto = (t) => [...t].length;
    function montarTabela(t) {
      const n = t.cab.length;
      // "|" vira "\|"; um "\|" que já vem escapado fica como está (número
      // ímpar de barras invertidas antes). Uma passada só: "a||b" → "a\|\|b".
      const esc = (c) => String(c || "").replace(/\s*\n\s*/g, " ")
        .replace(/(\\*)\|/g, (m, barras) => (barras.length % 2 ? m : barras + "\\|")).trim();
      const cab = t.cab.map(esc), corpo = t.linhas.map((l) => l.map(esc));
      const larg = [];
      for (let j = 0; j < n; j++) larg[j] = Math.max(3, larguraTexto(cab[j] || ""), ...corpo.map((l) => larguraTexto(l[j] || "")));
      const encher = (c, j) => {
        const falta = " ".repeat(larg[j] - larguraTexto(c));
        return t.alinh[j] === "r" ? falta + c : c + falta;
      };
      const linha = (cs) => "| " + cs.map((c, j) => encher(c || "", j)).join(" | ") + " |";
      const sep = "|" + larg.map((w, j) => {
        const a = t.alinh[j];
        if (a === "l") return ":" + "-".repeat(w + 1);
        if (a === "r") return "-".repeat(w + 1) + ":";
        if (a === "c") return ":" + "-".repeat(w) + ":";
        return "-".repeat(w + 2);
      }).join("|") + "|";
      return [...(t.antes || []), linha(cab), sep, ...corpo.map(linha), ...(t.depois || [])];
    }
    // célula: markdown em linha, mais <br> (aceito pelo Pandoc dentro da tabela)
    const celulaHtml = (c, imgs) => emLinha(String(c || ""), imgs).replace(/&lt;br\s*\/?&gt;/gi, "<br>");
    function tabelaHtml(t, imgs) {
      const al = (j) => (t.alinh[j] ? ` style="text-align: ${{ l: "left", r: "right", c: "center" }[t.alinh[j]]}"` : "");
      return "<table><thead><tr>" + t.cab.map((c, j) => `<th${al(j)}>${celulaHtml(c, imgs)}</th>`).join("") + "</tr></thead><tbody>" +
        t.linhas.map((l) => "<tr>" + l.map((c, j) => `<td${al(j)}>${celulaHtml(c, imgs)}</td>`).join("") + "</tr>").join("") +
        "</tbody></table>";
    }

    const RE_ITEM = /^\s*(?:[-*+]|\d+[.)])\s+/;
    function blocosHtml(linhas, imagensConhecidas) {
      let html = "";
      let i = 0;
      while (i < linhas.length) {
        const l = linhas[i];
        if (vazia(l)) { i++; continue; }
        if (abreComentario(l)) {
          while (i < linhas.length && !fechaComentario(linhas[i])) i++;
          i++;
          continue;
        }
        if (/^\s*>/.test(l)) {
          const citacao = [];
          while (i < linhas.length && !vazia(linhas[i]) && (/^\s*>/.test(linhas[i]) || citacao.length)) {
            citacao.push(linhas[i].replace(/^\s*> ?/, ""));
            i++;
            // linha em branco seguida de outra linha com ">": continua a citação
            if (vazia(linhas[i]) && /^\s*>/.test(linhas[i + 1] || "")) { citacao.push(""); i++; }
          }
          html += `<blockquote>${blocosHtml(citacao, imagensConhecidas)}</blockquote>`;
          continue;
        }
        const c = cerca(l);
        if (c) {
          let nivel = 1, j = i + 1;
          for (; j < linhas.length; j++) {
            if (/^\s*:{3,}\s*$/.test(linhas[j])) { if (--nivel === 0) break; }
            else if (cerca(linhas[j])) nivel++;
          }
          html += `<div${atributosHtml(c.tokens, false)}>` +
            blocosHtml(linhas.slice(i + 1, j), imagensConhecidas) + "</div>";
          i = j + 1;
          continue;
        }
        if (RE_ITEM.test(l)) {
          const ordenada = /^\s*\d/.test(l);
          const itens = [];
          while (i < linhas.length) {
            if (vazia(linhas[i])) {
              if (RE_ITEM.test(linhas[i + 1] || "")) { i++; continue; }
              break;
            }
            if (RE_ITEM.test(linhas[i])) itens.push(linhas[i].replace(RE_ITEM, ""));
            else if (itens.length) itens[itens.length - 1] += "\n" + linhas[i].trim();
            i++;
          }
          const tag = ordenada ? "ol" : "ul";
          html += `<${tag}>` + itens.map((t) => `<li>${emLinha(t, imagensConhecidas)}</li>`).join("") + `</${tag}>`;
          continue;
        }
        if (inicioDeTabela(linhas, i)) {
          let j = i;
          while (j < linhas.length && !vazia(linhas[j]) && linhas[j].includes("|")) j++;
          const t = lerTabela(linhas.slice(i, j));
          if (t) { html += tabelaHtml(t, imagensConhecidas); i = j; continue; }
        }
        const h = /^(#{1,6})\s+(.*?)(\s*\{[^}]*\})?\s*$/.exec(l);
        if (h) { html += `<h${h[1].length}>${emLinha(h[2], imagensConhecidas)}</h${h[1].length}>`; i++; continue; }
        const par = [];
        while (i < linhas.length && !vazia(linhas[i]) && !cerca(linhas[i]) && !/^\s*:{3,}\s*$/.test(linhas[i]) && !abreComentario(linhas[i])) par.push(linhas[i++]);
        if (!par.length) { i++; continue; }
        html += `<p>${emLinha(par.join("\n"), imagensConhecidas)}</p>`;
      }
      return html;
    }

  // [src/fonte-chunks-r.js] Fonte: leitura e escrita do código de chunks do R que fazem tabela (col.names, align, head). Sem DOM.
    // ---- chunks do R que fazem tabela ---------------------------------------
    // Mexem só no texto do código; o editor usa para mudar títulos das colunas
    // (col.names), alinhamento (align) e o head(n) de um chunk.
    // `funcoes`: as funções do R que fazem a tabela (no YAML,
    // slide-editor: r-table-functions:); padrão: kable.
    // `funcaoDados`: a função que busca os dados (a do catálogo de tabelas,
    // em que o head(n) é posto logo depois); padrão: tab.
    const FUNCOES_TABELA_R = Object.freeze(["kable"]);
    const FUNCAO_DADOS_R = "tab";
    const escaparRegex = (t) => String(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // a chamada de uma das funções da lista; vale knitr::kable( e nomes com
    // ponto (minha.tabela), mas não um nome maior que termina igual (xkable)
    function reChamada(funcoes) {
      const lista = (Array.isArray(funcoes) && funcoes.length ? funcoes : FUNCOES_TABELA_R).map(escaparRegex);
      return new RegExp(`(?<![\\w.])(${lista.join("|")})\\s*\\(`);
    }
    const RE_CHUNK_R = /^\s*(`{3,})[ \t]*\{r\b[^}\n]*\}[ \t]*\n[\s\S]*?\n[ \t]*\1[ \t]*(?=\n|$)/;
    const ehChunk = (t) => typeof t === "string" && RE_CHUNK_R.test(t);
    function depoisDoChunk(t) { const m = RE_CHUNK_R.exec(t || ""); return m ? t.slice(m[0].length) : ""; }
    const RE_LITERAL_R = /"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/g;
    const lerLiteralR = (m) => (m[1] !== undefined ? m[1] : m[2]).replace(/\\(.)/g, "$1");
    const literalR = (t) => '"' + String(t).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
    const RE_ALINH_R = /\balign\s*=\s*(["'])([^"']*)\1/;
    // onde fecha o parêntese aberto em `i` (pulando os textos entre aspas)
    function fechaParentese(cod, i) {
      let nivel = 0;
      for (let k = i; k < cod.length; k++) {
        const c = cod[k];
        if (c === '"' || c === "'" || c === "`") {
          k++;
          while (k < cod.length && cod[k] !== c) { if (cod[k] === "\\") k++; k++; }
          continue;
        }
        if (c === "(") nivel++;
        else if (c === ")" && --nivel === 0) return k;
      }
      return -1;
    }
    function lerChunkTabela(cod, funcoes) {
      const res = { chamada: reChamada(funcoes).test(cod), nomes: null, nomesLiterais: false, nomesFixos: false, trechoNomes: null, alinh: null, alinhFixo: false };
      const m = /col\.names\s*=\s*c\s*\(/.exec(cod);
      if (m) {
        const a = m.index + m[0].length - 1, b = fechaParentese(cod, a);
        if (b > a) {
          const dentro = cod.slice(a + 1, b);
          res.nomes = [...dentro.matchAll(RE_LITERAL_R)].map(lerLiteralR);
          res.nomesLiterais = dentro.replace(RE_LITERAL_R, "").replace(/[\s,]/g, "") === "";
          res.trechoNomes = { a, b };
        }
      }
      // col.names = uma variável: os títulos ficam como estão
      res.nomesFixos = !res.trechoNomes && /\bcol\.names\s*=/.test(cod);
      const al = RE_ALINH_R.exec(cod);
      if (al) res.alinh = al[2];
      // align = c("l", "r") ou uma variável: o alinhamento fica como está
      else res.alinhFixo = /\balign\s*=/.test(cod);
      return res;
    }
    function inserirArgumento(cod, arg, funcoes) {
      const m = reChamada(funcoes).exec(cod);
      if (!m) return cod;
      const p = m.index + m[0].length;
      return cod.slice(0, p) + arg + (/^\s*\)/.test(cod.slice(p)) ? "" : ", ") + cod.slice(p);
    }
    // o código do chunk com os títulos e o alinhamento novos (null: não mexe)
    function montarChunkTabela(cod, nomes, alinh, funcoes) {
      let out = cod;
      if (nomes) {
        const info = lerChunkTabela(out, funcoes);
        if (info.trechoNomes && info.nomesLiterais && info.nomes.length === nomes.length) {
          // troca cada texto no lugar, mantendo as quebras de linha do código
          let k = 0;
          const { a, b } = info.trechoNomes;
          out = out.slice(0, a + 1) + out.slice(a + 1, b).replace(RE_LITERAL_R, () => literalR(nomes[k++])) + out.slice(b);
        } else if (info.trechoNomes) {
          const { a, b } = info.trechoNomes;
          out = out.slice(0, a + 1) + nomes.map(literalR).join(", ") + out.slice(b);
        } else out = inserirArgumento(out, `col.names = c(${nomes.map(literalR).join(", ")})`, funcoes);
      }
      if (alinh) {
        const al = RE_ALINH_R.exec(out);
        out = al ? out.slice(0, al.index) + `align = "${alinh}"` + out.slice(al.index + al[0].length) : inserirArgumento(out, `align = "${alinh}"`, funcoes);
      }
      return out;
    }
    function argsDeTab(cod, funcaoDados = FUNCAO_DADOS_R) {
      const m = new RegExp(`(?<![\\w.])${escaparRegex(funcaoDados || FUNCAO_DADOS_R)}\\s*\\(`).exec(cod || "");
      if (!m) return null;
      const a = m.index + m[0].length - 1, b = fechaParentese(cod, a);
      if (b < 0) return null;
      return { b, literais: [...cod.slice(a + 1, b).matchAll(RE_LITERAL_R)].map(lerLiteralR) };
    }
    const RE_HEAD_R = /\bhead\s*\(\s*(?:n\s*=\s*)?(\d+)L?\s*\)/;
    const lerHead = (cod) => { const m = RE_HEAD_R.exec(cod || ""); return m ? +m[1] : null; };
    // põe, troca ou tira o head(n) logo depois do tab(...); null: não sabe
    function montarHead(cod, n, funcaoDados) {
      const m = RE_HEAD_R.exec(cod);
      if (m) {
        if (n) return cod.slice(0, m.index) + `head(${n})` + cod.slice(m.index + m[0].length);
        const resto = cod.slice(m.index + m[0].length), p = /^\s*\|>\s*/.exec(resto);
        return p ? cod.slice(0, m.index) + resto.slice(p[0].length) : null;
      }
      const x = argsDeTab(cod, funcaoDados);
      if (!x) return null;
      const p = /^[ \t]*\|>[ \t]*(\n([ \t]*))?/.exec(cod.slice(x.b + 1));
      if (!p) return null;
      if (!n) return cod;
      const ins = x.b + 1 + p[0].length;
      return cod.slice(0, ins) + `head(${n}) |>` + (p[1] ? "\n" + p[2] : " ") + cod.slice(ins);
    }

    // ---- cópias -------------------------------------------------------------
    // tira o recuo comum a todas as linhas (um bloco que estava dentro de uma
    // lista e vai para o slide: com 4 espaços, viraria código)
    function semRecuo(texto) {
      const ls = linhasDe(texto || "");
      const n = Math.min(...ls.filter((l) => !vazia(l)).map((l) => /^ */.exec(l)[0].length));
      return Number.isFinite(n) && n > 0 ? ls.map((l) => l.slice(Math.min(n, /^ */.exec(l)[0].length))).join("\n") : ls.join("\n");
    }
    // tira o nome dos chunks ({r nome} e #| label:): dois iguais no mesmo
    // .qmd param o render
    function semNomesDeChunk(texto) {
      let cerca = null;
      const out = [];
      for (const l of linhasDe(texto || "")) {
        if (cerca) {
          if (new RegExp("^\\s*" + cerca + "`*\\s*$").test(l)) cerca = null;
          else if (/^\s*(?:#|\/\/|--|%%)\|\s*label\s*:/.test(l)) continue;
          out.push(l);
          continue;
        }
        const m = /^(\s*(`{3,})\s*\{[A-Za-z]\w*)(.*)$/.exec(l);
        if (m) { cerca = m[2]; out.push(m[1] + m[3].replace(/^(?:\s+|\s*,\s*)[^\s,=}]+\s*(?=[,}])/, "")); } else out.push(l);
      }
      return out.join("\n");
    }
  // [src/fonte-tabelas-r.js] Fonte: colunas, ordem e casas decimais das tabelas do R (o encadeamento do chunk e a prévia a partir do catálogo). Sem DOM.
    // ---- o encadeamento do chunk ----------------------------------------------
    //   tab("2a") |>
    //     dplyr::arrange(dplyr::desc(n)) |>      ordem das linhas
    //     head(10) |>                            quantas linhas
    //     dplyr::select(livro, n) |>             colunas, na ordem
    //     kable(digits = c(0, 1))                casas decimais (até)
    // O editor só mexe quando reconhece TODOS os passos entre a função de dados
    // e a que faz a tabela; com um filter(), um mutate() ou um comentário no
    // meio, não dá para saber que colunas chegam ao fim, e o código fica como está.
    const RESERVADAS_R = new Set(["if", "else", "repeat", "while", "function", "for", "next", "break",
      "TRUE", "FALSE", "NULL", "Inf", "NaN", "NA", "NA_integer_", "NA_real_", "NA_character_", "in"]);
    const RE_NOME_R = "(?:`(?:[^`\\\\]|\\\\.)+`|(?:[\\p{L}]|\\.(?!\\d))[\\p{L}\\p{N}._]*)";
    // nome de coluna como se escreve no R: livro, `0–2`, `Capitania do Porto`
    const nomeR = (n) => (/^(?:[A-Za-z]|\.(?![0-9]))[A-Za-z0-9._]*$/.test(n) && !RESERVADAS_R.has(n) ? n
      : "`" + String(n).replace(/\\/g, "\\\\").replace(/`/g, "\\`") + "`");
    function lerNomeR(txt) {
      const s = String(txt).trim();
      if (!new RegExp(`^${RE_NOME_R}$`, "u").test(s)) return null;
      return s[0] === "`" ? s.slice(1, -1).replace(/\\(.)/g, "$1") : (RESERVADAS_R.has(s) ? null : s);
    }

    // os argumentos entre os parênteses `a` e `b`: [{ nome, valor, ini, fim }]
    // (posições no código; nome null: argumento sem nome)
    function argumentosR(cod, a, b) {
      const out = [];
      let nivel = 0, ini = a + 1;
      const fechar = (fim) => {
        const bruto = cod.slice(ini, fim);
        if (bruto.trim()) {
          const m = /^\s*([\p{L}.][\p{L}\p{N}._]*)\s*=(?!=)\s*/u.exec(bruto);
          out.push({ nome: m ? m[1] : null, valor: bruto.slice(m ? m[0].length : 0).trim(), ini, fim });
        }
        ini = fim + 1;
      };
      for (let k = a + 1; k < b; k++) {
        const c = cod[k];
        if (c === '"' || c === "'" || c === "`") {
          k++;
          while (k < b && cod[k] !== c) { if (cod[k] === "\\") k++; k++; }
        } else if ("([{".includes(c)) nivel++;
        else if (")]}".includes(c)) nivel--;
        else if (c === "," && nivel === 0) fechar(k);
      }
      fechar(b);
      return out;
    }

    // ---- arrange(): uma coluna só, crescente ou decrescente ---------------------
    // Porcentagem guardada como texto ("41%") é ordenada pelo número:
    //   arrange(desc(as.numeric(sub("%", "", prop))))
    // e texto, com o locale do catálogo (sem ele, o dplyr põe "Á" depois do "Z").
    function lerOrdemR(args) {
      const soltos = args.filter((x) => x.nome === null), nomeados = args.filter((x) => x.nome !== null);
      if (soltos.length !== 1 || nomeados.some((x) => x.nome !== ".locale")) return null;
      let v = soltos[0].valor, desc = false;
      const d = /^(?:dplyr::)?desc\s*\(([\s\S]*)\)$/.exec(v);
      if (d) { desc = true; v = d[1].trim(); }
      const p = /^as\.numeric\s*\(\s*sub\s*\(\s*"%"\s*,\s*""\s*,([\s\S]*)\)\s*\)$/.exec(v);
      const coluna = lerNomeR(p ? p[1] : v);
      return coluna === null ? null : { coluna, desc };
    }
    // ordem: { coluna, desc, tipo } (tipo da coluna no catálogo)
    function escreverOrdemR(ordem, locale) {
      let x = nomeR(ordem.coluna);
      if (ordem.tipo === "porcento") x = `as.numeric(sub("%", "", ${x}))`;
      if (ordem.desc) x = `dplyr::desc(${x})`;
      return `dplyr::arrange(${x}${ordem.tipo === "texto" && locale ? `, .locale = ${literalR(locale)}` : ""})`;
    }

    // Lê o encadeamento. null: não reconhece tudo. Senão:
    //   { fimDados, passos: [{ tipo, ini, fim, n | colunas | ordem }], tabela: { ini, a, b } }
    // (`ini` de um passo é onde começa o " |> " que o liga ao anterior)
    function lerEncadeamento(cod, funcaoDados, funcoes) {
      const x = argsDeTab(cod, funcaoDados);
      if (!x) return null;
      const lista = (Array.isArray(funcoes) && funcoes.length ? funcoes : FUNCOES_TABELA_R);
      const passos = [], vistos = new Set();
      let p = x.b + 1;
      for (;;) {
        const m = /^\s*(?:\|>|%>%)\s*(?:([\p{L}\p{N}._]+)::)?([\p{L}.][\p{L}\p{N}._]*)\s*\(/u.exec(cod.slice(p));
        if (!m) return null;
        const a = p + m[0].length - 1, b = fechaParentese(cod, a);
        if (b < 0) return null;
        if (lista.includes(m[2])) return { fimDados: x.b + 1, passos, tabela: { ini: p, a, b } };
        const args = argumentosR(cod, a, b), passo = { tipo: m[2], ini: p, fim: b + 1 };
        if (vistos.has(m[2])) return null;
        vistos.add(m[2]);
        if (m[2] === "head") {
          if (args.length !== 1 || (args[0].nome !== null && args[0].nome !== "n") || !/^\d+L?$/.test(args[0].valor)) return null;
          passo.n = parseInt(args[0].valor, 10);
        } else if (m[2] === "select") {
          passo.colunas = args.map((y) => (y.nome === null ? lerNomeR(y.valor) : null));
          if (!passo.colunas.length || passo.colunas.includes(null) || new Set(passo.colunas).size !== passo.colunas.length) return null;
        } else if (m[2] === "arrange") {
          passo.ordem = lerOrdemR(args);
          if (!passo.ordem) return null;
        } else return null;
        passos.push(passo);
        p = b + 1;
      }
    }
    // Muda os passos pedidos; o resto do código fica igual. Em `quer`, uma
    // chave ausente não mexe; null tira o passo:
    //   { ordem: {coluna, desc, tipo}, n: 10, colunas: ["livro", "n"], locale }
    // Um passo mudado vai para o lugar canônico (arrange, head, select): assim
    // dá para ordenar por uma coluna escondida e o head() pega as primeiras
    // linhas já ordenadas.
    function montarEncadeamento(cod, quer, funcaoDados, funcoes) {
      const ler = (c) => lerEncadeamento(c, funcaoDados, funcoes);
      if (!ler(cod)) return null;
      let out = cod;
      const por = (tipo, texto) => {
        let e = ler(out);
        const velho = e.passos.find((s) => s.tipo === tipo);
        if (velho) { out = out.slice(0, velho.ini) + out.slice(velho.fim); e = ler(out); }
        if (texto === null) return;
        const arr = e.passos.find((s) => s.tipo === "arrange");
        const pos = tipo === "arrange" ? e.fimDados : tipo === "head" ? (arr ? arr.fim : e.fimDados) : e.tabela.ini;
        // a mesma ligação (quebra de linha e recuo) do passo que vem depois
        const liga = /^\s*(?:\|>|%>%)\s*/.exec(out.slice(pos))[0];
        out = out.slice(0, pos) + liga + texto + out.slice(pos);
      };
      if (quer.colunas !== undefined) por("select", quer.colunas && `dplyr::select(${quer.colunas.map(nomeR).join(", ")})`);
      if (quer.n !== undefined) por("head", quer.n ? `head(${quer.n})` : null);
      if (quer.ordem !== undefined) por("arrange", quer.ordem && escreverOrdemR(quer.ordem, quer.locale));
      return out;
    }

    // ---- digits = 1 ou digits = c(0, 1): casas decimais, até tantas ------------
    const CASAS_PADRAO_R = 7; // getOption("digits"): sem digits=, o kable arredonda para 7
    function argDigits(cod, funcoes) {
      const m = reChamada(funcoes).exec(cod);
      if (!m) return null;
      const a = m.index + m[0].length - 1, b = fechaParentese(cod, a);
      if (b < 0) return null;
      const args = argumentosR(cod, a, b), k = args.findIndex((x) => x.nome === "digits");
      return { a, b, args, k };
    }
    // { casas: [1] | [0, 1, ...] | null (não há), fixo: há, mas não são só números }
    function lerCasas(cod, funcoes) {
      const x = argDigits(cod, funcoes);
      if (!x || x.k < 0) return { casas: null, fixo: false };
      const m = /^(?:c\s*\(([\d\sL,]*)\)|(\d+)L?)$/.exec(x.args[x.k].valor);
      const casas = m ? (m[2] !== undefined ? [m[2]] : m[1].split(",")).map((s) => parseInt(s, 10)) : [];
      return casas.length && casas.every(Number.isFinite) ? { casas, fixo: false } : { casas: null, fixo: true };
    }
    // casas: uma por coluna que aparece; null tira o digits=
    function montarCasas(cod, casas, funcoes) {
      const x = argDigits(cod, funcoes);
      if (!x) return cod;
      const txt = casas && casas.length
        ? "digits = " + (casas.every((c) => c === casas[0]) ? String(casas[0]) : `c(${casas.join(", ")})`) : null;
      if (x.k < 0) return txt ? inserirArgumento(cod, txt, funcoes) : cod;
      const arg = x.args[x.k];
      if (txt) {
        const bruto = cod.slice(arg.ini, arg.fim);
        return cod.slice(0, arg.ini) + /^\s*/.exec(bruto)[0] + txt + /\s*$/.exec(bruto)[0] + cod.slice(arg.fim);
      }
      // tira também uma das vírgulas (a de antes ou, no primeiro, a de depois)
      if (x.k > 0) return cod.slice(0, arg.ini - 1) + cod.slice(arg.fim);
      if (cod[arg.fim] === ",") return cod.slice(0, arg.ini) + cod.slice(arg.fim + 1).replace(/^\s+/, "");
      return cod.slice(0, arg.ini) + cod.slice(arg.fim);
    }

    // ---- a prévia: o que o R faria com esses passos ------------------------------
    // Catálogo (campos opcionais; sem eles a prévia espera o próximo render):
    //   tabela.tipos    por coluna: numero, inteiro, ano, texto, porcento, fator, data, logico
    //   tabela.valores  por coluna: os números crus (ou o código do fator); null nas outras
    //   catalogo.decimal, .milhar, .na, .locale
    // round() do R (>= 4.0): dos dois candidatos com essas casas, o mais perto;
    // no empate, o de último algarismo par (12,5 → 12)
    function arredondarR(v, casas) {
      const x = Math.abs(v), f = 10 ** casas, i = Math.floor(x * f);
      const baixo = i / f, cima = Math.ceil(x * f) / f;
      const db = x - baixo, dc = cima - x;
      const r = db < dc || (db === dc && i % 2 === 0) ? baixo : cima;
      return v < 0 && r ? -r : r;
    }
    const casasDe = (v) => { const m = /\.(\d+)$/.exec(Number(v.toPrecision(7)).toFixed(12).replace(/0+$/, "")); return m ? m[1].length : 0; };
    // uma coluna de números como o kable a escreve: todas as células com as
    // casas de que a mais longa precisa (até 7 algarismos significativos)
    function formatarColunaR(valores, casas, marcas = {}) {
      const arred = valores.map((v) => (v === null ? null : arredondarR(v, casas)));
      const n = Math.max(0, ...arred.filter((v) => v !== null).map(casasDe));
      return arred.map((v) => {
        if (v === null) return marcas.na !== undefined ? marcas.na : "NA";
        const [int, dec] = Math.abs(v).toFixed(n).split(".");
        return (v < 0 ? "-" : "") + (marcas.milhar ? int.replace(/\B(?=(\d{3})+$)/g, marcas.milhar) : int) + (dec ? (marcas.decimal || ".") + dec : "");
      });
    }
    const temCasas = (tipo) => tipo === "numero" || tipo === "ano";
    // A tabela do catálogo com a ordem, as linhas, as colunas e as casas do
    // código. → outra tabela no mesmo formato, com `indices` (as colunas de
    // origem) e `parcial` (algo só aparece certo depois de renderizar).
    function aplicarEncadeamento(it, passos, casas, cat = {}) {
      let linhas = it.linhas.map((_, i) => i), total = it.n_linhas, parcial = false;
      let indices = it.colunas.map((_, j) => j);
      const tipos = it.tipos || [], valores = it.valores || [];
      for (const p of passos) {
        if (p.tipo === "head") { total = Math.min(total, p.n); linhas = linhas.slice(0, p.n); }
        else if (p.tipo === "select") {
          indices = p.colunas.map((c) => it.colunas.indexOf(c));
          if (indices.includes(-1)) return null;
        } else if (p.tipo === "arrange") {
          const j = it.colunas.indexOf(p.ordem.coluna);
          if (j < 0) return null;
          // sem os tipos ou sem todas as linhas, não dá para saber a ordem
          if (!it.tipos || linhas.length < total) { parcial = true; continue; }
          const cel = (i) => it.linhas[i][j];
          const chave = valores[j] ? (i) => valores[j][i] : tipos[j] === "porcento"
            ? (i) => (/\d/.test(cel(i)) ? parseFloat(cel(i)) : null)
            : (i) => (cel(i) === cat.na ? null : cel(i));
          const comparar = (x, y) => (typeof x === "string" ? (cat.locale && tipos[j] === "texto" ? x.localeCompare(y, cat.locale) : x < y ? -1 : x > y ? 1 : 0) : x - y);
          const s = p.ordem.desc ? -1 : 1;
          linhas = linhas.slice().sort((a, b) => {
            const x = chave(a), y = chave(b);
            if (x === null || y === null) return (x === null) - (y === null); // NA no fim, sempre
            return s * comparar(x, y);
          });
        }
      }
      const cols = indices.map((j, k) => {
        const casa = casas ? casas[k % casas.length] : CASAS_PADRAO_R;
        if (valores[j] && ["numero", "inteiro", "ano"].includes(tipos[j])) {
          return formatarColunaR(linhas.map((i) => valores[j][i]), casa, tipos[j] === "ano" ? Object.assign({}, cat, { milhar: "" }) : cat);
        }
        if (casas && !it.tipos) parcial = true;
        return linhas.map((i) => it.linhas[i][j]);
      });
      return Object.assign({}, it, {
        indices, parcial, n_linhas: total,
        colunas: indices.map((j) => it.colunas[j]),
        alinh: indices.map((j) => it.alinh[j] || "l").join(""),
        tipos: it.tipos ? indices.map((j) => tipos[j]) : undefined,
        valores: undefined,
        linhas: linhas.map((_, i) => cols.map((c) => c[i])),
      });
    }

    // ---- colar células (Excel, LibreOffice) ---------------------------------------
    // a matriz de células do texto colado, ou null se é um texto comum (sem
    // tabulação nem quebra de linha), que deve entrar onde está o cursor
    function celulasColadas(txt) {
      const limpo = String(txt || "").replace(/\r/g, "").replace(/\n$/, "");
      return /[\t\n]/.test(limpo) ? limpo.split("\n").map((l) => l.split("\t")) : null;
    }
    // [src/fonte-alinhar.js] Fonte: alinhar, distribuir e igualar tamanho (contas puras, sem DOM).
    // ---- alinhar, distribuir, igualar tamanho -------------------------------
    // Trabalham com caixas {left, top, width, height} (px do slide) e devolvem
    // caixas novas, na mesma ordem, sem mudar as de entrada. O editor depois
    // escreve só o que mudou (left/top ou width/height) no .qmd.
    const MODOS_ALINHAR = ["esquerda", "centro", "direita", "topo", "meio", "base"];
    const copiaCaixa = (c) => ({ left: c.left, top: c.top, width: c.width, height: c.height });
    // caixa que envolve todas
    function caixaEnvolvente(caixas) {
      if (!caixas.length) return null;
      const l = Math.min(...caixas.map((c) => c.left)), t = Math.min(...caixas.map((c) => c.top));
      const r = Math.max(...caixas.map((c) => c.left + c.width)), b = Math.max(...caixas.map((c) => c.top + c.height));
      return { left: l, top: t, width: r - l, height: b - t };
    }
    // modo: esquerda | centro | direita | topo | meio | base.
    // Com 2+ caixas, alinha pela caixa envolvente do grupo; com 1, pelo slide
    // (`area` = {width, height}, origem em 0,0).
    function alinhar(caixas, modo, area) {
      const out = caixas.map(copiaCaixa);
      if (!out.length || !MODOS_ALINHAR.includes(modo)) return out;
      const ref = out.length === 1
        ? { left: 0, top: 0, width: (area && area.width) || 0, height: (area && area.height) || 0 }
        : caixaEnvolvente(out);
      for (const c of out) {
        if (modo === "esquerda") c.left = ref.left;
        else if (modo === "centro") c.left = ref.left + (ref.width - c.width) / 2;
        else if (modo === "direita") c.left = ref.left + ref.width - c.width;
        else if (modo === "topo") c.top = ref.top;
        else if (modo === "meio") c.top = ref.top + (ref.height - c.height) / 2;
        else if (modo === "base") c.top = ref.top + ref.height - c.height;
      }
      return out;
    }
    // eixo "h" (horizontal) ou "v" (vertical). Com 3+ caixas: as dos dois
    // extremos ficam paradas e as do meio ficam com o mesmo espaço entre uma
    // e outra (na ordem em que estão no slide). Com menos, nada muda.
    function distribuir(caixas, eixo) {
      const out = caixas.map(copiaCaixa);
      if (out.length < 3) return out;
      const [pos, tam] = eixo === "v" ? ["top", "height"] : ["left", "width"];
      const ordem = out.map((c, i) => i).sort((a, b) => out[a][pos] - out[b][pos] || a - b);
      const primeira = out[ordem[0]], ultima = out[ordem[ordem.length - 1]];
      const fim = ultima[pos] + ultima[tam];
      const ocupado = out.reduce((s, c) => s + c[tam], 0);
      const espaco = (fim - primeira[pos] - ocupado) / (out.length - 1);
      let x = primeira[pos];
      for (const i of ordem) {
        if (i === ordem[0]) { x += out[i][tam] + espaco; continue; }
        if (i === ordem[ordem.length - 1]) break;
        out[i][pos] = x;
        x += out[i][tam] + espaco;
      }
      return out;
    }
    // qual: "largura" | "altura" | "ambos". Todas ficam com a medida da
    // primeira caixa (a âncora: o primeiro elemento selecionado). A posição
    // (canto de cima à esquerda) fica.
    function igualarTamanho(caixas, qual) {
      const out = caixas.map(copiaCaixa);
      if (out.length < 2) return out;
      const a = out[0];
      for (const c of out.slice(1)) {
        if (qual === "largura" || qual === "ambos") c.width = a.width;
        if (qual === "altura" || qual === "ambos") c.height = a.height;
      }
      return out;
    }

    // ---- redimensionar vários juntos ----------------------------------------
    // item: caixa + { graus, linha, imagem, temAltura }. O que se vê dele: numa
    // linha, as pontas; num elemento girado, a caixa em volta do desenho.
    function extremos(it) {
      if (it.linha) {
        const { a, b } = pontasDaLinha(it, it.graus);
        return { left: Math.min(a.x, b.x), top: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
      }
      const r = (it.graus || 0) * Math.PI / 180, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
      const width = it.width * c + it.height * s, height = it.width * s + it.height * c;
      return { left: it.left + (it.width - width) / 2, top: it.top + (it.height - height) / 2, width, height };
    }
    const caixaDoGrupo = (itens) => caixaEnvolvente(itens.map(extremos));
    // Esticar só na largura (h) ou só na altura (v) deformaria uma imagem e
    // entortaria um elemento girado; na altura, também não vale para quem não
    // tem height=. Pelos cantos (na proporção), sempre dá.
    function ladosDoGrupo(itens) {
      const b = caixaDoGrupo(itens), reto = (it) => !it.graus && !it.imagem;
      return {
        h: b.width >= 1 && itens.every((it) => it.linha || reto(it)),
        v: b.height >= 1 && itens.every((it) => it.linha || (reto(it) && it.temAltura)),
      };
    }
    // qual: n s e w ne nw se sw; dx, dy: quanto a alça andou. O lado oposto
    // fica parado e ninguém fica menor que TAMANHO_MINIMO.
    const TAMANHO_MINIMO = 12;
    function escalarGrupo(itens, qual, dx, dy) {
      const b = caixaDoGrupo(itens);
      const fx = b.width >= 1 ? (b.width + (qual.includes("w") ? -dx : dx)) / b.width : null;
      const fy = b.height >= 1 ? (b.height + (qual.includes("n") ? -dy : dy)) / b.height : null;
      const caixas = itens.filter((it) => !it.linha), linhas = itens.filter((it) => it.linha);
      const piso = (...ks) => Math.min(1, Math.max(0.05, ...caixas.flatMap((it) => ks.map((k) => TAMANHO_MINIMO / Math.max(1, it[k])))));
      let sx = 1, sy = 1;
      if (qual.length === 2) {
        const fs = [fx, fy].filter((f) => f !== null);
        sx = sy = Math.max(piso("width", "height"), ...linhas.map((it) => Math.min(1, TAMANHO_MINIMO / Math.max(1, it.width))), ...(fs.length ? fs : [1]));
      } else if (/[ew]/.test(qual)) sx = fx === null ? 1 : Math.max(piso("width"), fx);
      else sy = fy === null ? 1 : Math.max(piso("height"), fy);
      const ox = qual.includes("w") ? b.left + b.width : b.left, oy = qual.includes("n") ? b.top + b.height : b.top;
      const ponto = (x, y) => ({ x: ox + (x - ox) * sx, y: oy + (y - oy) * sy });
      return itens.map((it) => {
        if (it.linha) {
          const { a, b: z } = pontasDaLinha(it, it.graus);
          return Object.assign({}, it, caixaDaLinha(ponto(a.x, a.y), ponto(z.x, z.y), it.height));
        }
        const c = ponto(it.left + it.width / 2, it.top + it.height / 2), width = it.width * sx, height = it.height * sy;
        return Object.assign({}, it, { left: c.x - width / 2, top: c.y - height / 2, width, height });
      });
    }
    // [src/fonte-formas.js] Fonte: formas simples (+ Forma), rotação, opacidade e copiar/colar estilo (contas puras, sem DOM).
    // ---- formas: ::: {.absolute .se-shape .se-rect left=… top=… …} --------
    // A forma é um bloco ::: vazio; o desenho vem do slide-editor.css (que
    // vale também no modo slideshow, no ?print-pdf e, com o editor desligado,
    // no <style> mínimo que o slide-editor.lua põe). As cores e a espessura
    // ficam no style= como variáveis CSS:
    //   --se-shape-color   cor do traço (borda, linha ou seta)
    //   --se-shape-stroke  espessura do traço (px)
    //   --se-shape-fill    preenchimento (retângulo e círculo)
    // Retrocompatibilidade (v0.x): .ed-forma .ed-retangulo/.ed-circulo/
    // .ed-linha/.ed-seta, com --ed-forma-cor/-espessura/-fundo, continuam sendo
    // lidas e desenhadas; numa forma antiga o inspetor escreve as variáveis
    // antigas (VAR_FORMA_ANTIGA), para não misturar as duas famílias.
    const FORMAS = ["retangulo", "circulo", "linha", "seta"];
    // classe CSS de cada forma (nova e antiga)
    const CLASSE_FORMA = { retangulo: "se-rect", circulo: "se-circle", linha: "se-line", seta: "se-arrow" };
    const CLASSE_FORMA_ANTIGA = { retangulo: "ed-retangulo", circulo: "ed-circulo", linha: "ed-linha", seta: "ed-seta" };
    const CLASSE_BASE_FORMA = "se-shape", CLASSE_BASE_FORMA_ANTIGA = "ed-forma";
    // nome da forma no idioma ativo
    const nomeForma = (f) => I18N.t("shape." + f);
    // tamanho padrão de cada forma (px do slide)
    const TAMANHO_FORMA = {
      retangulo: [400, 240], circulo: [240, 240], linha: [400, 40], seta: [400, 40],
    };
    const VAR_FORMA = { cor: "--se-shape-color", espessura: "--se-shape-stroke", fundo: "--se-shape-fill" };
    const VAR_FORMA_ANTIGA = { cor: "--ed-forma-cor", espessura: "--ed-forma-espessura", fundo: "--ed-forma-fundo" };
    // a forma é do jeito antigo (.ed-forma)?
    const formaAntiga = (tokens) => !temClasse(tokens || [], CLASSE_BASE_FORMA) && temClasse(tokens || [], CLASSE_BASE_FORMA_ANTIGA);
    // qual forma os atributos descrevem (ou null): .se-shape + .se-<forma>,
    // ou o antigo .ed-forma + .ed-<forma>
    function formaDe(tokens) {
      const tk = tokens || [];
      if (temClasse(tk, CLASSE_BASE_FORMA)) {
        const f = FORMAS.find((x) => temClasse(tk, CLASSE_FORMA[x]));
        if (f) return f;
      }
      if (temClasse(tk, CLASSE_BASE_FORMA_ANTIGA)) return FORMAS.find((x) => temClasse(tk, CLASSE_FORMA_ANTIGA[x])) || null;
      return null;
    }
    // as variáveis CSS que valem para esta forma (as novas, ou as antigas
    // numa forma .ed-forma)
    const varsForma = (tokens) => (formaAntiga(tokens) ? VAR_FORMA_ANTIGA : VAR_FORMA);
    // o valor de uma variável da forma (cor, espessura, fundo) no style,
    // procurando também a da outra família (o CSS lê as duas)
    function varFormaDe(tokens, qual) {
      const st = valor(tokens || [], "style");
      const [a, b] = formaAntiga(tokens) ? [VAR_FORMA_ANTIGA, VAR_FORMA] : [VAR_FORMA, VAR_FORMA_ANTIGA];
      const v = estiloProp(st, a[qual]);
      return v !== null ? v : estiloProp(st, b[qual]);
    }
    // atributos de uma forma nova, centrada em (cx, cy) se não vier left/top
    // caixa: {left?, top?, width?, height?, cx?, cy?} (px do slide)
    function atributosForma(tipo, caixa = {}) {
      if (!FORMAS.includes(tipo)) throw new Error("unknown shape: " + tipo);
      const [w0, h0] = TAMANHO_FORMA[tipo];
      const w = Math.round(caixa.width || w0), h = Math.round(caixa.height || h0);
      const left = Math.round(caixa.left !== undefined ? caixa.left : (caixa.cx !== undefined ? caixa.cx : 800) - w / 2);
      const top = Math.round(caixa.top !== undefined ? caixa.top : (caixa.cy !== undefined ? caixa.cy : 450) - h / 2);
      return [".absolute", "." + CLASSE_BASE_FORMA, "." + CLASSE_FORMA[tipo], `left=${left}px`, `top=${top}px`, `width=${w}px`, `height=${h}px`];
    }
    // as linhas do .qmd de uma forma: um bloco ::: sem nada dentro
    function markdownForma(tipo, caixa) {
      return [`::: {${escrever(atributosForma(tipo, caixa))}}`, ":::"];
    }

    // ---- rotação: transform: rotate(Xdeg) no style= -----------------------
    // Só a função rotate() é lida e escrita; as outras de transform (se
    // houver) ficam como estão.
    const RE_ROTATE = /rotate\(\s*(-?[\d.]+)\s*(deg|turn|rad|grad)?\s*\)/i;
    function normalizarGraus(g) {
      let x = Number(g);
      if (!Number.isFinite(x)) return 0;
      x = ((x % 360) + 360) % 360;
      if (x > 180) x -= 360;
      return Math.round(x * 100) / 100;
    }
    // graus (de -180 a 180) do rotate() do style; 0 se não há
    function rotacaoDe(estilo) {
      const t = estiloProp(estilo, "transform");
      const m = t && RE_ROTATE.exec(t);
      if (!m) return 0;
      const n = parseFloat(m[1]);
      const un = (m[2] || "deg").toLowerCase();
      const graus = un === "turn" ? n * 360 : un === "rad" ? n * 180 / Math.PI : un === "grad" ? n * 0.9 : n;
      return normalizarGraus(graus);
    }
    // o style com a rotação nova (0: tira o rotate(); transform vazio sai)
    function comRotacao(estilo, graus) {
      const g = normalizarGraus(graus);
      const t = (estiloProp(estilo, "transform") || "").trim();
      let resto = t.replace(new RegExp(RE_ROTATE.source, "gi"), " ").replace(/\s+/g, " ").trim();
      if (resto === "none") resto = "";
      const novo = [resto, g ? `rotate(${g}deg)` : ""].filter(Boolean).join(" ");
      return estiloCom(estilo, "transform", novo || null);
    }

    // ---- desenhar, girar e puxar pontas com o mouse (px do slide) -----------
    const PASSO_ANGULO = 15;  // com Shift
    const IMA_ANGULO = 3;     // sem Shift: gruda em 0, 90, 180 e 270 a esta distância
    const paraGraus = (rad) => rad * 180 / Math.PI;
    // de onde o arrasto começou (a) até onde está (b) → a caixa da forma;
    // `igual` (Shift): largura e altura iguais, para o lado do ponteiro
    function caixaDoArrasto(a, b, igual) {
      let w = b.x - a.x, h = b.y - a.y;
      if (igual) {
        const lado = Math.max(Math.abs(w), Math.abs(h));
        w = w < 0 ? -lado : lado;
        h = h < 0 ? -lado : lado;
      }
      return { left: Math.min(a.x, a.x + w), top: Math.min(a.y, a.y + h), width: Math.abs(w), height: Math.abs(h) };
    }
    // o ponto b levado ao múltiplo de 15° mais próximo em volta de a (Shift)
    function travarAngulo(a, b) {
      const dx = b.x - a.x, dy = b.y - a.y;
      const ang = Math.round(paraGraus(Math.atan2(dy, dx)) / PASSO_ANGULO) * PASSO_ANGULO * Math.PI / 180;
      const d = dx * Math.cos(ang) + dy * Math.sin(ang);
      return { x: a.x + d * Math.cos(ang), y: a.y + d * Math.sin(ang) };
    }
    // Uma linha (ou seta) é uma caixa horizontal girada em volta do centro,
    // com o traço no meio: as pontas são o meio dos lados esquerdo e direito.
    function pontasDaLinha(caixa, graus) {
      const cx = caixa.left + caixa.width / 2, cy = caixa.top + caixa.height / 2;
      const r = (graus || 0) * Math.PI / 180, dx = Math.cos(r) * caixa.width / 2, dy = Math.sin(r) * caixa.width / 2;
      return { a: { x: cx - dx, y: cy - dy }, b: { x: cx + dx, y: cy + dy } };
    }
    function caixaDaLinha(a, b, altura = TAMANHO_FORMA.linha[1]) {
      const width = Math.hypot(b.x - a.x, b.y - a.y);
      return {
        left: (a.x + b.x) / 2 - width / 2, top: (a.y + b.y) / 2 - altura / 2, width, height: altura,
        graus: normalizarGraus(paraGraus(Math.atan2(b.y - a.y, b.x - a.x))),
      };
    }
    // a rotação nova quando a alça, que começou em p0, vai para p (em volta de
    // c). modo: "passo" (Shift: de 15 em 15), "livre" (Alt) ou nada (inteiros,
    // grudando nos ângulos retos)
    function girarAte(graus0, c, p0, p, modo) {
      const bruto = graus0 + paraGraus(Math.atan2(p.y - c.y, p.x - c.x) - Math.atan2(p0.y - c.y, p0.x - c.x));
      if (modo === "passo") return normalizarGraus(Math.round(bruto / PASSO_ANGULO) * PASSO_ANGULO);
      const reto = Math.round(bruto / 90) * 90;
      if (modo !== "livre" && Math.abs(bruto - reto) <= IMA_ANGULO) return normalizarGraus(reto);
      return normalizarGraus(Math.round(bruto));
    }

    // ---- opacidade: opacity no style= (em %, de 0 a 100) ------------------
    function opacidadeDe(estilo) {
      const v = estiloProp(estilo, "opacity");
      if (v === null || v === "") return 100;
      const n = /%$/.test(v) ? parseFloat(v) : parseFloat(v) * 100;
      return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 100;
    }
    // 100 (ou vazio): tira o opacity
    function comOpacidade(estilo, pct) {
      const n = pct === null || pct === undefined || pct === "" ? 100 : Math.max(0, Math.min(100, Math.round(Number(pct))));
      return estiloCom(estilo, "opacity", !Number.isFinite(n) || n >= 100 ? null : String(n / 100));
    }

    // ---- copiar e colar estilo ----------------------------------------------
    // Só o visual vai junto: as propriedades do style= que não são posição,
    // tamanho ou camada, a rotação (só o rotate()) e as classes que não mudam
    // a estrutura. Nunca: #id, left/top/right/bottom/width/height (nem como
    // atributo nem no style), z-index, position, .absolute, .r-stretch, as
    // classes das formas e as de fragmento.
    const PROPS_NAO_VISUAIS = new Set([
      "position", "left", "top", "right", "bottom", "inset", "width", "height",
      "min-width", "min-height", "max-width", "max-height", "z-index",
      "margin", "margin-left", "margin-right", "margin-top", "margin-bottom",
      "inset-inline", "inset-block", "aspect-ratio", "object-position", "transform",
    ]);
    const CLASSES_ESTRUTURAIS = new Set([
      "absolute", "r-stretch", "r-fit-text", "r-stack", "r-hstack", "r-vstack", "r-frame",
      "fragment", "columns", "column", "html-img", "html-interativo", "cell", "cell-output-display",
      "nostretch", "notes", "aside", "footer", "incremental", "nonincremental",
      // efeitos de fragmento (só fazem sentido com .fragment)
      "fade-in", "fade-out", "fade-up", "fade-down", "fade-left", "fade-right", "fade-in-then-out",
      "fade-in-then-semi-out", "semi-fade-out", "current-visible", "grow", "shrink", "strike",
      "highlight-red", "highlight-green", "highlight-blue", "highlight-current-red",
      "highlight-current-green", "highlight-current-blue",
    ]);
    // classes do próprio editor (.se-shape, .se-rect..., as antigas .ed-forma,
    // .ed-retangulo...) também são estrutura
    const CLASSES_DO_EDITOR = new Set([CLASSE_BASE_FORMA, ...Object.values(CLASSE_FORMA)]);
    const classeVisual = (c) => !CLASSES_ESTRUTURAIS.has(c) && !CLASSES_DO_EDITOR.has(c) && !/^ed-/.test(c);
    const propVisual = (k) => !PROPS_NAO_VISUAIS.has(k);
    // { estilo: [[prop, valor], ...], rotacao: graus, classes: [...] }
    function copiarEstilo(tokens) {
      const st = valor(tokens || [], "style");
      return {
        estilo: estiloLer(st).filter(([k, v]) => v !== "" && propVisual(k)),
        rotacao: rotacaoDe(st),
        classes: classes(tokens || []).filter(classeVisual),
      };
    }
    // os tokens de destino com o estilo copiado: o visual do destino sai e o
    // copiado entra; posição, tamanho, camada, id e classes estruturais do
    // destino ficam como estão
    function aplicarEstilo(tokensDestino, copiado) {
      const c = copiado || { estilo: [], rotacao: 0, classes: [] };
      let out = (tokensDestino || []).filter((t) => !(t.startsWith(".") && classeVisual(t.slice(1))));
      for (const cl of c.classes || []) if (classeVisual(cl)) out = porClasse(out, cl);
      let estilo = valor(out, "style");
      for (const [k] of estiloLer(estilo)) if (propVisual(k)) estilo = estiloCom(estilo, k, null);
      for (const [k, v] of c.estilo || []) if (propVisual(k)) estilo = estiloCom(estilo, k, v);
      estilo = comRotacao(estilo, c.rotacao || 0);
      return definir(out, "style", estilo);
    }

  // [src/fonte-exportar.js] Fonte: o que fica público e o module.exports (testes no Node param aqui).

    return {
      linhasDe, eolDe, vazia,
      lerAtributos, escrever, valor, definir, classes, temClasse, porClasse, tirarClasse,
      estiloLer, estiloProp, estiloCom,
      cerca, imagens, montarImagem, srcLimpo, srcEscrito, titulo, montarTitulo,
      linhasDeSlide, varrerSlides, ehLinhaHorizontal, fimDoSlide, inicioDoSlide, relocar, aplicar, modelos, reordenar,
      emLinha, blocosHtml, escaparHtml, atributosHtml,
      lerTabela, montarTabela, tabelaHtml, celulaHtml,
      RE_CHUNK_R, ehChunk, depoisDoChunk, RE_LITERAL_R, lerLiteralR, literalR, fechaParentese,
      lerChunkTabela, inserirArgumento, montarChunkTabela, argsDeTab, lerHead, montarHead,
      nomeR, lerNomeR, argumentosR, lerEncadeamento, montarEncadeamento, CASAS_PADRAO_R, lerCasas, montarCasas,
      arredondarR, formatarColunaR, temCasas, aplicarEncadeamento, celulasColadas,
      FUNCOES_TABELA_R, FUNCAO_DADOS_R, reChamada,
      MODOS_ALINHAR, caixaEnvolvente, alinhar, distribuir, igualarTamanho,
      extremos, caixaDoGrupo, ladosDoGrupo, escalarGrupo, semRecuo, semNomesDeChunk,
      FORMAS, CLASSE_FORMA, CLASSE_FORMA_ANTIGA, nomeForma, TAMANHO_FORMA, VAR_FORMA, VAR_FORMA_ANTIGA,
      formaDe, formaAntiga, varsForma, varFormaDe, atributosForma, markdownForma,
      caixaDoArrasto, travarAngulo, pontasDaLinha, caixaDaLinha, girarAte,
      rotacaoDe, comRotacao, opacidadeDe, comOpacidade, copiarEstilo, aplicarEstilo,
      I18N, t: I18N.t,
    };
  })();

  if (typeof module === "object" && module.exports) {
    module.exports = Fonte;
    return;
  }
  // [src/entrada.js] Espera os dados do .qmd (window.__slideEditor) e chama editor(D).

  // =========================================================================
  // 2. Editor — a interface dentro dos slides
  // =========================================================================
  // os dados do .qmd (window.__slideEditor) podem vir depois deste arquivo
  function esperarDados() {
    if (window.__slideEditor) editor(window.__slideEditor);
    else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", esperarDados, { once: true });
  }
  esperarDados();

  function editor(D) {
  // [src/editor.js] Início de editor(D): configuração, estado E, utilidades, URLs blob: e banco do navegador.
  if (/print-pdf|receiver/.test(location.search)) return;
  if (window.self !== window.top && /speaker|receiver/.test(document.referrer + location.hash)) return;

  // idioma da interface: o slide-editor.lua já resolve "auto" pelo lang: do
  // documento; aqui só se aplica (padrão: inglês)
  I18N.definirIdioma(D.config && D.config.lang, document.documentElement.lang);
  // textos que o CSS mostra (content:) vêm de variáveis, no idioma ativo
  document.documentElement.style.setProperty("--ed-txt-slide-novo", JSON.stringify(t("type.slide-new")));
  document.documentElement.style.setProperty("--ed-txt-copia", JSON.stringify(t("org.copy-suffix")));
  const decodificar = (b64) => new TextDecoder("utf-8").decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
  const fonteInicial = decodificar(D.fonte);
  // modelos de slide (do arquivo da opção templates:), para o "+ Slide"
  let MODELOS = null;
  try {
    if (D.modelos) MODELOS = Object.assign({}, D.modelos, { lista: Fonte.modelos(decodificar(D.modelos.texto)) });
  } catch (e) { console.warn("slide-editor: could not read the templates", e); }
  // opções do YAML (slide-editor: ...), lidas pelo slide-editor.lua
  //   lang             "en" | "pt" (já resolvido)
  //   catalogoTabelas  caminho do JSON das tabelas do R (null: sem "From R…")
  //   pastaImagens     subpasta (a partir do .qmd) das cópias de imagens de fora
  //   funcoesTabelaR   funções do R que fazem tabela nos chunks
  const PASTA_PADRAO = I18N.idiomaAtual() === "pt" ? "imagens" : "images";
  const CONFIG = Object.assign({ catalogoTabelas: null, pastaImagens: PASTA_PADRAO, funcoesTabelaR: Fonte.FUNCOES_TABELA_R.slice() }, D.config || {});
  CONFIG.pastaImagens = String(CONFIG.pastaImagens || PASTA_PADRAO).replace(/\\/g, "/").replace(/^\.\/|\/+$/g, "") || PASTA_PADRAO;
  if (!Array.isArray(CONFIG.funcoesTabelaR) || !CONFIG.funcoesTabelaR.length) CONFIG.funcoesTabelaR = Fonte.FUNCOES_TABELA_R.slice();
  const { ehChunk, depoisDoChunk, literalR, lerHead } = Fonte;
  // os parsers de chunk do R com as funções do YAML e, para o head(n), a
  // função de dados do catálogo (padrão: tab)
  const funcaoDadosR = () => (E.catalogoR && E.catalogoR.funcao) || Fonte.FUNCAO_DADOS_R;
  const funcaoTabelaR = () => (E.catalogoR && E.catalogoR.funcao_tabela) || CONFIG.funcoesTabelaR[0];
  const lerChunkTabela = (cod) => Fonte.lerChunkTabela(cod, CONFIG.funcoesTabelaR);
  const montarChunkTabela = (cod, nomes, alinh) => Fonte.montarChunkTabela(cod, nomes, alinh, CONFIG.funcoesTabelaR);
  const argsDeTab = (cod) => Fonte.argsDeTab(cod, funcaoDadosR());
  const montarHead = (cod, n) => Fonte.montarHead(cod, n, funcaoDadosR());
  const lerEncadeamento = (cod) => Fonte.lerEncadeamento(cod, funcaoDadosR(), CONFIG.funcoesTabelaR);
  const lerCasas = (cod) => Fonte.lerCasas(cod, CONFIG.funcoesTabelaR);
  const BRANCO = { rotulo: t("gal.blank"), descricao: t("gal.blank.desc"), detalhe: "", linhas: ["## " + t("gal.blank.title"), ""] };
  let fonte = fonteInicial;
  let linhas = Fonte.linhasDe(fonte);

  const SUPORTA_RECORTE_CSS = typeof CSS !== "undefined" && CSS.supports && CSS.supports("object-view-box", "inset(0% 0% 0% 0%)");
  const TEM_PASTAS = "showDirectoryPicker" in window;
  const BORDA_IMA = 8; // px do slide

  const E = {
    ativo: false,
    sel: null,       // o elemento selecionado (com vários, o primeiro: a âncora)
    selecao: [],     // todos os selecionados, do mesmo slide, na ordem em que entraram
    inspetor: false, // painel lateral aberto?
    regs: new Map(),
    pilha: [],
    refeitos: [],
    proximoNovo: 0,
    raiz: null,
    qmd: null,
    qmdPartes: null,
    popup: null,
    desenho: null,   // forma escolhida no + Forma, à espera do arrasto no slide
    copiados: null,  // Ctrl+C: { lista, vezes } (ver copiar.js)
    arrasto: null,   // { cancelar } enquanto se desenha, gira ou puxa uma ponta
  };

  // ---- utilidades -----------------------------------------------------------
  const $ = (s, el = document) => el.querySelector(s);
  function criar(tag, classe, pai, html) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (html !== undefined) el.innerHTML = html;
    if (pai) pai.appendChild(el);
    return el;
  }
  // número com a vírgula decimal em português ("12,5"); os campos aceitam os dois
  const decimal = (x) => (I18N.idiomaAtual() === "pt" ? String(x).replace(".", ",") : String(x));
  const clonar = (o) => JSON.parse(JSON.stringify(o));
  const redondo = (v) => Math.round(v);
  const emCampo = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  const slideAtual = () => (window.Reveal ? Reveal.getCurrentSlide() : null);
  const escala = () => (window.Reveal ? Reveal.getScale() : 1);

  // ---- Object URLs (blob:) das prévias ---------------------------------------
  // Toda prévia blob: (imagem escolhida, HTML ajustado, recorte, original lido
  // do disco) é criada por criarUrl(). coletarUrls() revoga as que mais nada
  // usa: nenhum registro (estado.url, urlOriginal), nenhum passo de desfazer
  // ou refazer e nenhum <img>/<iframe> da página. Assim, substituir ou apagar
  // uma prévia libera a memória dela sem estragar o Ctrl+Z.
  const URLS = new Set();
  function criarUrl(blob) {
    const u = URL.createObjectURL(blob);
    URLS.add(u);
    return u;
  }
  function revogarUrl(u) {
    if (!u || !URLS.delete(u)) return;
    URL.revokeObjectURL(u);
    esquecerRecorte(u);
  }
  function urlsEmUso() {
    const vivas = new Set();
    const ver = (st) => { if (st && st.url) vivas.add(st.url); };
    for (const r of E.regs.values()) {
      ver(r.estado); ver(r.orig);
      if (r.urlOriginal) vivas.add(r.urlOriginal);
    }
    for (const pilha of [E.pilha, E.refeitos]) {
      for (const passo of pilha) for (const [r, st] of passo) { ver(st); if (r.urlOriginal) vivas.add(r.urlOriginal); }
    }
    for (const c of (E.copiados && E.copiados.lista) || []) {
      ver(c.estado);
      if (c.urlOriginal) vivas.add(c.urlOriginal);
      [c.el, ...c.el.querySelectorAll("[src]")].forEach((x) => { if (x.hasAttribute("src")) vivas.add(x.getAttribute("src")); });
    }
    document.querySelectorAll("img[src^='blob:'], iframe[src^='blob:']").forEach((x) => vivas.add(x.getAttribute("src")));
    return vivas;
  }
  let coletaMarcada = null;
  function coletarUrls() {
    if (coletaMarcada) return;
    // depois do que estiver sendo pintado agora
    coletaMarcada = setTimeout(() => {
      coletaMarcada = null;
      if (!URLS.size) return;
      const vivas = urlsEmUso();
      for (const u of [...URLS]) if (!vivas.has(u)) revogarUrl(u);
    }, 0);
  }
  // baixa um texto como arquivo; a URL é revogada depois que o download começa
  // (no Firefox, revogar na hora cancela o download)
  function baixarTexto(texto, nome) {
    const u = URL.createObjectURL(new Blob([texto], { type: "text/plain;charset=utf-8" }));
    const a = criar("a", null, document.body);
    a.href = u;
    a.download = nome;
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 30000);
  }

  // ---- banco do navegador (guarda a pasta escolhida) -----------------------
  // (o nome antigo, "editor-de-slides", ainda é lido: a pasta escolhida na
  // v0.x continua lembrada)
  function abrirBanco(nome = "slide-editor") {
    return new Promise((ok, erro) => {
      const r = indexedDB.open(nome, 1);
      r.onupgradeneeded = () => r.result.createObjectStore("coisas");
      r.onsuccess = () => ok(r.result);
      r.onerror = () => erro(r.error);
    });
  }
  async function bancoLer(chave) {
    const v = await bancoLerDe("slide-editor", chave);
    return v !== null && v !== undefined ? v : bancoLerDe("editor-de-slides", chave);
  }
  async function bancoLerDe(nome, chave) {
    try {
      const bd = await abrirBanco(nome);
      return await new Promise((ok, erro) => {
        const r = bd.transaction("coisas").objectStore("coisas").get(chave);
        r.onsuccess = () => ok(r.result);
        r.onerror = () => erro(r.error);
      });
    } catch { return null; }
  }
  async function bancoGravar(chave, valor) {
    try {
      const bd = await abrirBanco();
      await new Promise((ok, erro) => {
        const tx = bd.transaction("coisas", "readwrite");
        tx.objectStore("coisas").put(valor, chave);
        tx.oncomplete = () => ok();
        tx.onerror = () => erro(tx.error);
      });
    } catch { /* sem banco: pede a pasta de novo da próxima vez */ }
  }

  // [src/tema.js] Tema da interface do editor (Auto / Claro / Escuro), lembrado no localStorage.
  // =========================================================================
  // Tema da interface
  // =========================================================================
  // O tema vai no atributo data-ed-tema do <html> e só as regras de .ed-ui
  // (barra, inspetor, janelas, ajuda) olham para ele: os slides, a
  // modo slideshow e o ?print-pdf nunca mudam de cor.
  //   auto    segue o sistema (prefers-color-scheme: dark)
  //   claro   sempre claro
  //   escuro  sempre escuro
  const TEMAS = ["auto", "claro", "escuro"];
  const NOMES_TEMAS = { auto: "theme.auto", claro: "theme.light", escuro: "theme.dark" }; // chaves do i18n
  const ICONES_TEMAS = { auto: "◐", claro: "☀", escuro: "☾" };
  const CHAVE_TEMA = "slide-editor:tema";
  const CHAVE_TEMA_ANTIGA = "editor-de-slides:tema"; // v0.x: ainda lida
  function temaGuardado() {
    try {
      const x = localStorage.getItem(CHAVE_TEMA) || localStorage.getItem(CHAVE_TEMA_ANTIGA);
      return TEMAS.includes(x) ? x : "auto";
    } catch { return "auto"; }
  }
  function aplicarTema(tema) {
    if (!TEMAS.includes(tema)) tema = "auto";
    E.tema = tema;
    document.documentElement.setAttribute("data-ed-tema", tema);
    // (só é chamada depois de montarInterface, quando a barra já existe)
    const b = barra ? barra.querySelector('button[data-acao="tema"]') : null;
    if (b) {
      const prox = TEMAS[(TEMAS.indexOf(tema) + 1) % TEMAS.length];
      b.textContent = ICONES_TEMAS[tema];
      b.title = t("bar.tema.tip", { tema: t(NOMES_TEMAS[tema]), prox: t(NOMES_TEMAS[prox]) });
    }
  }
  function trocarTema() {
    const prox = TEMAS[(TEMAS.indexOf(E.tema || "auto") + 1) % TEMAS.length];
    try { localStorage.setItem(CHAVE_TEMA, prox); } catch { /* sem localStorage */ }
    aplicarTema(prox);
    mensagem(t("theme.msg", { tema: t(NOMES_TEMAS[prox]) }), "info");
  }

  // [src/registros.js] Registros: um por elemento editável da página.
  // =========================================================================
  // Registros: um por elemento editável
  // =========================================================================
  function estadoInicial(r) {
    const st = { attrs: [], corpo: null, apagado: false };
    const l = linhas[r.ini];
    if (r.tipo === "div") { const c = Fonte.cerca(l); st.attrs = c ? c.tokens : []; }
    else if (r.tipo === "img") { const im = Fonte.imagens(l)[r.k]; st.attrs = im ? im.tokens : []; r.srcFonte = im ? im.src : ""; r.alt = im ? im.alt : ""; }
    // cabeçalho "## Título {.classe data-state=...}": os atributos vão para a
    // <section>. Slide que começa em "---" não tem {...} (attrs fica vazio).
    else if (r.tipo === "titulo") { const tit = Fonte.titulo(l); st.attrs = tit ? tit.tokens : []; }
    return st;
  }

  function corpoDaFonte(r) {
    if (r.tipo === "titulo") { const tit = Fonte.titulo(linhas[r.ini]); return tit ? tit.texto : ""; }
    if (r.tipo === "div") return linhas.slice(r.ini + 1, r.fim).join("\n");
    if (["texto", "lista", "citacao", "slide", "tabela", "tabela-r"].includes(r.tipo)) return linhas.slice(r.ini, r.fim + 1).join("\n");
    return null;
  }

  function iniciarRegistros() {
    // âncoras escondidas dos parágrafos e listas → data-ed no próprio elemento
    document.querySelectorAll(".reveal .ed-ancora").forEach((a) => {
      const info = D.elementos[a.dataset.ed];
      const tipo = info && info.tipo;
      // citação: a âncora pode estar numa lista ou numa citação dentro dela
      // (> - item, > > texto); o elemento é a citação de fora
      let citacao = tipo === "citacao" ? a.closest("blockquote") : null;
      while (citacao && citacao.parentElement && citacao.parentElement.closest("blockquote")) citacao = citacao.parentElement.closest("blockquote");
      const alvo = tipo === "lista" ? a.closest("ul, ol") : tipo === "citacao" ? citacao : a.closest("p, li, div, span");
      const el = tipo === "texto" ? (a.closest("p") || alvo) : alvo;
      if (el && !el.dataset.ed) el.dataset.ed = a.dataset.ed;
      a.remove();
    });
    for (const [id, info] of Object.entries(D.elementos)) {
      const el = document.querySelector(`.reveal [data-ed="${id}"]`);
      if (!el) continue;
      const r = { id, tipo: info.tipo, ini: info.ini, fim: info.fim, k: info.k || 0, el };
      if (r.tipo === "img" && el.classList.contains("html-img")) r.html = true;
      r.estado = estadoInicial(r);
      r.orig = clonar(r.estado);
      E.regs.set(id, r);
    }
    // um registro por slide (para o título e para saber onde inserir coisas)
    document.querySelectorAll(".reveal .slides section[data-ed-slide]").forEach((sec) => {
      const linha = Number(sec.dataset.edSlide);
      const id = "s" + linha;
      const h = sec.querySelector(":scope > h1, :scope > h2");
      if (h) h.dataset.ed = id;
      const r = { id, tipo: "titulo", ini: linha, fim: linha, k: 0, el: h || null, sec };
      r.estado = estadoInicial(r);
      r.orig = clonar(r.estado);
      E.regs.set(id, r);
    });
  }

  // o slide começa num título "#"/"##" (que pode ter {...}) ou num "---"?
  const temCabecalho = (r) => !!r && r.tipo === "titulo" && !r.perdido && !!Fonte.titulo(linhas[r.ini]);
  const regDe = (el) => (el && el.dataset && el.dataset.ed ? E.regs.get(el.dataset.ed) : null);
  const ehPosicionado = (r) => (r.tipo === "div" || r.tipo === "img") && Fonte.temClasse(r.estado.attrs, "absolute");
  function slideDe(r) {
    if (r.sec) return r.sec;
    return r.el ? r.el.closest("section.slide, .slides section") : null;
  }
  function regDoSlide(sec) {
    const linha = sec && sec.dataset.edSlide;
    return linha !== undefined ? E.regs.get("s" + linha) : null;
  }
  const mudou = (r) => r.novo ? !r.estado.apagado : JSON.stringify(r.estado) !== JSON.stringify(r.orig);
  // a ordem dos slides é um "registro" à parte (não entra em montarMudancas)
  const ORDEM = { id: "ordem", tipo: "ordem", estado: { ordem: [] }, orig: { ordem: [] } };
  let proximaUnidade = 0;
  const unidades = () => [...Reveal.getSlidesElement().children].filter((x) => x.tagName === "SECTION");
  const idUnidade = (sec) => sec.dataset.edUnidade || (sec.dataset.edUnidade = "u" + ++proximaUnidade);
  function ordemMudou() {
    const a = ORDEM.estado.ordem.filter((x) => ORDEM.orig.ordem.includes(x));
    const b = ORDEM.orig.ordem.filter((x) => ORDEM.estado.ordem.includes(x));
    return JSON.stringify(a) !== JSON.stringify(b);
  }
  const pendentes = () => [...E.regs.values()].filter(mudou).length + (ordemMudou() ? 1 : 0);

  // [src/pintar.js] Mostrar o estado de um registro na página (posição, texto, slides novos, recorte, HTML).
  // =========================================================================
  // Mostrar o estado de um registro na página
  // =========================================================================
  function numeroCss(v) { return /^-?[\d.]+$/.test(v) ? v + "px" : v; }
  // propriedades CSS que o estado `st` de um bloco ou imagem põe no style
  // (o style= do .qmd e, quando há, posição e tamanho): Map prop -> valor
  function estiloDoEstado(r, st) {
    const props = new Map();
    if (!st || !st.attrs) return props;
    for (const [k, v] of Fonte.estiloLer(Fonte.valor(st.attrs, "style"))) if (v !== "") props.set(k, v);
    if (r.tipo === "img" || Fonte.temClasse(st.attrs, "absolute")) {
      for (const k of ["left", "top", "right", "bottom", "width", "height"]) {
        const v = Fonte.valor(st.attrs, k);
        if (v !== null) props.set(k, numeroCss(v));
      }
    }
    return props;
  }

  function pintar(r) {
    if (r.tipo === "ordem") { aplicarOrdem(r.estado.ordem); return; }
    if (r.tipo === "titulo") pintarCabecalho(r);
    const el = r.el;
    if (!el) return;
    if (r.tipo === "slide") { pintarSlide(r); return; }
    const st = r.estado;
    el.classList.toggle("ed-apagado", !!st.apagado);
    if (r.tipo === "div" || r.tipo === "img") {
      // classes: só as que mudaram (as que o Reveal põe, como "visible", ficam)
      const antes = new Set(r.classesPintadas || Fonte.classes(r.orig.attrs));
      const agora = new Set(Fonte.classes(st.attrs));
      for (const c of antes) if (!agora.has(c)) el.classList.remove(c);
      for (const c of agora) el.classList.add(c);
      r.classesPintadas = [...agora];
      // estilo: o style= do .qmd + posição e tamanho. Só as propriedades que
      // vêm do .qmd são mexidas; as que o Reveal põe na página (a altura de
      // um .r-stretch, por exemplo) e as do próprio editor ficam.
      const props = estiloDoEstado(r, st);
      const pintadas = r.estiloPintado || estiloDoEstado(r, r.orig);
      for (const k of pintadas.keys()) if (!props.has(k)) el.style.removeProperty(k);
      // deixou de ser .r-stretch (Soltar): a largura e a altura que o Reveal
      // calculou não valem mais
      if (antes.has("r-stretch") && !agora.has("r-stretch")) {
        for (const k of ["width", "height"]) if (!props.has(k)) el.style.removeProperty(k);
      }
      for (const [k, v] of props) {
        const imp = /^(.*?)\s*!important\s*$/i.exec(v);
        el.style.setProperty(k, imp ? imp[1] : v, imp ? "important" : "");
      }
      r.estiloPintado = props;
      if (r.tipo === "img") {
        if (r.html) pintarHtml(r); else aplicarRecortePrevia(r);
        if (el.classList.contains("r-stretch") && window.Reveal) Reveal.layout();
      }
    }
    pintarTexto(r);
    if (r.tipo === "tabela" || r.tipo === "tabela-r") pintarNota(r);
  }

  // ---- atributos do cabeçalho do slide -> <section> --------------------------
  // Como o Quarto faz: as classes e os data-* do "## Título {...}" vão para a
  // <section>. Só o que veio do .qmd é mexido (as classes do Reveal, como
  // "present", ficam). data-state também vale na hora para o slide atual
  // (o Reveal põe o estado como classe no .reveal-viewport).
  const dadosDe = (tokens) => {
    const m = new Map();
    for (const tk of tokens || []) {
      const k = /^([^\s=#.][^\s=]*)=/.exec(tk);
      if (k && k[1].startsWith("data-")) m.set(k[1], Fonte.valor(tokens, k[1]));
    }
    return m;
  };
  const palavras = (s) => String(s || "").split(/\s+/).filter(Boolean);
  const viewport = () => document.querySelector(".reveal-viewport") || document.documentElement;
  // estados postos aqui à mão: o Reveal não sabe deles e não os tira ao
  // trocar de slide (limparEstadosManuais, no slidechanged)
  const estadosManuais = new Set();
  function limparEstadosManuais() {
    const atual = new Set(palavras(slideAtual() && slideAtual().getAttribute("data-state")));
    for (const c of estadosManuais) if (!atual.has(c)) viewport().classList.remove(c);
    estadosManuais.clear();
  }
  function pintarCabecalho(r) {
    const sec = r.sec;
    if (!sec) return;
    const antes = new Set(r.classesPintadas || Fonte.classes(r.orig.attrs));
    const agora = new Set(Fonte.classes(r.estado.attrs));
    const dAntes = r.dadosPintados || dadosDe(r.orig.attrs);
    const dAgora = dadosDe(r.estado.attrs);
    const igual = antes.size === agora.size && [...antes].every((c) => agora.has(c)) &&
      dAntes.size === dAgora.size && [...dAntes].every(([k, v]) => dAgora.get(k) === v);
    if (igual) return; // (editar só o texto do título passa por aqui a cada tecla)
    for (const c of antes) if (!agora.has(c)) sec.classList.remove(c);
    for (const c of agora) sec.classList.add(c);
    r.classesPintadas = [...agora];
    const estadoAntes = sec.getAttribute("data-state");
    for (const k of dAntes.keys()) if (!dAgora.has(k)) sec.removeAttribute(k);
    for (const [k, v] of dAgora) sec.setAttribute(k, v);
    r.dadosPintados = dAgora;
    const estadoAgora = sec.getAttribute("data-state");
    if (estadoAntes !== estadoAgora && sec === slideAtual()) {
      const vp = viewport();
      for (const c of palavras(estadoAntes)) vp.classList.remove(c);
      for (const c of palavras(estadoAgora)) { vp.classList.add(c); estadosManuais.add(c); }
    }
    if (window.Reveal && sec.isConnected) Reveal.layout();
  }

  // ---- slide novo: a seção inteira vem do markdown dele ----------------------
  // põe os slides na ordem `ids`; os que não estão na lista ficam depois do
  // slide que hoje vem antes deles
  function aplicarOrdem(ids) {
    const cont = Reveal.getSlidesElement();
    const atual = unidades();
    const porId = new Map(atual.map((x) => [idUnidade(x), x]));
    const res = ids.filter((id) => porId.has(id)).map((id) => porId.get(id));
    atual.forEach((x, i) => {
      if (res.includes(x)) return;
      const ant = atual.slice(0, i).reverse().find((p) => res.includes(p));
      res.splice(ant ? res.indexOf(ant) + 1 : 0, 0, x);
    });
    const corrente = slideAtual();
    for (const x of res) cont.appendChild(x);
    sincronizarSlides(corrente && corrente.closest(".slides > section"));
  }

  function sincronizarSlides(irPara) {
    Reveal.sync();
    if (irPara && irPara.isConnected) Reveal.slide(Reveal.getIndices(irPara).h, Reveal.getIndices(irPara).v || 0);
    Reveal.layout();
  }
  function pintarSlide(r) {
    const el = r.el;
    if (r.estado.apagado) {
      if (el.isConnected) {
        const eraAtual = slideAtual() === el;
        const vizinho = el.previousElementSibling || el.nextElementSibling;
        el.replaceWith(r.lugar);
        sincronizarSlides(eraAtual ? vizinho : null);
      }
      return;
    }
    if (!el.isConnected && r.lugar.isConnected) {
      r.lugar.replaceWith(el);
      sincronizarSlides(el);
    }
    if (r.estado.corpo === null) return; // já gravado: fica como está até renderizar
    if (r.clonado !== undefined && r.estado.corpo === r.clonado) return; // cópia de um slide: a prévia é a própria cópia
    const ls = Fonte.linhasDe(r.estado.corpo);
    let i = 0;
    while (i < ls.length && Fonte.vazia(ls[i])) i++;
    // slide que começa num separador "---" (sem título, ou com o "##" logo depois)
    if (Fonte.ehLinhaHorizontal(ls[i])) { i++; while (i < ls.length && Fonte.vazia(ls[i])) i++; }
    const tit = /^#/.test(ls[i] || "") ? Fonte.titulo(ls[i]) : null;
    let tokens = [];
    if (tit) { tokens = Fonte.lerAtributos(tit.attrs.replace(/^\{|\}$/g, "")); i++; }
    // classes e atributos da seção (as classes do Reveal, como "present", ficam)
    const antes = new Set(r.classesPintadas || []);
    const agora = new Set(["slide", "level2", "ed-slide-novo", ...Fonte.classes(tokens)]);
    for (const c of antes) if (!agora.has(c)) el.classList.remove(c);
    for (const c of agora) el.classList.add(c);
    r.classesPintadas = [...agora];
    for (const a of r.atributosPintados || []) el.removeAttribute(a);
    r.atributosPintados = [];
    for (const tk of tokens) {
      const m = /^([^\s=#.][^\s=]*)=/.exec(tk);
      if (m && m[1].startsWith("data-")) { el.setAttribute(m[1], Fonte.valor(tokens, m[1])); r.atributosPintados.push(m[1]); }
    }
    const id = tokens.find((x) => x.startsWith("#"));
    if (id) { el.id = id.slice(1); r.atributosPintados.push("id"); }
    el.innerHTML = (tit && tit.texto ? `<h2>${Fonte.emLinha(tit.texto)}</h2>` : "") + Fonte.blocosHtml(ls.slice(i));
    // como o Quarto: imagem .r-stretch sozinha num parágrafo vai direto para a seção
    el.querySelectorAll(":scope > p > img.r-stretch").forEach((img) => {
      const p = img.parentElement;
      if (p.childNodes.length === 1) p.replaceWith(img);
    });
    sincronizarSlides(null);
  }

  function imagensConhecidas(el) {
    const mapa = new Map();
    if (!el) return mapa;
    el.querySelectorAll("img[data-ed]").forEach((img) => {
      const r = regDe(img);
      if (r && r.srcFonte) mapa.set(Fonte.srcLimpo(r.srcFonte), img.outerHTML.replace(/\sdata-ed="[^"]*"/, ""));
    });
    return mapa;
  }

  function pintarTexto(r) {
    const el = r.el;
    if (!el || !["titulo", "div", "texto", "lista", "citacao", "tabela", "tabela-r"].includes(r.tipo)) return;
    const corpo = r.estado.corpo;
    if (corpo === null || corpo === r.clonado) {
      // volta ao que o Quarto gerou (numa cópia, ao que foi copiado)
      if (r.filhosOriginais) {
        el.replaceChildren(...r.filhosOriginais);
        r.filhosOriginais = null;
      }
      return;
    }
    if (!r.filhosOriginais) {
      r.imagensConhecidas = new Map([...(r.imagensConhecidas || []), ...imagensConhecidas(el)]);
      r.filhosOriginais = [...el.childNodes];
    }
    if (r.tipo === "tabela" || r.tipo === "tabela-r") { pintarTabela(r, corpo); return; }
    let html;
    if (r.tipo === "titulo") html = Fonte.emLinha(corpo.replace(/\s*\n\s*/g, " "));
    else if (r.tipo === "texto") html = Fonte.emLinha(corpo, r.imagensConhecidas);
    else if (r.tipo === "lista") {
      const tmp = document.createElement("div");
      tmp.innerHTML = Fonte.blocosHtml(Fonte.linhasDe(corpo), r.imagensConhecidas);
      const lista = tmp.querySelector("ul, ol");
      html = lista ? lista.innerHTML : tmp.innerHTML;
    } else if (r.tipo === "citacao") {
      // o <blockquote> da página fica; muda o que há dentro dele
      const tmp = document.createElement("div");
      tmp.innerHTML = Fonte.blocosHtml(Fonte.linhasDe(corpo), r.imagensConhecidas);
      const bq = tmp.querySelector("blockquote");
      html = bq ? bq.innerHTML : tmp.innerHTML;
    } else html = Fonte.blocosHtml(Fonte.linhasDe(corpo), r.imagensConhecidas);
    el.innerHTML = html;
  }

  // ---- recorte: prévia com object-view-box (Edge/Chrome) --------------------
  function numerosDoRecorte(v) {
    const n = String(v || "").replace(/,/g, ".").split(/[\s;]+/).filter(Boolean).map(Number);
    return n.length === 4 && n.every(Number.isFinite) ? n : null;
  }
  // muda o src mostrado e refaz o .r-stretch quando a imagem carregar
  function mostrarSrc(el, url) {
    if (!url || el.getAttribute("src") === url) return;
    el.addEventListener("load", () => {
      if (el.classList.contains("r-stretch")) Reveal.layout();
      if (E.sel && E.sel.el === el) desenharSelecao();
    }, { once: true });
    el.setAttribute("src", url);
  }
  // Na página, a imagem pode estar recortada pelo Quarto. `base` é a imagem
  // inteira, quando a conhecemos: a escolhida em "Trocar" (estado.url) ou a
  // lida do disco para recortar (r.urlOriginal).
  // Prévia do recorte. object-view-box (CSS) é imediato, mas não corta o
  // que fica fora do recorte: com object-fit: contain (ex.: .duas-imagens)
  // ou largura e altura fixas, aparece um pedaço maior da foto do que o
  // render vai mostrar. Por isso, logo em seguida, a imagem é recortada num
  // canvas (SVG: pelo viewBox, como o recortar.lua) e a prévia passa a ser
  // esse arquivo recortado, igual ao do render. GIF fica só no CSS, para
  // não perder a animação.
  const recortesProntos = new Map(); // "base|recorte" -> url (ou null se falhou)
  const recortesPedidos = new Map();
  // uma URL revogada sai do cache de recortes: como recorte pronto ou como
  // base de outros recortes (se voltar a ser preciso, é recortada de novo)
  function esquecerRecorte(u) {
    for (const [chave, url] of [...recortesProntos]) {
      if (url === u || chave.startsWith(u + "|")) { recortesProntos.delete(chave); recortesPedidos.delete(chave); }
    }
  }
  function recortarArquivo(base, n, ehSvg) {
    const chave = base + "|" + n.join(" ");
    if (!recortesPedidos.has(chave)) {
      recortesPedidos.set(chave, (async () => {
        let url = null;
        if (ehSvg) {
          try {
            const txt = await (await fetch(base)).text();
            const doc = new DOMParser().parseFromString(txt, "image/svg+xml");
            const svg = doc.documentElement;
            if (svg && svg.nodeName.toLowerCase() === "svg") {
              const num = (x) => { const m = /^\s*([\d.]+)\s*(px)?\s*$/.exec(x || ""); return m ? parseFloat(m[1]) : null; };
              let vb = (svg.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
              const W = num(svg.getAttribute("width")), H = num(svg.getAttribute("height"));
              if (vb.length !== 4 || !vb.every(Number.isFinite)) vb = W && H ? [0, 0, W, H] : null;
              if (vb) {
                const nv = [vb[0] + vb[2] * n[0] / 100, vb[1] + vb[3] * n[1] / 100, vb[2] * n[2] / 100, vb[3] * n[3] / 100];
                svg.setAttribute("viewBox", nv.map((x) => +x.toFixed(4)).join(" "));
                const pw = W || vb[2], ph = H || vb[3];
                svg.setAttribute("width", +(pw * n[2] / 100).toFixed(3));
                svg.setAttribute("height", +(ph * n[3] / 100).toFixed(3));
                svg.setAttribute("preserveAspectRatio", "none");
                const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" });
                url = criarUrl(blob);
              }
            }
          } catch { url = null; }
        }
        if (!url) {
          try {
            const im = new Image();
            im.src = base;
            await im.decode();
            const nw = im.naturalWidth, nh = im.naturalHeight;
            if (nw && nh) {
              const sx = nw * n[0] / 100, sy = nh * n[1] / 100, sw = nw * n[2] / 100, sh = nh * n[3] / 100;
              const c = document.createElement("canvas");
              c.width = Math.max(1, Math.round(sw));
              c.height = Math.max(1, Math.round(sh));
              c.getContext("2d").drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
              const blob = await new Promise((ok) => c.toBlob(ok, "image/png"));
              if (blob) url = criarUrl(blob);
            }
          } catch { url = null; }
        }
        recortesProntos.set(chave, url);
        return url;
      })());
    }
    return recortesPedidos.get(chave);
  }

  function aplicarRecortePrevia(r) {
    const el = r.el;
    if (!r.srcPagina) r.srcPagina = el.getAttribute("src") || el.getAttribute("data-src") || undefined;
    const v = Fonte.valor(r.estado.attrs, "recorte");
    // o recorte que a imagem da página já tem (numa cópia, o do original)
    const o = r.recorteDaPagina !== undefined ? r.recorteDaPagina : Fonte.valor(r.orig.attrs, "recorte");
    const trocada = !!r.estado.url && r.estado.url !== r.orig.url;
    // sem recorte no .qmd, a imagem da página já é o arquivo original
    const base = r.estado.url || r.urlOriginal || ((!r.novo || r.recorteDaPagina !== undefined) && o === null ? r.srcPagina : null);
    if (!base || (!SUPORTA_RECORTE_CSS && !trocada)) {
      mostrarSrc(el, r.srcPagina);
      el.style.objectViewBox = "";
      el.classList.toggle("ed-recorte-pendente", v !== o);
      return;
    }
    const n = numerosDoRecorte(v);
    const nome = Fonte.srcLimpo(r.estado.src || r.srcFonte || "").toLowerCase();
    const ehGif = /\.gif$/.test(nome) || /^data:image\/gif/.test(base);
    const ehSvg = /\.svg$/.test(nome) || /^data:image\/svg/.test(base);
    if (n && !ehGif) {
      const chave = base + "|" + n.join(" ");
      const pronto = recortesProntos.get(chave);
      if (pronto) {
        el.classList.remove("ed-recorte-pendente");
        el.style.objectViewBox = "";
        mostrarSrc(el, pronto);
        return;
      }
      recortarArquivo(base, n, ehSvg).then((url) => {
        if (!url || !el.isConnected) return;
        // ainda é o mesmo recorte? (pode ter mudado enquanto recortava)
        if (Fonte.valor(r.estado.attrs, "recorte") !== v) return;
        aplicarRecortePrevia(r);
        if (E.sel === r) desenharSelecao();
      });
    }
    mostrarSrc(el, base);
    if (!SUPORTA_RECORTE_CSS) { el.classList.toggle("ed-recorte-pendente", v !== null); return; }
    el.classList.remove("ed-recorte-pendente");
    el.style.objectViewBox = n ? `inset(${n[1]}% ${100 - n[0] - n[2]}% ${100 - n[1] - n[3]}% ${n[0]}%)` : "";
  }

  // ---- HTML posto como imagem (um filtro que troca ![](x.html) por <iframe>) -------------------------
  // Na página, o HTML fica num <span class="html-img"> com o gráfico inteiro
  // num <iframe>; o recorte é só CSS (variáveis --rx --ry --rw --rh e a
  // proporção --ar), então a prévia é imediata e igual ao render.
  // O HTML escolhido no editor recebe o mesmo CSS de ajuste do render.
  const CSS_AJUSTE_HTML = '<style id="se-html-fit">' +
    "html,body{height:100%!important;margin:0!important;padding:0!important;overflow:hidden!important}" +
    "#htmlwidget_container{position:absolute!important;inset:0!important;padding:0!important;box-sizing:border-box!important}" +
    "#htmlwidget_container>.html-widget,#htmlwidget_container>.html-widget>div{width:100%!important;height:100%!important}" +
    "svg.ggiraph-svg{display:block;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important}" +
    "</style>";
  const ehHtml = (nome) => /\.html?$/i.test(String(nome || "").replace(/[?#].*$/, ""));
  // tamanho natural: o viewBox do SVG do ggiraph (como no filtro de HTML)
  function tamanhoDoHtml(texto) {
    const re = /ggiraph-svg/g;
    let m;
    while ((m = re.exec(texto))) {
      const v = /viewBox=\\?["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(texto.slice(m.index, m.index + 600));
      if (v && +v[1] > 0 && +v[2] > 0) return [+v[1], +v[2]];
    }
    return [1600, 900];
  }
  async function htmlAjustado(arquivo) {
    const texto = await arquivo.text();
    const i = texto.lastIndexOf("</body>");
    const novo = i >= 0 ? texto.slice(0, i) + CSS_AJUSTE_HTML + texto.slice(i) : texto + CSS_AJUSTE_HTML;
    return { url: criarUrl(new Blob([novo], { type: "text/html" })), tam: tamanhoDoHtml(texto) };
  }
  const tamanhoHtml = (r) => r.estado.tam || [+r.el.dataset.largura || 1600, +r.el.dataset.altura || 900];
  const iframeDe = (r) => r.el.querySelector("iframe");
  function pintarHtml(r) {
    const el = r.el, fr = iframeDe(r);
    if (fr && r.srcPagina === undefined) r.srcPagina = fr.getAttribute("src") || fr.getAttribute("data-src") || null;
    const n = numerosDoRecorte(Fonte.valor(r.estado.attrs, "recorte")) || [0, 0, 100, 100];
    const [W, H] = tamanhoHtml(r);
    const vars = { "--ar": +((W * n[2]) / (H * n[3])).toFixed(6), "--rx": n[0], "--ry": n[1], "--rw": n[2], "--rh": n[3] };
    for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, String(v));
    const url = r.estado.url || r.urlOriginal || r.srcPagina;
    if (fr && url && fr.getAttribute("src") !== url) fr.setAttribute("src", url);
  }

  // [src/desfazer.js] Desfazer e refazer.
  // =========================================================================
  // Desfazer / refazer
  // =========================================================================
  const retrato = (r) => clonar(r.estado);
  function antesDe(regs) { return regs.map((r) => [r, retrato(r)]); }
  function confirmar(antes) {
    if (!antes || !antes.length) return;
    const mudouAlgo = antes.some(([r, st]) => JSON.stringify(st) !== JSON.stringify(r.estado));
    if (!mudouAlgo) return;
    E.pilha.push(antes);
    E.refeitos = [];
    atualizarBarra();
    coletarUrls(); // o que só o refazer usava deixou de valer
  }
  function voltar(de, para) {
    const passo = de.pop();
    if (!passo) return;
    para.push(passo.map(([r]) => [r, retrato(r)]));
    for (const [r, st] of passo) { r.estado = st; pintar(r); }
    // tira da seleção o que o passo apagou (ou o que deixou de existir)
    const vivos = E.selecao.filter((r) => !r.estado.apagado && r.el && r.el.isConnected);
    if (vivos.length !== E.selecao.length) definirSelecao(vivos);
    desenharSelecao();
    atualizarBarra();
    coletarUrls();
  }
  const desfazer = () => voltar(E.pilha, E.refeitos);
  const refazer = () => voltar(E.refeitos, E.pilha);

  // [src/geometria.js] Posição, tamanho e ímã (em px do slide).
  // =========================================================================
  // Geometria (em px do slide)
  // =========================================================================
  function geometria(r) {
    const el = r.el, sec = slideDe(r);
    const s = sec.getBoundingClientRect(), k = escala();
    let b = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const ml = parseFloat(cs.marginLeft) || 0, mt = parseFloat(cs.marginTop) || 0;
    // Elemento girado (transform: rotate): o getBoundingClientRect é a caixa
    // do desenho girado, maior que a do elemento. A rotação é em volta do
    // centro (transform-origin padrão), então o centro vale; a largura e a
    // altura vêm do CSS. Assim mover e redimensionar não fazem a forma pular.
    if (cs.transform && cs.transform !== "none") {
      const borda = (l) => (parseFloat(cs["padding" + l]) || 0) + (parseFloat(cs["border" + l + "Width"]) || 0);
      let w = parseFloat(cs.width), h = parseFloat(cs.height);
      if (Number.isFinite(w) && Number.isFinite(h)) {
        if (cs.boxSizing !== "border-box") { w += borda("Left") + borda("Right"); h += borda("Top") + borda("Bottom"); }
        const cx = (b.left + b.right) / 2, cy = (b.top + b.bottom) / 2;
        b = { left: cx - (w * k) / 2, top: cy - (h * k) / 2, width: w * k, height: h * k };
      }
    }
    const caixaW = b.width / k, caixaH = b.height / k;
    // largura/altura do CSS (sem padding e borda), para gravar width=/height=
    const extraW = caixaW - (parseFloat(cs.width) || caixaW);
    const extraH = caixaH - (parseFloat(cs.height) || caixaH);
    return {
      left: (b.left - s.left) / k - ml, top: (b.top - s.top) / k - mt,
      width: caixaW, height: caixaH, extraW: cs.boxSizing === "border-box" ? 0 : extraW,
      extraH: cs.boxSizing === "border-box" ? 0 : extraH,
    };
  }
  // escreve um número no mesmo estilo do .qmd (com ou sem "px")
  function comUnidade(tokens, chave, v) {
    const atual = Fonte.valor(tokens, chave);
    const semUnidade = atual !== null && /^-?[\d.]+$/.test(atual);
    return semUnidade ? String(redondo(v)) : redondo(v) + "px";
  }
  function definirPosicao(r, x, y) {
    let tk = r.estado.attrs;
    tk = Fonte.definir(tk, "left", comUnidade(tk, "left", x));
    tk = Fonte.definir(tk, "top", comUnidade(tk, "top", y));
    tk = Fonte.definir(tk, "right", null);
    tk = Fonte.definir(tk, "bottom", null);
    r.estado.attrs = tk;
  }

  function tamanhoDoSlide(sec) {
    const cfg = window.Reveal ? Reveal.getConfig() : {};
    return { W: (sec && sec.offsetWidth) || cfg.width || 1600, H: (sec && sec.offsetHeight) || cfg.height || 900 };
  }
  // posição e tamanho (px do slide) de vários elementos .absolute de uma vez:
  // escreve só o que mudou em relação a `antes` (as caixas de geometria())
  function definirCaixa(r, antes, nova) {
    let tk = r.estado.attrs;
    if (Math.round(nova.left) !== Math.round(antes.left) || Math.round(nova.top) !== Math.round(antes.top)) {
      definirPosicao(r, nova.left, nova.top);
      tk = r.estado.attrs;
    }
    const temAltura = Fonte.valor(tk, "height") !== null;
    if (Math.round(nova.width) !== Math.round(antes.width)) {
      tk = Fonte.definir(tk, "width", comUnidade(tk, "width", nova.width - (antes.extraW || 0)));
      // imagem sem height= segue a proporção sozinha
    }
    if (Math.round(nova.height) !== Math.round(antes.height)) {
      if (r.tipo === "img" && !temAltura) {
        // imagem sem height=: muda a largura, na proporção
        const w = nova.height * (antes.width / Math.max(1, antes.height));
        tk = Fonte.definir(tk, "width", comUnidade(tk, "width", w - (antes.extraW || 0)));
      } else tk = Fonte.definir(tk, "height", comUnidade(tk, "height", nova.height - (antes.extraH || 0)));
    }
    r.estado.attrs = tk;
  }

  // ---- ímã: alinhar com as bordas e o centro do slide e dos vizinhos --------
  // `grupo`: os que se movem juntos (não servem de referência uns para os outros)
  // (r null: um ponto ou uma forma que ainda não existe, no slide `sec`)
  function linhasDeIma(r, grupo = [r], sec = slideDe(r)) {
    const { W, H } = tamanhoDoSlide(sec);
    const xs = [0, W / 2, W], ys = [0, H / 2, H];
    for (const o of E.regs.values()) {
      if (grupo.includes(o) || !o.el || o.estado.apagado || slideDe(o) !== sec || !ehPosicionado(o)) continue;
      if (grupo.some((g) => g.el && (g.el.contains(o.el) || o.el.contains(g.el)))) continue;
      const g = geometria(o);
      // linha ou seta: o que se vê são as pontas, não a caixa
      if (ehLinha(o)) {
        const { a, b } = Fonte.pontasDaLinha(g, Fonte.rotacaoDe(Fonte.valor(o.estado.attrs, "style")));
        xs.push(a.x, b.x);
        ys.push(a.y, b.y);
        continue;
      }
      xs.push(g.left, g.left + g.width / 2, g.left + g.width);
      ys.push(g.top, g.top + g.height / 2, g.top + g.height);
    }
    return { xs, ys };
  }
  const ehLinha = (r) => /^(linha|seta)$/.test(Fonte.formaDe(r.estado.attrs) || "");
  function imantarPonto(ima, p) {
    const x = imantar(ima.xs, p.x, 0), y = imantar(ima.ys, p.y, 0);
    return { x: x.pos, y: y.pos, gx: x.guia, gy: y.guia };
  }
  // ponteiro do mouse → px do slide
  function pontoNoSlide(e, sec) {
    const s = sec.getBoundingClientRect(), k = escala();
    return { x: (e.clientX - s.left) / k, y: (e.clientY - s.top) / k };
  }
  function imantar(alvos, pos, tam) {
    let melhor = null;
    for (const [desloc, f] of [[0, 0], [tam / 2, 0.5], [tam, 1]]) {
      for (const a of alvos) {
        const d = a - (pos + desloc);
        if (Math.abs(d) <= BORDA_IMA && (!melhor || Math.abs(d) < Math.abs(melhor.d))) melhor = { d, guia: a, f };
      }
    }
    return melhor ? { pos: pos + melhor.d, guia: melhor.guia } : { pos, guia: null };
  }

  // [src/ui.js] Barra, seleção, alças, guias, janela de ajuda, mensagens; ligar e desligar.
  // =========================================================================
  // Camada de seleção, alças e guias
  // =========================================================================
  let camada, caixa, sobre, guiaV, guiaH, laco, barra, status, ajuda;
  const caixasMulti = []; // destaques da seleção múltipla (reaproveitados)

  function montarInterface() {
    camada = criar("div", "ed-ui ed-camada", document.body);
    sobre = criar("div", "ed-sobre", camada);
    caixa = criar("div", "ed-caixa", camada);
    for (const a of ["n", "s", "e", "w", "ne", "nw", "se", "sw"]) {
      const h = criar("div", "ed-alca ed-alca-" + a, caixa);
      h.dataset.alca = a;
    }
    // girar (redonda, fora da caixa) e as pontas de uma linha ou seta
    for (const a of ["girar", "ponta-a", "ponta-b"]) {
      const h = criar("div", "ed-alca ed-alca-" + a, caixa);
      h.dataset.alca = a;
      h.title = t(a === "girar" ? "rotate.tip" : "shape.end.tip");
    }
    criar("div", "ed-rotulo", caixa);
    guiaV = criar("div", "ed-guia ed-guia-v", camada);
    guiaH = criar("div", "ed-guia ed-guia-h", camada);
    laco = criar("div", "ed-laco", camada);

    barra = criar("div", "ed-ui ed-barra", document.body);
    const esc = Fonte.escaparHtml;
    // botão da barra: rótulo e dica vêm do dicionário (bar.<acao>, bar.<acao>.tip)
    const bt = (acao, extra = "", vars, rotulo) =>
      `<button data-acao="${acao}"${extra} title="${esc(t("bar." + acao + ".tip", vars))}">${rotulo !== undefined ? rotulo : esc(t("bar." + acao))}</button>`;
    barra.innerHTML = `
      <span class="ed-nome" title="${esc(t("bar.name.tip"))}">✎</span>
      ${bt("texto")}
      ${bt("imagem")}
      ${bt("forma")}
      ${bt("tabela", "", { r: CONFIG.catalogoTabelas ? t("bar.tabela.tip.r") : "" })}
      ${bt("slide", "", { de: MODELOS ? t("bar.slide.tip.from", { arquivo: MODELOS.arquivo }) : "" })}
      ${bt("organizar")}
      <span class="ed-sep ed-sep-ctx"></span>
      <span class="ed-ctx">
        ${bt("editar")}
        ${bt("trocar")}
        ${bt("recortar")}
        ${bt("soltar")}
        ${bt("alinhar")}
        ${bt("duplicar")}
        ${bt("apagar")}
      </span>
      <span class="ed-sep"></span>
      ${bt("inspetor", ' class="ed-alternar"')}
      ${bt("desfazer", "", null, "↶")}
      ${bt("refazer", "", null, "↷")}
      ${bt("salvar", ' class="ed-salvar"')}
      ${bt("renderizar")}
      ${bt("ajuda", "", null, "?")}
      ${bt("tema", ' class="ed-tema"', { tema: t("theme.auto"), prox: t("theme.light") }, "◐")}
      ${bt("sair", "", null, "✕")}
      <div class="ed-status"></div>`;
    status = $(".ed-status", barra);
    barra.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-acao]");
      if (!b || b.disabled) return;
      if (b.dataset.acao === "salvar" && e.shiftKey) trocarPastaDoProjeto();
      else if (b.dataset.acao === "forma") abrirMenuFormas(b);
      else acoes[b.dataset.acao]();
    });

    // atalhos: [tecla, chave da descrição] (o texto pode ter HTML do dicionário)
    const ATALHOS = [
      ["E", "help.k.e"], ["help.key.click", "help.k.click"], ["help.key.shiftclick", "help.k.shiftclick"],
      ["help.key.lasso", "help.k.lasso"], ["help.key.drag", "help.k.drag"], ["help.key.handles", "help.k.handles"], ["help.key.arrows", "help.k.arrows"],
      ["help.key.enter", "help.k.enter"], ["Esc", "help.k.esc"], ["Delete", "help.k.delete"], ["Ctrl+D", "help.k.dup"],
      ["Ctrl+C / X / V", "help.k.clip"],
      ["I", "help.k.i"], ["bar.forma", "help.k.shape"], ["Ctrl+Alt+C", "help.k.copystyle"], ["Ctrl+Alt+V", "help.k.pastestyle"],
      ["Ctrl+Shift+] / [", "help.k.layers"], ["N", "help.k.newslide"], ["O", "help.k.o"], ["Ctrl+Z / Ctrl+Y", "help.k.undo"],
      ["Ctrl+S", "help.k.save"], ["Ctrl+Shift+K", "help.k.render"],
    ];
    const tecla = (k) => (/^(help|bar)\./.test(k) ? esc(t(k)) : esc(k));
    ajuda = criar("div", "ed-ui ed-ajuda", document.body, `
      <b>${esc(t("help.title"))}</b>${D.versao ? ` <span class="ed-ajuda-versao">v${esc(String(D.versao))}</span>` : ""}
      <table>
        ${ATALHOS.map(([k, d]) => `<tr><td>${tecla(k)}</td><td>${t(d)}</td></tr>`).join("\n        ")}
      </table>
      ${t("help.notes")}`);
    ajuda.hidden = true;
  }

  function desenharSelecao() {
    const vivo = (r) => r && r.el && r.el.isConnected && !r.estado.apagado;
    const lista = E.ativo ? E.selecao.filter(vivo) : [];
    // vários: um destaque por elemento, a âncora (o primeiro) com traço mais
    // forte, e uma caixa em volta de todos, com as alças
    caixasMulti.forEach((c, i) => { if (lista.length < 2 || i >= lista.length) c.style.display = "none"; });
    if (lista.length > 1) {
      const grupo = desenharCaixaDoGrupo(lista);
      caixa.classList.toggle("ed-grupo", grupo);
      if (!grupo) caixa.style.display = "none";
      lista.forEach((r, i) => {
        const c = caixasMulti[i] || (caixasMulti[i] = criar("div", "ed-caixa-multi", camada));
        const b = r.el.getBoundingClientRect();
        Object.assign(c.style, { display: "block", left: b.left + "px", top: b.top + "px", width: b.width + "px", height: b.height + "px" });
        c.classList.toggle("ed-ancora", i === 0);
        c.classList.toggle("ed-movel", ehPosicionado(r));
        if (i === 0) {
          const rot = c.firstChild || criar("div", "ed-rotulo", c);
          rot.textContent = t("sel.count", { n: lista.length });
        } else if (c.firstChild) c.firstChild.remove();
      });
      return;
    }
    caixa.classList.remove("ed-grupo");
    const r = lista[0];
    if (!r) { caixa.style.display = "none"; return; }
    // girado: a caixa gira junto (alças no eixo do elemento)
    const graus = (r.tipo === "div" || r.tipo === "img") ? Fonte.rotacaoDe(Fonte.valor(r.estado.attrs, "style")) : 0;
    let b = r.el.getBoundingClientRect();
    if (graus) {
      const g = geometria(r), s = slideDe(r).getBoundingClientRect(), k = escala();
      const ml = parseFloat(getComputedStyle(r.el).marginLeft) || 0, mt = parseFloat(getComputedStyle(r.el).marginTop) || 0;
      b = { left: s.left + (g.left + ml) * k, top: s.top + (g.top + mt) * k, width: g.width * k, height: g.height * k };
    }
    Object.assign(caixa.style, { display: "block", left: b.left + "px", top: b.top + "px", width: b.width + "px", height: b.height + "px", transform: graus ? `rotate(${graus}deg)` : "" });
    const pos = ehPosicionado(r);
    const temAltura = Fonte.valor(r.estado.attrs, "height") !== null;
    caixa.classList.toggle("ed-movel", pos);
    const linha = pos && ehLinha(r);
    // perto do alto da janela a alça de girar ficaria embaixo da barra
    const rad = graus * Math.PI / 180, cy = b.top + b.height / 2;
    caixa.classList.toggle("ed-girar-embaixo", cy - Math.cos(rad) * (b.height / 2 + 30) < barra.getBoundingClientRect().bottom + 8 && Math.cos(rad) > 0);
    for (const h of caixa.querySelectorAll(".ed-alca")) {
      const a = h.dataset.alca;
      let ver = pos;
      if (a === "n" || a === "s") ver = pos && temAltura;
      if (a.length === 2) ver = pos && (r.tipo === "img" || temAltura);
      if (a === "girar") ver = podeGirar(r);
      else if (a.startsWith("ponta")) ver = linha;
      else if (linha) ver = false; // o comprimento e o ângulo vão pelas pontas
      h.style.display = ver ? "block" : "none";
    }
    const rot = $(".ed-rotulo", caixa);
    rot.textContent = descrever(r, true);
  }

  function descrever(r, curto) {
    const forma = r.estado && Fonte.formaDe(r.estado.attrs);
    if (forma) {
      let s = t("desc.shape", { forma: Fonte.nomeForma(forma) });
      const z = camadaDe(r);
      if (z !== null) s += curto ? `  [${z}]` : t("desc.layer", { z });
      const rot = Fonte.rotacaoDe(Fonte.valor(r.estado.attrs, "style"));
      if (rot) s += curto ? `  ${rot}°` : t("desc.rotation", { graus: rot });
      if (ehPosicionado(r)) {
        const g = geometria(r);
        s += curto ? `  ${redondo(g.left)}, ${redondo(g.top)}` : t("desc.pos", { x: redondo(g.left), y: redondo(g.top), w: redondo(g.width - g.extraW) });
      }
      return s;
    }
    const cls = Fonte.classes(r.estado.attrs).filter((c) => c !== "absolute").map((c) => "." + c).join(" ");
    const tipo = r.tipo === "tabela" && ehChunk(r.estado.corpo) ? "tabela-r" : r.tipo;
    let s = (r.html ? "HTML" : nomeTipo(tipo, r.novo)) + (cls ? " " + cls : "");
    const z = camadaDe(r);
    if (z !== null) s += curto ? `  [${z}]` : t("desc.layer", { z });
    if (ehPosicionado(r)) {
      const g = geometria(r);
      s += curto ? `  ${redondo(g.left)}, ${redondo(g.top)}` : t("desc.pos", { x: redondo(g.left), y: redondo(g.top), w: redondo(g.width - g.extraW) });
    }
    return s;
  }
  // nome de um tipo de registro (bloco, imagem, parágrafo...) no idioma ativo
  function nomeTipo(tipo, novo) {
    if (tipo === "slide" && novo) return t("type.slide-new");
    return t("type." + tipo);
  }

  // ---- seleção (uma ou várias, sempre do mesmo slide) -----------------------
  function definirSelecao(lista) {
    const vistos = new Set();
    E.selecao = (lista || []).filter((r) => r && r.el && !vistos.has(r) && vistos.add(r));
    E.sel = E.selecao[0] || null;
    desenharSelecao();
    atualizarBarra();
  }
  function selecionar(r) { definirSelecao(r ? [r] : []); }
  const multipla = () => E.selecao.length > 1;
  // o selecionado, se for um só (ações que não valem para vários)
  const unico = () => (E.selecao.length === 1 ? E.sel : null);
  // junta `novos` à seleção: só do mesmo slide e sem um dentro do outro
  // (apagar um bloco e um elemento de dentro dele ao mesmo tempo daria
  // conflito ao gravar); o que entra por último vence
  function somarSelecao(base, novos) {
    let lista = base.filter((x) => x.el && x.el.isConnected && !x.estado.apagado);
    for (const r of novos) {
      const sec = slideDe(r);
      lista = lista.filter((x) => x !== r && slideDe(x) === sec && !x.el.contains(r.el) && !r.el.contains(x.el));
      lista.push(r);
    }
    return lista;
  }
  function alternarNaSelecao(r) {
    if (!r || !r.el) return;
    if (E.selecao.includes(r)) definirSelecao(E.selecao.filter((x) => x !== r));
    else definirSelecao(somarSelecao(E.selecao, [r]));
  }

  function atualizarBarra() {
    if (!barra) return;
    const lista = E.selecao;
    const r = unico();
    const n = pendentes();
    const blocos = lista.filter((x) => x.tipo === "div" || x.tipo === "img");
    const soltos = lista.filter(ehPosicionado);
    const pode = {
      editar: !!r && ["div", "texto", "lista", "citacao", "titulo", "slide", "tabela", "tabela-r"].includes(r.tipo),
      recortar: !!r && r.tipo === "img",
      trocar: !!r && r.tipo === "img",
      soltar: !!r && (r.tipo === "div" || r.tipo === "img") && !ehPosicionado(r),
      alinhar: lista.length > 1 && soltos.length > 0,
      duplicar: blocos.length > 0,
      apagar: lista.some((x) => x.tipo !== "titulo"),
      desfazer: E.pilha.length > 0,
      refazer: E.refeitos.length > 0,
    };
    // ações do que está selecionado: só aparecem quando valem (barra curta)
    for (const [acao, ok] of Object.entries(pode)) {
      const b = $(`button[data-acao="${acao}"]`, barra);
      b.disabled = !ok;
      if (b.closest(".ed-ctx")) b.hidden = !ok;
    }
    $(".ed-sep-ctx", barra).hidden = !$(".ed-ctx button:not([hidden])", barra);
    $('button[data-acao="inspetor"]', barra).classList.toggle("ed-ligado", !!E.inspetor);
    const salvar = $('button[data-acao="salvar"]', barra);
    salvar.textContent = n ? t("bar.salvar.count", { n }) : t("bar.salvar");
    salvar.classList.toggle("ed-tem", n > 0);
    if (lista.length > 1) {
      const fora = lista.length - soltos.length;
      mensagem(t("sel.count", { n: lista.length }) + (soltos.length ? t("sel.multi.free", { n: soltos.length }) : t("sel.multi.none")) +
        (fora && soltos.length ? t("sel.multi.flow", { n: fora }) : "") + t("sel.multi.hint"), "info", true);
    } else if (r) mensagem(descrever(r, false) + (ehPosicionado(r) ? "" : (pode.soltar ? t("sel.flow") : "")), "info", true);
    atualizarInspetor();
  }

  let tempoMensagem = null;
  function mensagem(texto, tipo = "info", fixa = false) {
    if (!status) return;
    status.textContent = texto;
    status.dataset.tipo = tipo;
    clearTimeout(tempoMensagem);
    if (!fixa) tempoMensagem = setTimeout(() => { status.textContent = ""; atualizarBarra(); }, tipo === "erro" ? 9000 : 4500);
  }

  // =========================================================================
  // Ligar e desligar
  // =========================================================================
  function ligar() {
    E.ativo = true;
    aplicarTema(E.tema || temaGuardado());
    document.documentElement.classList.add("ed-editando");
    barra.classList.add("ed-visivel");
    if (E.inspetor) mostrarInspetor(true);
    mensagem(t("msg.edit-on"), "info");
    atualizarBarra();
  }
  function desligar() {
    E.ativo = false;
    if (E.arrasto) E.arrasto.cancelar();
    pararDesenho();
    selecionar(null);
    document.documentElement.classList.remove("ed-editando");
    barra.classList.remove("ed-visivel");
    ajuda.hidden = true;
    fecharPopup();
    fecharMenuFormas();
    sobre.style.display = "none";
    laco.style.display = "none";
    mostrarInspetor(false, true);
    if (pendentes()) mensagem(t("msg.unsaved"), "aviso");
  }

  // [src/interacao.js] Mouse e teclado.
  // =========================================================================
  // Mouse
  // =========================================================================
  function candidatos(alvo) {
    const sec = slideAtual();
    const lista = [];
    let el = alvo && alvo.closest ? alvo.closest("[data-ed]") : null;
    while (el && sec && sec.contains(el)) {
      const r = regDe(el);
      if (r && !r.estado.apagado) lista.push(r);
      el = el.parentElement ? el.parentElement.closest("[data-ed]") : null;
    }
    return lista;
  }
  function escolher(alvo, interno) {
    const lista = candidatos(alvo);
    if (interno) return lista[0] || null;
    return lista.find((r) => r.tipo === "div" || r.tipo === "img") || lista[0] || null;
  }

  function aoApertar(e) {
    if (!E.ativo || e.button !== 0) return;
    if (e.target.closest(".ed-barra, .ed-popup, .ed-ajuda, .ed-modal, .ed-inspetor, .ed-menu")) return;
    if (E.desenho) { e.preventDefault(); e.stopPropagation(); if (!E.arrasto) desenharForma(e); return; }
    const alca = e.target.closest(".ed-alca");
    if (alca) {
      e.preventDefault();
      e.stopPropagation();
      const qual = alca.dataset.alca;
      if (qual === "girar") girar(e);
      else if (multipla()) redimensionarGrupo(e, qual);
      else if (qual === "ponta-a" || qual === "ponta-b") puxarPonta(e, qual.slice(-1));
      else redimensionar(e, qual);
      return;
    }
    const sec = slideAtual();
    if (!sec || !sec.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    if (E.popup) fecharPopup(true);
    const r = escolher(e.target, e.altKey);
    // fundo do slide: caixa de seleção (sem arrastar, só tira a seleção)
    if (!r) { selecionarPorCaixa(e, e.shiftKey); return; }
    if (e.shiftKey) {
      // já selecionado: arrastar move na reta; só um clique o tira da seleção
      if (E.selecao.includes(r)) mover(e, E.selecao, r, () => alternarNaSelecao(r));
      else alternarNaSelecao(r);
      return;
    }
    // num dos selecionados: arrastar move todos; um clique só fica com ele
    if (multipla() && E.selecao.includes(r)) { mover(e, E.selecao, r); return; }
    selecionar(r);
    if (ehPosicionado(r)) mover(e, [r], null);
  }

  // ---- caixa de seleção (laço) no fundo do slide -----------------------------
  function selecionarPorCaixa(e, somar) {
    const sec = slideAtual();
    const x0 = e.clientX, y0 = e.clientY;
    let ativo = false, ret = null;
    const aoMover = (ev) => {
      if (!ativo && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
      ativo = true;
      ret = { left: Math.min(x0, ev.clientX), top: Math.min(y0, ev.clientY), right: Math.max(x0, ev.clientX), bottom: Math.max(y0, ev.clientY) };
      Object.assign(laco.style, { display: "block", left: ret.left + "px", top: ret.top + "px", width: ret.right - ret.left + "px", height: ret.bottom - ret.top + "px" });
    };
    const aoSoltar = () => {
      window.removeEventListener("pointermove", aoMover, true);
      window.removeEventListener("pointerup", aoSoltar, true);
      laco.style.display = "none";
      if (!ativo) { if (!somar) selecionar(null); return; }
      const toca = (b) => (b.width > 0 || b.height > 0) && b.left < ret.right && b.right > ret.left && b.top < ret.bottom && b.bottom > ret.top;
      const achados = [...E.regs.values()].filter((r) => r.el && r.el.isConnected && !r.estado.apagado && sec.contains(r.el) &&
        !["titulo", "slide", "ordem"].includes(r.tipo) && toca(r.el.getBoundingClientRect()));
      // só os de fora (um bloco leva junto o que está dentro dele), na ordem da página
      const fora = achados.filter((r) => !achados.some((o) => o !== r && o.el.contains(r.el)))
        .sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      definirSelecao(somarSelecao(somar ? E.selecao : [], fora));
      if (!E.selecao.length) mensagem(t("sel.lasso-empty"), "info");
    };
    window.addEventListener("pointermove", aoMover, true);
    window.addEventListener("pointerup", aoSoltar, true);
  }

  // Move os elementos .absolute de `grupo` juntos (os do fluxo ficam). O ímã
  // vale para a caixa que envolve o grupo. Um passo só de desfazer.
  // `clicado`: com vários selecionados, um clique sem arrastar fica só com ele.
  // (ou faz o que `aoClicar` disser).
  function mover(e, grupo, clicado, aoClicar = () => selecionar(clicado)) {
    const k = escala();
    const moveis = grupo.filter((r) => ehPosicionado(r) && r.el && r.el.isConnected);
    const x0 = e.clientX, y0 = e.clientY;
    let antes = null, arrastou = false;
    const g0 = new Map(moveis.map((r) => [r, geometria(r)]));
    const caixa0 = Fonte.caixaEnvolvente([...g0.values()]);
    const ima = moveis.length ? linhasDeIma(moveis[0], moveis) : null;
    const aoMover = (ev) => {
      if (!arrastou && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 3) return;
      arrastou = true;
      if (!moveis.length) return;
      if (!antes) antes = antesDe(moveis);
      let dx = (ev.clientX - x0) / k, dy = (ev.clientY - y0) / k, gx = null, gy = null;
      // Shift: só na horizontal ou só na vertical
      const soX = ev.shiftKey && Math.abs(dx) >= Math.abs(dy), soY = ev.shiftKey && !soX;
      if (soX) dy = 0;
      if (soY) dx = 0;
      if (!ev.altKey) {
        if (!soY) { const ix = imantar(ima.xs, caixa0.left + dx, caixa0.width); dx = ix.pos - caixa0.left; gx = ix.guia; }
        if (!soX) { const iy = imantar(ima.ys, caixa0.top + dy, caixa0.height); dy = iy.pos - caixa0.top; gy = iy.guia; }
      }
      for (const r of moveis) {
        const g = g0.get(r);
        definirPosicao(r, g.left + dx, g.top + dy);
        pintar(r);
      }
      desenharGuias(moveis[0], gx, gy);
      desenharSelecao();
      mensagem(moveis.length === 1 ? descrever(moveis[0], false)
        : t("sel.moving", { n: moveis.length, x: redondo(caixa0.left + dx), y: redondo(caixa0.top + dy) }), "info", true);
    };
    const aoSoltar = () => {
      window.removeEventListener("pointermove", aoMover, true);
      window.removeEventListener("pointerup", aoSoltar, true);
      if (moveis.length) desenharGuias(moveis[0], null, null);
      if (antes) confirmar(antes);
      if (!arrastou && clicado) { aoClicar(); return; }
      atualizarBarra();
    };
    window.addEventListener("pointermove", aoMover, true);
    window.addEventListener("pointerup", aoSoltar, true);
  }

  function redimensionar(e, qual) {
    const r = unico();
    if (!r || !ehPosicionado(r)) return;
    const k = escala();
    const g0 = geometria(r);
    const razao = g0.width / Math.max(1, g0.height);
    const temAltura = Fonte.valor(r.estado.attrs, "height") !== null;
    const x0 = e.clientX, y0 = e.clientY;
    const antes = antesDe([r]);
    // elemento girado: o arrasto da alça é lido no eixo do elemento e, no
    // fim, a caixa é deslocada para o lado oposto à alça ficar parado
    const ang = Fonte.rotacaoDe(Fonte.valor(r.estado.attrs, "style")) * Math.PI / 180;
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const ima = ang ? null : linhasDeIma(r);
    const aoMover = (ev) => {
      const tx = (ev.clientX - x0) / k, ty = (ev.clientY - y0) / k;
      let dx = tx * cos + ty * sin, dy = -tx * sin + ty * cos, gx = null, gy = null;
      // Shift num canto mantém a proporção (imagens, sempre)
      const manter = r.tipo === "img" ? qual.length === 2 || !temAltura : ev.shiftKey && qual.length === 2;
      // ímã no lado que se move (Alt desliga; não vale girado nem na proporção)
      if (ima && !ev.altKey && !manter) {
        if (/[ew]/.test(qual)) { const l = g0.left + (qual.includes("e") ? g0.width : 0), ix = imantar(ima.xs, l + dx, 0); dx = ix.pos - l; gx = ix.guia; }
        if (/[ns]/.test(qual)) { const l = g0.top + (qual.includes("s") ? g0.height : 0), iy = imantar(ima.ys, l + dy, 0); dy = iy.pos - l; gy = iy.guia; }
      }
      let { left, top, width, height } = g0;
      if (qual.includes("e")) width = g0.width + dx;
      if (qual.includes("w")) { width = g0.width - dx; left = g0.left + dx; }
      if (qual.includes("s")) height = g0.height + dy;
      if (qual.includes("n")) { height = g0.height - dy; top = g0.top + dy; }
      width = Math.max(12, width);
      height = Math.max(12, height);
      // o lado oposto fica parado, mesmo no tamanho mínimo
      if (qual.includes("w")) left = g0.left + g0.width - width;
      if (qual.includes("n")) top = g0.top + g0.height - height;
      if (manter) {
        if (qual === "n" || qual === "s" || (r.tipo !== "img" && height * razao > width)) width = height * razao; else height = width / razao;
        if (qual.includes("w")) left = g0.left + g0.width - width;
        if (qual.includes("n")) top = g0.top + g0.height - height;
      }
      if (ang) {
        const c0x = g0.left + g0.width / 2, c0y = g0.top + g0.height / 2;
        const ddx = left + width / 2 - c0x, ddy = top + height / 2 - c0y;
        left = c0x + ddx * cos - ddy * sin - width / 2;
        top = c0y + ddx * sin + ddy * cos - height / 2;
      }
      let tk = r.estado.attrs;
      if (left !== g0.left || top !== g0.top) {
        r.estado.attrs = tk;
        definirPosicao(r, left, top);
        tk = r.estado.attrs;
      }
      tk = Fonte.definir(tk, "width", comUnidade(tk, "width", width - g0.extraW));
      if (temAltura || (qual.length === 2 && r.tipo !== "img") || ((qual === "n" || qual === "s") && r.tipo !== "img")) {
        tk = Fonte.definir(tk, "height", comUnidade(tk, "height", height - g0.extraH));
      }
      r.estado.attrs = tk;
      pintar(r);
      desenharGuias(r, gx, gy);
      desenharSelecao();
      mensagem(descrever(r, false), "info", true);
    };
    const aoSoltar = () => {
      window.removeEventListener("pointermove", aoMover, true);
      window.removeEventListener("pointerup", aoSoltar, true);
      desenharGuias(r, null, null);
      confirmar(antes);
      atualizarBarra();
    };
    window.addEventListener("pointermove", aoMover, true);
    window.addEventListener("pointerup", aoSoltar, true);
  }

  function desenharGuias(r, gx, gy) {
    const sec = slideDe(r);
    const s = sec.getBoundingClientRect(), k = escala();
    if (gx === null) guiaV.style.display = "none";
    else Object.assign(guiaV.style, { display: "block", left: s.left + gx * k + "px", top: s.top + "px", height: s.height + "px" });
    if (gy === null) guiaH.style.display = "none";
    else Object.assign(guiaH.style, { display: "block", top: s.top + gy * k + "px", left: s.left + "px", width: s.width + "px" });
  }

  function aoPassar(e) {
    if (!E.ativo || e.buttons || E.desenho) return;
    const r = e.target.closest && !e.target.closest(".ed-ui") ? escolher(e.target, e.altKey) : null;
    if (!r || E.selecao.includes(r) || !r.el) { sobre.style.display = "none"; return; }
    const b = r.el.getBoundingClientRect();
    Object.assign(sobre.style, { display: "block", left: b.left + "px", top: b.top + "px", width: b.width + "px", height: b.height + "px" });
  }

  function aoDuploClique(e) {
    if (!E.ativo || E.desenho || e.target.closest(".ed-ui")) return;
    const sec = slideAtual();
    if (!sec || !sec.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    const lista = candidatos(e.target);
    const img = lista.find((r) => r.tipo === "img");
    if (img && lista[0] === img) { selecionar(img); abrirRecorte(img); return; }
    const r = lista.find((r) => r.tipo !== "img");
    if (r) { selecionar(r); abrirTexto(r); }
  }

  // =========================================================================
  // Teclado
  // =========================================================================
  let ultimoEmpurrao = { chave: "", t: 0 };
  function aoTeclar(e) {
    if (emCampo(e.target) || emCampo(document.activeElement)) return;
    const k = e.key;
    const semMod = !e.ctrlKey && !e.metaKey && !e.altKey;
    const parar = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (!E.ativo) {
      if ((k === "e" || k === "E") && semMod && !e.shiftKey) { parar(); ligar(); }
      return;
    }
    if (E.modal) return;
    // no meio de um arrasto ou com uma forma escolhida para desenhar
    // (Shift e Alt seguem para o acompanhar(), que refaz a conta na hora)
    if (E.arrasto) {
      if (k === "Shift" || k === "Alt") return;
      parar();
      if (k === "Escape") E.arrasto.cancelar();
      return;
    }
    if (E.desenho && (k === "Escape" || k === "Enter")) {
      const tipo = E.desenho;
      parar();
      pararDesenho();
      if (k === "Enter") inserirForma(tipo);
      return;
    }
    if (E.desenho && !/^(Shift|Control|Alt|AltGraph|Meta|CapsLock|F\d+)$/.test(k)) pararDesenho(); // outro atalho: larga a forma
    // menu do + Forma com o foco: Enter e as setas ficam com os botões dele
    if (menuFormas && menuFormas.contains(document.activeElement) && k !== "Escape") return;
    if ((k === "e" || k === "E") && semMod) { parar(); desligar(); return; }
    if (k === "?") { parar(); acoes.ajuda(); return; }
    if ((k === "n" || k === "N") && semMod) { parar(); acoes.slide(); return; }
    if ((k === "o" || k === "O") && semMod) { parar(); acoes.organizar(); return; }
    if ((k === "i" || k === "I") && semMod) { parar(); acoes.inspetor(); return; }
    if ((e.ctrlKey || e.metaKey) && e.altKey && (e.code === "KeyC" || e.code === "KeyV")) {
      // Ctrl+Alt+C / Ctrl+Alt+V: copiar e colar estilo (pelo código da tecla:
      // com AltGr, o e.key muda conforme o teclado)
      parar();
      if (e.code === "KeyC") copiarEstiloSel(); else colarEstiloSel();
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      const kk = k.toLowerCase();
      if (/^[cxv]$/.test(kk) && !e.shiftKey) {
        // texto marcado na ajuda ou no inspetor: a cópia é do navegador
        if (kk !== "v" && (!E.selecao.length || String(window.getSelection()))) return;
        parar();
        if (kk === "c") copiarSel(); else if (kk === "x") recortarSel(); else colarSel();
        return;
      }
      if (kk === "z" && !e.shiftKey) desfazer();
      else if (kk === "y" || (kk === "z" && e.shiftKey)) refazer();
      else if (kk === "s") acoes.salvar();
      else if (kk === "k" && e.shiftKey) acoes.renderizar();
      else if (kk === "d") acoes.duplicar();
      else if (k === "]" || k === "}" || e.code === "BracketRight") mudarCamada(unico(), e.shiftKey ? "frente" : "+1");
      else if (k === "[" || k === "{" || e.code === "BracketLeft") mudarCamada(unico(), e.shiftKey ? "tras" : "-1");
      else return;
      parar();
      return;
    }
    if (k === "Escape") {
      parar();
      if (E.popup) { fecharPopup(false); return; }
      if (menuFormas) { fecharMenuFormas(); return; }
      if (!ajuda.hidden) { ajuda.hidden = true; return; }
      if (multipla()) { selecionar(null); return; }
      if (E.sel) {
        const pais = candidatos(E.sel.el.parentElement);
        selecionar(pais[0] || null);
      }
      return;
    }
    const r = E.sel;
    if (!r) return; // sem seleção: as setas continuam trocando de slide
    const setas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const moveis = E.selecao.filter(ehPosicionado);
    if (setas[k] && moveis.length) {
      parar();
      const passo = e.shiftKey ? 10 : 1;
      const agora = Date.now();
      // toques seguidos (menos de 1 s) nos mesmos elementos: um passo só de desfazer
      const chave = moveis.map((x) => x.id).join(" ");
      const junto = ultimoEmpurrao.chave === chave && agora - ultimoEmpurrao.t < 1000;
      const antes = junto ? null : antesDe(moveis);
      ultimoEmpurrao = { chave, t: agora };
      const gs = moveis.map(geometria);
      moveis.forEach((x, i) => { definirPosicao(x, gs[i].left + setas[k][0] * passo, gs[i].top + setas[k][1] * passo); pintar(x); });
      if (antes) confirmar(antes);
      desenharSelecao();
      atualizarBarra();
      return;
    }
    if (k === "Delete" || k === "Backspace") { parar(); acoes.apagar(); return; }
    if (k === "Enter" && !multipla()) { parar(); if (r.tipo === "img") abrirRecorte(r); else abrirTexto(r); }
  }

  // [src/acoes.js] Ações da barra (camadas, soltar, apagar, duplicar...).
  // =========================================================================
  // Ações
  // =========================================================================
  function novoRegistro(base) {
    E.proximoNovo += 1;
    const r = Object.assign({ id: "n" + E.proximoNovo, ordem: E.proximoNovo, novo: true, k: 0 }, base);
    E.regs.set(r.id, r);
    return r;
  }

  // ---- camadas (z-index no style=) -------------------------------------
  // Sem z-index, o que segue o fluxo do slide (título, texto, imagens comuns)
  // fica embaixo do que é .absolute. z-index negativo vai para trás até do
  // título; positivo, para a frente dos outros. Quem segue o fluxo ganha
  // também "position: relative" (sem isso o z-index não vale).
  function camadaDe(r) {
    if (!r || !r.estado || !r.estado.attrs) return null;
    const z = parseInt(Fonte.estiloProp(Fonte.valor(r.estado.attrs, "style"), "z-index"), 10);
    return Number.isFinite(z) ? z : null;
  }
  function mudarCamada(r, modo) {
    if (!r || !(r.tipo === "div" || r.tipo === "img") || !r.el) return;
    const sec = slideDe(r);
    const outros = [...E.regs.values()].filter((o) => o !== r && (o.tipo === "div" || o.tipo === "img") &&
      !o.estado.apagado && o.el && o.el.isConnected && slideDe(o) === sec && !o.el.contains(r.el) && !r.el.contains(o.el));
    const zs = outros.map(camadaDe).filter((z) => z !== null);
    const atual = camadaDe(r);
    let z;
    if (modo === "frente") z = Math.max(0, ...zs) + 1;
    else if (modo === "tras") z = Math.min(0, ...zs) - 1;
    else z = (atual || 0) + (modo === "+1" ? 1 : -1);
    if (modo === "frente" && atual !== null && atual >= z - 1 && !zs.includes(atual)) z = atual; // já está na frente
    if (modo === "tras" && atual !== null && atual <= z + 1 && !zs.includes(atual)) z = atual;   // já está atrás
    if (z === atual) { mensagem(modo === "frente" ? t("layer.already-front") : t("layer.already-back"), "info"); return; }
    definirCamada(r, z);
  }
  // põe a camada `z` (0 ou null: sem z-index); um passo de desfazer
  function definirCamada(r, z) {
    if (!r || !(r.tipo === "div" || r.tipo === "img")) return;
    z = z === null || z === undefined ? 0 : z;
    if (z === (camadaDe(r) || 0)) return;
    const antes = antesDe([r]);
    let estilo = Fonte.valor(r.estado.attrs, "style");
    estilo = Fonte.estiloCom(estilo, "z-index", z === 0 ? null : z);
    const solto = ehPosicionado(r);
    const pos = Fonte.estiloProp(estilo, "position");
    if (!solto && z !== 0 && !pos) estilo = Fonte.estiloCom(estilo, "position", "relative");
    if (!solto && z === 0 && pos === "relative") estilo = Fonte.estiloCom(estilo, "position", null);
    r.estado.attrs = Fonte.definir(r.estado.attrs, "style", estilo);
    pintar(r);
    confirmar(antes);
    desenharSelecao();
    atualizarBarra();
    mensagem(z === 0 ? t("layer.normal") : t(z < 0 ? "layer.z.behind" : "layer.z", { z }), "info");
  }

  // ---- alinhar, distribuir e igualar tamanho (só os .absolute) -------------
  // As contas são do Fonte (alinhar, distribuir, igualarTamanho); aqui só se
  // mede cada elemento e se escreve o resultado. Um passo de desfazer.
  const soltosDaSelecao = () => E.selecao.filter((r) => ehPosicionado(r) && r.el && r.el.isConnected && !r.estado.apagado);
  function aplicarCaixas(lista, conta, feito) {
    if (!lista.length) return false;
    const gs = lista.map(geometria);
    const novas = conta(gs);
    const antes = antesDe(lista);
    lista.forEach((r, i) => definirCaixa(r, gs[i], novas[i]));
    lista.forEach(pintar);
    confirmar(antes);
    desenharSelecao();
    atualizarBarra();
    if (feito) mensagem(feito, "info");
    return true;
  }
  // modos de Fonte.alinhar → chave do i18n (align.done.<modo>)
  function alinharSelecao(modo) {
    const lista = soltosDaSelecao();
    if (!lista.length) { mensagem(t("align.need-abs"), "aviso"); return false; }
    const { W, H } = tamanhoDoSlide(slideDe(lista[0]));
    return aplicarCaixas(lista, (gs) => Fonte.alinhar(gs, modo, { width: W, height: H }),
      t((lista.length === 1 ? "align.done-slide." : "align.done.") + modo));
  }
  function distribuirSelecao(eixo) {
    const lista = soltosDaSelecao();
    if (lista.length < 3) { mensagem(t("align.dist-need"), "aviso"); return false; }
    return aplicarCaixas(lista, (gs) => Fonte.distribuir(gs, eixo), eixo === "v" ? t("align.dist.v") : t("align.dist.h"));
  }
  function igualarSelecao(qual) {
    const lista = soltosDaSelecao();
    if (lista.length < 2) { mensagem(t("align.size-need"), "aviso"); return false; }
    return aplicarCaixas(lista, (gs) => Fonte.igualarTamanho(gs, qual), t("align.size.done"));
  }

  // slide sem ligação ao .qmd (ou slide novo ainda não gravado)
  function avisarSlideSemLigacao(sec) {
    mensagem(sec && sec.classList.contains("ed-slide-novo") ? t("act.slide-new-unsaved") : t("act.slide-unlinked"), "erro");
  }

  const acoes = {
    ajuda() { ajuda.hidden = !ajuda.hidden; },
    frente() { mudarCamada(unico(), "frente"); },
    tras() { mudarCamada(unico(), "tras"); },
    inspetor() { mostrarInspetor(!E.inspetor); },
    alinhar() { mostrarInspetor(true); },
    sair() { desligar(); },
    tema() { trocarTema(); },
    forma() { abrirMenuFormas($('button[data-acao="forma"]', barra)); },
    copiarEstilo() { copiarEstiloSel(); },
    colarEstilo() { colarEstiloSel(); },
    desfazer, refazer,

    editar() { if (unico()) abrirTexto(unico()); },
    recortar() { const r = unico(); if (r && r.tipo === "img") abrirRecorte(r); },

    // todos os selecionados (menos o título), num passo só de desfazer
    apagar() {
      const lista = E.selecao.filter((r) => r.tipo !== "titulo" && !r.estado.apagado);
      if (!lista.length) return;
      const antes = antesDe(lista);
      for (const r of lista) { r.estado.apagado = true; pintar(r); }
      confirmar(antes);
      selecionar(null);
      mensagem(tn("act.deleted", lista.length), "info");
    },

    soltar() {
      const r = unico();
      if (!r || ehPosicionado(r) || !(r.tipo === "div" || r.tipo === "img")) return;
      const g = geometria(r);
      const antes = antesDe([r]);
      let tk = Fonte.porClasse(r.estado.attrs, "absolute");
      tk = Fonte.tirarClasse(tk, "r-stretch");
      tk = Fonte.definir(tk, "left", redondo(g.left) + "px");
      tk = Fonte.definir(tk, "top", redondo(g.top) + "px");
      tk = Fonte.definir(tk, "width", redondo(g.width - g.extraW) + "px");
      if (r.tipo === "img") tk = Fonte.definir(tk, "height", null);
      r.estado.attrs = tk;
      pintar(r);
      confirmar(antes);
      desenharSelecao();
      atualizarBarra();
    },

    // todos os blocos e imagens selecionados, num passo só de desfazer
    duplicar() {
      const lista = E.selecao.filter((o) => (o.tipo === "div" || o.tipo === "img") && o.el && !o.estado.apagado);
      if (!lista.length) return;
      const novos = lista.map(duplicarUm);
      confirmar(passoDeNovos(novos));
      definirSelecao(novos);
      mensagem(tn("act.duplicated", novos.length), "info");
    },

    texto() {
      const sec = slideAtual();
      const rs = regDoSlide(sec);
      if (!rs) { avisarSlideSemLigacao(sec); return; }
      const W = Reveal.getConfig().width, H = Reveal.getConfig().height;
      const el = document.createElement("div");
      sec.appendChild(el);
      const r = novoRegistro({
        tipo: "div", el, sec,
        estado: { attrs: [".absolute", `left=${redondo(W / 2 - 200)}px`, `top=${redondo(H / 2 - 40)}px`, "width=400px"], corpo: t("act.new-text"), apagado: false },
        orig: { attrs: [], corpo: null, apagado: true },
        ancora: { slide: rs },
      });
      el.dataset.ed = r.id;
      pintar(r);
      confirmar([[r, Object.assign(clonar(r.estado), { apagado: true })]]);
      selecionar(r);
      abrirTexto(r, true);
    },

    tabela() {
      const sec = slideAtual();
      const rs = regDoSlide(sec);
      if (!rs) { avisarSlideSemLigacao(sec); return; }
      const el = document.createElement("table");
      sec.appendChild(el);
      const corpo = Fonte.montarTabela({ cab: [1, 2, 3].map((n) => t("table.col", { n })), alinh: ["l", "r", "r"], linhas: [["", "", ""], ["", "", ""]] }).join("\n");
      const r = novoRegistro({
        tipo: "tabela", el, sec,
        estado: { attrs: [], corpo, apagado: false },
        orig: { attrs: [], corpo: null, apagado: true },
        ancora: { slide: rs },
      });
      el.dataset.ed = r.id;
      pintar(r);
      confirmar([[r, Object.assign(clonar(r.estado), { apagado: true })]]);
      selecionar(r);
      abrirTabela(r, true);
    },

    async imagem() {
      const escolhido = await escolherImagem();
      if (escolhido) await inserirImagem(escolhido.arquivo, escolhido.alca);
    },

    salvar() { salvar(); },
    renderizar() { renderizar(); },
    slide() { abrirGaleria(); },
    organizar() { abrirOrganizar(); },
    async trocar() {
      const r = unico();
      if (!r || r.tipo !== "img") return;
      const escolhido = await escolherImagem();
      if (escolhido) await trocarImagem(r, escolhido.arquivo, escolhido.alca);
    },
  };

  // [src/copiar.js] Copiar, recortar, colar (Ctrl+C / Ctrl+X / Ctrl+V) e duplicar elementos.
  // =========================================================================
  // Copiar e colar elementos, no mesmo slide ou em outro
  // =========================================================================
  // Uma cópia é um retrato: o que se fizer com o original depois (mover,
  // apagar, salvar) não muda o que vai ser colado. E.copiados = { lista, vezes }
  const COPIAVEIS = ["div", "img", "texto", "lista", "citacao", "tabela", "tabela-r"];
  const podeCopiar = (r) => !!r && COPIAVEIS.includes(r.tipo) && !!r.el && !r.estado.apagado;

  function copiaDe(o) {
    const el = o.el.cloneNode(true);
    const estado = clonar(o.estado);
    const imagens = new Map([...(o.imagensConhecidas || []), ...imagensConhecidas(o.el)]);
    [el, ...el.querySelectorAll("*")].forEach((x) => { x.removeAttribute("data-ed"); x.classList.remove("ed-apagado"); });
    if (o.tipo !== "img") estado.corpo = Fonte.semRecuo(corpoAtual(o) || "");
    const g = ehPosicionado(o) ? geometria(o) : null;
    return {
      // a tabela do R colada é igual à que se acrescenta por "Do R…"
      tipo: o.tipo === "tabela-r" ? "tabela" : o.tipo, el, estado, imagens, origem: o, sec: slideDe(o), g,
      // dentro de outro bloco posicionado, left/top não são os do slide
      dentro: !!g && o.el.offsetParent !== slideDe(o),
      html: o.html, srcFonte: o.srcFonte, alt: o.alt, urlOriginal: o.urlOriginal, srcPagina: o.srcPagina,
      recorteDaPagina: o.recorteDaPagina !== undefined ? o.recorteDaPagina : o.novo ? undefined : Fonte.valor(o.orig.attrs, "recorte"),
    };
  }
  // Põe na página um registro novo a partir da cópia (sem passo de desfazer).
  // `por(el)` põe o elemento no lugar; `desloca`: px para baixo e para a
  // direita. Se o original continua lá, a cópia vai sem o #id e sem o nome
  // dos chunks do R: repetidos, o Quarto não renderiza.
  function porCopia(c, sec, ancora, por, desloca) {
    const el = c.el.cloneNode(true);
    const estado = clonar(c.estado);
    estado.apagado = false;
    const o = c.origem;
    if (c.colada || (E.regs.get(o.id) === o && !o.estado.apagado)) {
      if (typeof estado.corpo === "string") estado.corpo = Fonte.semNomesDeChunk(estado.corpo);
      estado.attrs = estado.attrs.filter((x) => !x.startsWith("#"));
      [el, ...el.querySelectorAll("[id]")].forEach((x) => x.removeAttribute("id"));
    }
    por(el);
    const r = novoRegistro({
      tipo: c.tipo, el, sec, estado, ancora,
      orig: { attrs: [], corpo: null, apagado: true },
      srcFonte: c.srcFonte, alt: c.alt, urlOriginal: c.urlOriginal, srcPagina: c.srcPagina, recorteDaPagina: c.recorteDaPagina,
      html: c.html, imagensConhecidas: c.imagens,
      clonado: estado.corpo, // a prévia é a própria cópia, até se editar o texto
    });
    el.dataset.ed = r.id;
    if (c.g && (desloca || c.dentro)) definirPosicao(r, c.g.left + desloca, c.g.top + desloca);
    pintar(r);
    return r;
  }
  const passoDeNovos = (novos) => novos.map((r) => [r, Object.assign(clonar(r.estado), { apagado: true })]);

  // cópia de um bloco ou imagem, logo depois dele
  function duplicarUm(o) {
    return porCopia(copiaDe(o), slideDe(o), o.novo ? o.ancora : { reg: o }, (el) => o.el.after(el), 24);
  }

  function copiarSel(silencio) {
    const lista = E.selecao.filter(podeCopiar);
    if (!lista.length) { mensagem(t("clip.need"), "aviso"); return false; }
    // na ordem do slide, para quem está na frente continuar na frente
    lista.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    E.copiados = { lista: lista.map(copiaDe), vezes: new Map() };
    // também como texto, para colar no .qmd aberto em outro programa
    try {
      const md = E.copiados.lista.map((c) => linhasNovas(c).join("\n")).join("\n\n") + "\n";
      if (navigator.clipboard) navigator.clipboard.writeText(md).catch(() => { /* sem permissão: só no editor */ });
    } catch { /* idem */ }
    if (!silencio) mensagem(tn("clip.copied", lista.length), "ok");
    return true;
  }
  function recortarSel() {
    if (!copiarSel(true)) return false;
    const n = E.copiados.lista.length;
    const antes = antesDe(E.copiados.lista.map((c) => c.origem));
    for (const [r] of antes) { r.estado.apagado = true; pintar(r); }
    confirmar(antes);
    selecionar(null);
    mensagem(tn("clip.cut", n), "ok");
    return true;
  }
  function colarSel() {
    if (!E.copiados) { mensagem(t("clip.none"), "aviso"); return false; }
    const sec = slideAtual(), rs = regDoSlide(sec);
    if (!rs) { avisarSlideSemLigacao(sec); return false; }
    const { lista, vezes } = E.copiados;
    // no slide de onde veio (ou colando de novo), um pouco para o lado, para
    // não ficar escondida em cima da outra; em outro slide, no mesmo lugar
    const vivo = (c) => E.regs.get(c.origem.id) === c.origem && !c.origem.estado.apagado;
    const n = vezes.has(sec) ? vezes.get(sec) : lista.some((c) => c.sec === sec && vivo(c)) ? 1 : 0;
    vezes.set(sec, n + 1);
    const novos = lista.map((c) => porCopia(c, sec, { slide: rs }, (el) => sec.appendChild(el), 24 * n));
    lista.forEach((c) => { c.colada = true; });
    confirmar(passoDeNovos(novos));
    definirSelecao(novos);
    mensagem(tn("clip.pasted", novos.length), "ok");
    return true;
  }

  // [src/formas.js] + Forma (retângulo, círculo, linha, seta), aparência (cor, espessura, preenchimento, opacidade, rotação) e copiar/colar estilo.
  // =========================================================================
  // + Forma
  // =========================================================================
  // Uma forma é um bloco ::: vazio com .absolute .se-shape .se-<tipo>
  // (Fonte.atributosForma; as antigas .ed-forma .ed-<tipo> continuam
  // valendo); quem desenha é o slide-editor.css, igual na edição, na
  // modo slideshow e no ?print-pdf.
  let menuFormas = null;
  function fecharMenuFormas() {
    if (!menuFormas) return;
    menuFormas.remove();
    menuFormas = null;
    document.removeEventListener("pointerdown", foraDoMenuFormas, true);
  }
  function foraDoMenuFormas(e) {
    if (menuFormas && !menuFormas.contains(e.target) && !e.target.closest('button[data-acao="forma"]')) fecharMenuFormas();
  }
  function abrirMenuFormas(botao) {
    if (menuFormas) { fecharMenuFormas(); return; }
    menuFormas = criar("div", "ed-ui ed-menu", document.body,
      Fonte.FORMAS.map((f) => `<button data-forma="${f}"><span class="ed-menu-icone ed-icone-${f}"></span>${Fonte.escaparHtml(Fonte.nomeForma(f).replace(/^./, (c) => c.toUpperCase()))}</button>`).join(""));
    const b = (botao || barra).getBoundingClientRect();
    Object.assign(menuFormas.style, { left: Math.round(b.left) + "px", top: Math.round(b.bottom + 4) + "px" });
    menuFormas.addEventListener("click", (e) => {
      const x = e.target.closest("button[data-forma]");
      if (!x) return;
      fecharMenuFormas();
      comecarDesenho(x.dataset.forma);
    });
    menuFormas.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); fecharMenuFormas(); } });
    document.addEventListener("pointerdown", foraDoMenuFormas, true);
    const primeiro = menuFormas.querySelector("button");
    if (primeiro) primeiro.focus();
  }

  // Põe uma forma pronta (tamanho padrão), centrada em (cx, cy) ou no slide:
  // é o que faz um clique sem arrastar (ou Enter) ao desenhar.
  function inserirForma(tipo, centro) {
    const sec = slideAtual();
    const rs = regDoSlide(sec);
    if (!rs) { avisarSlideSemLigacao(sec); return null; }
    const { W, H } = tamanhoDoSlide(sec);
    const r = criarForma(tipo, centro ? { cx: centro.x, cy: centro.y } : { cx: W / 2, cy: H / 2 }, sec, rs);
    terminarForma(r, tipo);
    return r;
  }
  // o registro de uma forma nova, já na página (sem passo de desfazer)
  function criarForma(tipo, caixa, sec, rs) {
    const el = document.createElement("div");
    sec.appendChild(el);
    const r = novoRegistro({
      tipo: "div", el, sec,
      estado: { attrs: Fonte.atributosForma(tipo, caixa), corpo: "", apagado: false },
      orig: { attrs: [], corpo: null, apagado: true },
      ancora: { slide: rs },
    });
    el.dataset.ed = r.id;
    pintar(r);
    return r;
  }
  function terminarForma(r, tipo) {
    confirmar([[r, Object.assign(clonar(r.estado), { apagado: true })]]);
    selecionar(r);
    mensagem(t("shape.added", { forma: Fonte.nomeForma(tipo) }), "info");
  }

  // =========================================================================
  // Aparência: mudanças no style= de um bloco ou imagem
  // =========================================================================
  // `f` recebe o style atual (texto ou null) e devolve o novo
  const ehBlocoOuImagem = (r) => !!r && (r.tipo === "div" || r.tipo === "img");
  function mudarEstilo(r, f, msg) {
    if (!ehBlocoOuImagem(r)) return;
    mudarAttrs(r, (tk) => Fonte.definir(tk, "style", f(Fonte.valor(tk, "style"))), msg);
  }
  // Mudança "ao vivo" (cor ou opacidade arrastando o controle): pinta a cada
  // passo e só vira um passo de desfazer no fim (final = true)
  let vivoAntes = null;
  function estiloAoVivo(r, f, final, msg) {
    if (!ehBlocoOuImagem(r)) return;
    if (!vivoAntes || vivoAntes[0][0] !== r) vivoAntes = antesDe([r]);
    r.estado.attrs = Fonte.definir(r.estado.attrs, "style", f(Fonte.valor(r.estado.attrs, "style")));
    pintar(r);
    desenharSelecao();
    if (!final) return;
    const antes = vivoAntes;
    vivoAntes = null;
    confirmar(antes);
    atualizarBarra();
    if (msg) mensagem(msg, "info");
  }

  // cor de qualquer jeito do CSS -> "#rrggbb" (para o <input type=color>)
  let ctxCor = null;
  function corHex(cor, padrao = "#000000") {
    if (!cor) return padrao;
    try {
      ctxCor = ctxCor || document.createElement("canvas").getContext("2d");
      ctxCor.fillStyle = "#010203";
      ctxCor.fillStyle = String(cor).trim();
      const v = ctxCor.fillStyle;
      if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
      const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(v);
      if (m) return "#" + [m[1], m[2], m[3]].map((x) => (+x).toString(16).padStart(2, "0")).join("");
    } catch { /* sem canvas */ }
    return padrao;
  }
  const transparente = (v) => !v || /^(transparent|none)$/i.test(String(v).trim()) || /^rgba\([^)]*,\s*0\s*\)$/i.test(String(v).trim());

  // =========================================================================
  // Copiar e colar estilo (Ctrl+Alt+C / Ctrl+Alt+V)
  // =========================================================================
  function copiarEstiloSel() {
    const r = E.sel;
    if (!ehBlocoOuImagem(r)) { mensagem(t("style.copy-need"), "aviso"); return false; }
    E.estiloCopiado = Fonte.copiarEstilo(r.estado.attrs);
    const c = E.estiloCopiado;
    const partes = c.estilo.length + c.classes.length + (c.rotacao ? 1 : 0);
    mensagem(partes ? t("style.copied") : t("style.copied-empty"), "ok");
    atualizarInspetor();
    return true;
  }
  function colarEstiloSel() {
    if (!E.estiloCopiado) { mensagem(t("style.none"), "aviso"); return false; }
    const lista = E.selecao.filter((r) => ehBlocoOuImagem(r) && !r.estado.apagado);
    if (!lista.length) { mensagem(t("style.paste-need"), "aviso"); return false; }
    const antes = antesDe(lista);
    let n = 0;
    for (const r of lista) {
      const novo = Fonte.aplicarEstilo(r.estado.attrs, E.estiloCopiado);
      if (Fonte.escrever(novo) === Fonte.escrever(r.estado.attrs)) continue;
      r.estado.attrs = novo;
      pintar(r);
      n++;
    }
    confirmar(antes);
    desenharSelecao();
    atualizarBarra();
    mensagem(n ? tn("style.applied", n) : t("style.same"), n ? "ok" : "info");
    return n > 0;
  }

  // [src/desenhar.js] Com o mouse: desenhar formas, girar e puxar as pontas de linhas e setas.
  // =========================================================================
  // Acompanhar um arrasto
  // =========================================================================
  // aoMover(ev) a cada movimento e aoSoltar(cancelado) no fim. Apertar ou
  // soltar Shift/Alt no meio vale na hora; Esc cancela (E.arrasto.cancelar).
  function acompanhar(e, aoMover, aoSoltar) {
    let ultimo = e;
    const mover = (ev) => { ultimo = ev; aoMover(ev); };
    const tecla = (ev) => {
      if (ev.key !== "Shift" && ev.key !== "Alt") return;
      ev.preventDefault(); // Alt sozinho abriria o menu do navegador
      aoMover({ clientX: ultimo.clientX, clientY: ultimo.clientY, shiftKey: ev.shiftKey, altKey: ev.altKey });
    };
    const fim = (cancelado) => {
      window.removeEventListener("pointermove", mover, true);
      window.removeEventListener("pointerup", soltar, true);
      window.removeEventListener("pointercancel", cancelar, true);
      window.removeEventListener("keydown", tecla, true);
      window.removeEventListener("keyup", tecla, true);
      E.arrasto = null;
      aoSoltar(cancelado);
    };
    const soltar = () => fim(false), cancelar = () => fim(true);
    window.addEventListener("pointermove", mover, true);
    window.addEventListener("pointerup", soltar, true);
    window.addEventListener("pointercancel", cancelar, true);
    window.addEventListener("keydown", tecla, true);
    window.addEventListener("keyup", tecla, true);
    E.arrasto = { cancelar };
  }

  // =========================================================================
  // Desenhar: + Forma, escolher, e arrastar no slide
  // =========================================================================
  function comecarDesenho(tipo) {
    const sec = slideAtual();
    if (!regDoSlide(sec)) { avisarSlideSemLigacao(sec); return; }
    fecharPopup(true);
    selecionar(null);
    sobre.style.display = "none";
    E.desenho = tipo;
    document.documentElement.classList.add("ed-desenhando");
    if (document.activeElement && document.activeElement.closest(".ed-ui")) document.activeElement.blur();
    mensagem(t(tipo === "linha" || tipo === "seta" ? "shape.draw-line" : "shape.draw", { forma: Fonte.nomeForma(tipo) }), "info", true);
  }
  function pararDesenho() {
    if (!E.desenho) return;
    E.desenho = null;
    document.documentElement.classList.remove("ed-desenhando");
    atualizarBarra();
    if (!E.sel) mensagem("");
  }
  function desenharForma(e) {
    const tipo = E.desenho, sec = slideAtual(), rs = regDoSlide(sec);
    const linha = tipo === "linha" || tipo === "seta";
    const ima = linhasDeIma(null, [], sec);
    const x0 = e.clientX, y0 = e.clientY;
    const p0 = pontoNoSlide(e, sec), a = e.altKey ? p0 : imantarPonto(ima, p0);
    let r = null;
    acompanhar(e, (ev) => {
      if (!r && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
      let b = pontoNoSlide(ev, sec), gx = null, gy = null;
      if (ev.shiftKey) { if (linha) b = Fonte.travarAngulo(a, b); } else if (!ev.altKey) { b = imantarPonto(ima, b); gx = b.gx; gy = b.gy; }
      const caixa = linha ? Fonte.caixaDaLinha(a, b) : Fonte.caixaDoArrasto(a, b, ev.shiftKey);
      if (!linha) { caixa.width = Math.max(1, caixa.width); caixa.height = Math.max(1, caixa.height); }
      if (!r) r = criarForma(tipo, caixa, sec, rs);
      porCaixa(r, caixa, linha ? caixa.graus : 0);
      desenharGuias(r, gx, gy);
      mensagem(descrever(r, false), "info", true);
    }, (cancelado) => {
      if (r) desenharGuias(r, null, null);
      pararDesenho();
      if (cancelado) {
        if (r) { E.regs.delete(r.id); r.el.remove(); }
        return;
      }
      if (r) {
        // um risco de poucos px em um dos lados: fica pequeno, mas dá para pegar
        const g = geometria(r);
        if (!linha) porCaixa(r, { left: g.left, top: g.top, width: Math.max(12, g.width), height: Math.max(12, g.height) }, 0);
        terminarForma(r, tipo);
      } else inserirForma(tipo, p0);
    });
  }
  // posição, tamanho e rotação de uma forma de uma vez (px do slide)
  function porCaixa(r, caixa, graus) {
    let tk = r.estado.attrs;
    for (const k of ["left", "top", "width", "height"]) tk = Fonte.definir(tk, k, comUnidade(tk, k, caixa[k]));
    for (const k of ["right", "bottom"]) tk = Fonte.definir(tk, k, null);
    r.estado.attrs = Fonte.definir(tk, "style", Fonte.comRotacao(Fonte.valor(tk, "style"), graus));
    pintar(r);
  }

  // =========================================================================
  // Girar pela alça redonda e puxar as pontas de uma linha
  // =========================================================================
  // Um fragmento que não é forma perde o transform enquanto se edita (ver o
  // CSS): girá-lo com o mouse não mostraria nada.
  const podeGirar = (r) => !!r && ehPosicionado(r) && !ehLinha(r) &&
    (!Fonte.temClasse(r.estado.attrs, "fragment") || !!Fonte.formaDe(r.estado.attrs));
  function voltarAntes(antes) {
    for (const [r, st] of antes) { r.estado = st; pintar(r); }
    desenharSelecao();
    atualizarBarra();
  }
  function girar(e) {
    const r = unico();
    if (!podeGirar(r)) return;
    const sec = slideDe(r), g = geometria(r), cs = getComputedStyle(r.el);
    const c = { x: g.left + (parseFloat(cs.marginLeft) || 0) + g.width / 2, y: g.top + (parseFloat(cs.marginTop) || 0) + g.height / 2 };
    const p0 = pontoNoSlide(e, sec), graus0 = Fonte.rotacaoDe(Fonte.valor(r.estado.attrs, "style"));
    const antes = antesDe([r]);
    document.documentElement.classList.add("ed-girando");
    acompanhar(e, (ev) => {
      const graus = Fonte.girarAte(graus0, c, p0, pontoNoSlide(ev, sec), ev.shiftKey ? "passo" : ev.altKey ? "livre" : null);
      r.estado.attrs = Fonte.definir(r.estado.attrs, "style", Fonte.comRotacao(Fonte.valor(r.estado.attrs, "style"), graus));
      pintar(r);
      desenharSelecao();
      mensagem(t("rotate.live", { graus: decimal(graus) }), "info", true);
    }, (cancelado) => {
      document.documentElement.classList.remove("ed-girando");
      if (cancelado) { voltarAntes(antes); return; }
      confirmar(antes);
      atualizarBarra();
    });
  }
  // qual: "a" (começo) ou "b" (fim, onde fica a ponta da seta)
  function puxarPonta(e, qual) {
    const r = unico();
    if (!r || !ehPosicionado(r) || !ehLinha(r)) return;
    const sec = slideDe(r), g = geometria(r);
    const pontas = Fonte.pontasDaLinha(g, Fonte.rotacaoDe(Fonte.valor(r.estado.attrs, "style")));
    const fixa = qual === "a" ? pontas.b : pontas.a, p0 = pontoNoSlide(e, sec);
    const ima = linhasDeIma(r), antes = antesDe([r]);
    acompanhar(e, (ev) => {
      const q = pontoNoSlide(ev, sec);
      let p = { x: pontas[qual].x + q.x - p0.x, y: pontas[qual].y + q.y - p0.y }, gx = null, gy = null;
      if (ev.shiftKey) p = Fonte.travarAngulo(fixa, p);
      else if (!ev.altKey) { p = imantarPonto(ima, p); gx = p.gx; gy = p.gy; }
      if (Math.hypot(p.x - fixa.x, p.y - fixa.y) < 8) return;
      const caixa = qual === "a" ? Fonte.caixaDaLinha(p, fixa, g.height) : Fonte.caixaDaLinha(fixa, p, g.height);
      porCaixa(r, caixa, caixa.graus);
      desenharGuias(r, gx, gy);
      desenharSelecao();
      mensagem(descrever(r, false), "info", true);
    }, (cancelado) => {
      desenharGuias(r, null, null);
      if (cancelado) { voltarAntes(antes); return; }
      confirmar(antes);
      atualizarBarra();
    });
  }

  // [src/grupo.js] Redimensionar vários elementos juntos.
  // =========================================================================
  // Seleção múltipla: uma caixa em volta dos .absolute, com alças
  // =========================================================================
  // As contas são do Fonte (caixaDoGrupo, ladosDoGrupo, escalarGrupo). Um
  // item é a caixa do elemento (px do slide, já com a margem) e o que a
  // conta precisa saber dele.
  function itensDoGrupo(lista) {
    return lista.map((r) => {
      const g = geometria(r), cs = getComputedStyle(r.el);
      const mx = parseFloat(cs.marginLeft) || 0, my = parseFloat(cs.marginTop) || 0;
      return {
        r, g, mx, my, left: g.left + mx, top: g.top + my, width: g.width, height: g.height,
        graus: Fonte.rotacaoDe(Fonte.valor(r.estado.attrs, "style")), linha: ehLinha(r), imagem: r.tipo === "img",
        temAltura: Fonte.valor(r.estado.attrs, "height") !== null,
      };
    });
  }
  // a caixa com as alças; devolve false se não há o que redimensionar junto
  function desenharCaixaDoGrupo(lista) {
    const soltos = lista.filter(ehPosicionado);
    if (soltos.length < 2) return false;
    const itens = itensDoGrupo(soltos), b = Fonte.caixaDoGrupo(itens), lados = Fonte.ladosDoGrupo(itens);
    const s = slideDe(soltos[0]).getBoundingClientRect(), k = escala();
    Object.assign(caixa.style, { display: "block", left: s.left + b.left * k + "px", top: s.top + b.top * k + "px", width: b.width * k + "px", height: b.height * k + "px", transform: "" });
    for (const h of caixa.querySelectorAll(".ed-alca")) {
      const a = h.dataset.alca;
      const ver = a === "e" || a === "w" ? lados.h : a === "n" || a === "s" ? lados.v : /^[ns][ew]$/.test(a);
      h.style.display = ver ? "block" : "none";
    }
    return true;
  }
  function redimensionarGrupo(e, qual) {
    const lista = E.selecao.filter((r) => ehPosicionado(r) && r.el && r.el.isConnected && !r.estado.apagado);
    if (lista.length < 2) return;
    const sec = slideDe(lista[0]), itens = itensDoGrupo(lista), b0 = Fonte.caixaDoGrupo(itens);
    const p0 = pontoNoSlide(e, sec), ima = linhasDeIma(lista[0], lista), antes = antesDe(lista);
    acompanhar(e, (ev) => {
      const p = pontoNoSlide(ev, sec);
      let dx = p.x - p0.x, dy = p.y - p0.y, gx = null, gy = null;
      // ímã só nos lados: num canto a proporção manda (Alt desliga)
      if (qual.length === 1 && !ev.altKey) {
        if (/[ew]/.test(qual)) { const l = b0.left + (qual === "e" ? b0.width : 0), ix = imantar(ima.xs, l + dx, 0); dx = ix.pos - l; gx = ix.guia; }
        else { const l = b0.top + (qual === "s" ? b0.height : 0), iy = imantar(ima.ys, l + dy, 0); dy = iy.pos - l; gy = iy.guia; }
      }
      const novas = Fonte.escalarGrupo(itens, qual, dx, dy);
      itens.forEach((it, i) => {
        const r = it.r, n = novas[i];
        r.estado = clonar(antes[i][1]); // sempre a partir do começo do arrasto
        // sem height= no .qmd, a altura é a do conteúdo (ou a da proporção)
        definirCaixa(r, it.g, { left: n.left - it.mx, top: n.top - it.my, width: n.width, height: it.temAltura ? n.height : it.g.height });
        if (it.linha && Math.abs(n.graus - it.graus) > 0.02) {
          r.estado.attrs = Fonte.definir(r.estado.attrs, "style", Fonte.comRotacao(Fonte.valor(r.estado.attrs, "style"), n.graus));
        }
        pintar(r);
      });
      desenharGuias(lista[0], gx, gy);
      desenharSelecao();
      const b = Fonte.caixaDoGrupo(novas);
      mensagem(t("sel.resizing", { n: lista.length, w: redondo(b.width), h: redondo(b.height) }), "info", true);
    }, (cancelado) => {
      desenharGuias(lista[0], null, null);
      if (cancelado) { voltarAntes(antes); return; }
      confirmar(antes);
      atualizarBarra();
    });
  }

  // [src/popup.js] Janelas de edição: fechar e o texto atual de um bloco.
  // =========================================================================
  // Editor de texto (popup)
  // =========================================================================
  function fecharPopup(aplicar) {
    if (!E.popup) return;
    const p = E.popup;
    E.popup = null;
    if (aplicar === false) p.cancelar();
    else p.aplicar();
    p.el.remove();
  }

  // Elementos editáveis por dentro de um bloco ::: (parágrafos, imagens,
  // blocos internos). Cada um pode ter mudanças próprias ainda não gravadas.
  function internosDe(r) {
    if (r.tipo !== "div" || r.novo) return [];
    return [...E.regs.values()].filter((q) => q !== r && !q.novo && !q.perdido &&
      q.tipo !== "titulo" && q.tipo !== "slide" && q.tipo !== "ordem" && q.ini > r.ini && q.fim < r.fim);
  }
  // O texto do bloco como ele está agora: o do .qmd com as mudanças dos
  // elementos de dentro. (Sem isso, editar o bloco depois de mudar, por
  // exemplo, a referência dentro dele trazia o texto antigo e a mudança se
  // perdia ao gravar.)
  function corpoAtual(r) {
    if (r.estado.corpo !== null) return r.estado.corpo;
    const internos = internosDe(r).filter(mudou);
    if (!internos.length) return corpoDaFonte(r);
    const ids = new Set(internos.map((q) => q.id));
    const muds = montarMudancas().filter((m) => ids.has(m.id));
    const res = Fonte.aplicar(fonte, muds, [{ id: r.id, ...trecho(r) }]);
    const p = res.posicoes.get(r.id);
    if (!p || res.falhas.length) return corpoDaFonte(r);
    return Fonte.linhasDe(res.texto).slice(p.ini + 1, p.fim).join("\n");
  }

  // [src/tabelas.js] Tabelas: prévia na página (markdown e chunk do R).
  // =========================================================================
  // Tabelas
  // =========================================================================
  // Duas origens: a tabela escrita em markdown no .qmd (| a | b |), que se
  // edita célula a célula, e a que sai de um chunk do R (kable
  // ou as funções de funcoes-tabela-r no YAML): ali os números vêm dos
  // dados, e daqui se mudam os títulos das colunas (col.names = c(...)), o
  // alinhamento (align = "lrr"), as casas decimais (digits = ...) e, com o
  // catálogo, as colunas, a ordem e o número de linhas, no código do chunk.
  const ALINH_CSS = { l: "left", r: "right", c: "center" };
  // o que muda as células (não os títulos nem o alinhamento) no código
  function assinaturaDados(cod) {
    const e = lerEncadeamento(cod || "");
    return JSON.stringify([e ? e.passos.map(({ tipo, n, colunas, ordem }) => [tipo, n, colunas, ordem]) : lerHead(cod), lerCasas(cod || "").casas]);
  }
  // a tabela do catálogo como este código a mostraria (ou null)
  function tabelaDoCodigo(cod) {
    const it = itemDoCodigo(cod), e = it && lerEncadeamento(cod);
    return e ? Fonte.aplicarEncadeamento(it, e.passos, lerCasas(cod).casas, E.catalogoR) : null;
  }
  function pintarTabela(r, corpo) {
    const el = r.el;
    if (r.tipo === "tabela" && !ehChunk(corpo)) {
      const tab = Fonte.lerTabela(Fonte.linhasDe(corpo));
      if (!tab) return;
      const d = document.createElement("div");
      d.innerHTML = Fonte.tabelaHtml(tab, r.imagensConhecidas);
      el.replaceChildren(...d.firstChild.childNodes);
      return;
    }
    // tabela do R: os números ficam; mudam títulos e alinhamento. A que foi
    // acrescentada aqui (ou mudou de colunas, ordem, linhas ou casas) ainda
    // não existe na página: vem do catálogo.
    const n = lerHead(corpo);
    const it = r.tipo === "tabela" || assinaturaDados(corpo) !== assinaturaDados(corpoDaFonte(r)) ? tabelaDoCodigo(corpo) : null;
    if (it) el.replaceChildren(...tabelaDoCatalogo(it, null, 200));
    else if (r.tipo === "tabela-r" && r.filhosOriginais) {
      el.replaceChildren(...r.filhosOriginais.map((x) => x.cloneNode(true)));
      if (n) el.querySelectorAll("tbody tr").forEach((tr, i) => { if (i >= n) tr.remove(); });
    } else {
      el.innerHTML = '<tbody><tr class="ed-tab-mais"><td>' + Fonte.escaparHtml(t("table.r-pending")) + '</td></tr></tbody>';
      return;
    }
    const info = lerChunkTabela(corpo);
    if (info.nomes) el.querySelectorAll("thead th").forEach((th, j) => { if (j < info.nomes.length) th.innerHTML = Fonte.celulaHtml(info.nomes[j]); });
    if (info.alinh) {
      el.querySelectorAll("tr").forEach((tr) => [...tr.children].forEach((c, j) => {
        const a = ALINH_CSS[info.alinh[j]];
        if (a) c.style.textAlign = a;
      }));
    }
  }
  // texto de uma célula da página, com <br> escrito
  function textoDaCelula(c) {
    const x = c.cloneNode(true);
    x.querySelectorAll("br").forEach((b) => b.replaceWith("<br>"));
    return x.textContent.replace(/\s+/g, " ").trim();
  }
  const alinhDaCelula = (c) => {
    const a = c ? (c.style.textAlign || getComputedStyle(c).textAlign) : "";
    return a === "right" || a === "end" ? "r" : a === "center" ? "c" : "l";
  };

  // [src/tabelas-r.js] Tabelas do R: o catálogo (JSON) e a janela "Do R...".
  // ---- tabelas do R: o catálogo (JSON gravado por um script R do projeto) ----
  // O caminho vem do YAML (slide-editor: r-tables-catalog:; sem padrão);
  // sem catálogo, o botão "From R…" não aparece. Formato:
  //   { "rds": "origem dos dados (só para mostrar)",
  //     "funcao": "tab",              função que busca a tabela (padrão: tab)
  //     "funcao_tabela": "kable",     função que a formata (padrão: a 1.ª de funcoes-tabela-r)
  //     "tabelas": [{ "secao", "titulo", "trecho", "n_linhas", "colunas",
  //                   "alinh", "linhas",
  //                   "tipos", "valores" }],   opcionais: para a prévia das casas e da ordem
  //     "decimal": ",", "milhar": ".", "na": "—",   como os números são escritos
  //     "locale": "pt" }              arrange(.locale =) das colunas de texto
  // (tipos e valores: ver Fonte.aplicarEncadeamento)
  // O chunk gerado é  funcao("secao"[, "trecho"]) |> funcao_tabela(align = ...).
  // Uma tabela do R acrescentada aqui fica no registro como o chunk inteiro
  // (```{r} ... ```), seguido, se for o caso, da nota [...]{.fonte}. Enquanto
  // o .qmd não é renderizado de novo, a prévia vem do catálogo.
  const CATALOGO_R = CONFIG.catalogoTabelas;
  async function lerCatalogoR(avisar) {
    if (E.catalogoR) return E.catalogoR;
    E.catalogoTentado = true;
    if (!CATALOGO_R) {
      if (avisar) mensagem(t("rcat.none"), "erro");
      return null;
    }
    let txt = null;
    try {
      const resp = await fetch(new URL(CATALOGO_R, location.href), { cache: "no-store" });
      if (resp.ok) txt = await resp.text();
    } catch { /* aberto como arquivo: lê pela pasta do projeto */ }
    if (txt === null && TEM_PASTAS) {
      try { txt = await (await arquivoDoProjeto(CATALOGO_R)).text(); } catch { /* não há */ }
    }
    let cat = null;
    try { cat = txt ? JSON.parse(txt) : null; } catch { cat = null; }
    if (!cat || !Array.isArray(cat.tabelas)) {
      if (avisar) mensagem(t("rcat.missing", { arquivo: CATALOGO_R }), "erro");
      return null;
    }
    E.catalogoR = cat;
    return cat;
  }
  const chamadaTab = (it) => `${funcaoDadosR()}(${literalR(it.secao)}${it.trecho ? ", " + literalR(it.trecho) : ""})`;
  // a tabela do catálogo que o tab("2a") (ou tab("9", "Pares")) do código chama
  function itemDoCodigo(cod) {
    const cat = E.catalogoR, x = argsDeTab(cod);
    if (!cat || !x || !x.literais.length) return null;
    const [secao, trecho] = x.literais;
    const achadas = cat.tabelas.filter((it) => it.secao === secao && (trecho === undefined || it.titulo.includes(trecho)));
    return achadas.length === 1 ? achadas[0] : null;
  }
  // kable põe à esquerda o que não é número no R ("41%", por exemplo)
  const pareceNumero = (c) => /^[-+−]?[\d.,]+\s*%?$|^[—–-]?$/.test(String(c).trim());
  // tipo de uma coluna do catálogo; sem `tipos`, pelo alinhamento
  const tipoDaColuna = (it, j) => (it.tipos ? it.tipos[j] : it.alinh[j] === "r" ? "numero" : "texto");
  function alinhSugerido(it) {
    return [...it.alinh].map((a, j) => (a === "l" && it.linhas.length &&
      it.linhas.every((l) => pareceNumero(l[j])) && it.linhas.some((l) => /\d/.test(l[j])) ? "r" : a)).join("");
  }
  // thead e tbody montados do catálogo: as n primeiras linhas (todas, sem n),
  // até `max` delas; o resto vira uma linha "… mais X linhas"
  function tabelaDoCatalogo(it, n, max = 30) {
    const total = n ? Math.min(n, it.n_linhas) : it.n_linhas;
    const mostradas = it.linhas.slice(0, Math.min(total, max));
    const al = (j) => ` style="text-align: ${ALINH_CSS[it.alinh[j]] || "left"};"`;
    const tab = document.createElement("table");
    tab.innerHTML = "<thead><tr>" + it.colunas.map((c, j) => `<th${al(j)}>${Fonte.celulaHtml(c)}</th>`).join("") + "</tr></thead><tbody>" +
      mostradas.map((l) => "<tr>" + l.map((c, j) => `<td${al(j)}>${Fonte.celulaHtml(c)}</td>`).join("") + "</tr>").join("") +
      (total > mostradas.length ? `<tr class="ed-tab-mais"><td colspan="${it.colunas.length}">${Fonte.escaparHtml(t("rcat.more", { n: total - mostradas.length }))}</td></tr>` : "") +
      "</tbody>";
    return [...tab.childNodes];
  }
  function chunkDaTabelaR(it, n, nota) {
    let cod = "```{r}\n" + chamadaTab(it) + " |>\n" + (n ? `  head(${n}) |>\n` : "") +
      `  ${funcaoTabelaR()}(align = "${alinhSugerido(it)}", escape = FALSE)\n` + "```";
    if (nota) cod += "\n\n[" + it.titulo.replace(/([[\]])/g, "\\$1") + "]{.fonte}";
    return cod;
  }
  // a nota (.fonte) que vem com uma tabela do R acrescentada aqui
  function pintarNota(r) {
    const st = r.estado;
    let html = r.notaSalva || null;
    if (st.corpo !== null) {
      const resto = ehChunk(st.corpo) ? depoisDoChunk(st.corpo).trim() : "";
      html = resto ? Fonte.blocosHtml(Fonte.linhasDe(resto), r.imagensConhecidas) : null;
    }
    if (!html) { if (r.notaEl) { r.notaEl.remove(); r.notaEl = null; } return; }
    if (!r.notaEl) { r.notaEl = document.createElement("div"); r.notaEl.className = "ed-nota-previa"; }
    if (r.el.nextSibling !== r.notaEl) r.el.after(r.notaEl);
    r.notaEl.innerHTML = html;
    r.notaEl.classList.toggle("ed-apagado", !!st.apagado);
  }

  // Escolher uma das tabelas do catálogo. → { it, n, nota } ou null
  function escolherTabelaR(notaPadrao) {
    return new Promise((resolver) => { lerCatalogoR(true).then((cat) => {
      if (!cat) { resolver(null); return; }
      const esc = Fonte.escaparHtml;
      const modal = criar("div", "ed-ui ed-modal", document.body, `
        <div class="ed-modal-caixa ed-tabr">
          <div class="ed-modal-topo">
            <b>${esc(t("rcat.title"))}</b>
            <span class="ed-modal-arquivo">${esc(t("rcat.info", { n: cat.tabelas.length, de: cat.rds || cat.origem ? t("rcat.info.from", { origem: cat.rds || cat.origem }) : "", dados: funcaoDadosR(), tabela: funcaoTabelaR() }))}</span>
          </div>
          <div class="ed-tabr-corpo">
            <div class="ed-tabr-esquerda">
              <input class="ed-tabr-busca" placeholder="${esc(t("rcat.search"))}" spellcheck="false">
              <div class="ed-tabr-lista"></div>
            </div>
            <div class="ed-tabr-direita">
              <div class="ed-tabr-titulo"></div>
              <code class="ed-tabr-chamada"></code>
              <div class="ed-tabr-previa"><table></table></div>
            </div>
          </div>
          <div class="ed-modal-pe">
            <label><input type="checkbox" class="ed-tabr-limitar"> ${esc(t("rcat.limit.before"))} <input type="number" class="ed-tabr-n" min="1" value="10" style="width: 5em"> ${esc(t("rcat.limit.after"))}</label>
            <label><input type="checkbox" class="ed-tabr-nota"> ${esc(t("rcat.note"))}</label>
            <span class="ed-flex"></span>
            <span class="ed-dica">${esc(t("rcat.keys"))}</span>
            <button class="ed-cancelar">${esc(t("ui.cancel"))}</button>
            <button class="ed-ok">${esc(t("rcat.use"))}</button>
          </div>
        </div>`);
      E.modal = modal;
      const busca = $(".ed-tabr-busca", modal), lista = $(".ed-tabr-lista", modal);
      const limitar = $(".ed-tabr-limitar", modal), campoN = $(".ed-tabr-n", modal), nota = $(".ed-tabr-nota", modal);
      nota.checked = !!notaPadrao;
      const sem = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      let vistos = cat.tabelas, k = 0;
      const nAtual = () => (limitar.checked ? Math.max(1, parseInt(campoN.value, 10) || 1) : null);
      function mostrar() {
        const it = vistos[k];
        modal.querySelectorAll(".ed-tabr-item").forEach((b, j) => b.classList.toggle("ed-escolhido", j === k));
        const b = modal.querySelector(`.ed-tabr-item[data-k="${k}"]`);
        if (b) b.scrollIntoView({ block: "nearest" });
        $(".ed-ok", modal).disabled = !it;
        if (!it) { $(".ed-tabr-titulo", modal).textContent = t("rcat.no-match"); $(".ed-tabr-previa table", modal).replaceChildren(); return; }
        $(".ed-tabr-titulo", modal).textContent = `${it.secao} · ${it.titulo} (${it.n_linhas} × ${it.colunas.length})`;
        $(".ed-tabr-chamada", modal).textContent = chamadaTab(it) + (nAtual() && nAtual() < it.n_linhas ? ` |> head(${nAtual()})` : "");
        $(".ed-tabr-previa table", modal).replaceChildren(...tabelaDoCatalogo(Object.assign({}, it, { alinh: alinhSugerido(it) }), nAtual(), 12));
      }
      function escolher(i, mudouTabela = true) {
        k = Math.max(0, Math.min(vistos.length - 1, i));
        if (mudouTabela && vistos[k]) limitar.checked = vistos[k].n_linhas > 15;
        mostrar();
      }
      function filtrar() {
        const q = sem(busca.value).split(/\s+/).filter(Boolean);
        vistos = cat.tabelas.filter((it) => { const tx = sem(it.secao + " " + it.titulo); return q.every((p) => tx.includes(p)); });
        lista.innerHTML = vistos.map((it, j) => `<button class="ed-tabr-item" data-k="${j}" tabindex="-1">
          <span class="ed-tabr-secao">${esc(it.secao)}</span><span class="ed-tabr-nome">${esc(it.titulo)}</span><span class="ed-tabr-dim">${it.n_linhas} × ${it.colunas.length}</span></button>`).join("");
        escolher(0);
      }
      const fechar = (res) => { modal.remove(); E.modal = null; document.removeEventListener("keydown", teclas, true); resolver(res); };
      const usar = () => { const it = vistos[k]; if (!it) return; const n = nAtual(); fechar({ it, n: n && n < it.n_linhas ? n : null, nota: nota.checked }); };
      const teclas = (e) => {
        if (e.key === "Escape") { e.preventDefault(); fechar(null); }
        else if (e.key === "Enter") { e.preventDefault(); usar(); }
        else if (e.key === "ArrowDown") { e.preventDefault(); escolher(k + 1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); escolher(k - 1); }
        else { e.stopImmediatePropagation(); return; } // digitar na busca e no número
        e.stopImmediatePropagation();
      };
      document.addEventListener("keydown", teclas, true);
      busca.addEventListener("input", filtrar);
      lista.addEventListener("click", (e) => { const b = e.target.closest(".ed-tabr-item"); if (b) escolher(+b.dataset.k); });
      lista.addEventListener("dblclick", (e) => { const b = e.target.closest(".ed-tabr-item"); if (b) { escolher(+b.dataset.k); usar(); } });
      limitar.addEventListener("change", mostrar);
      campoN.addEventListener("input", () => { limitar.checked = true; mostrar(); });
      $(".ed-cancelar", modal).onclick = () => fechar(null);
      $(".ed-ok", modal).onclick = usar;
      filtrar();
      busca.focus();
    }); });
  }

  // [src/tabela-janela.js] Janela de edição de tabelas.
  // devolve false quando não sabe editar esta tabela (aí abre o markdown)
  // `herdado`: veio da troca por uma tabela do R ({ antes } da janela anterior)
  function abrirTabela(r, novo, herdado) {
    // Dá para escolher colunas e ordem? Só se o catálogo tem a tabela, se o
    // encadeamento do chunk é todo conhecido e se os argumentos por coluna
    // (col.names, align, digits) são textos e números, não variáveis.
    function organizacao(cod, ths, info) {
      const e = lerEncadeamento(cod), it = e && itemDoCodigo(cod);
      if (!it || info.nomesFixos || (info.trechoNomes && !info.nomesLiterais) || info.alinhFixo || lerCasas(cod).fixo) return null;
      const v = Fonte.aplicarEncadeamento(it, e.passos, null, E.catalogoR);
      if (!v || v.indices.length !== ths.length || (info.nomes && info.nomes.length !== ths.length)) return null;
      // catálogo de outra versão da tabela: os títulos da página não batem
      const limpo = (s) => String(s).replace(/[^\p{L}\p{N}]/gu, "");
      if (!info.nomes && ths.some((th, j) => limpo(textoDaCelula(th)) !== limpo(v.colunas[j]))) return null;
      const arr = e.passos.find((p) => p.tipo === "arrange");
      return { it, cols: v.indices, ordem: arr ? arr.ordem : null, titulos: it.colunas, alinh: [...it.alinh] };
    }
    fecharPopup(true);
    const textoAtual = r.estado.corpo !== null ? r.estado.corpo : corpoDaFonte(r);
    const ehR = r.tipo === "tabela-r" || ehChunk(textoAtual);
    const tiraBarra = (c) => c.replace(/\\\|/g, "|");
    let tb, nomesIniciais = null, alinhInicial = "", info = null;
    const headInicial = ehR ? lerHead(textoAtual) : null;
    let headN = headInicial;
    const comHead = ehR && montarHead(textoAtual, 5) !== null;
    // tabela do R que dá para reorganizar: { it, passos, cols, casas, ordem }
    // (cols: as colunas que aparecem, como índices em it.colunas)
    let org = null, casasInfo = null;
    if (ehR) {
      info = lerChunkTabela(textoAtual);
      if (!info.chamada) return false;
      // a acrescentada aqui só existe no catálogo
      if (r.tipo === "tabela" && !E.catalogoR) {
        lerCatalogoR(true).then((cat) => { if (cat) abrirTabela(r, novo, herdado); });
        return true;
      }
      // o catálogo diz que colunas a tabela tem: lê antes de abrir (uma vez)
      if (CATALOGO_R && comHead && !E.catalogoR && !E.catalogoTentado) {
        lerCatalogoR(false).then(() => { if (E.ativo && !E.popup && !E.modal) abrirTexto(r, novo); });
        return true;
      }
      const tab = document.createElement("table");
      const doCodigo = r.tipo === "tabela" || assinaturaDados(textoAtual) !== assinaturaDados(corpoDaFonte(r)) ? tabelaDoCodigo(textoAtual) : null;
      if (r.tipo === "tabela" && !doCodigo) return false;
      tab.append(...(doCodigo ? tabelaDoCatalogo(doCodigo, null, 60) : (r.filhosOriginais || [...r.el.childNodes]).map((n) => n.cloneNode(true))));
      const ths = [...tab.querySelectorAll("thead th")];
      if (!ths.length) return false;
      const corpoT = [...tab.querySelectorAll("tbody tr:not(.ed-tab-mais)")].slice(0, 60).map((tr) => [...tr.children].map(textoDaCelula));
      const primeira = tab.querySelector("tbody tr:not(.ed-tab-mais)");
      nomesIniciais = info.nomes && info.nomes.length === ths.length ? info.nomes : ths.map(textoDaCelula);
      const alinh = ths.map((th, j) => (info.alinh && info.alinh[j]) || alinhDaCelula(primeira ? primeira.children[j] : th));
      alinhInicial = alinh.join("");
      tb = { antes: [], cab: nomesIniciais.slice(), alinh, linhas: corpoT, depois: [] };
      casasInfo = lerCasas(textoAtual);
      org = organizacao(textoAtual, ths, info);
      // casas decimais por coluna que aparece (null: como vem dos dados)
      const casaDe = (j) => {
        const c = casasInfo.casas ? casasInfo.casas[j % casasInfo.casas.length] : null;
        return c === null || c === Fonte.CASAS_PADRAO_R || (org && !Fonte.temCasas(tipoDaColuna(org.it, org.cols[j]))) ? null : c;
      };
      tb.casas = ths.map((_, j) => casaDe(j));
      if (org) {
        tb.cols = org.cols.slice();
        tb.ordem = org.ordem;
        // sem col.names, o título é o nome da coluna no R, não o que a página fez dele
        if (!info.nomes) { nomesIniciais = org.cols.map((c) => org.titulos[c]); tb.cab = nomesIniciais.slice(); }
      }
    } else {
      tb = Fonte.lerTabela(Fonte.linhasDe(textoAtual));
      if (!tb) return false;
      tb.cab = tb.cab.map(tiraBarra);
      tb.linhas = tb.linhas.map((l) => l.map(tiraBarra));
    }
    const inicial = JSON.stringify(tb);
    const casasIniciais = JSON.stringify(tb.casas), colsIniciais = JSON.stringify(tb.cols), ordemInicial = JSON.stringify(tb.ordem);
    // título e alinhamento de cada coluna do R, para quando ela volta a aparecer
    const guardadas = new Map();
    const lembrar = () => tb.cols.forEach((c, j) => guardadas.set(c, { cab: tb.cab[j], alinh: tb.alinh[j], casas: tb.casas[j] }));
    const antes = herdado ? herdado.antes : antesDe([r]);
    const itR = ehR ? itemDoCodigo(textoAtual) : null;
    const esc = Fonte.escaparHtml;
    // botão de ferramenta: dica e rótulo em tab.tool.<f>(.tip)
    const ferramenta = (f) => `<button data-f="${f}" title="${esc(t("tab.tool." + f + ".tip"))}">${esc(t("tab.tool." + f))}</button>`;
    const el = criar("div", "ed-ui ed-popup ed-popup-tabela", document.body, `
      <div class="ed-popup-titulo">${ehR ? esc(t("tab.title.r")) + (itR ? ` <span class="ed-tab-origem">${esc(chamadaTab(itR))} · ${esc(itR.titulo)}</span>` : "") : esc(t("tab.title"))}</div>
      ${ehR ? `<div class="ed-tab-aviso">${t("tab.r-note")}</div>` : ""}
      <div class="ed-tab-ferramentas">
        ${ehR ? "" : `${ferramenta("linha-antes")}
        ${ferramenta("linha-depois")}
        ${ferramenta("sem-linha")}
        <span class="ed-sep"></span>
        ${ferramenta("coluna-antes")}
        ${ferramenta("coluna-depois")}
        ${ferramenta("sem-coluna")}
        <span class="ed-sep"></span>`}
        <span>${esc(t("tab.column"))}</span>
        ${ferramenta("al-l")}
        ${ferramenta("al-c")}
        ${ferramenta("al-r")}
        ${ehR ? (org ? ferramenta("col-esq") + ferramenta("col-dir") : "") +
          `<label class="ed-tab-casas" title="${esc(t("tab.digits.tip"))}">${esc(t("tab.digits"))} <input type="number" min="0" max="6" placeholder="${esc(t("tab.digits.auto"))}"></label>` : ""}
        ${ehR ? (comHead ? `<span class="ed-sep"></span>
        <label class="ed-tab-head" title="${esc(t("tab.head.tip"))}">${esc(t("tab.head"))} <input type="number" min="1" placeholder="${esc(t("tab.head.all"))}" value="${headN || ""}"></label>` : "") +
        (org ? `<span class="ed-sep"></span>
        <label class="ed-tab-ordem" title="${esc(t("tab.sort.tip"))}">${esc(t("tab.sort"))} <select><option value="">${esc(t("tab.sort.none"))}</option>${
          org.it.colunas.map((c, j) => `<option value="${j}">${esc(c)}</option>`).join("")}</select></label>
        ${ferramenta("sentido")}` : "")
        : CATALOGO_R ? `<span class="ed-sep"></span>
        <button data-f="do-r" title="${esc(t("tab.from-r.tip", { arquivo: CATALOGO_R }))}">${esc(t("tab.from-r"))}</button>` : ""}
      </div>
      ${org ? `<div class="ed-tab-colunas" title="${esc(t("tab.columns.tip"))}"><span>${esc(t("tab.columns"))}</span>${
        org.it.colunas.map((c, j) => `<button class="ed-chip" data-col="${j}">${esc(c)}</button>`).join("")}</div>`
      : ehR && CATALOGO_R ? `<div class="ed-tab-aviso">${t("tab.no-columns")}</div>` : ""}
      <div class="ed-tab-grade"><table></table></div>
      ${ehR ? `<div class="ed-tab-aviso ed-tab-parcial" hidden>${esc(t("tab.partial"))}</div>` : ""}
      <div class="ed-popup-pe">
        <span>${t("tab.keys")}</span>
        <button class="ed-cancelar">${esc(t("ui.cancel"))}</button>
        <button class="ed-ok">${esc(t("ui.apply"))}</button>
      </div>`);
    const grade = $(".ed-tab-grade table", el);
    let foco = { i: -1, j: 0 };
    const n = () => tb.cab.length;
    function desenhar() {
      const linhaHtml = (cels, i) => `<tr${i < 0 ? ' class="ed-tab-cab"' : ""}>` + cels.map((c, j) =>
        `<td><input data-i="${i}" data-j="${j}" spellcheck="${i < 0 ? "true" : "false"}"${ehR && (i >= 0 || info.nomesFixos) ? " readonly tabindex=\"-1\"" : ""}></td>`).join("") + "</tr>";
      grade.innerHTML = linhaHtml(tb.cab, -1) + tb.linhas.map((l, i) => linhaHtml(l, i)).join("");
      grade.querySelectorAll("input").forEach((inp) => {
        const i = +inp.dataset.i, j = +inp.dataset.j;
        inp.value = i < 0 ? tb.cab[j] : tb.linhas[i][j];
        inp.style.textAlign = ALINH_CSS[tb.alinh[j]] || "left";
      });
      marcarFoco();
    }
    function marcarFoco() {
      grade.querySelectorAll("td").forEach((td) => td.classList.toggle("ed-col-foco", +td.firstChild.dataset.j === foco.j));
      el.querySelectorAll("[data-f^='al-']").forEach((b) => b.classList.toggle("ed-ativo", (tb.alinh[foco.j] || "l") === b.dataset.f.slice(3)));
      const so = (f, ok) => { const b = el.querySelector(`[data-f="${f}"]`); if (b) b.disabled = !ok; };
      so("sem-linha", foco.i >= 0);
      so("sem-coluna", n() > 1);
      el.querySelectorAll("[data-f^='al-']").forEach((b) => { b.disabled = ehR && info.alinhFixo; });
      if (!ehR) return;
      if (campoCasas !== document.activeElement) campoCasas.value = tb.casas[foco.j] ?? "";
      campoCasas.disabled = casasInfo.fixo || (!!org && !Fonte.temCasas(tipoDaColuna(org.it, tb.cols[foco.j])));
      if (!org) return;
      so("col-esq", foco.j > 0);
      so("col-dir", foco.j < n() - 1);
      so("sentido", !!tb.ordem);
      const sentido = el.querySelector('[data-f="sentido"]');
      sentido.textContent = t(tb.ordem && tb.ordem.desc ? "tab.sort.desc" : "tab.sort.asc");
      campoOrdem.value = tb.ordem ? String(org.it.colunas.indexOf(tb.ordem.coluna)) : "";
      el.querySelectorAll(".ed-tab-colunas [data-col]").forEach((b) => {
        const ver = tb.cols.includes(+b.dataset.col);
        b.classList.toggle("ed-ativo", ver);
        b.setAttribute("aria-pressed", String(ver));
        b.disabled = ver && n() === 1;
      });
    }
    const focar = (i, j) => {
      const inp = grade.querySelector(`input[data-i="${i}"][data-j="${j}"]`);
      if (inp) { inp.focus(); inp.select(); }
      foco = { i, j };
      marcarFoco();
    };
    function previa() {
      if (ehR) {
        r.estado.corpo = codigoNovo();
      } else r.estado.corpo = Fonte.montarTabela(tb).join("\n");
      pintar(r);
      desenharSelecao();
      if (org) atualizarCelulas();
      else if (ehR) $(".ed-tab-parcial", el).hidden = JSON.stringify(tb.casas) === casasIniciais;
    }
    // o código do chunk com o que mudou aqui; o que não mudou fica igual
    function codigoNovo() {
      const alinh = tb.alinh.map((a) => a || "l").join("");
      const mudouCols = !!org && JSON.stringify(tb.cols) !== colsIniciais;
      let nomes = JSON.stringify(tb.cab) !== JSON.stringify(nomesIniciais) ? tb.cab : null;
      // sem col.names no chunk, só é preciso pô-lo se algum título não é o do R
      if (mudouCols) nomes = info.nomes || tb.cab.some((c, j) => c !== org.titulos[tb.cols[j]]) ? tb.cab : null;
      let cod = montarChunkTabela(textoAtual, nomes, alinh !== alinhInicial && (!mudouCols || info.alinh || alinhMudou()) ? alinh : null);
      if (JSON.stringify(tb.casas) !== casasIniciais || (mudouCols && casasInfo.casas)) {
        // onde não há casas a escolher, 0 não muda nada (texto e inteiros)
        const casas = tb.casas.map((c, j) => c ?? (org && !Fonte.temCasas(tipoDaColuna(org.it, tb.cols[j])) ? 0 : Fonte.CASAS_PADRAO_R));
        cod = Fonte.montarCasas(cod, tb.casas.some((c) => c !== null) ? casas : null, CONFIG.funcoesTabelaR);
      }
      if (org) {
        const quer = { locale: E.catalogoR.locale };
        if (mudouCols) quer.colunas = tb.cols.every((c, j) => c === j) && n() === org.it.colunas.length ? null : tb.cols.map((c) => org.it.colunas[c]);
        if (headN !== headInicial) quer.n = headN;
        if (JSON.stringify(tb.ordem) !== ordemInicial) quer.ordem = tb.ordem && Object.assign({ tipo: tipoDaColuna(org.it, org.it.colunas.indexOf(tb.ordem.coluna)) }, tb.ordem);
        cod = Fonte.montarEncadeamento(cod, quer, funcaoDadosR(), CONFIG.funcoesTabelaR) ?? cod;
      } else if (headN !== headInicial) cod = montarHead(cod, headN) ?? cod;
      return cod;
    }
    // alguma coluna com alinhamento diferente do que o R daria sozinho?
    const alinhMudou = () => tb.alinh.some((a, j) => (a || "l") !== org.alinh[tb.cols[j]]);
    // as células da janela acompanham colunas, ordem, linhas e casas
    function atualizarCelulas() {
      const mudou = assinaturaDados(r.estado.corpo) !== assinaturaDados(textoAtual);
      const it = mudou ? tabelaDoCodigo(r.estado.corpo) : null;
      $(".ed-tab-parcial", el).hidden = !(it && it.parcial);
      tb.linhas = it ? it.linhas.slice(0, 60) : JSON.parse(inicial).linhas;
      const foraDoCab = grade.querySelectorAll("tr:not(.ed-tab-cab)");
      if (foraDoCab.length !== tb.linhas.length || (foraDoCab[0] && foraDoCab[0].children.length !== n())) { desenhar(); return; }
      foraDoCab.forEach((tr, i) => [...tr.children].forEach((td, j) => { td.firstChild.value = tb.linhas[i][j]; }));
    }
    // mostrar ou esconder uma coluna: ela volta ao lado das vizinhas de origem
    function alternarColuna(c) {
      lembrar();
      const j = tb.cols.indexOf(c);
      if (j >= 0) {
        if (n() === 1) return;
        for (const lista of [tb.cols, tb.cab, tb.alinh, tb.casas]) lista.splice(j, 1);
        foco = { i: -1, j: Math.min(foco.j > j ? foco.j - 1 : foco.j, n() - 1) };
      } else {
        const g = guardadas.get(c) || { cab: org.titulos[c], alinh: org.alinh[c], casas: null };
        let k = 0;
        tb.cols.forEach((x, i) => { if (x < c) k = i + 1; });
        tb.cols.splice(k, 0, c); tb.cab.splice(k, 0, g.cab); tb.alinh.splice(k, 0, g.alinh); tb.casas.splice(k, 0, g.casas);
        foco = { i: -1, j: k };
      }
      previa();
      desenhar();
      focar(-1, foco.j);
    }
    function moverColuna(passo) {
      const de = foco.j, para = de + passo;
      if (para < 0 || para >= n()) return;
      for (const lista of [tb.cols, tb.cab, tb.alinh, tb.casas]) lista.splice(para, 0, lista.splice(de, 1)[0]);
      foco = { i: -1, j: para };
      previa();
      desenhar();
      focar(-1, para);
    }
    const campoCasas = $(".ed-tab-casas input", el), campoOrdem = $(".ed-tab-ordem select", el);
    if (campoCasas) {
      campoCasas.addEventListener("input", () => {
        const v = parseInt(campoCasas.value, 10);
        tb.casas[foco.j] = v >= 0 ? Math.min(6, v) : null;
        previa();
      });
    }
    if (campoOrdem) {
      campoOrdem.addEventListener("change", () => {
        const j = campoOrdem.value === "" ? -1 : +campoOrdem.value;
        // números começam do maior para o menor; texto, de A a Z
        tb.ordem = j < 0 ? null : { coluna: org.it.colunas[j], desc: /^(numero|inteiro|porcento)$/.test(tipoDaColuna(org.it, j)) };
        previa();
        marcarFoco();
      });
      $(".ed-tab-colunas", el).addEventListener("mousedown", (e) => { if (e.target.closest("button")) e.preventDefault(); });
      $(".ed-tab-colunas", el).addEventListener("click", (e) => { const b = e.target.closest("[data-col]"); if (b && !b.disabled) alternarColuna(+b.dataset.col); });
    }
    const campoHead = $(".ed-tab-head input", el);
    if (campoHead) {
      campoHead.addEventListener("input", () => {
        const v = parseInt(campoHead.value, 10);
        headN = v > 0 ? v : null;
        previa();
      });
    }
    // trocar pela tabela que o R gera: o registro passa a ter o chunk
    async function trocarPorR() {
      const sec = slideDe(r);
      const esc = await escolherTabelaR(!(sec && sec.querySelector(".fonte")));
      if (!esc || !E.popup || E.popup.el !== el) return;
      r.estado.corpo = chunkDaTabelaR(esc.it, esc.n, esc.nota);
      E.popup = null;
      el.remove();
      pintar(r);
      selecionar(r);
      abrirTabela(r, novo, { antes });
    }
    grade.addEventListener("focusin", (e) => {
      const inp = e.target.closest("input");
      if (!inp) return;
      foco = { i: +inp.dataset.i, j: +inp.dataset.j };
      marcarFoco();
    });
    grade.addEventListener("input", (e) => {
      const inp = e.target;
      const i = +inp.dataset.i, j = +inp.dataset.j;
      if (i < 0) tb.cab[j] = inp.value; else tb.linhas[i][j] = inp.value;
      previa();
    });
    // colar um bloco de células (Excel, LibreOffice: tabulação e quebra de linha)
    grade.addEventListener("paste", (e) => {
      const txt = (e.clipboardData && e.clipboardData.getData("text/plain")) || "";
      const bloco = Fonte.celulasColadas(txt);
      if (!bloco) return; // texto comum: entra onde está o cursor
      e.preventDefault();
      if (ehR) {
        if (foco.i >= 0 || info.nomesFixos) return;
        bloco[0].forEach((c, k) => { if (foco.j + k < n()) tb.cab[foco.j + k] = c.trim(); });
      } else {
        const largura = Math.max(...bloco.map((l) => l.length));
        while (n() < foco.j + largura) { tb.cab.push(""); tb.alinh.push(""); tb.linhas.forEach((l) => l.push("")); }
        bloco.forEach((l, k) => {
          const i = foco.i + k;
          if (i >= 0) while (tb.linhas.length <= i) tb.linhas.push(Array(n()).fill(""));
          l.forEach((c, m) => {
            if (i < 0) tb.cab[foco.j + m] = c.trim(); else tb.linhas[i][foco.j + m] = c.trim();
          });
        });
      }
      desenhar();
      previa();
      focar(foco.i, foco.j);
    });
    el.querySelector(".ed-tab-ferramentas").addEventListener("mousedown", (e) => { if (e.target.closest("button")) e.preventDefault(); });
    el.querySelector(".ed-tab-ferramentas").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-f]");
      if (!b || b.disabled) return;
      if (b.dataset.f === "do-r") { trocarPorR(); return; }
      if (b.dataset.f === "col-esq" || b.dataset.f === "col-dir") { moverColuna(b.dataset.f === "col-esq" ? -1 : 1); return; }
      if (b.dataset.f === "sentido") {
        tb.ordem = Object.assign({}, tb.ordem, { desc: !tb.ordem.desc });
        previa();
        marcarFoco();
        return;
      }
      const f = b.dataset.f, { i, j } = foco;
      const vazia = () => Array(n()).fill("");
      if (f === "linha-antes") { tb.linhas.splice(Math.max(0, i), 0, vazia()); foco = { i: Math.max(0, i), j }; }
      else if (f === "linha-depois") { tb.linhas.splice(i + 1, 0, vazia()); foco = { i: i + 1, j }; }
      else if (f === "sem-linha" && i >= 0) { tb.linhas.splice(i, 1); foco = { i: Math.min(i, tb.linhas.length - 1), j }; }
      else if (f === "coluna-antes" || f === "coluna-depois") {
        const k = f === "coluna-antes" ? j : j + 1;
        tb.cab.splice(k, 0, "");
        tb.alinh.splice(k, 0, "l");
        tb.linhas.forEach((l) => l.splice(k, 0, ""));
        foco = { i, j: k };
      } else if (f === "sem-coluna" && n() > 1) {
        tb.cab.splice(j, 1);
        tb.alinh.splice(j, 1);
        tb.linhas.forEach((l) => l.splice(j, 1));
        foco = { i, j: Math.min(j, n() - 1) };
      } else if (f.startsWith("al-")) tb.alinh[j] = f.slice(3);
      desenhar();
      previa();
      focar(foco.i, foco.j);
    });
    el.addEventListener("keydown", (e) => {
      const inp = e.target.closest && e.target.closest(".ed-tab-grade input");
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); fecharPopup(true); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fecharPopup(false); }
      else if (inp && (e.key === "Enter" || e.key === "ArrowDown" || e.key === "ArrowUp")) {
        e.preventDefault();
        const i = +inp.dataset.i, j = +inp.dataset.j;
        let alvo = i + (e.key === "ArrowUp" ? -1 : 1);
        if (ehR) alvo = -1;
        if (alvo >= tb.linhas.length && e.key === "Enter" && !ehR) { tb.linhas.push(Array(n()).fill("")); desenhar(); previa(); }
        focar(Math.max(-1, Math.min(alvo, tb.linhas.length - 1)), j);
      }
      e.stopPropagation();
    });
    $(".ed-ok", el).onclick = () => fecharPopup(true);
    $(".ed-cancelar", el).onclick = () => fecharPopup(false);
    // posição: abaixo da tabela, se couber; senão, acima
    const bx = r.el.getBoundingClientRect();
    el.style.left = Math.max(10, (window.innerWidth - Math.min(920, window.innerWidth - 20)) / 2) + "px";
    desenhar();
    const alt = el.offsetHeight;
    el.style.top = (bx.bottom + 8 + alt < window.innerHeight ? bx.bottom + 8 : Math.max(10, Math.min(bx.top - alt - 8, window.innerHeight - alt - 10))) + "px";
    E.popup = {
      el,
      aplicar() {
        if (!novo && !herdado && JSON.stringify(tb) === inicial && headN === headInicial) r.estado.corpo = antes[0][1].corpo;
        if (!r.novo && r.estado.corpo === corpoDaFonte(r)) r.estado.corpo = null;
        pintar(r);
        confirmar(antes);
        desenharSelecao();
        atualizarBarra();
      },
      cancelar() {
        if (novo) { r.estado.apagado = true; pintar(r); selecionar(null); return; }
        r.estado = clonar(antes[0][1]);
        pintar(r);
        desenharSelecao();
      },
    };
    focar(ehR ? -1 : (novo ? -1 : 0), 0);
    return true;
  }

  // [src/texto.js] Janela de edição de texto (markdown).
  function abrirTexto(r, novo) {
    if (!r || !r.el) return;
    if ((r.tipo === "tabela" || r.tipo === "tabela-r") && abrirTabela(r, novo) !== false) return;
    if (!["div", "texto", "lista", "citacao", "titulo", "slide", "tabela", "tabela-r"].includes(r.tipo)) return;
    fecharPopup(true);
    const internos = internosDe(r);
    const antes = antesDe([r, ...internos]);
    const textoAtual = corpoAtual(r);
    const comAtributos = r.tipo === "div";
    const el = criar("div", "ed-ui ed-popup", document.body, `
      <div class="ed-popup-titulo">${t(r.tipo === "titulo" ? "text.title.titulo" : r.tipo === "slide" ? "text.title.slide" : r.tipo === "tabela-r" ? "text.title.chunk" : r.tipo === "citacao" ? "text.title.citacao" : "text.title.texto")}</div>
      ${comAtributos ? `<label>${t("text.attrs")} <input class="ed-attrs" spellcheck="false"></label>` : ""}
      <textarea spellcheck="true"></textarea>
      <div class="ed-popup-pe">
        <span>${t("text.keys")}</span>
        <button class="ed-cancelar">${t("ui.cancel")}</button>
        <button class="ed-ok">${t("ui.apply")}</button>
      </div>`);
    const ta = $("textarea", el);
    const campoAttrs = $(".ed-attrs", el);
    ta.value = textoAtual;
    if (r.tipo === "titulo") ta.rows = 2;
    if (r.tipo === "slide") ta.rows = 16;
    if (campoAttrs) campoAttrs.value = "{" + Fonte.escrever(r.estado.attrs) + "}";
    // posição: abaixo do elemento, dentro da tela
    const b = r.el.getBoundingClientRect();
    const larg = Math.min(560, window.innerWidth - 20);
    el.style.width = larg + "px";
    el.style.left = Math.max(10, Math.min(b.left, window.innerWidth - larg - 10)) + "px";
    const topo = b.bottom + 8;
    el.style.top = (topo + 260 < window.innerHeight ? topo : Math.max(10, b.top - 270)) + "px";

    const previa = () => {
      r.estado.corpo = ta.value;
      if (campoAttrs) {
        const m = /^\s*\{?([\s\S]*?)\}?\s*$/.exec(campoAttrs.value);
        r.estado.attrs = Fonte.lerAtributos(m ? m[1] : "");
      }
      pintar(r);
      desenharSelecao();
    };
    ta.addEventListener("input", previa);
    if (campoAttrs) campoAttrs.addEventListener("input", previa);
    const teclas = (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); fecharPopup(true); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fecharPopup(false); }
      e.stopPropagation();
    };
    el.addEventListener("keydown", teclas);
    $(".ed-ok", el).onclick = () => fecharPopup(true);
    $(".ed-cancelar", el).onclick = () => fecharPopup(false);
    E.popup = {
      el,
      aplicar() {
        if (r.estado.corpo === textoAtual) {
          // o texto não mudou nesta janela: fica como estava (os elementos de
          // dentro continuam com as mudanças deles)
          r.estado.corpo = antes[0][1].corpo;
        } else if (r.estado.corpo !== null) {
          // o bloco agora tem texto próprio, que já inclui as mudanças dos
          // elementos de dentro: elas passam a valer por ele
          for (const q of internos) if (mudou(q)) q.estado = clonar(q.orig);
        }
        // texto igual ao do .qmd: nada mudou
        if (!r.novo && r.estado.corpo === corpoDaFonte(r)) r.estado.corpo = null;
        pintar(r);
        confirmar(antes);
        desenharSelecao();
        atualizarBarra();
      },
      cancelar() {
        if (novo) { r.estado.apagado = true; pintar(r); selecionar(null); return; }
        r.estado = clonar(antes[0][1]);
        pintar(r);
        desenharSelecao();
      },
    };
    ta.focus();
    if (novo) ta.select();
  }

  // [src/arquivos.js] Pasta do projeto e arquivos (File System Access, Edge e Chrome).
  // =========================================================================
  // Pasta do projeto e arquivos (Edge e Chrome)
  // =========================================================================
  async function permissao(alca, pedir) {
    try {
      if ((await alca.queryPermission({ mode: "readwrite" })) === "granted") return true;
      return pedir && (await alca.requestPermission({ mode: "readwrite" })) === "granted";
    } catch { return false; }
  }

  const NFC = (s) => (s.normalize ? s.normalize("NFC") : s);

  async function procurarArquivo(raiz, nome, nivelMax) {
    const achados = [];
    const alvo = NFC(nome);
    const pular = /^\.|^(node_modules|renv|venv|env|_freeze|_ajustados)$/i;
    async function varrer(pasta, partes, nivel) {
      try {
        for await (const [n, alca] of pasta.entries()) {
          if (alca.kind === "file" && NFC(n) === alvo) achados.push({ alca, partes });
          else if (alca.kind === "directory" && nivel < nivelMax && !pular.test(n) && !/_files$/.test(n)) {
            await varrer(alca, [...partes, n], nivel + 1);
          }
        }
      } catch { /* pasta que o navegador não deixa ler: segue sem ela */ }
    }
    await varrer(raiz, [], 0);
    return achados;
  }

  // Onde está o .qmd dentro de "raiz": { alca, partes } ou null.
  // Primeiro pela alça já conhecida (resolve não depende do nome), depois pelo nome.
  async function localizarQmd(raiz) {
    if (E.qmd) {
      try {
        const partes = await raiz.resolve(E.qmd);
        if (partes) return { alca: E.qmd, partes: partes.slice(0, -1) };
      } catch { /* outra pasta */ }
    }
    mensagem(t("files.searching", { arquivo: D.arquivo, pasta: raiz.name }), "info", true);
    const achados = await procurarArquivo(raiz, D.arquivo, 5);
    mensagem("", "info");
    if (!achados.length) return null;
    if (achados.length > 1) {
      for (const a of achados) {
        const tx = await (await a.alca.getFile()).text();
        if (tx === fonte || tx === fonteInicial) return a;
      }
    }
    return achados[0];
  }

  // Abre o seletor de pastas e só aceita (e lembra) uma pasta que contenha o
  // .qmd. Devolve "ok", "cancelou" ou o nome da pasta errada.
  async function escolherPastaDoProjeto() {
    let raiz;
    try {
      raiz = await window.showDirectoryPicker({ id: "slide-editor", mode: "readwrite" });
    } catch (e) {
      if (e.name !== "AbortError") mensagem(t("files.folder-error", { erro: e.message }), "erro");
      return "cancelou";
    }
    const achado = await localizarQmd(raiz);
    if (!achado) {
      mensagem(t("files.wrong-folder", { pasta: raiz.name, arquivo: D.arquivo }), "erro");
      return raiz.name;
    }
    await bancoGravar("raiz", raiz);
    E.raiz = raiz;
    E.qmd = achado.alca;
    E.qmdPartes = achado.partes;
    return "ok";
  }

  async function pastaDoProjeto(pedir) {
    if (!TEM_PASTAS) return null;
    let raiz = E.raiz || (await bancoLer("raiz"));
    if (raiz && !(await permissao(raiz, pedir))) raiz = null;
    if (!raiz && pedir) {
      const ok = window.confirm(t("files.ask-folder"));
      if (!ok || (await escolherPastaDoProjeto()) !== "ok") return null;
      raiz = E.raiz;
    }
    E.raiz = raiz;
    return raiz;
  }

  async function trocarPastaDoProjeto() {
    if (!TEM_PASTAS) { mensagem(t("files.no-fs"), "aviso"); return; }
    if ((await escolherPastaDoProjeto()) === "ok") {
      mensagem(t("files.project", { pasta: E.raiz.name, caminho: [...E.qmdPartes, D.arquivo].join("/") }), "ok");
    }
  }

  async function alcaDoQmd(pedir = true) {
    if (E.qmd && E.qmdPartes && (await permissao(E.qmd, pedir))) return E.qmd;
    const raiz = await pastaDoProjeto(pedir);
    if (!raiz) return null;
    if (E.qmd && E.qmdPartes) return E.qmd; // acabou de ser escolhida
    const achado = await localizarQmd(raiz);
    if (!achado) {
      // a pasta lembrada não serve (por exemplo, escolhida por engano antes)
      if (pedir && window.confirm(t("files.remembered-wrong", { pasta: raiz.name, arquivo: D.arquivo })) &&
          (await escolherPastaDoProjeto()) === "ok") return E.qmd;
      mensagem(t("files.not-found", { pasta: raiz.name, arquivo: D.arquivo }), "erro");
      return null;
    }
    E.qmd = achado.alca;
    E.qmdPartes = achado.partes;
    return E.qmd;
  }

  // caminho relativo à pasta do .qmd → arquivo dentro da pasta do projeto
  async function arquivoDoProjeto(caminho) {
    if (!(await alcaDoQmd(true))) throw new Error(t("files.no-access"));
    const partes = [...E.qmdPartes];
    for (const p of decodeURI(caminho).split("/")) {
      if (p === "" || p === ".") continue;
      if (p === "..") {
        if (!partes.length) throw new Error(t("files.outside", { caminho, pasta: E.raiz.name }));
        partes.pop();
      } else partes.push(p);
    }
    const nome = partes.pop();
    let pasta = E.raiz;
    for (const p of partes) pasta = await pasta.getDirectoryHandle(p);
    return await (await pasta.getFileHandle(nome)).getFile();
  }

  // pastas (a partir da raiz) → caminho visto da pasta do .qmd
  function relativoAoQmd(partesArquivo) {
    const q = E.qmdPartes || [];
    let i = 0;
    while (i < partesArquivo.length - 1 && i < q.length && partesArquivo[i] === q[i]) i++;
    return "../".repeat(q.length - i) + partesArquivo.slice(i).join("/");
  }

  // [src/imagens.js] Acrescentar e trocar imagens (e HTML).
  // =========================================================================
  // Acrescentar imagem
  // =========================================================================
  async function escolherImagem() {
    if (window.showOpenFilePicker) {
      try {
        const [alca] = await window.showOpenFilePicker({
          id: "slide-editor-image",
          types: [{ description: t("img.picker"), accept: { "image/*": [".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp"], "text/html": [".html", ".htm"] } }],
        });
        return { arquivo: await alca.getFile(), alca };
      } catch (e) {
        if (e.name === "AbortError") return null;
      }
    }
    return await new Promise((ok) => {
      const inp = criar("input", null, document.body);
      inp.type = "file";
      inp.accept = "image/*,.html,.htm";
      inp.style.display = "none";
      inp.onchange = () => { ok(inp.files[0] ? { arquivo: inp.files[0], alca: null } : null); inp.remove(); };
      inp.click();
    });
  }

  // Um arquivo igual (mesmo nome e mesmos bytes) dentro da pasta do projeto.
  // Serve quando o navegador não diz de onde o arquivo veio (arrastado de
  // outro programa). Prefere o original a uma cópia antiga na pasta das
  // cópias (pasta-imagens no YAML; padrão imagens/); se o navegador disse que
  // o arquivo está fora do projeto (aceitarCopias falso), uma cópia lá não
  // serve: é justamente o que se quer evitar.
  // As pastas (a partir da pasta do projeto) onde ficam as cópias
  function partesDasCopias() {
    const partes = [...(E.qmdPartes || [])];
    for (const p of CONFIG.pastaImagens.split("/")) {
      if (p === "" || p === ".") continue;
      if (p === "..") {
        if (!partes.length) throw new Error(t("img.copies-outside", { pasta: CONFIG.pastaImagens }));
        partes.pop();
      } else partes.push(p);
    }
    return partes;
  }
  async function procurarIgual(arquivo, aceitarCopias) {
    mensagem(t("img.searching", { nome: arquivo.name }), "info", true);
    let achados;
    try { achados = await procurarArquivo(E.raiz, arquivo.name, 6); } catch { achados = []; }
    mensagem("", "info");
    if (!achados.length) return null;
    const bytes = new Uint8Array(await arquivo.arrayBuffer());
    let copias = null;
    try { copias = partesDasCopias().join("/"); } catch { /* fora do projeto: nenhuma é cópia */ }
    const iguais = [];
    for (const a of achados) {
      const f = await a.alca.getFile();
      if (f.size !== arquivo.size) continue;
      const x = new Uint8Array(await f.arrayBuffer());
      if (x.every((v, i) => v === bytes[i])) iguais.push([...a.partes, arquivo.name]);
    }
    const ehCopia = (p) => (p.slice(0, -1).join("/") === copias ? 1 : 0);
    if (!aceitarCopias) iguais.splice(0, iguais.length, ...iguais.filter((p) => !ehCopia(p)));
    iguais.sort((p, q) => ehCopia(p) - ehCopia(q) || p.length - q.length);
    return iguais[0] || null;
  }

  async function caminhoParaImagem(arquivo, alca) {
    let errada = null; // nome de uma pasta escolhida que não continha o .qmd
    while (TEM_PASTAS) {
      if (!(await alcaDoQmd(true))) return null;
      // 1) a imagem está dentro do projeto: usa o caminho dela (fica ligada
      //    ao original, ex.: ../figuras/grafico.svg)
      if (alca) {
        try {
          const partes = await E.raiz.resolve(alca);
          if (partes) return relativoAoQmd(partes);
        } catch { /* fora do projeto */ }
      }
      // 2) o navegador não disse de onde veio: procura o mesmo arquivo no projeto
      const igual = await procurarIgual(arquivo, !alca);
      if (igual) return relativoAoQmd(igual);
      // 3) fora do projeto: copiar só com o consentimento de quem edita
      const raso = !(E.qmdPartes || []).length; // a pasta escolhida é a do .qmd
      const pastaQmd = E.qmdPartes && E.qmdPartes.length ? E.qmdPartes[E.qmdPartes.length - 1] : E.raiz.name;
      const escolha = await perguntar(t("img.outside.title"),
        (errada ? t("img.outside.wrong", { pasta: errada, arquivo: D.arquivo }) : "") +
        t("img.outside.text", { nome: arquivo.name, raiz: E.raiz.name, pastaQmd, copias: CONFIG.pastaImagens }), [
          { valor: "pasta", rotulo: t("img.outside.choose"), principal: raso },
          { valor: "copiar", rotulo: t("img.outside.copy", { pasta: CONFIG.pastaImagens }), principal: !raso },
          { valor: null, rotulo: t("ui.cancel") },
        ]);
      if (escolha === "copiar") return await copiarParaImagens(arquivo);
      if (escolha !== "pasta") return null;
      const r = await escolherPastaDoProjeto();
      if (r === "cancelou") return null;
      errada = r === "ok" ? null : r;
    }
    // sem acesso a pastas (Firefox): pergunta
    const c = window.prompt(t("img.prompt-path"), CONFIG.pastaImagens + "/" + arquivo.name);
    return c || null;
  }

  async function copiarParaImagens(arquivo) {
    // a pasta das cópias (pasta-imagens no YAML), criada se faltar
    let pasta = E.raiz;
    for (const p of partesDasCopias()) pasta = await pasta.getDirectoryHandle(p, { create: true });
    const destinoRel = CONFIG.pastaImagens + "/";
    let nome = arquivo.name.replace(/[^\w.\-À-ÿ]+/g, "_");
    const [base, ext] = /^(.*?)(\.[^.]*)?$/.exec(nome).slice(1);
    const bytes = new Uint8Array(await arquivo.arrayBuffer());
    const iguais = (x) => x.length === bytes.length && x.every((v, i) => v === bytes[i]);
    for (let n = 2; ; n++) {
      let existente;
      try { existente = await (await pasta.getFileHandle(nome)).getFile(); } catch { break; }
      if (existente.size === arquivo.size && iguais(new Uint8Array(await existente.arrayBuffer()))) {
        return destinoRel + nome; // já está lá
      }
      nome = `${base}-${n}${ext || ""}`;
    }
    const destino = await pasta.getFileHandle(nome, { create: true });
    const w = await destino.createWritable();
    await w.write(arquivo);
    await w.close();
    mensagem(t("img.copied", { caminho: destinoRel + nome }), "info");
    return destinoRel + nome;
  }

  async function inserirImagem(arquivo, alca, ponto) {
    const sec = slideAtual();
    const rs = regDoSlide(sec);
    if (!rs) { avisarSlideSemLigacao(sec); return; }
    let caminho;
    try { caminho = await caminhoParaImagem(arquivo, alca); } catch (e) { mensagem(t("img.error", { erro: e.message }), "erro"); return; }
    if (!caminho) return;
    let url, img, nat;
    if (ehHtml(arquivo.name)) {
      const aj = await htmlAjustado(arquivo);
      url = aj.url;
      nat = aj.tam;
      img = document.createElement("span");
      img.className = "html-img";
      img.dataset.largura = nat[0];
      img.dataset.altura = nat[1];
      img.innerHTML = '<span class="html-img-caixa"><iframe scrolling="no"></iframe></span>';
    } else {
      url = criarUrl(arquivo);
      img = new Image();
      img.src = url;
      try { await img.decode(); } catch { /* SVG sem tamanho: usa o padrão */ }
      nat = [img.naturalWidth, img.naturalHeight];
    }
    const W = Reveal.getConfig().width, H = Reveal.getConfig().height;
    let w = Math.min(nat[0] || 600, W * 0.5);
    const h = nat[0] ? w * nat[1] / nat[0] : w * 0.75;
    let x = W / 2 - w / 2, y = H / 2 - h / 2;
    if (ponto) { x = ponto.x - w / 2; y = ponto.y - h / 2; }
    img.dataset.ed = "";
    sec.appendChild(img);
    const r = novoRegistro({
      tipo: "img", el: img, sec, html: img.tagName !== "IMG",
      estado: { attrs: [".absolute", `left=${redondo(x)}px`, `top=${redondo(y)}px`, `width=${redondo(w)}px`], corpo: null, apagado: false },
      orig: { attrs: [], corpo: null, apagado: true },
      ancora: { slide: rs },
      srcFonte: Fonte.srcEscrito(caminho), alt: "", urlOriginal: url,
    });
    img.dataset.ed = r.id;
    pintar(r);
    confirmar([[r, Object.assign(clonar(r.estado), { apagado: true })]]);
    selecionar(r);
  }

  // =========================================================================
  // Trocar imagem
  // =========================================================================
  // Pergunta com botões; devolve o `valor` escolhido (ou null com Esc).
  // `extraHtml`: conteúdo já escapado, posto depois do texto (ex.: uma lista)
  function perguntar(titulo, texto, opcoes, extraHtml = "") {
    return new Promise((ok) => {
      const esc = Fonte.escaparHtml;
      const m = criar("div", "ed-ui ed-modal", document.body, `
        <div class="ed-dialogo">
          <b>${esc(titulo)}</b>
          <p>${esc(texto)}</p>${extraHtml}
          <div class="ed-dialogo-botoes">${opcoes.map((o, i) =>
            `<button data-i="${i}" class="${o.principal ? "ed-ok" : ""}">${esc(o.rotulo)}</button>`).join("")}</div>
        </div>`);
      E.modal = m;
      const fim = (v) => { m.remove(); E.modal = null; document.removeEventListener("keydown", teclas, true); ok(v); };
      const teclas = (e) => {
        if (e.key === "Escape") { e.preventDefault(); fim(null); }
        else if (e.key === "Enter") { e.preventDefault(); const p = opcoes.find((o) => o.principal) || opcoes[0]; fim(p.valor); }
        e.stopImmediatePropagation();
      };
      document.addEventListener("keydown", teclas, true);
      m.querySelectorAll("button[data-i]").forEach((b) => { b.onclick = () => fim(opcoes[+b.dataset.i].valor); });
      const principal = m.querySelector("button.ed-ok");
      if (principal) principal.focus();
    });
  }

  async function trocarImagem(r, arquivo, alca) {
    if (!r || r.tipo !== "img" || E.modal) return;
    fecharPopup(true);
    const novoHtml = ehHtml(arquivo.name);
    if (!!r.html !== novoHtml) {
      mensagem(r.html ? t("img.is-html") : t("img.not-html"), "aviso");
      return;
    }
    let caminho;
    try { caminho = await caminhoParaImagem(arquivo, alca); } catch (e) { mensagem(t("img.replace-error", { erro: e.message }), "erro"); return; }
    if (!caminho) return;
    let url, nat;
    if (novoHtml) {
      ({ url, tam: nat } = await htmlAjustado(arquivo));
    } else {
      url = criarUrl(arquivo);
      const teste = new Image();
      teste.src = url;
      try { await teste.decode(); } catch { /* SVG sem tamanho */ }
      nat = [teste.naturalWidth, teste.naturalHeight];
    }

    const antes = antesDe([r]);
    let undefined = r.estado.attrs;
    // o recorte era em % da imagem antiga
    let recortarDepois = false;
    const recorte = Fonte.valor(undefined, "recorte");
    if (recorte !== null) {
      const escolha = await perguntar(t("img.cropped.title"), t("img.cropped.text", { recorte }), [
          { valor: "recortar", rotulo: t("img.cropped.again"), principal: true },
          { valor: "tirar", rotulo: t("img.cropped.remove") },
          { valor: "manter", rotulo: t("img.cropped.keep") },
        ]);
      if (escolha === null) { revogarUrl(url); return; }
      if (escolha !== "manter") undefined = Fonte.definir(undefined, "recorte", null);
      recortarDepois = escolha === "recortar";
    }
    // altura fixa: acompanha a proporção da imagem nova
    let aviso = "", alerta = false;
    const alt = Fonte.valor(undefined, "height"), larg = Fonte.valor(undefined, "width");
    if (alt !== null && nat[0] && nat[1]) {
      const n = numerosDoRecorte(Fonte.valor(undefined, "recorte")) || [0, 0, 100, 100];
      const razao = (nat[0] * n[2]) / (nat[1] * n[3]);
      const w = larg !== null && /^\d+(\.\d+)?(px)?$/.test(larg) ? parseFloat(larg) : null;
      if (w !== null) {
        const h = Math.round(w / razao);
        if (Math.abs(h - parseFloat(alt)) > 1) {
          undefined = Fonte.definir(undefined, "height", /px$/.test(alt) ? h + "px" : String(h));
          aviso = t("img.height-adjusted");
        }
      } else {
        aviso = t("img.fixed-height", { alt });
        alerta = true;
      }
    }
    r.estado.attrs = undefined;
    r.estado.src = Fonte.srcEscrito(caminho);
    r.estado.url = url;
    if (novoHtml) r.estado.tam = nat;
    pintar(r);
    confirmar(antes);
    selecionar(r);
    setTimeout(desenharSelecao, 100);
    mensagem(t("img.replaced", { caminho }) + aviso, alerta ? "aviso" : "info");
    if (recortarDepois) abrirRecorte(r);
  }

  // [src/recorte.js] Recorte de imagens.
  // =========================================================================
  // Recorte de imagens
  // =========================================================================
  async function urlOriginal(r) {
    if (r.estado.url) return r.estado.url;
    if (r.urlOriginal) return r.urlOriginal;
    const recorteNaFonte = r.recorteDaPagina !== undefined ? r.recorteDaPagina !== null : !r.novo && Fonte.valor(r.orig.attrs, "recorte") !== null;
    if (!recorteNaFonte) return r.srcPagina !== undefined && r.srcPagina !== null ? r.srcPagina : (r.el.currentSrc || r.el.src); // o que está na página já é o original
    if (!TEM_PASTAS && !E.raiz) throw new Error(t("crop.need-fs"));
    const arq = await arquivoDoProjeto(Fonte.srcLimpo(r.srcFonte));
    r.urlOriginal = criarUrl(arq);
    return r.urlOriginal;
  }

  const PROPORCOES = [
    ["livre", "crop.ratio.free", null], ["orig", "crop.ratio.orig", "orig"], ["16:9", "16:9", 16 / 9], ["4:3", "4:3", 4 / 3],
    ["3:2", "3:2", 3 / 2], ["1:1", "1:1", 1], ["3:4", "crop.ratio.portrait", 3 / 4],
  ];

  async function abrirRecorte(r) {
    if (!r || r.tipo !== "img" || E.modal) return;
    fecharPopup(true);
    let url;
    // HTML: o recorte é só CSS, então o que está na página já é o arquivo inteiro
    try { url = r.html ? (r.estado.url || r.urlOriginal || r.srcPagina || (iframeDe(r) && iframeDe(r).getAttribute("src"))) : await urlOriginal(r); }
    catch (e) { mensagem(t("crop.error", { erro: e.message }), "erro"); return; }
    const modal = criar("div", "ed-ui ed-modal", document.body, `
      <div class="ed-modal-caixa">
        <div class="ed-modal-topo">
          <b>${r.html ? t("crop.title.html") : t("crop.title")}</b>
          <span class="ed-modal-arquivo"></span>
        </div>
        <div class="ed-palco"><div class="ed-moldura">${r.html ? '<iframe class="ed-foto" tabindex="-1" scrolling="no"></iframe>' : '<img class="ed-foto" draggable="false">'}<div class="ed-corte">
          ${["n", "s", "e", "w", "ne", "nw", "se", "sw"].map((a) => `<div class="ed-calca ed-calca-${a}" data-alca="${a}"></div>`).join("")}
        </div></div></div>
        <div class="ed-modal-pe">
          <label>${t("crop.ratio")} <select class="ed-proporcao">${PROPORCOES.map(([id, nome]) => `<option value="${id}">${t(nome)}</option>`).join("")}</select></label>
          <label>${t("crop.left")} <input data-k="x" size="5"></label><label>${t("crop.top")} <input data-k="y" size="5"></label>
          <label>${t("crop.width")} <input data-k="w" size="5"></label><label>${t("crop.height")} <input data-k="h" size="5"></label> %
          <button class="ed-inteira">${t("crop.whole")}</button>
          <span class="ed-flex"></span>
          <button class="ed-cancelar">${t("ui.cancel")}</button>
          <button class="ed-ok">${t("ui.apply")}</button>
        </div>
        <div class="ed-modal-nota">${t("crop.note")}</div>
      </div>`);
    E.modal = modal;
    $(".ed-modal-arquivo", modal).textContent = Fonte.srcLimpo(r.estado.src || r.srcFonte || "");
    const foto = $(".ed-foto", modal), moldura = $(".ed-moldura", modal), corteEl = $(".ed-corte", modal);
    const campos = {};
    modal.querySelectorAll("input[data-k]").forEach((i) => { campos[i.dataset.k] = i; });
    const selProp = $(".ed-proporcao", modal);
    let nw, nh;
    if (r.html) {
      [nw, nh] = tamanhoHtml(r);
      if (url) foto.setAttribute("src", url);
    } else {
      foto.src = url;
      try { await foto.decode(); } catch { /* segue */ }
      nw = foto.naturalWidth || 1000;
      nh = foto.naturalHeight || 750;
    }
    // corte em unidades da imagem (nw × nh)
    const n = numerosDoRecorte(Fonte.valor(r.estado.attrs, "recorte"));
    let corte = n ? { x: n[0] / 100 * nw, y: n[1] / 100 * nh, w: n[2] / 100 * nw, h: n[3] / 100 * nh } : { x: 0, y: 0, w: nw, h: nh };
    let esc = 1;
    const lim = (v, a, b) => Math.min(Math.max(v, a), b);
    const razao = () => {
      const p = PROPORCOES.find((p) => p[0] === selProp.value);
      return !p || p[2] === null ? null : p[2] === "orig" ? nw / nh : p[2];
    };
    function ajustar() {
      const palco = $(".ed-palco", modal);
      esc = Math.min((palco.clientWidth - 40) / nw, (palco.clientHeight - 40) / nh, 4);
      foto.style.width = nw * esc + "px";
      foto.style.height = nh * esc + "px";
      desenhar();
    }
    const pct = (v, total) => String(+(v / total * 100).toFixed(2));
    function desenhar() {
      Object.assign(corteEl.style, { left: corte.x * esc + "px", top: corte.y * esc + "px", width: corte.w * esc + "px", height: corte.h * esc + "px" });
      for (const [k, total] of [["x", nw], ["y", nh], ["w", nw], ["h", nh]]) {
        if (document.activeElement !== campos[k]) campos[k].value = decimal(pct(corte[k], total));
      }
    }
    function limitar(c) {
      const w = lim(c.w, 1, nw), h = lim(c.h, 1, nh);
      return { x: lim(c.x, 0, nw - w), y: lim(c.y, 0, nh - h), w, h };
    }
    function aplicarProporcao() {
      const R = razao();
      if (!R) return;
      const cx = corte.x + corte.w / 2, cy = corte.y + corte.h / 2;
      let w = corte.w, h = corte.h;
      if (w / h > R) w = h * R; else h = w / R;
      corte = limitar({ x: cx - w / 2, y: cy - h / 2, w, h });
    }
    const ponto = (e) => {
      const b = foto.getBoundingClientRect();
      return { x: lim((e.clientX - b.left) / esc, 0, nw), y: lim((e.clientY - b.top) / esc, 0, nh) };
    };
    let arrasto = null;
    moldura.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const alca = e.target.dataset.alca;
      const cobre = corte.w >= nw - 0.5 && corte.h >= nh - 0.5;
      const modo = alca || (corteEl.contains(e.target) && !cobre ? "mover" : "novo");
      arrasto = { modo, ini: ponto(e), o: { ...corte }, moveu: false, sx: e.clientX, sy: e.clientY };
      moldura.setPointerCapture(e.pointerId);
    });
    moldura.addEventListener("pointermove", (e) => {
      if (!arrasto) return;
      if (!arrasto.moveu && Math.hypot(e.clientX - arrasto.sx, e.clientY - arrasto.sy) < 3) return;
      arrasto.moveu = true;
      const p = ponto(e), { modo, ini, o } = arrasto;
      const R = razao() || (e.shiftKey ? o.w / o.h : null);
      const MIN = Math.max(1, 10 / esc);
      let x, y, w, h;
      if (modo === "mover") {
        corte = { x: lim(o.x + p.x - ini.x, 0, nw - o.w), y: lim(o.y + p.y - ini.y, 0, nh - o.h), w: o.w, h: o.h };
      } else if (modo === "novo" || modo.length === 2) {
        let ax, ay, sx, sy;
        if (modo === "novo") { ax = ini.x; ay = ini.y; sx = p.x >= ax ? 1 : -1; sy = p.y >= ay ? 1 : -1; }
        else { sx = modo.includes("e") ? 1 : -1; sy = modo.includes("s") ? 1 : -1; ax = sx > 0 ? o.x : o.x + o.w; ay = sy > 0 ? o.y : o.y + o.h; }
        w = Math.max(MIN, sx > 0 ? p.x - ax : ax - p.x);
        h = Math.max(MIN, sy > 0 ? p.y - ay : ay - p.y);
        const maxW = sx > 0 ? nw - ax : ax, maxH = sy > 0 ? nh - ay : ay;
        if (R) {
          if (w / h > R) h = w / R; else w = h * R;
          if (w > maxW) { w = maxW; h = w / R; }
          if (h > maxH) { h = maxH; w = h * R; }
        } else { w = Math.min(w, maxW); h = Math.min(h, maxH); }
        corte = { x: sx > 0 ? ax : ax - w, y: sy > 0 ? ay : ay - h, w, h };
      } else if (modo === "e" || modo === "w") {
        const sx = modo === "e" ? 1 : -1, ax = sx > 0 ? o.x : o.x + o.w;
        w = Math.min(Math.max(MIN, sx > 0 ? p.x - ax : ax - p.x), sx > 0 ? nw - ax : ax);
        if (R) { const cy = o.y + o.h / 2, maxH = 2 * Math.min(cy, nh - cy); h = w / R; if (h > maxH) { h = maxH; w = h * R; } y = cy - h / 2; }
        else { h = o.h; y = o.y; }
        corte = { x: sx > 0 ? ax : ax - w, y, w, h };
      } else {
        const sy = modo === "s" ? 1 : -1, ay = sy > 0 ? o.y : o.y + o.h;
        h = Math.min(Math.max(MIN, sy > 0 ? p.y - ay : ay - p.y), sy > 0 ? nh - ay : ay);
        if (R) { const cx = o.x + o.w / 2, maxW = 2 * Math.min(cx, nw - cx); w = h * R; if (w > maxW) { w = maxW; h = w / R; } x = cx - w / 2; }
        else { w = o.w; x = o.x; }
        corte = { x, y: sy > 0 ? ay : ay - h, w, h };
      }
      desenhar();
    });
    const soltar = () => { arrasto = null; desenhar(); };
    moldura.addEventListener("pointerup", soltar);
    moldura.addEventListener("pointercancel", soltar);
    for (const [k, total] of [["x", nw], ["y", nh], ["w", nw], ["h", nh]]) {
      campos[k].addEventListener("change", () => {
        const v = parseFloat(String(campos[k].value).replace(",", "."));
        if (!Number.isFinite(v)) { desenhar(); return; }
        const c = { ...corte, [k]: v / 100 * total };
        const R = razao();
        if (R && k === "w") c.h = c.w / R;
        if (R && k === "h") c.w = c.h * R;
        corte = limitar(c);
        desenhar();
      });
    }
    selProp.onchange = () => { aplicarProporcao(); desenhar(); };
    $(".ed-inteira", modal).onclick = () => { corte = { x: 0, y: 0, w: nw, h: nh }; aplicarProporcao(); desenhar(); };
    const fechar = () => { modal.remove(); E.modal = null; window.removeEventListener("resize", ajustar); document.removeEventListener("keydown", teclas, true); };
    const aplicar = () => {
      const antes = antesDe([r]);
      const inteira = corte.x < 0.5 && corte.y < 0.5 && corte.w > nw - 0.5 && corte.h > nh - 0.5;
      const valorNovo = inteira ? null : [pct(corte.x, nw), pct(corte.y, nh), pct(corte.w, nw), pct(corte.h, nh)].join(" ");
      if (!r.html && url !== r.estado.url && url !== r.srcPagina && url !== (r.el.currentSrc || r.el.src)) r.urlOriginal = url;
      r.estado.attrs = Fonte.definir(r.estado.attrs, "recorte", valorNovo);
      pintar(r);
      confirmar(antes);
      fechar();
      setTimeout(desenharSelecao, 50);
      atualizarBarra();
      if (!SUPORTA_RECORTE_CSS && !r.html) mensagem(t("crop.noted"), "info");
    };
    const teclas = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); fechar(); }
      else if (e.key === "Enter") { e.preventDefault(); e.stopImmediatePropagation(); aplicar(); }
      else e.stopImmediatePropagation();
    };
    document.addEventListener("keydown", teclas, true);
    $(".ed-cancelar", modal).onclick = fechar;
    $(".ed-ok", modal).onclick = aplicar;
    window.addEventListener("resize", ajustar);
    if (!n) selProp.value = "livre";
    requestAnimationFrame(ajustar);
  }

  // [src/galeria.js] Slide novo a partir de um modelo (botão + Slide).
  // =========================================================================
  // Slide novo, a partir de um modelo
  // =========================================================================
  function abrirGaleria() {
    if (E.modal) return;
    fecharPopup(true);
    const atual = slideAtual();
    if (!atual) return;
    const lista = [...(MODELOS ? MODELOS.lista : []), BRANCO];
    let guardado = null;
    try { guardado = localStorage.getItem("slide-editor:modelo") || localStorage.getItem("editor-de-slides:modelo"); } catch { /* sem localStorage */ }
    let k = Math.max(0, lista.findIndex((m) => m.rotulo === guardado));
    const esc = Fonte.escaparHtml;
    const modal = criar("div", "ed-ui ed-modal", document.body, `
      <div class="ed-modal-caixa ed-galeria">
        <div class="ed-modal-topo">
          <b>${esc(t("gal.title"))}</b>
          <span class="ed-modal-arquivo">${MODELOS ? esc(t("gal.from", { arquivo: MODELOS.arquivo })) : esc(t(D.modelosPedidos ? "gal.missing" : "gal.none", { arquivo: D.modelosPedidos || "" }))}</span>
        </div>
        <div class="ed-galeria-corpo">
          <div class="ed-modelos">${lista.map((m, i) => `
            <button class="ed-modelo" data-i="${i}">
              <b>${esc(m.rotulo)}</b>
              ${m.descricao ? `<small>${esc(m.descricao)}</small>` : ""}
              ${m.detalhe ? `<small class="ed-detalhe">${esc(m.detalhe)}</small>` : ""}
            </button>`).join("")}
          </div>
          <div class="ed-galeria-direita">
            <div class="ed-previa"><iframe tabindex="-1" title="${esc(t("gal.preview"))}"></iframe><div class="ed-previa-vazia"></div></div>
            <pre class="ed-codigo"></pre>
          </div>
        </div>
        <div class="ed-modal-pe">
          <label><input type="radio" name="ed-onde" value="depois" checked> ${esc(t("gal.after"))}</label>
          <label><input type="radio" name="ed-onde" value="antes"> ${esc(t("gal.before"))}</label>
          <span class="ed-flex"></span>
          <span class="ed-dica">${esc(t("gal.keys"))}</span>
          <button class="ed-cancelar">${esc(t("ui.cancel"))}</button>
          <button class="ed-ok">${esc(t("gal.insert"))}</button>
        </div>
      </div>`);
    E.modal = modal;
    const previa = $(".ed-previa", modal), iframe = $("iframe", modal), vazia = $(".ed-previa-vazia", modal), codigo = $(".ed-codigo", modal);
    const W = Reveal.getConfig().width, H = Reveal.getConfig().height;
    iframe.width = W;
    iframe.height = H;
    function ajustar() {
      const e = Math.min(previa.clientWidth / W, previa.clientHeight / H);
      iframe.style.transform = `scale(${e})`;
      iframe.style.left = (previa.clientWidth - W * e) / 2 + "px";
      iframe.style.top = (previa.clientHeight - H * e) / 2 + "px";
    }
    function escolher(i) {
      k = Math.max(0, Math.min(lista.length - 1, i));
      modal.querySelectorAll(".ed-modelo").forEach((b, j) => b.classList.toggle("ed-escolhido", j === k));
      const botao = modal.querySelector(`.ed-modelo[data-i="${k}"]`);
      if (botao) botao.scrollIntoView({ block: "nearest" });
      const m = lista[k];
      codigo.textContent = m.linhas.join("\n").trim();
      const comPrevia = MODELOS && MODELOS.previa && m.indice !== undefined;
      iframe.style.display = comPrevia ? "block" : "none";
      vazia.style.display = comPrevia ? "none" : "flex";
      vazia.textContent = m === BRANCO ? t("gal.blank.preview") : t("gal.no-preview", { arquivo: MODELOS ? MODELOS.arquivo : "" });
      if (comPrevia) {
        const url = `${encodeURI(MODELOS.previa)}#/${m.indice}`;
        if (iframe.getAttribute("src") !== url) iframe.setAttribute("src", url);
      }
    }
    const fechar = () => { modal.remove(); E.modal = null; window.removeEventListener("resize", ajustar); document.removeEventListener("keydown", teclas, true); };
    const inserir = () => {
      const onde = $('input[name="ed-onde"]:checked', modal).value;
      fechar();
      try { localStorage.setItem("slide-editor:modelo", lista[k].rotulo); } catch { /* sem localStorage */ }
      inserirSlide(lista[k], onde, atual);
    };
    const teclas = (e) => {
      if (e.key === "Escape") { e.preventDefault(); fechar(); }
      else if (e.key === "Enter") { e.preventDefault(); inserir(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); escolher(k + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); escolher(k - 1); }
      e.stopImmediatePropagation();
    };
    document.addEventListener("keydown", teclas, true);
    modal.querySelectorAll(".ed-modelo").forEach((b) => {
      b.onclick = () => escolher(+b.dataset.i);
      b.ondblclick = () => { escolher(+b.dataset.i); inserir(); };
    });
    $(".ed-cancelar", modal).onclick = fechar;
    $(".ed-ok", modal).onclick = inserir;
    window.addEventListener("resize", ajustar);
    escolher(k);
    requestAnimationFrame(ajustar);
  }

  function inserirSlide(modelo, onde, sec) {
    // onde fica no .qmd: junto de um slide que já existe, ou de outro slide novo
    const rs = regDoSlide(sec);
    const vizinhoNovo = regDe(sec);
    let ancora, ordem;
    const irmaos = (anc) => [...E.regs.values()].filter((o) => o.tipo === "slide" && o.novo &&
      o.ancora.slide === anc.slide && !!o.ancora.antes === !!anc.antes).map((o) => o.ordem);
    if (rs) {
      ancora = { slide: rs, antes: onde === "antes" };
      const os = irmaos(ancora);
      // "depois": logo depois do slide (antes dos novos que já estavam ali);
      // "antes": logo antes do slide (depois dos novos que já estavam ali)
      ordem = os.length ? (onde === "antes" ? Math.max(...os) + 1 : Math.min(...os) - 1) : E.proximoNovo + 1;
    } else if (vizinhoNovo && vizinhoNovo.tipo === "slide" && vizinhoNovo.novo) {
      ancora = vizinhoNovo.ancora;
      const os = irmaos(ancora);
      if (onde === "antes") {
        const menores = os.filter((o) => o < vizinhoNovo.ordem);
        ordem = ((menores.length ? Math.max(...menores) : vizinhoNovo.ordem - 1) + vizinhoNovo.ordem) / 2;
      } else {
        const maiores = os.filter((o) => o > vizinhoNovo.ordem);
        ordem = ((maiores.length ? Math.min(...maiores) : vizinhoNovo.ordem + 1) + vizinhoNovo.ordem) / 2;
      }
    } else {
      mensagem(t("gal.unlinked"), "erro");
      return;
    }
    const el = document.createElement("section");
    if (onde === "antes") sec.before(el); else sec.after(el);
    const corpo = modelo.linhas.join("\n").replace(/^\s+|\s+$/g, "");
    const r = novoRegistro({
      tipo: "slide", el, sec: el,
      estado: { attrs: [], corpo, apagado: false },
      orig: { attrs: [], corpo: null, apagado: true },
      ancora, lugar: document.createComment("slide novo"),
    });
    r.ordem = ordem;
    el.dataset.ed = r.id;
    idUnidade(el);
    pintar(r);
    sincronizarSlides(el);
    confirmar([[r, Object.assign(clonar(r.estado), { apagado: true })]]);
    selecionar(r);
    mensagem(t("gal.inserted", { nome: modelo.rotulo }), "info");
  }

  // [src/organizar.js] Organizar: miniaturas, reordenar, apagar e duplicar slides.
  // =========================================================================
  // Organizar: miniaturas de todos os slides, arrastar para reordenar
  // =========================================================================
  const tituloDoSlide = (sec) => {
    const s = sec.querySelector(":scope > section") || sec;
    const h = s.querySelector("h1, h2");
    return s.getAttribute("data-menu-title") || (h && h.textContent.trim()) || t("org.untitled");
  };

  // mesma conta do Reveal (layout de .r-stretch): o que sobra da altura do
  // slide depois dos outros elementos; imagem e vídeo mantêm a proporção
  async function esticar(x, W, H) {
    if (x.tagName === "IMG" && !x.complete) await new Promise((ok) => { x.onload = x.onerror = ok; });
    if (!x.isConnected) return;
    const pai = x.parentNode, antes = x.style.height;
    x.style.height = "0px";
    pai.style.setProperty("height", "auto", "important"); // o CSS da miniatura fixa 100%
    const sobra = H - pai.offsetHeight;
    x.style.height = antes;
    pai.style.removeProperty("height");
    if (sobra <= 0) return;
    const nw = x.naturalWidth || x.videoWidth, nh = x.naturalHeight || x.videoHeight;
    if (nw && nh) {
      const k = Math.min(W / nw, sobra / nh);
      x.style.width = nw * k + "px";
      x.style.height = nh * k + "px";
    } else {
      x.style.width = W + "px";
      x.style.height = sobra + "px";
    }
  }

  function miniatura(sec, largura) {
    const W = Reveal.getConfig().width, H = Reveal.getConfig().height, e = largura / W;
    const mini = criar("div", "ed-mini");
    mini.draggable = true;
    const tela = criar("div", "ed-mini-tela", mini);
    tela.style.width = largura + "px";
    tela.style.height = Math.round(H * e) + "px";
    // fundo: o do slide (data-background-color) ou o do documento
    const fundoPadrao = getComputedStyle(document.querySelector(".reveal-viewport") || document.body).backgroundColor;
    const bg = Reveal.getSlideBackground && Reveal.getSlideBackground(sec);
    const corBg = bg ? getComputedStyle(bg).backgroundColor : "";
    tela.style.backgroundColor = corBg && corBg !== "rgba(0, 0, 0, 0)" ? corBg : fundoPadrao;
    // dentro de ".reveal .slides" para valerem os estilos do tema
    const rv = criar("div", "reveal ed-mini-reveal", tela);
    const sl = criar("div", "slides", rv);
    sl.style.width = W + "px";
    sl.style.height = H + "px";
    sl.style.transform = `scale(${e})`;
    const base = sec.querySelector(":scope > section") || sec;
    const c = base.cloneNode(true);
    [c, ...c.querySelectorAll("[id], [data-ed]")].forEach((x) => { x.removeAttribute("id"); x.removeAttribute("data-ed"); });
    c.querySelectorAll("iframe, video, audio, script").forEach((x) => {
      const d = document.createElement("div");
      d.className = "ed-mini-embutido";
      d.textContent = x.tagName === "IFRAME" ? t("org.interactive") : x.tagName.toLowerCase();
      x.replaceWith(d);
    });
    // o Reveal só carrega as imagens perto do slide atual (data-src)
    c.querySelectorAll("img[data-src]").forEach((x) => { if (!x.getAttribute("src")) x.setAttribute("src", x.getAttribute("data-src")); });
    c.classList.remove("past", "future", "stack");
    c.classList.add("present");
    c.removeAttribute("hidden");
    c.removeAttribute("aria-hidden");
    sl.appendChild(c);
    // .r-stretch: o Reveal só calcula a altura nos slides que já foram
    // mostrados (nos outros fica height: 0px); refaz a conta na miniatura
    const esticaveis = [...c.querySelectorAll(":scope > .r-stretch, :scope > .stretch")];
    if (esticaveis.length) requestAnimationFrame(() => esticaveis.forEach((x) => esticar(x, W, H)));
    criar("div", "ed-mini-rotulo", mini, `<span class="ed-mini-num"></span> <span class="ed-mini-titulo"></span>`);
    $(".ed-mini-titulo", mini).textContent = tituloDoSlide(sec);
    if (sec.classList.contains("ed-slide-novo")) mini.classList.add("ed-mini-novo");
    return mini;
  }

  // ---- apagar e duplicar slides inteiros (usado pelo Organizar) ---------------
  // Um slide que já está no .qmd ganha, quando é apagado, um registro "slide"
  // com as linhas dele (do comentário que vem antes até o próximo slide). A
  // seção não leva data-ed: clicar no slide continua selecionando os
  // elementos, não o slide inteiro.
  const slidesDoQmd = new Map(); // seção -> registro
  function linhasDaUnidade(sec) {
    const hs = [sec, ...sec.querySelectorAll("section")].map((x) => x.dataset.edSlide).filter((v) => v !== undefined).map(Number);
    if (!hs.length) return null;
    const h0 = Math.min(...hs), h1 = Math.max(...hs);
    const a = Fonte.inicioDoSlide(linhas, h0);
    const prox = Fonte.linhasDeSlide(linhas).find((x) => x > h1);
    const b = (prox === undefined ? linhas.length : Fonte.inicioDoSlide(linhas, prox)) - 1;
    return { a, b, h0, h1 };
  }
  const regNovoDaUnidade = (sec) => { const r = regDe(sec); return r && r.tipo === "slide" && r.novo ? r : null; };
  const unidadeLigada = (sec) => !!(regNovoDaUnidade(sec) || linhasDaUnidade(sec));

  // o markdown do slide como está agora (com as mudanças ainda não gravadas)
  function textoDaUnidade(sec) {
    const rn = regNovoDaUnidade(sec);
    if (rn) return rn.estado.corpo || "";
    const f = linhasDaUnidade(sec);
    let ls = linhas.slice(f.a, f.b + 1);
    const dentro = [...E.regs.values()].filter((q) => !q.novo && !q.perdido && q.tipo !== "slide" && q.tipo !== "ordem" &&
      q.ini >= f.a && q.fim <= f.b && mudou(q));
    if (dentro.length) {
      const ids = new Set(dentro.map((q) => q.id));
      const res = Fonte.aplicar(fonte, montarMudancas().filter((m) => ids.has(m.id)), [{ id: "__unidade", ini: f.a, fim: f.b, bloco: ls }]);
      const p = res.posicoes.get("__unidade");
      if (p && !res.falhas.length) ls = Fonte.linhasDe(res.texto).slice(p.ini, p.fim + 1);
    }
    return ls.join("\n").replace(/^\s+|\s+$/g, "");
  }

  // cópia logo depois do slide; devolve o registro do slide novo
  function duplicarUnidade(sec) {
    const rn = regNovoDaUnidade(sec);
    const irmaos = (anc) => [...E.regs.values()].filter((o) => o.tipo === "slide" && o.novo &&
      o.ancora.slide === anc.slide && !!o.ancora.antes === !!anc.antes).map((o) => o.ordem);
    let ancora, ordem;
    if (rn) {
      ancora = rn.ancora;
      const maiores = irmaos(ancora).filter((o) => o > rn.ordem);
      ordem = ((maiores.length ? Math.min(...maiores) : rn.ordem + 1) + rn.ordem) / 2;
    } else {
      const f = linhasDaUnidade(sec);
      const rs = f && E.regs.get("s" + f.h1);
      if (!rs) return null;
      ancora = { slide: rs, antes: false };
      const os = irmaos(ancora);
      ordem = os.length ? Math.min(...os) - 1 : E.proximoNovo + 1;
    }
    const corpo = textoDaUnidade(sec);
    // a prévia é uma cópia da seção (igual ao original) até você editar o markdown
    const el = sec.cloneNode(true);
    [el, ...el.querySelectorAll("*")].forEach((x) => {
      for (const a of ["data-ed", "data-ed-slide", "data-ed-unidade", "id"]) x.removeAttribute(a);
      x.classList.remove("ed-apagado", "ed-sel");
    });
    el.classList.remove("present", "past", "future");
    el.classList.add("ed-slide-novo");
    sec.after(el);
    const r = novoRegistro({
      tipo: "slide", el, sec: el,
      estado: { attrs: [], corpo, apagado: false },
      orig: { attrs: [], corpo: null, apagado: true },
      ancora, lugar: document.createComment("slide novo"),
    });
    r.ordem = ordem;
    r.clonado = corpo;
    r.classesPintadas = [...el.classList];
    el.dataset.ed = r.id;
    idUnidade(el);
    pintar(r);
    return r;
  }

  // apaga o slide; devolve os passos para desfazer ([registro, estado antes])
  function apagarUnidade(sec) {
    const passo = [];
    const rn = regNovoDaUnidade(sec);
    if (rn) {
      passo.push([rn, clonar(rn.estado)]);
      rn.estado.apagado = true;
      pintar(rn);
      return passo;
    }
    const f = linhasDaUnidade(sec);
    if (!f) return passo;
    // as mudanças de dentro dele deixam de valer (o slide inteiro sai)
    for (const q of E.regs.values()) {
      if (q.tipo === "ordem" || q.tipo === "slide" || !mudou(q)) continue;
      const dentro = q.novo ? !!(q.el && sec.contains(q.el)) : q.ini >= f.a && q.fim <= f.b;
      if (!dentro) continue;
      passo.push([q, clonar(q.estado)]);
      if (q.novo) q.estado.apagado = true; else q.estado = clonar(q.orig);
      pintar(q);
    }
    let r = slidesDoQmd.get(sec);
    if (!r) {
      E.proximoNovo += 1;
      r = { id: "q" + E.proximoNovo, tipo: "slide", el: sec, sec, k: 0, lugar: document.createComment("slide apagado"),
        estado: { attrs: [], corpo: null, apagado: false } };
      r.orig = clonar(r.estado);
      E.regs.set(r.id, r);
      slidesDoQmd.set(sec, r);
    }
    r.ini = f.a;
    r.fim = f.b;
    passo.push([r, clonar(r.estado)]);
    r.estado.apagado = true;
    pintar(r);
    return passo;
  }

  function abrirOrganizar() {
    if (E.modal) return;
    fecharPopup(true);
    const original = unidades();
    if (!original.length) return;
    const atual = slideAtual() && slideAtual().closest(".slides > section");
    let ordem = original.slice();
    const mexidos = new Set(); // os que você arrastou (ficam marcados)
    const apagados = new Set(); // slides a apagar
    const copias = new Map(); // seção falsa (só na grade) -> slide copiado
    let sel = new Set(atual ? [atual] : []);
    let ancoraSel = atual;
    const modal = criar("div", "ed-ui ed-modal", document.body, `
      <div class="ed-modal-caixa ed-organizar">
        <div class="ed-modal-topo">
          <b>${t("org.title")}</b>
          <span class="ed-modal-arquivo">${t("org.keys")}</span>
        </div>
        <div class="ed-grade"></div>
        <div class="ed-modal-pe">
          <button class="ed-org-duplicar" title="${t("org.dup.tip")}">${t("bar.duplicar")}</button>
          <button class="ed-org-apagar" title="${t("org.del.tip")}">${t("bar.apagar")}</button>
          <span class="ed-org-info"></span>
          <span class="ed-flex"></span>
          <label>${t("org.size")} <input type="range" class="ed-org-tamanho" min="140" max="360" step="20"></label>
          <button class="ed-cancelar">${t("ui.cancel")}</button>
          <button class="ed-ok">${t("ui.apply")}</button>
        </div>
      </div>`);
    E.modal = modal;
    const grade = $(".ed-grade", modal), info = $(".ed-org-info", modal), tamanho = $(".ed-org-tamanho", modal);
    let largura = Number(localStorage.getItem("slide-editor:miniatura") || localStorage.getItem("editor-de-slides:miniatura")) || 220;
    tamanho.value = largura;
    let minis = new Map();
    function miniCopia(f) {
      const m = miniatura(copias.get(f), largura);
      m.classList.add("ed-mini-novo", "ed-mini-copia");
      return m;
    }
    function montar() {
      minis = new Map(original.map((x) => [x, miniatura(x, largura)]));
      for (const f of copias.keys()) minis.set(f, miniCopia(f));
      for (const [x, m] of minis) ligarMini(x, m);
      desenhar();
    }
    let avisoAte = 0;
    function avisar(texto) {
      avisoAte = Date.now() + 4000;
      info.textContent = texto;
      info.classList.add("ed-org-aviso");
      setTimeout(() => { if (Date.now() >= avisoAte) desenhar(); }, 4100);
    }
    const podeMexer = (x) => copias.has(x) || unidadeLigada(x);
    function apagarSel() {
      const alvo = ordem.filter((x) => sel.has(x));
      if (!alvo.length) return;
      if (!alvo.every(podeMexer)) { avisar(t("org.cant-delete")); return; }
      if (alvo.length >= ordem.length) { avisar(t("org.cant-delete-all")); return; }
      const i = ordem.indexOf(alvo[0]);
      for (const x of alvo) { if (copias.has(x)) copias.delete(x); else apagados.add(x); }
      ordem = ordem.filter((x) => !sel.has(x));
      const prox = ordem[Math.min(i, ordem.length - 1)];
      sel = new Set(prox ? [prox] : []);
      ancoraSel = prox;
      desenhar();
    }
    function duplicarSel() {
      const alvo = ordem.filter((x) => sel.has(x));
      if (!alvo.length) return;
      if (!alvo.every(podeMexer)) { avisar(t("org.cant-dup")); return; }
      const novos = [];
      for (const x of alvo) {
        const f = document.createElement("section");
        copias.set(f, copias.get(x) || x); // cópia de uma cópia: copia o mesmo slide
        const m = miniCopia(f);
        ligarMini(f, m);
        minis.set(f, m);
        ordem.splice(ordem.indexOf(x) + 1, 0, f);
        novos.push(f);
      }
      sel = new Set(novos);
      ancoraSel = novos[0];
      desenhar();
    }
    function desenhar() {
      grade.replaceChildren(...ordem.map((x) => minis.get(x)));
      ordem.forEach((x, i) => {
        const m = minis.get(x);
        $(".ed-mini-num", m).textContent = i + 1;
        m.classList.toggle("ed-mini-sel", sel.has(x));
        m.classList.toggle("ed-mini-movido", mexidos.has(x) && original.indexOf(x) !== i);
      });
      const movidos = ordem.filter((x, i) => mexidos.has(x) && original.indexOf(x) !== i).length;
      info.classList.remove("ed-org-aviso");
      info.textContent = tn("org.info.slides", ordem.length) + (sel.size > 1 ? " · " + t("sel.count", { n: sel.size }) : "") +
        (movidos ? " · " + tn("org.info.moved", movidos) : "") +
        (apagados.size ? " · " + t("org.info.to-delete", { n: apagados.size }) : "") +
        (copias.size ? " · " + tn("org.info.copies", copias.size) : "");
      $(".ed-org-apagar", modal).disabled = !sel.size;
      $(".ed-org-duplicar", modal).disabled = !sel.size;
    }
    // move os selecionados para a posição `pos` (índice na ordem atual)
    function mover(pos) {
      const mov = ordem.filter((x) => sel.has(x));
      if (!mov.length) return;
      mov.forEach((x) => mexidos.add(x));
      const antes = ordem.slice(0, pos).filter((x) => !sel.has(x)).length;
      const resto = ordem.filter((x) => !sel.has(x));
      resto.splice(antes, 0, ...mov);
      ordem = resto;
      desenhar();
      const m = minis.get(mov[0]);
      if (m) m.scrollIntoView({ block: "nearest" });
    }
    function clicar(x, e) {
      if (e.shiftKey && ancoraSel) {
        const a = ordem.indexOf(ancoraSel), b = ordem.indexOf(x);
        sel = new Set(ordem.slice(Math.min(a, b), Math.max(a, b) + 1));
      } else if (e.ctrlKey || e.metaKey) {
        if (sel.has(x)) sel.delete(x); else sel.add(x);
        ancoraSel = x;
      } else { sel = new Set([x]); ancoraSel = x; }
      desenhar();
    }
    let alvo = null;
    const limparAlvo = () => { grade.querySelectorAll(".ed-alvo-antes, .ed-alvo-depois").forEach((m) => m.classList.remove("ed-alvo-antes", "ed-alvo-depois")); };
    function ligarMini(x, m) {
      m.addEventListener("click", (e) => clicar(x, e));
      m.addEventListener("dblclick", () => { aplicar(x); });
      m.addEventListener("dragstart", (e) => {
        if (!sel.has(x)) { sel = new Set([x]); ancoraSel = x; desenhar(); }
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", "slides");
        modal.classList.add("ed-arrastando");
      });
      m.addEventListener("dragend", () => { limparAlvo(); alvo = null; modal.classList.remove("ed-arrastando"); });
    }
    grade.addEventListener("dragover", (e) => {
      e.preventDefault();
      const m = e.target.closest && e.target.closest(".ed-mini");
      limparAlvo();
      if (!m) { alvo = ordem.length; const ult = grade.lastElementChild; if (ult) ult.classList.add("ed-alvo-depois"); return; }
      const x = [...minis].find(([, v]) => v === m)[0];
      const b = m.getBoundingClientRect();
      const depois = e.clientX > b.left + b.width / 2;
      alvo = ordem.indexOf(x) + (depois ? 1 : 0);
      m.classList.add(depois ? "ed-alvo-depois" : "ed-alvo-antes");
    });
    grade.addEventListener("drop", (e) => {
      e.preventDefault();
      limparAlvo();
      if (alvo !== null) mover(alvo);
      alvo = null;
    });
    const colunas = () => {
      const m = grade.firstElementChild;
      if (!m) return 1;
      const passo = m.getBoundingClientRect().width + 14;
      return Math.max(1, Math.floor((grade.clientWidth - 20) / passo));
    };
    const fechar = () => { modal.remove(); E.modal = null; document.removeEventListener("keydown", teclas, true); };
    function aplicar(irPara) {
      fechar();
      const mudouOrdem = ordem.length !== original.length || ordem.some((x, i) => x !== original[i]);
      if (mudouOrdem || apagados.size || copias.size) {
        // tudo num passo só do Ctrl+Z: primeiro os slides, depois a ordem
        const passo = [];
        const antesOrdem = { ordem: original.map(idUnidade) };
        const elDe = new Map();
        for (const [f, origem] of copias) {
          const r = duplicarUnidade(origem);
          if (r) { passo.push([r, Object.assign(clonar(r.estado), { apagado: true })]); elDe.set(f, r.el); }
        }
        for (const x of apagados) passo.push(...apagarUnidade(x));
        ORDEM.estado.ordem = ordem.map((x) => elDe.get(x) || x).filter((x) => !copias.has(x)).map(idUnidade);
        pintar(ORDEM);
        passo.push([ORDEM, antesOrdem]);
        confirmar(passo);
        selecionar(null);
        atualizarBarra();
        const partes = [];
        if (apagados.size) partes.push(tn("org.done.deleted", apagados.size));
        if (copias.size) partes.push(tn("org.done.duplicated", copias.size));
        if (mudouOrdem && !partes.length) partes.push(t("org.done.order"));
        mensagem(partes.join(", ").replace(/^./, (c) => c.toUpperCase()) + t("org.done.tail"), "info");
        irPara = irPara && (elDe.get(irPara) || irPara);
      }
      if (irPara && irPara.isConnected) { selecionar(null); sincronizarSlides(irPara); }
    }
    const teclas = (e) => {
      const passos = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -colunas(), ArrowDown: colunas() };
      if (e.key === "Escape") { e.preventDefault(); fechar(); }
      else if (e.key === "Enter") { e.preventDefault(); aplicar(); }
      else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); apagarSel(); }
      else if ((e.key === "d" || e.key === "D") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); duplicarSel(); }
      else if (passos[e.key] !== undefined) {
        e.preventDefault();
        const d = passos[e.key];
        if ((e.ctrlKey || e.metaKey) && sel.size) {
          const idx = ordem.map((x, i) => (sel.has(x) ? i : -1)).filter((i) => i >= 0);
          const pos = d < 0 ? Math.max(0, idx[0] + d) : Math.min(ordem.length, idx[idx.length - 1] + 1 + d);
          mover(pos);
        } else {
          const i = ancoraSel ? ordem.indexOf(ancoraSel) : 0;
          const x = ordem[Math.max(0, Math.min(ordem.length - 1, i + d))];
          clicar(x, { shiftKey: e.shiftKey });
          minis.get(x).scrollIntoView({ block: "nearest" });
        }
      } else if ((e.key === "Home" || e.key === "End") && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        mover(e.key === "Home" ? 0 : ordem.length);
      }
      e.stopImmediatePropagation();
    };
    document.addEventListener("keydown", teclas, true);
    tamanho.addEventListener("input", () => {
      largura = Number(tamanho.value);
      localStorage.setItem("slide-editor:miniatura", largura);
      montar();
    });
    $(".ed-cancelar", modal).onclick = fechar;
    $(".ed-ok", modal).onclick = () => aplicar();
    $(".ed-org-apagar", modal).onclick = apagarSel;
    $(".ed-org-duplicar", modal).onclick = duplicarSel;
    montar();
    const m = atual && minis.get(atual);
    if (m) requestAnimationFrame(() => m.scrollIntoView({ block: "center" }));
  }

  // ---- ordem dos slides no .qmd ---------------------------------------------
  // A linha do título de cada slide, na ordem em que estão na página, no texto
  // que sai de Fonte.aplicar (`res`). Só lê: nada muda aqui.
  function ordemNoTexto(res) {
    const linhaDe = (x) => {
      if (x.dataset.edSlide !== undefined) {
        const r = E.regs.get("s" + x.dataset.edSlide);
        const p = r ? res.posicoes.get(r.id) : null;
        return p ? p.ini : null; // título que não foi achado: fica onde está
      }
      const rn = regDe(x);
      if (rn && rn.tipo === "slide" && rn.novo && !rn.estado.apagado) {
        const p = res.inseridos.get(rn.id);
        return p ? p.ini : null;
      }
      return null;
    };
    const daUnidade = (sec) => {
      const ls = [sec, ...sec.querySelectorAll("section")].map(linhaDe).filter((v) => v !== null);
      return ls.length ? Math.min(...ls) : null;
    };
    return unidades().map(daUnidade).filter((h) => h !== null);
  }

  // depois de gravar: a ordem que foi para o disco passa a ser a original e
  // tudo muda de linha junto com o seu slide
  function assentarOrdem(plano) {
    const reord = plano.reord;
    if (reord) {
      fonte = reord.linhas.join(Fonte.eolDe(fonte));
      linhas = reord.linhas;
      const titulos = [];
      for (const r of E.regs.values()) {
        if (r.novo || r.ini === undefined) continue;
        r.ini = reord.mapa(r.ini);
        r.fim = reord.mapa(r.fim);
        if (r.tipo === "titulo") titulos.push(r);
      }
      document.querySelectorAll(".reveal .slides section[data-ed-slide]").forEach((x) => { x.dataset.edSlide = String(reord.mapa(Number(x.dataset.edSlide))); });
      renomearTitulos(titulos);
    }
    // a ordem gravada é a de quando o plano foi feito; se você mexeu na ordem
    // enquanto gravava, a diferença continua pendente
    ORDEM.orig = { ordem: plano.ordemIds.slice() };
    ORDEM.estado.ordem = unidades().map(idUnidade);
  }

  // títulos de slide têm id "s" + linha: em duas fases, para um não apagar o
  // outro quando um vai para a linha que era do outro
  function renomearTitulos(titulos) {
    for (const r of titulos) if (E.regs.get(r.id) === r) E.regs.delete(r.id);
    for (const r of titulos) { r.id = "s" + r.ini; E.regs.set(r.id, r); if (r.el) r.el.dataset.ed = r.id; }
  }

  // [src/inspetor.js] Inspetor: painel lateral (tecla I) com posição, tamanho, camada, classes, alinhamento e atributos do slide.
  // =========================================================================
  // Inspetor
  // =========================================================================
  // Mostra o que vale para a seleção atual:
  //   - um elemento: left/top/width/height/camada, object-position (imagem
  //     com object-fit: cover), classes;
  //   - vários: alinhar, distribuir, igualar tamanho;
  //   - nada (ou o título): classes e data-state do cabeçalho do slide.
  // Cada mudança é um passo de desfazer. Os campos valem ao apertar Enter ou
  // ao sair deles; Esc desfaz o que foi digitado.
  // (Os textos vêm do dicionário: insp.*; aqui `t` é sempre a função do
  // i18n — os atributos de um elemento se chamam `tk`.)
  let insp = null, inspSujo = false;
  const CHAVE_INSPETOR = "slide-editor:inspetor";
  try {
    const v = localStorage.getItem(CHAVE_INSPETOR);
    E.inspetor = (v !== null ? v : localStorage.getItem("editor-de-slides:inspetor")) === "1";
  } catch { /* sem localStorage */ }
  // [classe, chave da dica]
  const CLASSES_RAPIDAS = [
    ["fragment", "insp.quick.fragment"],
    ["absolute", "insp.quick.absolute"],
    ["r-stretch", "insp.quick.r-stretch"],
  ];
  const RE_CLASSE = /^[^\s{}.#="']+$/;

  function mostrarInspetor(abrir, soEsconder) {
    if (!soEsconder) {
      E.inspetor = !!abrir;
      try { localStorage.setItem(CHAVE_INSPETOR, E.inspetor ? "1" : "0"); } catch { /* sem localStorage */ }
    }
    const ver = !!abrir && E.ativo;
    if (ver && !insp) montarInspetor();
    if (insp) insp.hidden = !ver;
    const html = document.documentElement;
    const antes = html.classList.contains("ed-com-inspetor");
    html.classList.toggle("ed-com-inspetor", ver);
    // o slide encolhe para o lado, em vez de ficar embaixo do painel
    if (antes !== ver && window.Reveal) { Reveal.layout(); setTimeout(desenharSelecao, 0); }
    if (barra) $('button[data-acao="inspetor"]', barra).classList.toggle("ed-ligado", E.inspetor);
    if (ver) atualizarInspetor();
  }

  function montarInspetor() {
    insp = criar("div", "ed-ui ed-inspetor", document.body, `
      <div class="ed-insp-topo"><b>${esc(t("bar.inspetor"))}</b><button class="ed-insp-fechar" title="${esc(t("insp.close.tip"))}">✕</button></div>
      <div class="ed-insp-corpo"></div>`);
    insp.hidden = true;
    $(".ed-insp-fechar", insp).onclick = () => mostrarInspetor(false);
    insp.addEventListener("click", (e) => {
      const b = e.target.closest("[data-cmd]");
      if (!b || b.disabled || b.tagName === "SELECT" || b.tagName === "INPUT") return;
      executarNoInspetor(b.dataset.cmd, b.dataset.valor);
    });
    // cor, opacidade e rotação: a prévia acompanha o controle (input) e o
    // passo de desfazer fica para quando ele é solto (change)
    insp.addEventListener("input", (e) => { if (e.target.dataset && e.target.dataset.vivo) aplicarVivo(e.target, false); });
    insp.addEventListener("change", (e) => {
      const c = e.target;
      if (c.dataset.vivo) { aplicarVivo(c, true); return; }
      if (c.tagName === "SELECT" && c.dataset.cmd) { executarNoInspetor(c.dataset.cmd, c.value); return; }
      if (c.dataset.campo) aplicarCampo(c);
    });
    insp.addEventListener("keydown", (e) => {
      const c = e.target;
      if (!c.dataset || !c.dataset.campo) return;
      if (e.key === "Enter") { e.preventDefault(); aplicarCampo(c); c.blur(); }
      else if (e.key === "Escape") { e.preventDefault(); c.value = c.dataset.valor || ""; c.blur(); }
      e.stopPropagation();
    });
    // enquanto um campo tem o foco, o painel não é refeito (perderia o que
    // foi digitado); ao sair dele, refaz
    insp.addEventListener("focusout", () => setTimeout(() => { if (inspSujo) atualizarInspetor(); }, 0));
  }

  // ---- montar o conteúdo -----------------------------------------------------
  const esc = (s) => Fonte.escaparHtml(String(s === null || s === undefined ? "" : s));
  const botao = (cmd, valor, rotulo, titulo, extra = "") =>
    `<button data-cmd="${cmd}"${valor !== null && valor !== undefined ? ` data-valor="${esc(valor)}"` : ""} title="${esc(titulo || "")}" ${extra}>${rotulo}</button>`;
  const campo = (nome, rotulo, valor, dica, desligado, titulo) =>
    `<label class="ed-insp-campo${desligado ? " ed-desligado" : ""}" title="${esc(titulo || "")}"><span>${rotulo}</span>` +
    `<input data-campo="${nome}" data-valor="${esc(valor)}" value="${esc(valor)}" placeholder="${esc(dica)}" spellcheck="false" inputmode="decimal"${desligado ? " disabled" : ""}></label>`;
  const secao = (titulo, html) => `<section class="ed-insp-secao"><h4>${titulo}</h4>${html}</section>`;
  const chip = (cmd, valor, rotulo, ativo, titulo) =>
    `<button class="ed-chip${ativo ? " ed-ativo" : ""}" data-cmd="${cmd}" data-valor="${esc(valor)}" title="${esc(titulo || "")}">${esc(rotulo)}</button>`;

  function atualizarInspetor() {
    if (!insp || insp.hidden) return;
    const foco = document.activeElement;
    if (foco && insp.contains(foco) && emCampo(foco)) { inspSujo = true; return; }
    inspSujo = false;
    const lista = E.selecao.filter((r) => r.el && !r.estado.apagado);
    let html;
    if (lista.length > 1) html = htmlVarios(lista);
    else if (lista.length === 1 && lista[0].tipo !== "titulo") html = htmlUm(lista[0]);
    else html = htmlSlide(lista[0] || regDoSlide(slideAtual()));
    $(".ed-insp-corpo", insp).innerHTML = html;
  }

  // botões de alinhar: [modo, ícone]; rótulo em insp.align.<modo> e dica em
  // insp.align.<modo>.tip (com {ref}: do slide / do grupo)
  const BOTOES_ALINHAR = [["esquerda", "⇤"], ["centro", "↔"], ["direita", "⇥"], ["topo", "⤒"], ["meio", "↕"], ["base", "⤓"]];
  function htmlAlinhar(nSoltos, umSo) {
    const d = nSoltos < 1 ? "disabled" : "";
    const ref = umSo ? t("insp.ref.slide") : t("insp.ref.group");
    return `<div class="ed-insp-grade3">` +
      BOTOES_ALINHAR.map(([m, ic]) => botao("alinhar", m, `${ic} ${esc(t("insp.align." + m))}`, t("insp.align." + m + ".tip", { ref }), d)).join("") +
      "</div>";
  }

  function htmlVarios(lista) {
    const soltos = lista.filter(ehPosicionado);
    const fora = lista.length - soltos.length;
    let h = `<p class="ed-insp-titulo">${esc(t("sel.count", { n: lista.length }))}</p>` +
      `<p class="ed-insp-nota">${t("insp.multi.abs", { n: soltos.length })}` + (fora ? esc(t("insp.multi.flow", { n: fora })) : "") + ".</p>";
    h += secao(esc(t(soltos.length === 1 ? "insp.sec.align-slide" : "insp.sec.align")), htmlAlinhar(soltos.length, soltos.length === 1));
    const d3 = soltos.length < 3 ? "disabled" : "";
    h += secao(esc(t("insp.sec.distribute")), `<div class="ed-insp-grade2">` +
      botao("distribuir", "h", "↔ " + esc(t("insp.dist.h")), t("insp.dist.h.tip"), d3) +
      botao("distribuir", "v", "↕ " + esc(t("insp.dist.v")), t("insp.dist.v.tip"), d3) + "</div>" +
      (soltos.length < 3 ? `<p class="ed-insp-nota">${t("insp.dist.need")}</p>` : ""));
    const d2 = soltos.length < 2 ? "disabled" : "";
    h += secao(esc(t("insp.sec.size")), `<div class="ed-insp-grade3">` +
      botao("igualar", "largura", esc(t("insp.size.w")), t("insp.size.w.tip"), d2) +
      botao("igualar", "altura", esc(t("insp.size.h")), t("insp.size.h.tip"), d2) +
      botao("igualar", "ambos", esc(t("insp.size.both")), t("insp.size.both.tip"), d2) + "</div>" +
      `<p class="ed-insp-nota">${t("insp.size.note")}</p>`);
    h += secao(esc(t("insp.sec.selection")), `<div class="ed-insp-grade2">` +
      botao("acao", "duplicar", esc(t("bar.duplicar")), t("insp.dup-all.tip")) + botao("acao", "apagar", esc(t("bar.apagar")), t("insp.del-all.tip")) + "</div>");
    return h;
  }

  function htmlUm(r) {
    const nome = nomeDoRegistro(r);
    let h = `<p class="ed-insp-titulo">${esc(nome)}</p>`;
    if (!(r.tipo === "div" || r.tipo === "img")) return h + `<p class="ed-insp-nota">${t("insp.no-attrs")}</p>`;
    const pos = ehPosicionado(r);
    const g = geometria(r);
    const val = (k) => {
      const v = Fonte.valor(r.estado.attrs, k);
      if (v !== null) return /^-?[\d.]+(px)?$/.test(v) ? String(redondo(parseFloat(v))) : v;
      if (!pos) return "";
      if (k === "left") return String(redondo(g.left));
      if (k === "top") return String(redondo(g.top));
      if (k === "width") return String(redondo(g.width - g.extraW));
      return "";
    };
    const dica = { left: redondo(g.left), top: redondo(g.top), width: redondo(g.width - g.extraW), height: redondo(g.height - g.extraH) };
    const tamanhoLivre = pos || r.tipo === "img";
    const z = camadaDe(r);
    h += secao(esc(t("insp.sec.pos")), `<div class="ed-insp-grade2">` +
      campo("left", "x", val("left"), dica.left, !pos, "left=") +
      campo("top", "y", val("top"), dica.top, !pos, "top=") +
      campo("width", esc(t("insp.width")), val("width"), dica.width, !tamanhoLivre, t("insp.width.tip")) +
      campo("height", esc(t("insp.height")), val("height"), dica.height, !tamanhoLivre, t("insp.height.tip")) +
      "</div>" +
      (pos ? "" : `<p class="ed-insp-nota">${t("insp.flow")} ${botao("acao", "soltar", esc(t("bar.soltar")), t("insp.detach.tip"))}</p>`) +
      `<div class="ed-insp-linha">` + campo("z", esc(t("insp.layer")), z === null ? "" : String(z), "0", false, t("insp.layer.tip")) +
      botao("acao", "frente", esc(t("insp.front")), t("insp.front.tip")) + botao("acao", "tras", esc(t("insp.back")), t("insp.back.tip")) + "</div>");
    if (pos) h += secao(esc(t("insp.sec.align-to-slide")), htmlAlinhar(1, true));
    h += htmlForma(r) + htmlAparencia(r);
    if (r.tipo === "img" && !r.html) {
      const estilo = Fonte.valor(r.estado.attrs, "style");
      const op = Fonte.estiloProp(estilo, "object-position");
      const fit = getComputedStyle(r.el).objectFit;
      if (op !== null || fit === "cover" || fit === "none") {
        const [x, y] = posicaoDoObjeto(op || getComputedStyle(r.el).objectPosition);
        h += secao(esc(t("insp.sec.framing")), `<div class="ed-insp-grade2">` +
          campo("objx", "X %", x, "50", false, t("insp.objx.tip")) +
          campo("objy", "Y %", y, "50", false, t("insp.objy.tip")) + "</div>" +
          `<p class="ed-insp-nota">${t("insp.framing.note", { fit: esc(fit) })}</p>`);
      }
    }
    h += secao(esc(t("insp.sec.classes")), htmlClasses(Fonte.classes(r.estado.attrs), "classe", true));
    h += htmlEstilo();
    return h;
  }

  // ---- forma: traço, espessura e preenchimento ---------------------------------
  const corInput = (nome, valor, titulo) =>
    `<input type="color" class="ed-insp-cor" data-vivo="${nome}" value="${esc(valor)}" title="${esc(titulo)}">`;
  function htmlForma(r) {
    const forma = Fonte.formaDe(r.estado.attrs);
    if (!forma) return "";
    const VAR = Fonte.varsForma(r.estado.attrs);
    const cs = getComputedStyle(r.el);
    const cor = Fonte.varFormaDe(r.estado.attrs, "cor");
    const fundo = Fonte.varFormaDe(r.estado.attrs, "fundo");
    const esp = Fonte.varFormaDe(r.estado.attrs, "espessura");
    const temFundo = forma === "retangulo" || forma === "circulo";
    const semBorda = !!cor && transparente(cor);
    const semFundo = transparente(fundo);
    let h = `<div class="ed-insp-linha"><span class="ed-insp-rot">${esc(t("insp.stroke"))}</span>` +
      corInput("forma-cor", corHex(cor && !semBorda ? cor : cs.color), t("insp.stroke.tip", { v: VAR.cor })) +
      (temFundo ? chip("forma-sem-borda", "", t("insp.no-border"), semBorda, t("insp.no-border.tip")) : "") + "</div>";
    h += `<div class="ed-insp-linha">` + campo("forma-espessura", esc(t("insp.stroke-w")), esp ? String(parseFloat(esp)) : "", "4", false,
      t("insp.stroke-w.tip", { v: VAR.espessura })) + "</div>";
    if (temFundo) {
      h += `<div class="ed-insp-linha"><span class="ed-insp-rot">${esc(t("insp.fill"))}</span>` +
        corInput("forma-fundo", corHex(semFundo ? "#dbeafe" : fundo), t("insp.fill.tip", { v: VAR.fundo })) +
        chip("forma-fundo-transparente", "", t("insp.transparent"), semFundo, t("insp.transparent.tip")) + "</div>";
    }
    return secao(esc(t("insp.sec.shape", { forma: Fonte.nomeForma(forma) })), h);
  }
  // ---- aparência (qualquer bloco ou imagem): opacidade e rotação ---------------
  function htmlAparencia(r) {
    const estilo = Fonte.valor(r.estado.attrs, "style");
    const op = Fonte.opacidadeDe(estilo);
    const rot = Fonte.rotacaoDe(estilo);
    return secao(esc(t("insp.sec.appearance")),
      `<div class="ed-insp-linha"><span class="ed-insp-rot">${esc(t("insp.opacity"))}</span>` +
      `<input type="range" class="ed-insp-faixa" min="0" max="100" step="1" data-vivo="opacidade" value="${op}" title="${esc(t("insp.opacity.tip"))}">` +
      `<span class="ed-insp-num" data-mostra="opacidade">${op}%</span></div>` +
      `<div class="ed-insp-linha"><span class="ed-insp-rot">${esc(t("insp.rotation"))}</span>` +
      `<input type="range" class="ed-insp-faixa" min="-180" max="180" step="1" data-vivo="rotacao" value="${rot}" title="${esc(t("insp.rotation.tip"))}">` +
      `<span class="ed-insp-num" data-mostra="rotacao">${rot}°</span></div>` +
      `<div class="ed-insp-linha">` + campo("rotacao", esc(t("insp.degrees")), rot ? String(rot) : "", "0", false, t("insp.degrees.tip")) +
      botao("rotacao-zero", null, "0°", t("insp.no-rotation"), rot ? "" : "disabled") + "</div>");
  }
  // ---- copiar e colar estilo ---------------------------------------------------
  function htmlEstilo() {
    return secao(esc(t("insp.sec.style")), `<div class="ed-insp-grade2">` +
      botao("acao", "copiarEstilo", esc(t("insp.copy-style")), t("insp.copy-style.tip")) +
      botao("acao", "colarEstilo", esc(t("insp.paste-style")), t("insp.paste-style.tip"), E.estiloCopiado ? "" : "disabled") +
      "</div>");
  }
  // um controle "ao vivo" (cor, opacidade, rotação)
  function aplicarVivo(c, final) {
    const r = unico();
    if (!ehBlocoOuImagem(r)) return;
    const v = c.value;
    const nome = c.dataset.vivo;
    const VAR = Fonte.varsForma(r.estado.attrs);
    const mostrar = (txt) => { const m = $(`[data-mostra="${nome}"]`, insp); if (m) m.textContent = txt; };
    if (nome === "forma-cor") estiloAoVivo(r, (s) => Fonte.estiloCom(s, VAR.cor, v), final, t("insp.msg.stroke", { v }));
    else if (nome === "forma-fundo") estiloAoVivo(r, (s) => Fonte.estiloCom(s, VAR.fundo, v), final, t("insp.msg.fill", { v }));
    else if (nome === "opacidade") { mostrar(v + "%"); estiloAoVivo(r, (s) => Fonte.comOpacidade(s, Number(v)), final, t("insp.msg.opacity", { v })); }
    else if (nome === "rotacao") { mostrar(v + "°"); estiloAoVivo(r, (s) => Fonte.comRotacao(s, Number(v)), final, Number(v) ? t("insp.msg.rotation", { v }) : t("insp.msg.no-rotation")); }
  }

  // "30% 70%", "left top", "center"… -> ["30", "70"] (vazio se não for %)
  function posicaoDoObjeto(v) {
    const nomes = { left: "0", top: "0", center: "50", right: "100", bottom: "100" };
    const p = String(v || "").trim().split(/\s+/).filter(Boolean).map((x) => (nomes[x] !== undefined ? nomes[x] : /^-?[\d.]+%$/.test(x) ? String(+parseFloat(x).toFixed(2)) : ""));
    if (p.length === 1) p.push("50");
    return [p[0] || "", p[1] || ""];
  }

  // chips das classes de sempre + as que o elemento tem (com ×) + campo livre
  function htmlClasses(atuais, alvo, rapidas) {
    let h = "";
    if (rapidas) {
      h += `<div class="ed-insp-chips">` + CLASSES_RAPIDAS.map(([c, dica]) => chip(alvo + "-alternar", c, "." + c, atuais.includes(c), t(dica))).join("") + "</div>";
    }
    const outras = rapidas ? atuais.filter((c) => !CLASSES_RAPIDAS.some(([x]) => x === c)) : atuais;
    h += outras.length
      ? `<div class="ed-insp-chips">` + outras.map((c) => `<span class="ed-chip ed-ativo ed-chip-fixo">.${esc(c)}` +
        `<button data-cmd="${alvo}-tirar" data-valor="${esc(c)}" title="${esc(t("insp.class.remove.tip", { c }))}">×</button></span>`).join("") + "</div>"
      : (rapidas ? "" : `<p class="ed-insp-nota">${esc(t("insp.no-classes"))}</p>`);
    h += `<div class="ed-insp-linha">` + campo(alvo + "+", esc(t("insp.class.new")), "", t("insp.class.placeholder"), false, t("insp.class.new.tip")) + "</div>";
    return h;
  }

  // ---- slide atual: atributos do cabeçalho ----------------------------------
  // classes de layout: as dos cabeçalhos dos modelos (+ Slide) e, depois, as
  // usadas nos cabeçalhos deste .qmd; data-state: os valores já usados
  function usosNosCabecalhos() {
    const layouts = new Map(), estados = new Set();
    const dosModelos = new Set();
    const ver = (l, modelo) => {
      const tit = Fonte.titulo(l);
      if (!tit) return;
      for (const c of Fonte.classes(tit.tokens)) { layouts.set(c, (layouts.get(c) || 0) + 1); if (modelo) dosModelos.add(c); }
      for (const s of String(Fonte.valor(tit.tokens, "data-state") || "").split(/\s+/)) if (s) estados.add(s);
    };
    if (MODELOS && MODELOS.lista) for (const m of MODELOS.lista) { const l = (m.linhas || []).find((x) => /^#/.test(x)); if (l) ver(l, true); }
    for (const h of Fonte.linhasDeSlide(linhas)) ver(linhas[h], false);
    document.querySelectorAll(".reveal .slides section[data-state]").forEach((s) => { for (const x of s.getAttribute("data-state").split(/\s+/)) if (x) estados.add(x); });
    const lista = [...layouts.keys()].sort((a, b) => (dosModelos.has(b) - dosModelos.has(a)) || a.localeCompare(b));
    return { lista, dosModelos, estados: [...estados].sort() };
  }

  function htmlSlide(rs) {
    const sec = slideAtual();
    const n = sec && window.Reveal ? Reveal.getIndices(sec).h + 1 : "";
    let h = `<p class="ed-insp-titulo">${esc(t("insp.slide.current"))}${n ? " (" + n + ")" : ""}</p>`;
    if (!rs) {
      return h + `<p class="ed-insp-nota">${esc(sec && sec.classList.contains("ed-slide-novo") ? t("insp.slide.new") : t("act.slide-unlinked"))}</p>` +
        `<p class="ed-insp-nota">${esc(t("insp.slide.hint"))}</p>`;
    }
    if (!temCabecalho(rs)) {
      const estado = rs.sec && rs.sec.getAttribute("data-state");
      return h + `<p class="ed-insp-aviso">${t("insp.slide.no-heading")}</p>` +
        (estado ? `<p class="ed-insp-nota">data-state: <code>${esc(estado)}</code></p>` : "");
    }
    const tk = rs.estado.attrs;
    const atuais = Fonte.classes(tk);
    const usos = usosNosCabecalhos();
    const linhaNova = Fonte.montarTitulo(linhas[rs.ini], rs.estado.corpo, tk);
    h += `<pre class="ed-insp-cabecalho">${esc(linhaNova)}</pre>`;
    h += secao(esc(t("insp.sec.slide-classes")), htmlClasses(atuais, "slide-classe", false));
    if (usos.lista.length) {
      let l = `<div class="ed-insp-chips">` + usos.lista.map((c) => chip("slide-classe-alternar", c, "." + c, atuais.includes(c),
        usos.dosModelos.has(c) ? t("insp.layout.from-template") : t("insp.layout.from-file"))).join("") + "</div>";
      const deModelos = usos.lista.filter((c) => usos.dosModelos.has(c));
      if (deModelos.length) {
        l += `<label class="ed-insp-campo ed-insp-largo"><span>${esc(t("insp.layout.switch"))}</span><select data-cmd="slide-layout">` +
          `<option value="">${esc(t("insp.layout.choose"))}</option>` + deModelos.map((c) => `<option value="${esc(c)}">.${esc(c)}</option>`).join("") +
          `<option value="-">${esc(t("insp.layout.none"))}</option></select></label>` +
          `<p class="ed-insp-nota">${esc(t("insp.layout.note"))}</p>`;
      }
      h += secao(esc(t("insp.sec.layouts")), l);
    }
    const estado = Fonte.valor(tk, "data-state") || "";
    const palavrasEstado = estado.split(/\s+/).filter(Boolean);
    const sugestoes = [...new Set([...usos.estados, ...palavrasEstado])];
    h += secao("data-state", `<div class="ed-insp-linha">` + campo("slide-estado", esc(t("insp.state.value")), estado, t("insp.state.none"), false, t("insp.state.tip")) + "</div>" +
      (sugestoes.length ? `<div class="ed-insp-chips">` + sugestoes.map((s) => chip("slide-estado-alternar", s, s, palavrasEstado.includes(s), t("insp.state.toggle"))).join("") + "</div>" : "") +
      `<p class="ed-insp-nota">${t("insp.state.note")}</p>`);
    return h;
  }

  // ---- aplicar ---------------------------------------------------------------
  // muda os atributos de um elemento num passo de desfazer
  function mudarAttrs(r, f, msg) {
    const antes = antesDe([r]);
    r.estado.attrs = f(r.estado.attrs.slice());
    pintar(r);
    confirmar(antes);
    desenharSelecao();
    atualizarBarra();
    if (msg) mensagem(msg, "info");
  }
  // muda os atributos {…} do cabeçalho do slide (só "#"/"##": num slide que
  // começa em "---" não há onde pô-los, e nada muda)
  function mudarCabecalho(rs, f, msg) {
    if (!temCabecalho(rs)) {
      mensagem(t("insp.msg.no-heading"), "aviso");
      return false;
    }
    const antes = antesDe([rs]);
    rs.estado.attrs = f(rs.estado.attrs.slice());
    pintar(rs);
    confirmar(antes);
    atualizarBarra();
    if (msg) mensagem(msg, "info");
    return true;
  }
  const classesDigitadas = (s) => String(s || "").split(/[\s,]+/).map((c) => c.replace(/^\./, "")).filter(Boolean);
  // volta ao fluxo do slide: sem .absolute e sem posição
  const semPosicao = (tk) => ["left", "top", "right", "bottom"].reduce((x, k) => Fonte.definir(x, k, null), Fonte.tirarClasse(tk, "absolute"));
  const listaClasses = (cs) => cs.map((x) => "." + x).join(" ");

  function alternarClasse(r, c) {
    const tem = Fonte.temClasse(r.estado.attrs, c);
    if (c === "absolute") {
      if (!tem) { acoes.soltar(); return; }
      mudarAttrs(r, semPosicao, t("insp.msg.back-to-flow"));
      return;
    }
    if (c === "r-stretch" && !tem) {
      // .r-stretch só vale para o que segue o fluxo; numa imagem, a altura é a que sobra no slide
      mudarAttrs(r, (tk) => {
        tk = Fonte.porClasse(semPosicao(tk), "r-stretch");
        if (r.tipo === "img") { tk = Fonte.definir(tk, "width", null); tk = Fonte.definir(tk, "height", null); }
        return tk;
      }, t("insp.msg.r-stretch"));
      return;
    }
    mudarAttrs(r, (tk) => (tem ? Fonte.tirarClasse(tk, c) : Fonte.porClasse(tk, c)), t(tem ? "insp.msg.class-off" : "insp.msg.class-on", { c: "." + c }));
  }

  function executarNoInspetor(cmd, valor) {
    const r = unico();
    const rs = (r && r.tipo === "titulo") ? r : regDoSlide(slideAtual());
    if (cmd === "acao") { if (acoes[valor]) acoes[valor](); return; }
    if (cmd === "alinhar") { alinharSelecao(valor); return; }
    if (cmd === "distribuir") { distribuirSelecao(valor); return; }
    if (cmd === "igualar") { igualarSelecao(valor); return; }
    if (cmd === "classe-alternar" && r) { alternarClasse(r, valor); return; }
    if (cmd === "rotacao-zero" && r) { mudarEstilo(r, (s) => Fonte.comRotacao(s, 0), t("insp.msg.no-rotation")); return; }
    if (cmd === "forma-sem-borda" && r) {
      const VAR = Fonte.varsForma(r.estado.attrs);
      const atual = Fonte.varFormaDe(r.estado.attrs, "cor");
      const sem = !!atual && transparente(atual);
      mudarEstilo(r, (s) => Fonte.estiloCom(s, VAR.cor, sem ? null : "transparent"), sem ? t("insp.msg.border-back") : t("insp.msg.no-border"));
      return;
    }
    if (cmd === "forma-fundo-transparente" && r) {
      const VAR = Fonte.varsForma(r.estado.attrs);
      const atual = Fonte.varFormaDe(r.estado.attrs, "fundo");
      const entrada = $('[data-vivo="forma-fundo"]', insp);
      if (transparente(atual)) mudarEstilo(r, (s) => Fonte.estiloCom(s, VAR.fundo, entrada ? entrada.value : "#dbeafe"), t("insp.msg.fill-on"));
      else mudarEstilo(r, (s) => Fonte.estiloCom(s, VAR.fundo, null), t("insp.msg.fill-off"));
      return;
    }
    if (cmd === "classe-tirar" && r) {
      if (valor === "absolute") alternarClasse(r, "absolute");
      else mudarAttrs(r, (tk) => Fonte.tirarClasse(tk, valor), t("insp.msg.class-off", { c: "." + valor }));
      return;
    }
    if (!rs) return;
    if (cmd === "slide-classe-alternar" || cmd === "slide-classe-tirar") {
      const tem = Fonte.temClasse(rs.estado.attrs, valor);
      mudarCabecalho(rs, (tk) => (tem ? Fonte.tirarClasse(tk, valor) : Fonte.porClasse(tk, valor)),
        t(tem ? "insp.msg.slide-class-off" : "insp.msg.slide-class-on", { c: "." + valor }));
      return;
    }
    if (cmd === "slide-layout") {
      if (!valor) return;
      const { lista, dosModelos } = usosNosCabecalhos();
      const layouts = lista.filter((c) => dosModelos.has(c));
      mudarCabecalho(rs, (tk) => {
        for (const c of layouts) tk = Fonte.tirarClasse(tk, c);
        return valor === "-" ? tk : Fonte.porClasse(tk, valor);
      }, valor === "-" ? t("insp.msg.no-layout") : t("insp.msg.layout", { c: "." + valor }));
      return;
    }
    if (cmd === "slide-estado-alternar") {
      const atual = String(Fonte.valor(rs.estado.attrs, "data-state") || "").split(/\s+/).filter(Boolean);
      const novo = atual.includes(valor) ? atual.filter((x) => x !== valor) : [...atual, valor];
      mudarCabecalho(rs, (tk) => Fonte.definir(tk, "data-state", novo.length ? novo.join(" ") : null),
        `data-state: ${novo.join(" ") || t("insp.state.none")}.`);
    }
  }

  // um campo do painel (Enter ou ao sair dele)
  function aplicarCampo(c) {
    const nome = c.dataset.campo;
    const s = c.value.trim();
    if (s === (c.dataset.valor || "")) return;
    c.dataset.valor = s; // não aplica de novo no blur que vem depois do Enter
    const r = unico();
    const rs = (r && r.tipo === "titulo") ? r : regDoSlide(slideAtual());
    const recusar = (msg) => { mensagem(msg, "erro"); inspSujo = true; };
    if (nome === "slide-classe+" || nome === "slide-estado") {
      if (!rs) return;
      if (nome === "slide-estado") {
        if (/["{}]/.test(s)) return recusar(t("insp.err.state"));
        mudarCabecalho(rs, (tk) => Fonte.definir(tk, "data-state", s || null), s ? `data-state: ${s}.` : t("insp.msg.state-off"));
        return;
      }
      const cs = classesDigitadas(s);
      if (!cs.length) return;
      if (!cs.every((x) => RE_CLASSE.test(x))) return recusar(t("insp.err.class"));
      mudarCabecalho(rs, (tk) => cs.reduce((x, k) => Fonte.porClasse(x, k), tk), t("insp.msg.slide-class-on", { c: listaClasses(cs) }));
      return;
    }
    if (!r || !(r.tipo === "div" || r.tipo === "img")) return;
    if (nome === "classe+") {
      const cs = classesDigitadas(s);
      if (!cs.length) return;
      if (!cs.every((x) => RE_CLASSE.test(x))) return recusar(t("insp.err.class"));
      if (cs.includes("absolute") && !ehPosicionado(r)) { acoes.soltar(); cs.splice(cs.indexOf("absolute"), 1); if (!cs.length) return; }
      mudarAttrs(r, (tk) => cs.reduce((x, k) => Fonte.porClasse(x, k), tk), t("insp.msg.class-on", { c: listaClasses(cs) }));
      return;
    }
    if (nome === "rotacao") {
      const g = s === "" ? 0 : Number(s.replace(",", "."));
      if (!Number.isFinite(g) || g < -180 || g > 180) return recusar(t("insp.err.rotation"));
      mudarEstilo(r, (x) => Fonte.comRotacao(x, g), g ? t("insp.msg.rotation", { v: Fonte.rotacaoDe(Fonte.comRotacao("", g)) }) : t("insp.msg.no-rotation"));
      return;
    }
    if (nome === "forma-espessura") {
      const n = s === "" ? null : Number(s.replace(",", "."));
      if (n !== null && (!Number.isFinite(n) || n < 0 || n > 200)) return recusar(t("insp.err.stroke"));
      const VAR = Fonte.varsForma(r.estado.attrs);
      mudarEstilo(r, (x) => Fonte.estiloCom(x, VAR.espessura, n === null ? null : n + "px"), n === null ? t("insp.msg.stroke-default") : t("insp.msg.stroke-w", { n }));
      return;
    }
    if (nome === "z") {
      const z = s === "" ? 0 : Number(s);
      if (!Number.isInteger(z)) return recusar(t("insp.err.layer"));
      definirCamada(r, z);
      return;
    }
    if (nome === "objx" || nome === "objy") {
      const x = $('[data-campo="objx"]', insp).value.trim(), y = $('[data-campo="objy"]', insp).value.trim();
      const num = (v) => v === "" || /^-?\d+(?:[.,]\d+)?$/.test(v);
      if (!num(x) || !num(y)) return recusar(t("insp.err.objpos"));
      const op = x === "" && y === "" ? null : `${(x || "50").replace(",", ".")}% ${(y || "50").replace(",", ".")}%`;
      mudarAttrs(r, (tk) => Fonte.definir(tk, "style", Fonte.estiloCom(Fonte.valor(tk, "style"), "object-position", op)),
        op ? `object-position: ${op}.` : t("insp.msg.objpos-off"));
      return;
    }
    if (["left", "top", "width", "height"].includes(nome)) {
      let v;
      const n = s.replace(",", ".");
      if (s === "") v = null;
      else if (/^-?\d+(?:\.\d+)?$/.test(n)) v = comUnidade(r.estado.attrs, nome, parseFloat(n));
      else if (/^-?\d+(?:\.\d+)?(?:px|%|em|rem|vw|vh|pt)$/.test(n)) v = n;
      else return recusar(t("insp.err.value", { nome }));
      if ((nome === "left" || nome === "top") && !ehPosicionado(r)) return recusar(t("insp.err.flow"));
      mudarAttrs(r, (tk) => {
        tk = Fonte.definir(tk, nome, v);
        if (v !== null && nome === "left") tk = Fonte.definir(tk, "right", null);
        if (v !== null && nome === "top") tk = Fonte.definir(tk, "bottom", null);
        return tk;
      }, v === null ? t("insp.msg.attr-off", { nome }) : `${nome}=${v}.`);
    }
  }
  // [src/salvar.js] Salvar: montar as mudanças e gravar no .qmd (em duas etapas).
  // =========================================================================
  // Salvar
  // =========================================================================
  function linhasNovas(r) {
    if (["tabela", "texto", "lista", "citacao"].includes(r.tipo)) return Fonte.linhasDe(r.estado.corpo || "");
    if (r.tipo === "slide") {
      const ls = Fonte.linhasDe(r.estado.corpo || "");
      while (ls.length && Fonte.vazia(ls[ls.length - 1])) ls.pop();
      while (ls.length && Fonte.vazia(ls[0])) ls.shift();
      return ls;
    }
    if (r.tipo === "img") {
      return [Fonte.montarImagem({ alt: r.alt || "", src: r.estado.src || r.srcFonte, titulo: "", chaves: true }, r.estado.attrs)];
    }
    // bloco sem nada dentro (uma forma): só a abertura e o fechamento
    const corpo = r.estado.corpo ? Fonte.linhasDe(r.estado.corpo) : [];
    let colons = 3;
    for (const l of corpo) { const m = /^\s*(:{3,})/.exec(l); if (m) colons = Math.max(colons, m[1].length + 1); }
    const c = ":".repeat(colons);
    return [`${c} {${Fonte.escrever(r.estado.attrs)}}`, ...corpo, c];
  }

  function trecho(r) { return { ini: r.ini, fim: r.fim, bloco: linhas.slice(r.ini, r.fim + 1) }; }

  function montarMudancas() {
    const mudancas = [];
    for (const r of E.regs.values()) {
      if (!mudou(r)) continue;
      const st = r.estado, o = r.orig;
      if (r.novo) {
        const a = r.ancora;
        const ancora = a.slide ? { ini: a.slide.ini, bloco: [linhas[a.slide.ini]], slide: true, antes: !!a.antes } : (() => { const tr = trecho(a.reg); return { ini: tr.ini, bloco: tr.bloco }; })();
        mudancas.push({ tipo: "inserir", id: r.id, ordem: r.ordem, peso: r.tipo === "slide" ? 1 : 0, ancora, novas: linhasNovas(r) });
        continue;
      }
      const base = trecho(r);
      if (st.apagado) {
        if (r.tipo === "img") {
          const l = linhas[r.ini];
          const im = Fonte.imagens(l)[r.k];
          const sozinha = im && (l.slice(0, im.ini) + l.slice(im.fim)).trim() === "";
          if (!sozinha) {
            mudancas.push({ tipo: "linha", id: r.id, ini: r.ini, bloco: [l], nova: (x) => {
              const i2 = Fonte.imagens(x)[r.k];
              return i2 ? (x.slice(0, i2.ini) + x.slice(i2.fim)).replace(/ {2,}/g, " ") : x;
            } });
            continue;
          }
        }
        mudancas.push({ tipo: "apagar", id: r.id, ...base });
        continue;
      }
      const attrsMudaram = Fonte.escrever(st.attrs) !== Fonte.escrever(o.attrs);
      if (attrsMudaram && r.tipo === "div") {
        mudancas.push({ tipo: "linha", id: r.id, ini: r.ini, bloco: [linhas[r.ini]], nova: (x) => { const c = Fonte.cerca(x); return c ? c.montar(st.attrs) : x; } });
      }
      const srcMudou = r.tipo === "img" && (st.src || null) !== (o.src || null);
      if ((attrsMudaram || srcMudou) && r.tipo === "img") {
        mudancas.push({ tipo: "linha", id: r.id, ini: r.ini, bloco: [linhas[r.ini]], nova: (x) => {
          const im = Fonte.imagens(x)[r.k];
          return im ? x.slice(0, im.ini) + Fonte.montarImagem(im, st.attrs, st.src || undefined) + x.slice(im.fim) : x;
        } });
      }
      if (r.tipo === "titulo") {
        // texto e atributos {...} do cabeçalho numa mudança só
        const textoMudou = st.corpo !== null && st.corpo !== corpoDaFonte(r);
        if (textoMudou || attrsMudaram) {
          mudancas.push({ tipo: "titulo", id: r.id, ini: r.ini, bloco: [linhas[r.ini]],
            texto: textoMudou ? st.corpo : null, tokens: attrsMudaram ? st.attrs.slice() : null });
        }
        continue;
      }
      if (st.corpo !== null && st.corpo !== corpoDaFonte(r)) {
        if (r.tipo === "div") mudancas.push({ tipo: "corpo", id: r.id, ...base, novas: Fonte.linhasDe(st.corpo) });
        else mudancas.push({ tipo: "trocar", id: r.id, ...base, novas: Fonte.linhasDe(st.corpo) });
      }
    }
    return mudancas;
  }

  // ---- gravação em duas etapas ------------------------------------------------
  // 1. planejarGravacao(): monta o texto novo do .qmd sem mexer em nada do
  //    editor (fonte, linhas, registros, desfazer).
  // 2. Só depois que o arquivo foi gravado (await close()), concluirGravacao()
  //    faz o que foi gravado valer como o original.
  // Se a gravação falhar, nada muda: as alterações continuam pendentes e o
  // Ctrl+Z continua funcionando.
  function planejarGravacao(base) {
    const mudancas = montarMudancas();
    const acompanhar = [...E.regs.values()].filter((r) => !r.novo && !r.perdido).map((r) => ({ id: r.id, ...trecho(r) }));
    const res = Fonte.aplicar(base, mudancas, acompanhar);
    // a ordem nova dos slides (também acerta a posição de slides novos que
    // você moveu), aplicada sobre o texto já com as mudanças
    const reord = Fonte.reordenar(Fonte.linhasDe(res.texto), ordemNoTexto(res));
    const texto = reord ? reord.linhas.join(Fonte.eolDe(res.texto)) : res.texto;
    // retrato de cada registro, para saber depois o que mudou enquanto gravava
    const estados = new Map([...E.regs.values()].map((r) => [r, JSON.stringify(r.estado)]));
    return { base, mudancas, res, reord, texto, estados, ordemIds: unidades().map(idUnidade) };
  }

  // estado "como está no disco" de um registro que acabou de ser gravado
  function normalizarGravado(r, st) {
    if (r.tipo !== "slide") st.attrs = estadoInicial(r).attrs;
    st.corpo = null;
    return st;
  }

  // Depois de gravar: o que foi para o disco passa a valer como "original".
  // Ficam pendentes (com o estado e os passos de desfazer):
  //   - os registros cuja mudança foi recusada por Fonte.aplicar (falhas);
  //   - os que você mexeu enquanto o arquivo era gravado.
  function assentar(plano) {
    const res = plano.res;
    const falhos = new Set(res.falhas.map((m) => E.regs.get(m.id)).filter(Boolean));
    const mexidos = new Set([...E.regs.values()].filter((r) => plano.estados.has(r) && JSON.stringify(r.estado) !== plano.estados.get(r)));
    const planejado = (r) => JSON.parse(plano.estados.get(r));
    fonte = res.texto;
    linhas = Fonte.linhasDe(fonte);
    const titulos = [], slidesNovos = [], saiu = new Set();
    for (const r of [...E.regs.values()]) {
      const falhou = falhos.has(r), mexido = mexidos.has(r);
      const fixo = !falhou && !mexido; // vai ficar exatamente como foi gravado
      // o que está na página passa a ser o "original" (desfazer uma edição
      // futura volta a ele, não ao que o Quarto gerou antes de gravar)
      if (fixo && r.estado.corpo !== null && r.filhosOriginais) r.filhosOriginais = null;
      if ((r.tipo === "tabela" || r.tipo === "tabela-r") && fixo) r.notaSalva = r.notaEl && !r.estado.apagado ? r.notaEl.innerHTML : null;
      if (r.novo) {
        const p = res.inseridos.get(r.id);
        if (!p) {
          // não foi para o disco: se está apagado, sai; senão, continua pendente
          if (r.estado.apagado && !falhou) {
            E.regs.delete(r.id); saiu.add(r);
            if (r.el) r.el.remove();
            if (r.notaEl) r.notaEl.remove();
            if (r.lugar) r.lugar.remove();
          }
          continue;
        }
        r.novo = false;
        if (r.tipo !== "slide") r.clonado = undefined; // o que está na página passa a valer
        r.ini = p.ini; r.fim = p.fim; r.k = 0;
        if (r.tipo === "img") { const im = Fonte.imagens(linhas[r.ini])[0]; r.srcFonte = im ? im.src : r.srcFonte; }
        if (r.tipo === "slide") {
          // agora o slide existe no .qmd: dá para acrescentar texto e imagem nele
          r.el.dataset.edSlide = String(r.ini);
          slidesNovos.push(r);
        }
        if (mexido) r.orig = normalizarGravado(r, planejado(r));
        else { r.estado.corpo = null; r.orig = clonar(r.estado); }
        continue;
      }
      const p = res.posicoes.get(r.id);
      if (!p) {
        if (r.estado.apagado && !falhou) { E.regs.delete(r.id); saiu.add(r); continue; }
        r.perdido = true; // não está mais no .qmd do jeito esperado
        continue;
      }
      r.ini = p.ini; r.fim = p.fim;
      if (r.tipo === "titulo") { if (r.sec) r.sec.dataset.edSlide = String(r.ini); titulos.push(r); }
      if (falhou) continue;
      if (mexido) { r.orig = normalizarGravado(r, planejado(r)); continue; }
      normalizarGravado(r, r.estado);
      r.orig = clonar(r.estado);
    }
    renomearTitulos(titulos);
    for (const r of slidesNovos) {
      const idT = "s" + r.ini;
      if (E.regs.has(idT)) continue;
      const rt = { id: idT, tipo: "titulo", ini: r.ini, fim: r.ini, k: 0, el: null, sec: r.el };
      rt.estado = estadoInicial(rt);
      rt.orig = clonar(rt.estado);
      // a <section> já tem as classes do markdown (pintarSlide): valem como pintadas
      rt.classesPintadas = Fonte.classes(rt.estado.attrs);
      E.regs.set(idT, rt);
    }
    // desfazer/refazer: só os passos do que continua pendente
    const fica = (r) => !saiu.has(r) && E.regs.get(r.id) === r && (falhos.has(r) || mexidos.has(r) || !plano.estados.has(r));
    const filtrar = (pilha) => pilha.map((passo) => passo.filter(([r]) => fica(r))).filter((passo) => passo.length);
    E.pilha = filtrar(E.pilha);
    E.refeitos = filtrar(E.refeitos);
  }

  function concluirGravacao(plano) {
    assentar(plano);
    assentarOrdem(plano);
    if (fonte !== plano.texto) console.warn("slide-editor: the settled text differs from the saved one; render again.");
    atualizarBarra();
    coletarUrls();
  }

  // nome curto do que uma mudança altera (para as mensagens)
  function nomeDoRegistro(r) {
    if (!r) return t("save.change");
    const forma = r.estado && r.estado.attrs && Fonte.formaDe(r.estado.attrs);
    if (forma) return t("desc.shape", { forma: Fonte.nomeForma(forma) }) + (r.novo ? t("save.new-f") : "");
    const cls = Fonte.classes((r.estado && r.estado.attrs) || []).filter((c) => c !== "absolute").map((c) => "." + c).join(" ");
    return (r.html ? "HTML" : nomeTipo(r.tipo)) + (r.novo ? t("save.new-m") : "") + (cls ? " " + cls : "");
  }
  function descreverFalhas(plano) {
    return plano.res.falhas.map((m) => {
      const ehInsercao = m.tipo === "inserir";
      const ini = ehInsercao ? m.ancora.ini : m.ini;
      const amostra = ((ehInsercao ? m.novas : m.bloco) || []).find((l) => !Fonte.vazia(l)) || "";
      return {
        oQue: nomeDoRegistro(E.regs.get(m.id)),
        linha: Number.isFinite(ini) ? ini + 1 : null,
        amostra: amostra.trim().length > 90 ? amostra.trim().slice(0, 89) + "…" : amostra.trim(),
        motivo: m.falhou,
      };
    });
  }
  const nomeDaCopia = () => {
    const d = new Date(), z = (n) => String(n).padStart(2, "0");
    return D.arquivo.replace(/\.qmd$/i, "") + `.${t("save.copy-name")}-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.qmd`;
  };

  // Diálogo: o que não foi para o .qmd e por quê
  async function mostrarFalhas(falhas, texto, onde) {
    const esc = Fonte.escaparHtml;
    const lista = "<ul class=\"ed-falhas\">" + falhas.map((f) =>
      `<li><b>${esc(f.oQue)}</b>${f.linha ? esc(t("save.line", { n: f.linha })) : ""}: ${esc(f.motivo || t("save.rejected"))}` +
      (f.amostra ? `<code>${esc(f.amostra)}</code>` : "") + "</li>").join("") + "</ul>";
    const escolha = await perguntar(tn("save.pending", falhas.length), t("save.pending.text", { onde }), [
        { valor: "baixar", rotulo: t("save.download-saved") },
        { valor: null, rotulo: t("ui.close"), principal: true },
      ], lista);
    if (escolha === "baixar") baixarTexto(texto, nomeDaCopia());
  }

  // a gravação no disco falhou (arquivo bloqueado, sem permissão…): nada do
  // editor mudou; oferece tentar de novo ou baixar o que seria gravado
  async function erroAoGravar(e, onde, plano) {
    console.error("slide-editor: error while saving", e);
    const motivos = {
      NoModificationAllowedError: t("save.err.locked"),
      NotAllowedError: t("save.err.permission"),
      NotFoundError: t("save.err.notfound"),
      NotReadableError: t("save.err.unreadable"),
      QuotaExceededError: t("save.err.quota"),
      InvalidStateError: t("save.err.changed"),
    };
    const motivo = (e && motivos[e.name]) || (e && e.message) || String(e);
    mensagem(t("save.failed.msg", { onde, motivo }), "erro", true);
    const opcoes = [{ valor: "tentar", rotulo: t("save.retry"), principal: true }];
    if (plano) opcoes.push({ valor: "baixar", rotulo: t("save.download") });
    opcoes.push({ valor: null, rotulo: t("ui.close") });
    const escolha = await perguntar(t("save.failed.title"),
      t("save.failed.text", { onde, motivo }) + (plano ? t("save.failed.download") : ""), opcoes);
    if (escolha === "baixar") baixarTexto(plano.texto, nomeDaCopia());
    if (escolha === "tentar") { gravando = false; return await salvar(); }
    mensagem(t("save.still-pending"), "aviso", true);
    return false;
  }

  async function gravarNoDisco(alca, texto) {
    const w = await alca.createWritable();
    try {
      await w.write(texto);
      await w.close(); // só aqui o arquivo é substituído
    } catch (e) {
      try { await w.abort(); } catch { /* já fechado */ }
      throw e;
    }
  }

  let gravando = false;
  async function salvar() {
    if (gravando) { mensagem(t("save.busy"), "info"); return false; }
    fecharPopup(true);
    if (!montarMudancas().length && !ordemMudou()) { mensagem(t("save.nothing"), "info"); return true; }
    gravando = true;
    try { return await gravar(); } finally { gravando = false; }
  }

  async function gravar() {
    if (!TEM_PASTAS && !E.qmd) {
      // Firefox: baixa o .qmd inteiro
      const plano = planejarGravacao(fonte);
      const falhas = descreverFalhas(plano);
      baixarTexto(plano.texto, D.arquivo);
      concluirGravacao(plano);
      mensagem(t("save.downloaded", { arquivo: D.arquivo }), "aviso");
      if (falhas.length) mostrarFalhas(falhas, plano.texto, t("save.downloaded-file"));
      return false;
    }

    const alca = await alcaDoQmd(true);
    if (!alca) return false;
    const caminho = [...(E.qmdPartes || []), D.arquivo].join("/");
    let plano = null;
    try {
      const base = await (await alca.getFile()).text();
      plano = planejarGravacao(base);
      if (plano.texto !== base) await gravarNoDisco(alca, plano.texto);
    } catch (e) {
      return await erroAoGravar(e, caminho, plano);
    }
    // gravado: agora sim o editor passa a considerar isso o original
    const falhas = descreverFalhas(plano);
    concluirGravacao(plano);
    if (falhas.length) {
      mensagem(t("save.partial", { caminho, pendentes: tn("save.pending", falhas.length) }), "erro", true);
      mostrarFalhas(falhas, plano.texto, caminho);
      return false;
    }
    mensagem(t("save.done", { caminho }), "ok");
    return true;
  }

  // [src/renderizar.js] Renderizar pelo preview do Positron.
  // =========================================================================
  // Renderizar
  // =========================================================================
  // O navegador não roda o Quarto, mas o preview do Positron (quarto preview)
  // tem um endereço que manda renderizar de novo: /quarto-render/. Funciona
  // quando os slides estão abertos por ele (http://localhost:porta/...);
  // quando termina, o próprio preview recarrega a página.
  const CHAVE_REABRIR = "slide-editor:reabrir";
  let renderizando = false;
  async function renderizar() {
    if (renderizando) return;
    fecharPopup(true);
    const local = /^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
    const semPreview = () => mensagem(t("render.no-preview"), "aviso");
    if (!local) { semPreview(); return; }
    if (pendentes()) {
      if (!TEM_PASTAS && !E.qmd) { mensagem(t("render.no-fs"), "aviso"); return; }
      if (!(await salvar())) return;
    }
    renderizando = true;
    const botao = $('button[data-acao="renderizar"]', barra);
    const pagina = location.origin + location.pathname;
    // versão do .html no servidor: ETag e Last-Modified (que mudam mesmo
    // quando o tamanho em bytes fica igual) e, se o servidor não manda esses
    // cabeçalhos, o content-length. null: não deu para perguntar.
    const versao = async () => {
      try {
        const r = await fetch(pagina, { method: "HEAD", cache: "no-store" });
        if (!r.ok) return null;
        const tam = Number(r.headers.get("content-length"));
        return {
          assinatura: [r.headers.get("etag") || "", r.headers.get("last-modified") || "", Number.isFinite(tam) ? tam : ""].join("|"),
          tam: Number.isFinite(tam) && tam > 0 ? tam : null,
        };
      } catch (e) { return null; }
    };
    const v0 = await versao();
    let resposta = "";
    try {
      const r = await fetch(location.origin + "/quarto-render/", { cache: "no-store" });
      resposta = r.ok ? (await r.text()).trim() : "";
    } catch (e) { resposta = ""; }
    if (resposta !== "rendered") { renderizando = false; semPreview(); return; }
    if (botao) { botao.disabled = true; botao.textContent = t("render.running"); }
    mensagem(t("render.running.msg"), "info", true);
    // O preview do Positron nem sempre avisa a página quando termina. Durante
    // a renderização o .html é regravado (às vezes passando por versões
    // pequenas, sem os recursos embutidos); quando a versão muda e depois
    // fica igual por 3 s numa versão completa, terminou.
    const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const completo = async (tam) => {
      if (tam !== null && tam > 2e6) return true;
      if (tam !== null && tam < 2000) return false;
      try { return !/_files\/libs\//.test(await (await fetch(pagina, { cache: "no-store" })).text()); } catch (e) { return false; }
    };
    const a0 = v0 ? v0.assinatura : null;
    let mudou = false, ultimo = a0, iguais = 0;
    const fim = Date.now() + 10 * 60 * 1000;
    while (Date.now() < fim) {
      await espera(1000);
      const v = await versao();
      if (!v) continue;
      if (a0 === null || v.assinatura !== a0) mudou = true;
      iguais = v.assinatura === ultimo ? iguais + 1 : 0;
      ultimo = v.assinatura;
      if (mudou && iguais >= 3 && (await completo(v.tam))) {
        // volta para o modo de edição depois de recarregar
        try { sessionStorage.setItem(CHAVE_REABRIR, E.ativo ? "1" : "0"); } catch (e) { /* sem sessionStorage */ }
        location.reload();
        return;
      }
    }
    renderizando = false;
    if (botao) { botao.disabled = false; botao.textContent = t("bar.renderizar"); }
    mensagem(t("render.timeout"), "erro");
  }

  // [src/inicio.js] Arrastar arquivos para o slide e iniciar o editor. O build fecha editor(D) e o arquivo depois deste.
  // =========================================================================
  // Arrastar um arquivo de imagem para o slide
  // =========================================================================
  function aoArrastarArquivo(e) {
    if (!E.ativo) return;
    const temArquivo = [...(e.dataTransfer?.items || [])].some((i) => i.kind === "file");
    if (!temArquivo) return;
    e.preventDefault();
    if (e.type === "dragover") return;
    const itens = [...e.dataTransfer.items].filter((i) => i.kind === "file");
    const alcas = itens.map((i) => (i.getAsFileSystemHandle ? i.getAsFileSystemHandle() : null));
    const arquivos = itens.map((i) => i.getAsFile());
    const k = arquivos.findIndex((f) => f && (f.type.startsWith("image/") || /\.svg$/i.test(f.name) || ehHtml(f.name)));
    if (k < 0) return;
    const sec = slideAtual();
    const s = sec.getBoundingClientRect(), esc = escala();
    const ponto = { x: (e.clientX - s.left) / esc, y: (e.clientY - s.top) / esc };
    // em cima de uma imagem do slide: troca a imagem; fora: acrescenta uma nova
    const alvo = e.target && e.target.closest ? e.target.closest("img[data-ed], .html-img[data-ed]") : null;
    const rAlvo = alvo && sec.contains(alvo) ? regDe(alvo) : null;
    Promise.resolve(alcas[k]).catch(() => null).then((alca) => rAlvo
      ? trocarImagem(rAlvo, arquivos[k], alca)
      : inserirImagem(arquivos[k], alca, ponto));
  }

  // =========================================================================
  // Início
  // =========================================================================
  function iniciar() {
    iniciarRegistros();
    ORDEM.estado.ordem = unidades().map(idUnidade);
    ORDEM.orig = clonar(ORDEM.estado);
    montarInterface();
    aplicarTema(temaGuardado());
    document.addEventListener("pointerdown", aoApertar, true);
    document.addEventListener("pointermove", aoPassar, true);
    document.addEventListener("dblclick", aoDuploClique, true);
    document.addEventListener("click", (e) => {
      if (E.ativo && !e.target.closest(".ed-ui") && slideAtual()?.contains(e.target)) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    document.addEventListener("dragstart", (e) => { if (E.ativo && !e.target.closest(".ed-ui")) e.preventDefault(); }, true);
    document.addEventListener("dragover", aoArrastarArquivo, true);
    document.addEventListener("drop", aoArrastarArquivo, true);
    window.addEventListener("keydown", aoTeclar, true);
    window.addEventListener("resize", () => desenharSelecao());
    Reveal.on("slidechanged", () => { if (E.arrasto) E.arrasto.cancelar(); pararDesenho(); limparEstadosManuais(); selecionar(null); fecharPopup(true); sobre.style.display = "none"; });
    Reveal.on("resize", () => setTimeout(desenharSelecao, 0));
    window.addEventListener("beforeunload", (e) => { if (pendentes()) { e.preventDefault(); e.returnValue = ""; } });
    if (typeof Reveal.registerKeyboardShortcut === "function") Reveal.registerKeyboardShortcut("E", t("reveal.shortcut"));
    // ganchos para testes
    window.__slideEditor.api = { Fonte, E, montarMudancas, aplicar: (base) => Fonte.aplicar(base, montarMudancas(), []), ligar, desligar, acoes, fonte: () => fonte, caminhoParaImagem,
      planejarGravacao, salvar, pintar, desfazer, refazer, urls: () => [...URLS], criarUrl, coletarUrls,
      selecionar, definirSelecao, alinharSelecao, distribuirSelecao, igualarSelecao, mudarCabecalho,
      copiarSel, recortarSel, colarSel,
      inserirForma, comecarDesenho, copiarEstiloSel, colarEstiloSel, trocarTema, aplicarTema, geometria, mostrarInspetor };
    // voltou de um "Renderizar": continua no modo de edição
    let reabrir = null;
    try { reabrir = sessionStorage.getItem(CHAVE_REABRIR); sessionStorage.removeItem(CHAVE_REABRIR); } catch (e) { /* sem sessionStorage */ }
    if (reabrir === "1") { ligar(); mensagem(t("render.done"), "ok"); }
  }

  function quandoProntos() {
    if (window.Reveal && typeof Reveal.isReady === "function" && Reveal.isReady()) { iniciar(); return; }
    if (window.Reveal && typeof Reveal.on === "function") { Reveal.on("ready", iniciar); return; }
    setTimeout(quandoProntos, 100);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", quandoProntos);
  else quandoProntos();
  }
})();
