/* ============================================================
   RASTREIO — Pixel da Meta + Google Analytics 4
   ------------------------------------------------------------
   PARA ATIVAR: preencha os dois IDs abaixo e salve. Só isso.
   Enquanto estiverem vazios nada é carregado e nada dispara.
   ============================================================ */
window.CLARYAN_RASTREIO = {
  metaPixel: "1168685062602102",   /* Pixel da Meta */
  ga4: "G-V8LMQ5BR5K"              /* Google Analytics 4 */
};

(function(){
  "use strict";
  var cfg = window.CLARYAN_RASTREIO || {};
  var temMeta = /^\d{6,}$/.test(cfg.metaPixel || "");
  var temGa4  = /^G-[A-Z0-9]{6,}$/i.test(cfg.ga4 || "");

  /* ---- Pixel da Meta ---- */
  if (temMeta) {
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}
    (window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* O fbevents.js real observa pushState e hashchange por conta propria, e
       autoConfig:false sozinho nao segura isso: clicar em #diagnostico virava
       um PageView novo. As tres linhas abaixo precisam estar definidas ANTES
       do init, porque a biblioteca as le quando termina de carregar. */
    window._fbq = window._fbq || {};
    fbq.disablePushState = true;        /* nao conta mudanca de historico/ancora */
    fbq.allowDuplicatePageViews = false; /* nunca repete PageView na mesma carga */
    fbq('set', 'autoConfig', false, cfg.metaPixel);
    fbq('init', cfg.metaPixel);
    /* unico PageView do site: so no carregamento real da pagina */
    fbq('track', 'PageView');
  }

  /* ---- Google Analytics 4 ---- */
  if (temGa4) {
    var g = document.createElement("script");
    g.async = true;
    g.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(cfg.ga4);
    document.head.appendChild(g);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ window.dataLayer.push(arguments); };
    gtag("js", new Date());
    gtag("config", cfg.ga4);
  }

  /* ---- disparo unico para os dois ---- */
  function evento(nomeMeta, nomeGa, dados){
    dados = dados || {};
    try { if (temMeta && window.fbq) fbq("track", nomeMeta, dados); } catch (e) {}
    try { if (temGa4 && window.gtag) gtag("event", nomeGa, dados); } catch (e) {}
    if (!temMeta && !temGa4 && window.CLARYAN_RASTREIO_DEBUG) {
      console.log("[rastreio] " + nomeGa, dados);
    }
  }
  window.claryanEvento = evento;

  /* origem do anuncio, para saber qual criativo gerou a conversa */
  function origem(){
    try {
      var p = new URLSearchParams(location.search), o = {};
      ["utm_source","utm_medium","utm_campaign","utm_content","utm_term"].forEach(function(k){
        if (p.get(k)) o[k] = p.get(k);
      });
      return o;
    } catch (e) { return {}; }
  }
  var utm = origem();
  try {
    if (Object.keys(utm).length) sessionStorage.setItem("claryan_utm", JSON.stringify(utm));
    else { var g2 = sessionStorage.getItem("claryan_utm"); if (g2) utm = JSON.parse(g2); }
  } catch (e) {}
  window.claryanOrigem = function(){ return utm; };

  function juntar(extra){
    var d = {};
    for (var k in utm) if (Object.prototype.hasOwnProperty.call(utm, k)) d[k] = utm[k];
    for (var j in extra) if (Object.prototype.hasOwnProperty.call(extra, j)) d[j] = extra[j];
    return d;
  }

  document.addEventListener("DOMContentLoaded", function(){

    /* 1. CLIQUE NO WHATSAPP — qualquer botao ou icone da pagina */
    document.addEventListener("click", function(ev){
      var a = ev.target.closest('a[href*="wa.me"]');
      if (!a) return;
      var ondeEsta = a.closest(".barra-acao") ? "barra fixa"
                   : a.closest(".wpp-flutua") ? "botao flutuante"
                   : a.closest(".pe-links, .rodape, footer") ? "rodape"
                   : a.closest("#diagnostico") ? "fim do pre-diagnostico"
                   : a.closest(".fecho") ? "fecho"
                   : "corpo da pagina";
      /* o envio do pre-diagnostico tem evento proprio, nao conta duas vezes */
      if (a.id === "enviar") return;
      evento("Lead", "clique_whatsapp", juntar({ origem_do_clique: ondeEsta, pagina: location.pathname }));
    }, true);

    /* 2. USO DO SIMULADOR — uma vez por visita, quando a pessoa mexe de verdade */
    (function(){
      var sim = document.getElementById("simulador");
      if (!sim) return;
      var contou = false, t = null;
      sim.addEventListener("input", function(){
        if (contou) return;
        clearTimeout(t);
        t = setTimeout(function(){
          contou = true;
          var f = document.getElementById("simFatV"), q = document.getElementById("simQV"),
              m = document.getElementById("simMes"), ano = document.getElementById("simAno");
          evento("ViewContent", "uso_simulador", juntar({
            faturamento: f ? f.textContent : "",
            quebra: q ? q.textContent : "",
            perda_mes: m ? m.textContent : "",
            perda_ano: ano ? ano.textContent : ""
          }));
        }, 900);
      });
      var ir = document.getElementById("simIr");
      if (ir) ir.addEventListener("click", function(){
        evento("Lead", "simulador_quero_resolver", juntar({}));
      });
    })();

    /* 3. INICIO DO PRE-DIAGNOSTICO — primeiro toque em qualquer campo */
    (function(){
      var app = document.getElementById("formApp");
      if (!app) return;
      var comecou = false;
      function comeco(){
        if (comecou) return;
        comecou = true;
        evento("InitiateCheckout", "inicio_prediagnostico", juntar({}));
      }
      app.addEventListener("input", comeco);
      app.addEventListener("click", function(e){ if (e.target.closest(".chip")) comeco(); });

      /* avanco de passo, pra ver onde as pessoas desistem */
      /* so conta o avanco quando o passo mudou de verdade: um clique barrado
         pela validacao deixa o mesmo passo ativo e nao deve virar evento */
      function passoAtivo(){
        var at = document.querySelector(".passo-cx.ativo");
        return at ? at.getAttribute("data-passo") : null;
      }
      /* na fase de captura, para ler o passo ANTES de o formulario trocar de passo:
         um ouvinte no proprio botao rodaria depois, vendo o passo ja trocado */
      document.addEventListener("click", function(ev){
        var alvo = ev.target && ev.target.closest ? ev.target.closest("#faProx") : null;
        if (!alvo) return;
        var antes = passoAtivo();
        setTimeout(function(){
          var depois = passoAtivo();
          if (!depois || depois === antes) return;
          evento("ViewContent", "prediagnostico_passo", juntar({ passo: depois }));
        }, 120);
      }, true);
    })();

    /* 4. CONCLUSAO DO ENVIO */
    (function(){
      var bt = document.getElementById("enviar");
      if (!bt) return;
      bt.addEventListener("click", function(){
        if (bt.getAttribute("aria-disabled") === "true" || !bt.getAttribute("href")) return;
        evento("CompleteRegistration", "prediagnostico_enviado", juntar({ pagina: location.pathname }));
      });
    })();

  });
})();
