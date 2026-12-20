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

