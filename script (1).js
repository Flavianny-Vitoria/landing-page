// ===== CONFIGURAÇÃO DO GOOGLE APPS SCRIPT =====
const URL_APPS_SCRIPT = "https://script.google.com/macros/s/AKfycbxHmhfiGyV8OWm7FwQsfPcahtVg02IYfXqEa04147lb5CxQEESSU1hPrijXpOTnIASHpg/exec";

const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ===== FUNDO 3D (Three.js): túnel de partículas + "N" de cristal em wireframe + anéis =====
(function fundo3D() {
  const canvas = document.getElementById("bg");
  if (!window.THREE || !canvas) return;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const cena = new THREE.Scene();
  cena.fog = new THREE.FogExp2(0x070B14, 0.035);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
  camera.position.z = 14;

  const CIANO = 0x22D3FF, AZUL = 0x1F5CFF;
  const grupo = new THREE.Group();
  cena.add(grupo);

  // Partículas distribuídas em profundidade
  const N = innerWidth < 700 ? 900 : 2200;
  const pos = new Float32Array(N * 3), cor = new Float32Array(N * 3);
  const c1 = new THREE.Color(CIANO), c2 = new THREE.Color(AZUL);
  for (let i = 0; i < N; i++) {
    const r = 6 + Math.random() * 40, t = Math.random() * Math.PI * 2;
    pos.set([Math.cos(t) * r, (Math.random() - 0.5) * 50, Math.sin(t) * r - 15], i * 3);
    const c = c1.clone().lerp(c2, Math.random());
    cor.set([c.r, c.g, c.b], i * 3);
  }
  const geoP = new THREE.BufferGeometry();
  geoP.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geoP.setAttribute("color", new THREE.BufferAttribute(cor, 3));
  const pontos = new THREE.Points(geoP, new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  cena.add(pontos);

  // Núcleo: icosaedro wireframe + versão sólida translúcida
  const nucleo = new THREE.Mesh(new THREE.IcosahedronGeometry(3.2, 1), new THREE.MeshBasicMaterial({ color: CIANO, wireframe: true, transparent: true, opacity: 0.35 }));
  const miolo = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 0), new THREE.MeshBasicMaterial({ color: AZUL, transparent: true, opacity: 0.18 }));
  grupo.add(nucleo, miolo);

  // Anéis neon (referência ao anel do e-book)
  const aneis = [5.2, 6.8, 8.6].map((raio, i) => {
    const a = new THREE.Mesh(new THREE.TorusGeometry(raio, 0.035, 8, 140), new THREE.MeshBasicMaterial({ color: i % 2 ? AZUL : CIANO, transparent: true, opacity: 0.55 - i * 0.12 }));
    a.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    grupo.add(a);
    return a;
  });

  // Cubos flutuantes em wireframe
  const cubos = Array.from({ length: 14 }, () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: Math.random() > 0.5 ? CIANO : AZUL, wireframe: true, transparent: true, opacity: 0.5 }));
    m.position.set((Math.random() - 0.5) * 34, (Math.random() - 0.5) * 22, (Math.random() - 0.5) * 20 - 4);
    m.scale.setScalar(0.4 + Math.random() * 1.2);
    m.userData = { v: 0.2 + Math.random() * 0.6, f: Math.random() * 6 };
    cena.add(m);
    return m;
  });

  let mx = 0, my = 0, rolagem = 0;
  addEventListener("mousemove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  addEventListener("scroll", () => { rolagem = scrollY / Math.max(1, document.body.scrollHeight - innerHeight); }, { passive: true });
  function ajustar() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener("resize", ajustar); ajustar();

  const relogio = new THREE.Clock();
  (function loop() {
    const t = relogio.getElapsedTime();
    const k = reduzir ? 0.15 : 1;
    nucleo.rotation.set(t * 0.18 * k, t * 0.25 * k, 0);
    miolo.rotation.copy(nucleo.rotation);
    miolo.scale.setScalar(1 + Math.sin(t * 1.5) * 0.06);
    aneis.forEach((a, i) => { a.rotation.x += 0.002 * (i + 1) * k; a.rotation.y += 0.003 * (3 - i) * k; });
    cubos.forEach((c) => { c.rotation.x += 0.004 * c.userData.v * k; c.rotation.y += 0.006 * c.userData.v * k; c.position.y += Math.sin(t * c.userData.v + c.userData.f) * 0.004 * k; });
    pontos.rotation.y = t * 0.02 * k + rolagem * 2;
    grupo.position.x = 5.5 - rolagem * 8;           // o núcleo desliza conforme a rolagem
    grupo.position.y = -rolagem * 6 + Math.sin(t * 0.8) * 0.4;
    camera.position.x += (mx * 3 - camera.position.x) * 0.04;   // parallax do mouse
    camera.position.y += (-my * 2 - camera.position.y) * 0.04;
    camera.position.z = 14 - rolagem * 5;
    camera.lookAt(0, 0, 0);
    renderer.render(cena, camera);
    requestAnimationFrame(loop);
  })();
})();

// ===== PALAVRA ANIMADA NO TÍTULO (digita e apaga) =====
(function digitar() {
  const el = document.getElementById("palavra");
  const lista = ["Visível", "Encontrado", "Lembrado", "Procurado"];
  if (reduzir) return;
  let i = 0, j = lista[0].length, apagando = false;
  setTimeout(function passo() {
    const p = lista[i];
    el.textContent = p.slice(0, j);
    if (!apagando && j === p.length) { apagando = true; return setTimeout(passo, 1800); }
    if (apagando && j === 0) { apagando = false; i = (i + 1) % lista.length; }
    j += apagando ? -1 : 1;
    setTimeout(passo, apagando ? 45 : 95);
  }, 2200);
})();

// ===== REVELAÇÃO AO ROLAR, CONTADORES E LINHA DE PROGRESSO =====
document.querySelectorAll(".numero, .card-item, .titulo-secao, .intro-secao, .sobre p, .btn-cta, .faixa").forEach((el, i) => {
  el.classList.add("rev"); el.style.transitionDelay = (i % 5) * 0.08 + "s";
});
const obs = new IntersectionObserver((itens) => itens.forEach((it) => {
  if (!it.isIntersecting) return;
  it.target.classList.add("on");
  const b = it.target.querySelector("b[data-alvo]");
  if (b) contar(b);
  if (it.target.classList.contains("card-item")) document.getElementById("linha").style.width = "100%";
  obs.unobserve(it.target);
}), { threshold: 0.2 });
document.querySelectorAll(".rev").forEach((el) => obs.observe(el));

function contar(el) {
  const alvo = +el.dataset.alvo, pre = el.dataset.prefixo || "", suf = el.dataset.sufixo || "";
  const ini = performance.now();
  (function f(agora) {
    const p = Math.min((agora - ini) / 1400, 1);
    el.textContent = pre + Math.round(alvo * (1 - Math.pow(1 - p, 3))) + suf;
    if (p < 1) requestAnimationFrame(f);
  })(ini);
}

// Barra de progresso e luz que segue o cursor
const barra = document.getElementById("progresso"), luz = document.getElementById("luz");
addEventListener("scroll", () => { barra.style.width = (scrollY / (document.body.scrollHeight - innerHeight)) * 100 + "%"; }, { passive: true });
addEventListener("mousemove", (e) => { luz.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; });

// Inclinação 3D nos cards
if (!reduzir) document.querySelectorAll("[data-tilt]").forEach((c) => {
  c.addEventListener("mousemove", (e) => {
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    c.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateZ(6px)`;
  });
  c.addEventListener("mouseleave", () => { c.style.transform = ""; });
});

// ===== CAPTCHA DE SOMA SIMPLES (1 A 9) =====
const numA = Math.floor(Math.random() * 9) + 1;
const numB = Math.floor(Math.random() * 9) + 1;
document.getElementById("pergunta").textContent = `Quanto é ${numA} + ${numB}?`;

// ===== MÁSCARA DE WHATSAPP =====
const campoWhats = document.getElementById("whatsapp");
campoWhats.addEventListener("input", () => {
  let v = campoWhats.value.replace(/\D/g, "").slice(0, 11);
  if (v.length > 6) v = `(${v.slice(0, 2)}) ${v.slice(2, 7)}-${v.slice(7)}`;
  else if (v.length > 2) v = `(${v.slice(0, 2)}) ${v.slice(2)}`;
  else if (v.length > 0) v = `(${v}`;
  campoWhats.value = v;
});

// ===== VALIDAÇÃO E ENVIO DO FORMULÁRIO =====
const form = document.getElementById("form-lead");
const divErro = document.getElementById("erro");
const btnEnviar = document.getElementById("btn");

form.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  divErro.textContent = "";

  const nome = document.getElementById("nome").value.trim();
  const email = document.getElementById("email").value.trim();
  const whatsapp = campoWhats.value.trim();
  const honeypot = document.getElementById("site").value;
  const respostaCaptcha = Number(document.getElementById("captcha").value);
  const aceiteLgpd = document.getElementById("aceite").checked;

  if (honeypot) { mostrarSucesso(); return; }
  if (!email && !whatsapp) return mostrarErro("Por favor, informe seu e-mail ou WhatsApp para receber o e-book.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return mostrarErro("Digite um endereço de e-mail válido.");
  if (whatsapp && whatsapp.replace(/\D/g, "").length < 10) return mostrarErro("Digite o WhatsApp completo com DDD.");
  if (respostaCaptcha !== numA + numB) return mostrarErro("A soma de verificação está incorreta. Tente novamente.");
  if (!aceiteLgpd) return mostrarErro("Você precisa concordar com a política de privacidade para continuar.");

  const dadosLead = { nome, email, whatsapp };
  btnEnviar.disabled = true;
  btnEnviar.textContent = "Enviando...";

  try {
    if (!URL_APPS_SCRIPT) {
      console.log("MODO TESTE — Dados capturados:", dadosLead);
      await new Promise((r) => setTimeout(r, 800));
    } else {
      await fetch(URL_APPS_SCRIPT, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain; charset=utf-8" },
        body: JSON.stringify(dadosLead)
      });
    }
    mostrarSucesso();
  } catch (erroEnvio) {
    console.error("Erro ao enviar lead:", erroEnvio);
    mostrarErro("Não foi possível enviar seus dados. Verifique sua conexão e tente novamente.");
    btnEnviar.disabled = false;
    btnEnviar.textContent = "Quero meu e-book";
  }
});

function mostrarErro(mensagem) { divErro.textContent = mensagem; }

function mostrarSucesso() {
  form.style.display = "none";
  document.getElementById("sucesso").style.display = "block";
}
