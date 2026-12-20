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

