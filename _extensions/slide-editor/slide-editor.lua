--[[
  slide-editor.lua  (Quarto extension "slide-editor")

  Liga cada elemento do slide à linha de onde ele veio no .qmd, para o editor
  visual (slide-editor.js) saber o que alterar quando você arrasta,
  redimensiona, recorta ou reescreve algo no navegador. Não é preciso marcar
  nada no .qmd.

  O que fica ligado:
    - blocos ::: {...}            (atributo data-ed no <div>)
    - imagens ![](...){...}       (atributo data-ed no <img>)
    - parágrafos, listas e        (uma âncora escondida, que o JS troca por data-ed)
      citações (> ...)
    - tabelas                     (data-ed no <table>): as escritas em markdown
                                  (| a | b |) e as que saem de um chunk do R com
                                  kable() (ou as funções de r-table-functions),
                                  ligadas ao chunk
    - slides                      (data-ed-slide, que o Quarto leva para o <section>):
                                  os que começam num título # ou ## e os que
                                  começam numa linha --- (slide sem título)

  Como a ligação é feita: o filtro relê o .qmd e, slide a slide, procura cada
  elemento do documento na ordem em que aparece, comparando os atributos (e,
  nos parágrafos, o texto) com o que o próprio Pandoc lê de cada trecho do
  arquivo. O que não bate (por exemplo, saídas de chunks do R) simplesmente
  não fica editável.

  Para desligar (por exemplo, na versão final): no YAML, `slide-editor: false`.
  Desligado, nada do editor vai para a página; se o documento usa formas
  (.se-shape ou as antigas .ed-forma), entra só um <style> mínimo com o
  desenho delas (o bloco @slide-editor-shapes do slide-editor.css).

  Opções (todas opcionais), no YAML (entre parênteses, o nome antigo, que
  continua aceito; a chave antiga editor-de-slides: também vale):
    slide-editor:
      lang: auto                  (idioma)  auto | en | pt; auto: o lang: do documento
      templates: templates.qmd    (modelos) modelos do botão "+ Slide"; sem padrão
      r-tables-catalog: x.json    (catalogo-tabelas) catálogo do "From R…"; sem padrão
      images-dir: images          (pasta-imagens) cópias de imagens de fora
                                  (padrão: images; imagens com a interface em português)
      r-table-functions: [kable]  (funcoes-tabela-r)

  Diagnóstico: SLIDE_EDITOR_DEBUG=1 (ou o antigo EDITOR_DE_SLIDES_DEBUG)
  mostra a contagem; =2 lista cada elemento que ficou sem ligação.
]]

local VERSAO = "1.3.0"
local NOME = "slide-editor"

if not quarto.doc.is_format("revealjs") then
  return {}
end

-- ---------------------------------------------------------------------------
-- Leitura do .qmd
-- ---------------------------------------------------------------------------
-- No Windows, quando a pasta tem acento (ex.: "palestras/introdução"), o Quarto entrega
-- o caminho com a pasta estragada; o filtro roda na pasta do .qmd, então dá
-- para abrir pelo nome.
local function ler_fonte()
  local caminho = quarto.doc.input_file
  local nome = caminho:match("([^/\\]+)$") or caminho
  local ok, f = pcall(io.open, caminho, "rb")
  if not (ok and f) then
    f = io.open(nome, "rb")
  end
  if not f then return nil, nome end
  local texto = f:read("a")
  f:close()
  return texto, nome
end

local function existe(caminho)
  local ok, f = pcall(io.open, caminho, "rb")
  if ok and f then f:close() return true end
  return false
end

-- ---------------------------------------------------------------------------
-- Opções do YAML (chave slide-editor:, ou a antiga editor-de-slides:)
-- ---------------------------------------------------------------------------
-- Caminhos são relativos à pasta do .qmd (onde o filtro roda).
local PADRAO = {
  pasta_imagens = { en = "images", pt = "imagens" },
  funcoes = { "kable" },
}

local function debug_nivel()
  return os.getenv("SLIDE_EDITOR_DEBUG") or os.getenv("EDITOR_DE_SLIDES_DEBUG")
end

-- o valor da chave principal (slide-editor:) ou da antiga (editor-de-slides:)
local function meta_editor(meta)
  local v = meta["slide-editor"]
  if v == nil then v = meta["editor-de-slides"] end
  return v
end

local function texto_meta(v)
  if v == nil then return nil end
  local s = pandoc.utils.stringify(v)
  if s == "" then return nil end
  return s
end

-- lista do YAML ([a, b]) ou texto ("a, b")
local function lista_meta(v)
  if v == nil then return nil end
  local itens = {}
  if pandoc.utils.type(v) == "List" then
    for _, x in ipairs(v) do itens[#itens + 1] = texto_meta(x) end
  else
    for p in (texto_meta(v) or ""):gmatch("[^,%s]+") do itens[#itens + 1] = p end
  end
  return #itens > 0 and itens or nil
end

-- o valor de uma opção pelo nome em inglês ou pelo antigo, em português
local function opcao(m, nome, antigo)
  local v = m[nome]
  if v == nil and antigo then v = m[antigo] end
  return v
end

-- Idioma da interface: "pt", "pt-BR", "pt_PT", "portuguese"... → "pt"; o
-- resto → "en". "auto" (ou nada) usa o lang: do documento. (As mesmas
-- regras de I18N.resolverIdioma() no slide-editor.js.)
local function resolver_idioma(valor, lang_doc)
  local v = (valor or "auto"):lower():gsub("^%s+", ""):gsub("%s+$", "")
  if v == "" or v == "auto" then v = (lang_doc or ""):lower() end
  if v:match("^pt") or v:match("^por") then return "pt" end
  return "en"
end

local function ler_opcoes(meta)
  local m = meta_editor(meta)
  local tm = pandoc.utils.type(m)
  if tm ~= "table" and tm ~= "Meta" then m = {} end
  local o = {}
  o.lang = resolver_idioma(texto_meta(opcao(m, "lang", "idioma")), texto_meta(meta["lang"]))
  -- modelos do "+ Slide": sem padrão (aceita o antigo editor-de-slides-modelos:)
  o.modelos = texto_meta(opcao(m, "templates", "modelos")) or texto_meta(meta["editor-de-slides-modelos"])
  -- catálogo das tabelas do R: só o configurado (mesmo que ainda não exista:
  -- o código R pode gravá-lo no render); false ou ausente: sem catálogo
  local cat = opcao(m, "r-tables-catalog", "catalogo-tabelas")
  o.catalogo = (cat ~= false) and texto_meta(cat) or nil
  o.pasta_imagens = texto_meta(opcao(m, "images-dir", "pasta-imagens")) or PADRAO.pasta_imagens[o.lang]
  o.funcoes = lista_meta(opcao(m, "r-table-functions", "funcoes-tabela-r")) or PADRAO.funcoes
  return o
end

-- Modelos de slide (para o botão "+ Slide"): o arquivo da opção templates:
-- (na pasta do .qmd). A prévia usa o .html renderizado dele, se existir.
local function ler_modelos(caminho)
  if not caminho then return nil end
  local ok, f = pcall(io.open, caminho, "rb")
  if not (ok and f) then return nil end
  local texto = f:read("a")
  f:close()
  local html = caminho:gsub("%.qmd$", ".html")
  return {
    arquivo = caminho,
    texto = quarto.base64.encode(texto),
    previa = (html ~= caminho and existe(html)) and html or nil,
  }
end

local function dividir_linhas(texto)
  local linhas = {}
  for linha in (texto .. "\n"):gmatch("(.-)\n") do
    linhas[#linhas + 1] = (linha:gsub("\r$", ""))
  end
  -- "a\n" vira {"a", ""}, como o split do JavaScript
  return linhas
end

-- ---------------------------------------------------------------------------
-- Assinaturas: como o Pandoc enxerga os atributos de um trecho
-- ---------------------------------------------------------------------------
local function assinatura_attr(attr)
  local partes = { attr.identifier or "", table.concat(attr.classes or {}, " ") }
  for _, par in ipairs(attr.attributes or {}) do
    -- attr.attributes é uma lista de pares {chave, valor}
    partes[#partes + 1] = tostring(par[1]) .. "=" .. tostring(par[2])
  end
  return table.concat(partes, "\1")
end

local cache_leitura = {}
local function ler_markdown(texto)
  local r = cache_leitura[texto]
  if r == nil then
    local ok, doc = pcall(pandoc.read, texto, "markdown")
    r = ok and doc or false
    cache_leitura[texto] = r
  end
  return r or nil
end

-- assinatura do bloco ::: aberto numa linha ("::: {.nota .absolute top=1}")
local function assinatura_cerca(linha)
  local doc = ler_markdown(linha .. "\n\nx\n\n:::")
  if not doc then return nil end
  local b = doc.blocks[1]
  if not b or b.t ~= "Div" then return nil end
  return assinatura_attr(b.attr)
end

-- imagens de uma linha, na ordem, com src e atributos como o Pandoc os vê
local function imagens_da_linha(linha)
  local doc = ler_markdown(linha)
  local achadas = {}
  if not doc then return achadas end
  doc:walk({
    Image = function(img)
      achadas[#achadas + 1] = img.src .. "\2" .. assinatura_attr(img.attr)
    end,
  })
  return achadas
end

-- ---------------------------------------------------------------------------
-- Varredura do .qmd: slides, blocos :::, imagens e blocos de texto
-- (linhas contadas a partir de 0, como no JavaScript)
-- ---------------------------------------------------------------------------
local function eh_titulo_de_slide(l)
  return l:match("^##?%s") ~= nil or l == "#" or l == "##"
end

local function vazia(l)
  return l == nil or l:match("^%s*$") ~= nil
end

-- Um "---" separa slides (um slide sem título) quando: está fora do YAML,
-- de código, de comentários e de blocos :::; tem linha em branco antes (ou o
-- fim de um ::: ou de um comentário; "Texto" + "---" é um título
-- sublinhado); e linha em branco depois (ou o fim do arquivo; "---" + texto
-- pode ser um bloco YAML). Seguido de um "##" (só linhas em branco entre
-- eles), ele não abre slide: o Pandoc junta os dois no slide do "##".
-- São as mesmas regras de Fonte.varrerSlides() no slide-editor.js.
local function separador_possivel(linhas, i)
  if not (linhas[i] and linhas[i]:match("^%-%-%-%s*$")) then return false end
  local antes = linhas[i - 1]
  local antes_ok = i == 1 or vazia(antes) or antes:match("^%s*:::+%s*$") ~= nil or antes:match("%-%->%s*$") ~= nil
  return antes_ok and (i == #linhas or vazia(linhas[i + 1]))
end

-- o código chama uma das funções do R que fazem tabela?
local function chama_funcao(codigo, funcoes)
  for _, f in ipairs(funcoes) do
    local p = f:gsub("[%^%$%(%)%%%.%[%]%*%+%-%?]", "%%%0")
    if codigo:find("%f[%w_.]" .. p .. "%s*%(") then return true end
  end
  return false
end

local function varrer(linhas, funcoes)
  local slides = {}
  local atual = nil
  local n = #linhas
  local i = 1

  -- cabeçalho YAML
  if linhas[1] and linhas[1]:match("^%-%-%-%s*$") then
    i = 2
    while i <= n and not linhas[i]:match("^%-%-%-%s*$") and not linhas[i]:match("^%.%.%.%s*$") do
      i = i + 1
    end
    i = i + 1
  end

  local pilha = {}
  local texto = nil

  local function fechar_texto()
    if not texto then return end
    local t = texto
    texto = nil
    if not atual then return end
    local doc = ler_markdown(table.concat(t.linhas, "\n"))
    if not doc or #doc.blocks ~= 1 then return end
    local b = doc.blocks[1]
    local tipo = b.t
    if tipo == "Plain" then tipo = "Para" end
    if tipo ~= "Para" and tipo ~= "BulletList" and tipo ~= "OrderedList" and tipo ~= "Table"
      and tipo ~= "BlockQuote" then return end
    local chave = pandoc.utils.stringify(b)
    if chave:match("^%s*$") then return end -- só imagem, sem texto
    table.insert(atual.textos, { tipo = tipo, ini = t.ini, fim = t.fim, chave = chave })
  end

  while i <= n do
    local l = linhas[i]
    local cerca = l:match("^%s*(```+)") or l:match("^%s*(~~~+)")
    if cerca then
      fechar_texto()
      local marca = cerca:sub(1, 1)
      local j = i + 1
      while j <= n do
        local fechamento = linhas[j]:match("^%s*(" .. (marca == "`" and "`" or "~") .. "+)%s*$")
        if fechamento and #fechamento >= #cerca then break end
        j = j + 1
      end
      -- chunk do R que faz uma tabela (kable ou as funções de
      -- r-table-functions no YAML)
      if atual and l:match("^%s*```+%s*{%s*[rR][%s,}]") then
        local codigo = table.concat(linhas, "\n", i + 1, math.min(j - 1, n))
        if chama_funcao(codigo, funcoes) then
          table.insert(atual.chunks, { ini = i - 1, fim = math.min(j, n) - 1 })
        end
      end
      i = j + 1
    elseif l:match("^%s*<!%-%-") then
      fechar_texto()
      local j = i
      while j <= n and not linhas[j]:find("-->", 1, true) do j = j + 1 end
      i = j + 1
    elseif eh_titulo_de_slide(l) then
      fechar_texto()
      atual = { linha = i - 1, divs = {}, imagens = {}, textos = {}, chunks = {} }
      slides[#slides + 1] = atual
      pilha = {}
      i = i + 1
    elseif #pilha == 0 and separador_possivel(linhas, i) then
      fechar_texto()
      local j = i + 1
      while j <= n and vazia(linhas[j]) do j = j + 1 end
      if not (j <= n and (linhas[j]:match("^##%s") or linhas[j] == "##")) then
        atual = { linha = i - 1, separador = true, divs = {}, imagens = {}, textos = {}, chunks = {} }
        slides[#slides + 1] = atual
      end
      i = i + 1
    else
      local dois_pontos, resto = l:match("^%s*(:::+)%s*(.-)%s*$")
      if dois_pontos then
        fechar_texto()
        resto = resto:gsub(":+$", ""):gsub("%s+$", "")
        if resto == "" then
          local topo = table.remove(pilha)
          if topo then topo.fim = i - 1 end
        else
          local item = { ini = i - 1, fim = nil, linha = l }
          if atual then table.insert(atual.divs, item) end
          table.insert(pilha, item)
        end
      elseif l:match("^%s*$") then
        fechar_texto()
      else
        if not texto then texto = { ini = i - 1, fim = i - 1, linhas = {} } end
        texto.fim = i - 1
        table.insert(texto.linhas, l)
      end
      if atual and l:find("![", 1, true) then
        for k, ass in ipairs(imagens_da_linha(l)) do
          table.insert(atual.imagens, { linha = i - 1, k = k - 1, ass = ass })
        end
      end
      i = i + 1
    end
  end
  fechar_texto()
  return slides
end

-- ---------------------------------------------------------------------------
-- Ligação documento ↔ .qmd
-- ---------------------------------------------------------------------------
local function proximo(lista, desde, teste)
  for j = desde, #lista do
    if teste(lista[j]) then return j end
  end
  return nil
end

-- Acentos no JS/CSS embutido.
-- Com embed-resources, o Quarto põe o script do editor no <head> antes do
-- <meta charset="utf-8"> (que fica a ~200 KB do começo do arquivo). Aberto
-- direto do disco ou por um servidor que não manda o charset, o navegador
-- pode ler esse trecho como Windows-1252: os acentos viram "Ã§" e uma
-- expressão regular com [À-ÿ] quebra o editor inteiro. Por isso o que vai
-- para a página é uma cópia só com ASCII (é → \u00E9 no JS, \E9 no CSS),
-- refeita a cada render quando o original muda.
local function so_ascii(texto, tipo)
  local partes = {}
  for _, cp in utf8.codes(texto) do
    if cp < 128 then
      partes[#partes + 1] = string.char(cp)
    elseif tipo == "css" then
      partes[#partes + 1] = string.format("\\%X ", cp)
    elseif cp < 0x10000 then
      partes[#partes + 1] = string.format("\\u%04X", cp)
    else
      local v = cp - 0x10000
      partes[#partes + 1] = string.format("\\u%04X\\u%04X", 0xD800 + (v >> 10), 0xDC00 + (v & 0x3FF))
    end
  end
  return table.concat(partes)
end

local function copia_ascii(nome, tipo)
  local origem = quarto.utils.resolve_path(nome)
  local f = io.open(origem, "rb")
  if not f then return nome end
  local texto = f:read("a")
  f:close()
  local ascii = so_ascii(texto, tipo)
  if ascii == texto then return nome end
  local copia = nome:gsub("%.(%a+)$", ".ascii.%1")
  local destino = quarto.utils.resolve_path(copia)
  local g = io.open(destino, "rb")
  local atual = g and g:read("a")
  if g then g:close() end
  if atual ~= ascii then
    g = io.open(destino, "wb")
    if not g then return nome end
    g:write(ascii)
    g:close()
  end
  return copia
end

-- ---------------------------------------------------------------------------
-- Formas com o editor desligado
-- ---------------------------------------------------------------------------
-- o documento tem alguma forma (.se-shape, ou a antiga .ed-forma)?
local function usa_formas(doc)
  local achou = false
  doc.blocks:walk({
    Div = function(d)
      for _, c in ipairs(d.classes) do
        if c == "se-shape" or c == "ed-forma" then achou = true end
      end
    end,
  })
  return achou
end

-- o bloco das formas do slide-editor.css (fonte única do desenho delas),
-- entre os marcadores @slide-editor-shapes-begin e -end
local function css_das_formas()
  local f = io.open(quarto.utils.resolve_path(NOME .. ".css"), "rb")
  if not f then return nil end
  local css = f:read("a")
  f:close()
  local ini = css:find("/* @slide-editor-shapes-begin", 1, true)
  local fim_ini, fim = css:find("/* @slide-editor-shapes-end */", 1, true)
  if not (ini and fim) then return nil end
  return css:sub(ini, fim)
end

local function so_formas(doc)
  if not usa_formas(doc) then return nil end
  local css = css_das_formas()
  if not css then
    io.stderr:write(NOME .. ": could not read the shapes CSS block from " .. NOME .. ".css; shapes will not be drawn.\n")
    return nil
  end
  -- ASCII, pelo mesmo motivo do JS/CSS do editor (ver so_ascii)
  quarto.doc.include_text("in-header", '<style id="slide-editor-shapes">\n' .. so_ascii(css, "css") .. "\n</style>")
  if debug_nivel() then
    io.stderr:write(NOME .. " " .. VERSAO .. ": editor off; shapes CSS only.\n")
  end
  return nil
end

function Pandoc(doc)
  if meta_editor(doc.meta) == false then return so_formas(doc) end

  local opcoes = ler_opcoes(doc.meta)
  local fonte, nome = ler_fonte()
  if not fonte then
    io.stderr:write(NOME .. ": could not read " .. tostring(nome) .. "; the editor stays off.\n")
    return so_formas(doc)
  end
  local linhas = dividir_linhas(fonte)
  local slides = varrer(linhas, opcoes.funcoes)

  local elementos = {}   -- id -> descrição para o JS
  local contagem = { div = 0, img = 0, texto = 0, perdidos = 0 }
  local proximo_id = 0
  local function novo_id()
    proximo_id = proximo_id + 1
    return "e" .. proximo_id
  end

  local cur = nil -- o slide atual: { s = slide da varredura, div, img, txt, chunk }

  -- SLIDE_EDITOR_DEBUG=2: lista cada elemento que ficou sem ligação
  local detalhar = debug_nivel() == "2"
  local function perdido(tipo, ass)
    contagem.perdidos = contagem.perdidos + 1
    if detalhar then
      io.stderr:write(string.format(NOME .. ": unlinked in the slide at line %d: %s %s\n",
        cur.s.linha + 1, tipo, (ass:gsub("[\1\2]", " | "))))
    end
  end

  local function ancora(id)
    return pandoc.RawInline("html", '<span class="ed-ancora" data-ed="' .. id .. '" hidden></span>')
  end

  local k_slide = 0
  -- o próximo slide da varredura do mesmo tipo (título ou "---"). Se um
  -- "---" da varredura não virou slide no documento (por exemplo, um chunk
  -- com include: false entre ele e o "##" seguinte), ele é pulado.
  local function proximo_slide(separador)
    for j = k_slide + 1, #slides do
      if (slides[j].separador or false) == separador then
        k_slide = j
        return slides[j]
      end
    end
    return nil
  end

  local ligar = {
    traverse = "topdown",
    Div = function(el)
      local ass = assinatura_attr(el.attr)
      local j = proximo(cur.s.divs, cur.div, function(d)
        if d.ass == nil then d.ass = assinatura_cerca(d.linha) or false end
        return d.ass == ass
      end)
      if not j then
        perdido("bloco :::", ass)
        return nil
      end
      local d = cur.s.divs[j]
      cur.div = j + 1
      local id = novo_id()
      elementos[id] = { tipo = "div", ini = d.ini, fim = d.fim or d.ini, slide = cur.s.linha }
      el.attributes["data-ed"] = id
      contagem.div = contagem.div + 1
      return el
    end,
    Image = function(img)
      local ass = img.src .. "\2" .. assinatura_attr(img.attr)
      local j = proximo(cur.s.imagens, cur.img, function(m) return m.ass == ass end)
      if not j then
        perdido("imagem", ass)
        return nil
      end
      local m = cur.s.imagens[j]
      cur.img = j + 1
      local id = novo_id()
      elementos[id] = { tipo = "img", ini = m.linha, fim = m.linha, k = m.k, slide = cur.s.linha }
      img.attributes["data-ed"] = id
      contagem.img = contagem.img + 1
      return img
    end,
  }

  -- o primeiro parágrafo (Para ou Plain) dentro dos blocos, procurando
  -- também em citações, listas e blocos ::: de dentro
  local function primeiro_paragrafo(blocos)
    for _, b in ipairs(blocos) do
      if b.t == "Para" or b.t == "Plain" then return b end
      local achado = nil
      if b.t == "BlockQuote" or b.t == "Div" then
        achado = primeiro_paragrafo(b.content)
      elseif b.t == "BulletList" or b.t == "OrderedList" then
        for _, item in ipairs(b.content) do
          achado = primeiro_paragrafo(item)
          if achado then break end
        end
      end
      if achado then return achado end
    end
    return nil
  end

  local function ligar_texto(bloco)
    local tipo = bloco.t == "Plain" and "Para" or bloco.t
    local chave = pandoc.utils.stringify(bloco)
    local j = proximo(cur.s.textos, cur.txt, function(t) return t.tipo == tipo and t.chave == chave end)
    if not j then return end
    local t = cur.s.textos[j]
    cur.txt = j + 1
    -- a âncora vai no primeiro parágrafo: o do bloco, o do primeiro item da
    -- lista ou o primeiro de dentro da citação (mesmo que ela comece com uma
    -- lista "> - ..." ou outra citação "> > ..."); o JS sobe dela até o <p>,
    -- a lista ou o <blockquote> de fora
    local primeiro
    if tipo == "Para" then
      primeiro = bloco
    elseif tipo == "BlockQuote" then
      primeiro = primeiro_paragrafo(bloco.content)
    else
      local item = bloco.content[1]
      primeiro = item and item[1]
    end
    -- sem onde pôr a âncora, o JS não acharia o elemento: não registra
    if not (primeiro and (primeiro.t == "Plain" or primeiro.t == "Para")) then return end
    local id = novo_id()
    local nomes = { Para = "texto", BlockQuote = "citacao" }
    elementos[id] = { tipo = nomes[tipo] or "lista", ini = t.ini, fim = t.fim, slide = cur.s.linha }
    contagem.texto = contagem.texto + 1
    primeiro.content:insert(1, ancora(id))
  end

  -- tabela: a escrita em markdown no .qmd, ou a saída do próximo chunk do R
  -- que faz tabela
  local function ligar_tabela(bloco)
    local chave = pandoc.utils.stringify(bloco)
    local tipo, ini, fim
    local j = proximo(cur.s.textos, cur.txt, function(t) return t.tipo == "Table" and t.chave == chave end)
    if j then
      local t = cur.s.textos[j]
      cur.txt = j + 1
      tipo, ini, fim = "tabela", t.ini, t.fim
    else
      local k = cur.chunk <= #cur.s.chunks and cur.chunk or nil
      if not k then return end
      local c = cur.s.chunks[k]
      cur.chunk = k + 1
      tipo, ini, fim = "tabela-r", c.ini, c.fim
    end
    local id = novo_id()
    elementos[id] = { tipo = tipo, ini = ini, fim = fim, slide = cur.s.linha }
    bloco.attr.attributes["data-ed"] = id
    contagem.texto = contagem.texto + 1
  end

  -- parágrafos, listas e citações (> ...): no nível do slide e dentro de
  -- blocos :::
  local function percorrer_texto(blocos)
    for _, b in ipairs(blocos) do
      if b.t == "Table" then
        ligar_tabela(b)
      elseif b.t == "Para" or b.t == "Plain" or b.t == "BulletList" or b.t == "OrderedList"
          or b.t == "BlockQuote" then
        ligar_texto(b)
      elseif b.t == "Div" then
        percorrer_texto(b.content)
      end
    end
  end

  -- (o walk de um bloco não passa pelo próprio bloco, só pelo que há dentro;
  -- por isso cada bloco vai dentro de uma lista)
  local saida = pandoc.Blocks({})
  local blocos = doc.blocks
  local n_separadores = 0
  for k, b in ipairs(blocos) do
    -- "---" no nível de cima: abre um slide sem título, a não ser que venha
    -- logo antes de um "##" (aí o Pandoc o junta com o slide do "##")
    local separador = b.t == "HorizontalRule"
      and not (blocos[k + 1] and blocos[k + 1].t == "Header" and blocos[k + 1].level == 2)
    if b.t == "Header" and b.level <= 2 then
      local s = proximo_slide(false)
      cur = s and { s = s, div = 1, img = 1, txt = 1, chunk = 1 } or nil
      if s then b.attributes["data-ed-slide"] = tostring(s.linha) end
      saida:insert(b)
    elseif separador then
      local s = proximo_slide(true)
      cur = s and { s = s, div = 1, img = 1, txt = 1, chunk = 1 } or nil
      if s then
        -- o mesmo que o Pandoc faz com o "---": um título com só "\0", que
        -- marca o slide sem título (nada de <h2> vazio), mas com o atributo
        -- que liga o slide à linha do .qmd
        saida:insert(pandoc.Header(2, { pandoc.Str("\0") },
          pandoc.Attr("", {}, { { "data-ed-slide", tostring(s.linha) } })))
        n_separadores = n_separadores + 1
      else
        saida:insert(b)
      end
    elseif cur then
      local novos = pandoc.Blocks({ b }):walk(ligar)
      percorrer_texto(novos)
      saida:extend(novos)
    else
      saida:insert(b)
    end
  end
  doc.blocks = saida

  -- dados para o JavaScript
  local dados = {
    versao = VERSAO,
    arquivo = nome,
    fonte = quarto.base64.encode(fonte),
    elementos = elementos,
    modelos = ler_modelos(opcoes.modelos),
    -- configurado mas não achado: o "+ Slide" avisa
    modelosPedidos = (opcoes.modelos and not existe(opcoes.modelos)) and opcoes.modelos or nil,
    config = {
      lang = opcoes.lang,
      catalogoTabelas = opcoes.catalogo,
      pastaImagens = opcoes.pasta_imagens,
      funcoesTabelaR = opcoes.funcoes,
    },
  }
  quarto.doc.include_text("in-header",
    "<script>window.__slideEditor = " .. so_ascii(pandoc.json.encode(dados), "js") .. ";</script>")
  quarto.doc.add_html_dependency({
    name = NOME,
    version = VERSAO,
    scripts = { copia_ascii(NOME .. ".js", "js") },
    stylesheets = { copia_ascii(NOME .. ".css", "css") },
  })

  if debug_nivel() then
    io.stderr:write(string.format(NOME .. " %s: %d slides (%d with ---), %d blocks, %d images, %d texts; %d unlinked (lang: %s)\n",
      VERSAO, #slides, n_separadores, contagem.div, contagem.img, contagem.texto, contagem.perdidos, opcoes.lang))
  end
  return doc
end
