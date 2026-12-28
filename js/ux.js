/* menu do celular, barra de acao e formulario: vale para as quatro paginas */
(function () {
  /* ---------- menu no celular ---------- */
  var topo = document.querySelector(".topo"), bt = document.querySelector(".abre-menu"), nav = document.getElementById("menu");
  function abrir(v) {
    topo.classList.toggle("menu-on", v);
    bt.setAttribute("aria-expanded", v ? "true" : "false");
    bt.setAttribute("aria-label", v ? "Fechar menu" : "Abrir menu");
  }
  if (bt && nav) {
    bt.addEventListener("click", function () { abrir(!topo.classList.contains("menu-on")); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) abrir(false); });
    document.addEventListener("click", function (e) { if (!e.target.closest(".topo")) abrir(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && topo.classList.contains("menu-on")) { abrir(false); bt.focus(); }
    });
  }

  /* ---------- barra de acao no celular: some onde ja existe um botao igual na tela ---------- */
  var barra = document.querySelector(".barra-acao");
  if (barra && "IntersectionObserver" in window) {
    var naTela = new Set();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.isIntersecting ? naTela.add(e.target) : naTela.delete(e.target); });
      barra.classList.toggle("ver", !naTela.size);
    }, { rootMargin: "-64px 0px 0px 0px" });
    document.querySelectorAll(".hero .acoes a,.acoes-abre a,#simIr,#diagnostico,.fecho .btn,footer").forEach(function (x) { io.observe(x); });
  }

  /* ---------- diagnostico ---------- */
  var app = document.getElementById("formApp");
  if (!app) return;
  var CHAVE = "claryan-diagnostico", CAMPOS = ["nome", "empresa", "cidade", "resolver"];
  var $ = function (id) { return document.getElementById(id); };
  var chips = function () { return Array.prototype.slice.call(app.querySelectorAll(".chip")); };

  /* a resposta fica guardada nesta aba: fechar sem querer ou trocar de pagina nao apaga */
  function guardar() {
    var d = { c: {}, r: chips().filter(function (b) { return b.getAttribute("aria-pressed") === "true"; }).map(function (b) { return b.textContent; }) };
    CAMPOS.forEach(function (id) { if ($(id)) d.c[id] = $(id).value; });
    try { sessionStorage.setItem(CHAVE, JSON.stringify(d)); } catch (e) {}
  }
  try {
    var d = JSON.parse(sessionStorage.getItem(CHAVE) || "null");
    if (d) {
      CAMPOS.forEach(function (id) {
        if ($(id) && d.c[id]) { $(id).value = d.c[id]; $(id).dispatchEvent(new Event("input", { bubbles: true })); }
      });
      chips().forEach(function (b) { if (d.r.indexOf(b.textContent) >= 0) b.click(); });
    }
  } catch (e) {}
  app.addEventListener("input", guardar);
  app.addEventListener("click", function (e) { if (e.target.closest(".chip")) guardar(); });

  /* Enter no campo passa para o proximo passo */
  app.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); $("faProx").click(); }
  });

  /* quem usou o simulador ja respondeu o faturamento */
  var ir = $("simIr"), fat = $("simFat");
  if (ir && fat) ir.addEventListener("click", function () {
    var v = +fat.value, t = v <= 50000 ? "Até R$ 50 mil" : v <= 150000 ? "R$ 50 a 150 mil" : v <= 400000 ? "R$ 150 a 400 mil" : "Acima de R$ 400 mil";
    var b = chips().filter(function (x) { return x.textContent === t; })[0];
    if (b && !b.parentNode.querySelector('[aria-pressed="true"]')) b.click();
    guardar();
  });
})();
