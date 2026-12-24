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

