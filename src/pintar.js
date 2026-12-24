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

