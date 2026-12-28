/* cortina dupla entre as frentes da Claryan */
(function () {
  var PAGINAS = ["index.html", "consultoria.html", "academy.html", "marketing-digital.html"];
  var CHAVE = "claryan-cortina";
  var calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  function montar() {
    var o = document.createElement("div");
    o.className = "cortina";
    o.setAttribute("aria-hidden", "true");
    o.innerHTML =
      '<span class="faixa"></span>' +
      '<span class="painel"><img src="img/marca.png" alt=""></span>';
    document.body.appendChild(o);
    return o;
  }

  var cortina = null;
  function pegar() { return cortina || (cortina = montar()); }

  /* chegou por cortina: abre revelando a pagina nova */
  function revelar() {
    if (calmo) { sessionStorage.removeItem(CHAVE); return; }
    if (sessionStorage.getItem(CHAVE) !== "1") return;
    sessionStorage.removeItem(CHAVE);
    var o = pegar();
    o.classList.add("fechada");
    window.scrollTo(0, 0);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        o.classList.add("abrindo");
        setTimeout(function () { o.classList.remove("fechada", "abrindo"); }, 420);
      });
    });
  }

  /* sai fechando e so entao navega */
  function fechar(destino) {
    if (calmo) { window.location.href = destino; return; }
    var o = pegar();
    o.classList.add("fechando");
    sessionStorage.setItem(CHAVE, "1");
    setTimeout(function () { window.location.href = destino; }, 210);
  }
  window.__cortina = fechar;

  function interna(href) {
    if (!href || href.charAt(0) === "#") return false;
    if (/^(https?:|mailto:|tel:)/i.test(href)) return false;
    var alvo = href.split("#")[0].split("/").pop();
    return PAGINAS.indexOf(alvo) >= 0;
  }

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest("a[href]");
    if (a) {
      if (a.target === "_blank" || !interna(a.getAttribute("href"))) return;
      e.preventDefault();
      fechar(a.getAttribute("href"));
      return;
    }
    var c = e.target.closest(".cartela[data-ir]");
    if (c) { e.preventDefault(); fechar(c.getAttribute("data-ir")); }
  }, true);

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", revelar);
  else revelar();
})();
