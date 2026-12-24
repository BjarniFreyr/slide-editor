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
      "sel.multi.free": [" — drag or use the arrow keys to move the {n} detached ones together", " — arraste ou use as setas para mover os {n} soltos juntos"],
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
      "help.k.drag": ["moves; with several, moves all the <code>.absolute</code> ones together (Alt: no snapping)", "move; com vários, move todos os <code>.absolute</code> juntos (Alt: sem ímã)"],
      "help.k.arrows": ["move 1 px (Shift: 10 px); with nothing selected, change slides", "move 1 px (Shift: 10 px); sem seleção, trocam de slide"],
      "help.k.enter": ["edits the text, list or quote (&gt; ...) (on an image: crops)", "edita o texto, a lista ou a citação (&gt; ...) (na imagem: recorta)"],
      "help.k.esc": ["selects the enclosing block; again, clears the selection", "seleciona o bloco de fora; de novo, tira a seleção"],
      "help.k.delete": ["deletes (everything selected)", "apaga (todos os selecionados)"],
      "help.k.dup": ["duplicates (everything selected)", "duplica (todos os selecionados)"],
      "help.k.i": ["inspector: position, size, layer, classes; with several, align, distribute and match size; with nothing selected, the slide's classes and <code>data-state</code>", "inspetor: posição, tamanho, camada, classes; com vários, alinhar, distribuir e igualar tamanho; sem seleção, classes e <code>data-state</code> do slide"],
      "help.k.shape": ["rectangle, circle, line or arrow (color, stroke width, fill, opacity and rotation in the inspector)", "retângulo, círculo, linha ou seta (cor, espessura, preenchimento, opacidade e rotação no inspetor)"],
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
      "shape.added": ["Shape added: {forma}. Drag to move; color, stroke and rotation in the inspector (I).", "Forma acrescentada: {forma}. Arraste para mover; cor, espessura e rotação no inspetor (I)."],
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

