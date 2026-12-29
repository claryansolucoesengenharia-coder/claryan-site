import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const D = window.__MAPA3D;
if (D) iniciar(D);

function iniciar(D) {
  const palco = document.getElementById("palco3d");
  const tela  = document.getElementById("tela3d");
  const cartao = document.getElementById("cartao3d");
  if (!palco || !tela) return;

  const CIANO = 0x38bdf8, CIANO_F = 0x7dd3fc, OURO = 0xd99a3d, OURO_C = 0xf0c27b, CREME = 0xf3eee4;
  const MAPW = 1000, MAPH = 1035, ESC = 0.08;      /* unidades do mapa -> unidades 3D */
  const ALT_PINO = 3.4;
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* mapa -> coordenadas do mundo (plano XZ, Y e a altura) */
  const mx = x => (x - MAPW / 2) * ESC;
  const mz = y => (y - MAPH / 2) * ESC;

  /* ---------- cena ---------- */
  const cena = new THREE.Scene();
  cena.fog = new THREE.Fog(0x061324, 95, 250);

  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  const CAM0 = new THREE.Vector3(0, 62, 74);
  cam.position.copy(CAM0);

  const rend = new THREE.WebGLRenderer({ canvas: tela, antialias: true, alpha: true });
  rend.setClearColor(0x000000, 0);

  const ctrl = new OrbitControls(cam, tela);
  ctrl.enableDamping = true;
  ctrl.dampingFactor = 0.07;
  ctrl.minDistance = 46;   /* perto: cabe uma regiao na tela */
  ctrl.maxDistance = 150;  /* longe: o Brasil inteiro com folga, sem sumir na nevoa */
  ctrl.maxPolarAngle = Math.PI * 0.49;   /* nao deixa passar por baixo do chao */
  ctrl.minPolarAngle = 0.12;
  ctrl.autoRotate = !calmo;
  ctrl.autoRotateSpeed = 0.35;
  ctrl.target.set(0, 0, 0);

  /* a roda do mouse rola a pagina; so da zoom depois de clicar no mapa */
  ctrl.enableZoom = false;
  tela.addEventListener("pointerdown", () => { ctrl.enableZoom = true; }, true);
  tela.addEventListener("pointerleave", () => { ctrl.enableZoom = false; });

  /* para a rotacao assim que a pessoa encosta */
  let parado = 0;
  const encostou = () => { ctrl.autoRotate = false; parado = performance.now(); };
  tela.addEventListener("pointerdown", encostou);
  tela.addEventListener("wheel", encostou, { passive: true });

  /* ---------- luzes ---------- */
  cena.add(new THREE.AmbientLight(0x5f9ad0, 1.1));
  const luz = new THREE.DirectionalLight(0x9fd8ff, 1.3);
  luz.position.set(-30, 60, 34);
  cena.add(luz);
  const luzOuro = new THREE.PointLight(OURO, 2.2, 90);
  luzOuro.position.set(0, 16, 0);
  cena.add(luzOuro);

  /* ---------- base de projecao ---------- */
  const base = new THREE.Group();
  cena.add(base);

  const grade = new THREE.PolarGridHelper(52, 16, 10, 96, 0x1d4a72, 0x1d4a72);
  grade.material.transparent = true;
  grade.material.opacity = 0.34;
  grade.position.y = -0.6;
  base.add(grade);

  const aneis = new THREE.Group();
  [20, 31, 42, 52].forEach((r, i) => {
    const g = new THREE.RingGeometry(r, r + 0.16, 128);
    const m = new THREE.MeshBasicMaterial({
      color: i === 1 ? CIANO : 0x1d4a72, transparent: true,
      opacity: i === 1 ? 0.5 : 0.34, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    const a = new THREE.Mesh(g, m);
    a.rotation.x = -Math.PI / 2;
    a.position.y = -0.55;
    aneis.add(a);
  });
  /* varredura do radar */
  const setor = new THREE.Mesh(
    new THREE.CircleGeometry(52, 48, 0, Math.PI / 7),
    new THREE.MeshBasicMaterial({ color: CIANO, transparent: true, opacity: 0.1,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  setor.rotation.x = -Math.PI / 2;
  setor.position.y = -0.5;
  aneis.add(setor);
  base.add(aneis);

  /* ---------- estados em relevo ---------- */
  function formas(d) {
    const out = [];
    d.split("M").slice(1).forEach(parte => {
      const pts = parte.replace(/Z\s*$/, "").split("L").map(p => p.trim().split(/\s+/).map(Number));
      if (pts.length < 3) return;
      const f = new THREE.Shape();
      f.moveTo(mx(pts[0][0]), -mz(pts[0][1]));
      for (let i = 1; i < pts.length; i++) f.lineTo(mx(pts[i][0]), -mz(pts[i][1]));
      f.closePath();
      out.push(f);
    });
    return out;
  }

  const matUF = new THREE.MeshPhysicalMaterial({
    color: 0x1f5f9c, transparent: true, opacity: 0.56,
    roughness: 0.34, metalness: 0.12,
    emissive: 0x0d3a63, emissiveIntensity: 0.55,
    clearcoat: 0.6, side: THREE.DoubleSide
  });
  const matBorda = new THREE.LineBasicMaterial({
    color: CIANO_F, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending
  });

  const territorio = new THREE.Group();
  const ESPESSURA = 1.5;
  D.estados.forEach(e => {
    formas(e.d).forEach(f => {
      const geo = new THREE.ExtrudeGeometry(f, { depth: ESPESSURA, bevelEnabled: false, curveSegments: 1 });
      geo.rotateX(-Math.PI / 2);
      territorio.add(new THREE.Mesh(geo, matUF));
      /* borda neon no topo do relevo */
      const pts = f.getPoints(1).map(p => new THREE.Vector3(p.x, ESPESSURA + 0.02, -p.y));
      const lg = new THREE.BufferGeometry().setFromPoints(pts);
      territorio.add(new THREE.LineLoop(lg, matBorda));
    });
  });
  cena.add(territorio);

  /* ---------- varredura de luz ---------- */
  const scan = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 5.5),
    new THREE.MeshBasicMaterial({ color: CIANO_F, transparent: true, opacity: 0.3,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  scan.rotation.x = -Math.PI / 2;
  scan.position.y = ESPESSURA + 0.12;
  cena.add(scan);

  /* ---------- pinos ---------- */
  const hub = D.cidades.find(c => c.hub) || D.cidades[0];
  const pinos = new THREE.Group();
  cena.add(pinos);

  const AMBAR = 0xf0c27b;
  const geoCabeca = new THREE.SphereGeometry(0.5, 16, 12);
  const geoPolo = new THREE.SphereGeometry(0.72, 20, 14);
  const geoHub = new THREE.SphereGeometry(1.05, 24, 18);
  const matAmbar = new THREE.MeshBasicMaterial({ color: AMBAR });
  const matOuro = new THREE.MeshBasicMaterial({ color: OURO });
  const matHub = new THREE.MeshBasicMaterial({ color: CREME });
  const matHaste = new THREE.LineBasicMaterial({ color: OURO, transparent: true, opacity: 0.4 });
  const matHastePolo = new THREE.LineBasicMaterial({ color: OURO, transparent: true, opacity: 0.7 });
  function anel(x, y, z, r, cor, op) {
    const a = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.12, 40),
      new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: op,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    a.rotation.x = -Math.PI / 2; a.position.set(x, y, z);
    return a;
  }

  const alvos = [];
  D.cidades.forEach(c => {
    const x = mx(c.x), z = mz(c.y), yTopo = ESPESSURA + ALT_PINO * (c.hub ? 1.5 : 1);
    const g = new THREE.Group();
    const haste = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, ESPESSURA, z), new THREE.Vector3(x, yTopo, z)]);
    g.add(new THREE.Line(haste, c.cat === "atendida" ? matHaste : matHastePolo));
    const cab = new THREE.Mesh(
      c.hub ? geoHub : c.polo ? geoPolo : geoCabeca,
      c.hub ? matHub : c.polo ? matOuro : matAmbar);
    /* polo leva anel duplo no chao */
    if (c.polo) {
      g.add(anel(x, ESPESSURA + 0.06, z, 1.0, OURO, 0.6));
      g.add(anel(x, ESPESSURA + 0.06, z, 1.45, OURO, 0.3));
    }
    cab.position.set(x, yTopo, z);
    cab.userData.cidade = c;
    g.add(cab);
    /* halo do hub */
    if (c.hub) {
      const halo = anel(x, ESPESSURA + 0.08, z, 1.4, CREME, 0.6);
      halo.userData.pulso = true;
      g.add(halo);
    }
    pinos.add(g);
    alvos.push(cab);
    c._pos = new THREE.Vector3(x, yTopo, z);
  });

  /* ---------- painel lateral ---------- */
  const telaV = new THREE.Vector3();
  let sel = null;
  function ponto2d(v3) {
    telaV.copy(v3).project(cam);
    const r = tela.getBoundingClientRect();
    return [(telaV.x * 0.5 + 0.5) * r.width, (-telaV.y * 0.5 + 0.5) * r.height, telaV.z];
  }
  /* "Padaria X: fez isso" -> cabeca e resumo; sem dois-pontos, so resumo */
  function partes(c) {
    const m = /^([^:]{3,64}):\s*(.+)$/.exec(c.d || "");
    return m ? { cab: m[1].trim(), res: m[2].trim() } : { cab: "", res: (c.d || "").trim() };
  }
  function nivel(c) { return c.hub ? "Base da operação" : c.polo ? "Polo com retorno" : "Cidade atendida"; }

  function abrir(c, malha) {
    sel = malha;
    const { cab, res } = partes(c);
    cartao.querySelector(".uf").textContent = c.n + " – " + c.uf;
    const h3 = cartao.querySelector("h3");
    h3.textContent = cab;
    h3.hidden = !cab;
    cartao.querySelector("p.res").textContent = res;
    cartao.querySelector(".selo").textContent = nivel(c);
    cartao.classList.add("ver");
  }
  function fechar() { sel = null; cartao.classList.remove("ver"); }
  cartao.querySelector(".x").addEventListener("click", fechar);

  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();

  /* ---------- hover (so em quem tem mouse) ---------- */
  const dica = document.getElementById("dica3d");
  const temMouse = matchMedia("(hover:hover) and (pointer:fine)").matches;
  let sobre = null;
  if (dica && temMouse) {
    tela.addEventListener("pointermove", e => {
      const r = tela.getBoundingClientRect();
      mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      mouse.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      ray.setFromCamera(mouse, cam);
      const hit = ray.intersectObjects(alvos, false)[0];
      const alvo = hit ? hit.object : null;
      if (alvo !== sobre) {
        sobre = alvo;
        if (!alvo) dica.classList.remove("ver");
        else {
          const c = alvo.userData.cidade, pr = partes(c);
          dica.innerHTML = "";
          const t = document.createElement("b"); t.textContent = c.n + " – " + c.uf; dica.appendChild(t);
          if (pr.cab) { const q = document.createElement("i"); q.textContent = pr.cab; dica.appendChild(q); }
          const u = document.createElement("span"); u.textContent = pr.res; dica.appendChild(u);
          dica.classList.add("ver");
        }
      }
      if (alvo) {
        const x = e.clientX - r.left, y = e.clientY - r.top;
        dica.style.left = Math.min(Math.max(x, 12), r.width - 12) + "px";
        dica.style.top = (y - 16) + "px";
        dica.classList.toggle("esq", x > r.width - 240);
      }
      tela.style.cursor = alvo ? "pointer" : "";
    });
    tela.addEventListener("pointerleave", () => { sobre = null; dica.classList.remove("ver"); });
  }

  /* ---------- clique nos pinos ---------- */
  ray.params.Points = { threshold: 1 };
  let baixouEm = null;
  tela.addEventListener("pointerdown", e => { baixouEm = [e.clientX, e.clientY]; });
  tela.addEventListener("pointerup", e => {
    if (!baixouEm) return;
    const moveu = Math.hypot(e.clientX - baixouEm[0], e.clientY - baixouEm[1]) > 6;
    baixouEm = null;
    if (moveu) return;                     /* arrastou a camera, nao e clique */
    const r = tela.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouse.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(mouse, cam);
    const hit = ray.intersectObjects(alvos, false)[0];
    if (hit) abrir(hit.object.userData.cidade, hit.object);
    else fechar();
  });

  /* ---------- resetar ---------- */
  const btn = document.getElementById("reset3d");
  if (btn) btn.addEventListener("click", () => {
    cam.position.copy(CAM0);
    ctrl.target.set(0, 0, 0);
    ctrl.update();
    ctrl.autoRotate = !calmo;
    fechar();
  });

  /* ---------- tamanho ---------- */
  function medir() {
    const w = palco.clientWidth, h = palco.clientHeight;
    rend.setPixelRatio(Math.min(devicePixelRatio, 2));
    rend.setSize(w, h, false);
    cam.aspect = w / h;
    /* tela estreita: a camera recua ate o Brasil caber inteiro */
    if (!medir.feito && w && h) {
      medir.feito = true;
      CAM0.multiplyScalar(Math.min(1.5, Math.max(1, 1.12 / cam.aspect)));
      cam.position.copy(CAM0);
    }
    cam.updateProjectionMatrix();
  }
  new ResizeObserver(medir).observe(palco);
  medir();

  /* ---------- laco ---------- */
  let visivel = true;
  new IntersectionObserver(es => { visivel = es[0].isIntersecting; },
    { threshold: 0.01 }).observe(palco);

  const relogio = new THREE.Clock();
  let tempo = 0;
  function quadro() {
    requestAnimationFrame(quadro);
    if (!visivel) return;
    const dt = Math.min(relogio.getDelta(), 0.05);
    tempo += dt;
    const t = tempo;

    if (!calmo) {
      aneis.rotation.y = t * 0.12;
      scan.position.z = ((t * 7) % 110) - 55;
      pinos.children.forEach(g => g.children.forEach(o => {
        if (!o.userData.pulso) return;
        const f = (t % 2.9) / 2.9;
        o.scale.setScalar(1 + f * 4.2);
        o.material.opacity = 0.6 * (1 - f);
      }));
      /* volta a girar sozinho depois de 4s parado */
      if (!ctrl.autoRotate && parado && performance.now() - parado > 4000) ctrl.autoRotate = true;
    }

    ctrl.update();

    /* destaque do pino sob o mouse e do selecionado */
    const pulso = calmo ? 1 : 1 + Math.sin(t * 4.2) * 0.07;
    alvos.forEach(a => {
      const quer = a === sobre ? 1.5 * pulso : a === sel ? 1.32 : 1;
      a.scale.setScalar(a.scale.x + (quer - a.scale.x) * 0.22);
    });

    rend.render(cena, cam);
  }
  window.__MAPA3D_OK = true;
  quadro();
}
