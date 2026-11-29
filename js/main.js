/* =========================================================
   Química 3 — scripts compartilhados por todas as páginas
   Para mudar o menu ou o rodapé, edite só este arquivo.
   ========================================================= */

const SITE = {
  marca: "QUÍMICA·3",
  rodape: "Trabalho de Química 3 · 2º bimestre (2026/2) · Prof.ª Jaqueline",
  creditos: "Mascote: Hatsune Miku © Crypton Future Media, INC. (licença PIAPRO) · ilustração de fã, uso escolar sem fins comerciais",
  paginas: [
    { href: "index.html", nome: "Apresentação" },
    { href: "cinetica.html", nome: "Cinética Química" },
    { href: "equilibrio.html", nome: "Equilíbrio Químico" },
    { href: "equilibrio-ionico.html", nome: "Equilíbrio iônico da água" },
    { href: "audiovisual.html", nome: "Produção Audiovisual" },
    { href: "enem.html", nome: "De Olho no ENEM" },
  ],
};

const PARADO = matchMedia("(prefers-reduced-motion: reduce)").matches;
const virgula = (v, d = 1) => v.toFixed(d).replace(".", ",");

/* ---------- Fundo: anéis concêntricos (a animação é feita no CSS) ---------- */
(function fundo() {
  const bg = document.createElement("div");
  bg.className = "bg-rings";
  bg.setAttribute("aria-hidden", "true");
  document.body.prepend(bg);
})();

/* =========================================================
   Hero: onda 3D feita de "moléculas"
   Cada página escolhe um modo pelo atributo data-onda do <section class="hero">:
   - (nenhum)     → onda decorativa
   - "cinetica"   → controle de temperatura: moléculas mais agitadas e rápidas
   - "equilibrio" → reação direta x inversa: as velocidades se igualam
   - "ph"         → partículas claras (H₃O⁺) e escuras (OH⁻) conforme o pH
   ========================================================= */
(function ondaDeParticulas() {
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const modo = hero.dataset.onda || "decorativa";
  const frame = hero.querySelector(".frame");

  hero.insertAdjacentHTML("afterbegin", `
    <canvas class="hero-wave" aria-hidden="true"></canvas>
    <span class="deco deco-u" aria-hidden="true"></span>
    <span class="deco deco-c" aria-hidden="true"></span>
    <span class="deco deco-arrows" aria-hidden="true"><i></i><i></i><i></i></span>
    <span class="deco deco-dots" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>`);

  /* ----- painel de controle de cada modo ----- */
  const PAINEL = {
    cinetica: `
      <label>Temperatura <output>morna</output></label>
      <input type="range" min="0" max="100" value="35" aria-label="Temperatura das moléculas">
      <p class="wave-status">Aqueça as moléculas: mais agitação → mais colisões → reação mais rápida.</p>`,
    equilibrio: `
      <div class="wave-legend"><span><i class="lg-a"></i>reação direta →</span><span><i class="lg-b"></i>← reação inversa</span></div>
      <p class="wave-status" aria-live="polite"></p>
      <button class="btn small ghost" type="button">+ Reagente (perturbar)</button>`,
    ph: `
      <label>pH <output>7,0</output></label>
      <input type="range" min="0" max="14" step="0.1" value="7" aria-label="pH da solução">
      <div class="wave-legend"><span><i class="lg-a"></i>H₃O⁺</span><span><i class="lg-b"></i>OH⁻</span></div>
      <p class="wave-status" aria-live="polite"></p>`,
  };
  let ui = null;
  if (PAINEL[modo] && frame) {
    ui = document.createElement("div");
    ui.className = "wave-ui";
    ui.innerHTML = PAINEL[modo];
    frame.append(ui);
  }

  const cv = hero.querySelector(".hero-wave");
  const ctx = cv.getContext("2d");
  let W, H, raio, N, M, prata, escura, visivel = true;

  // bolinha sombreada desenhada uma vez e reaproveitada (fica leve)
  function criarSprite(r, cores) {
    const s = document.createElement("canvas");
    const d = Math.ceil(r * 2 + 2);
    s.width = s.height = d;
    const c = s.getContext("2d");
    const g = c.createRadialGradient(d * 0.38, d * 0.34, r * 0.1, d / 2, d / 2, r);
    cores.forEach((cor, i) => g.addColorStop(i / (cores.length - 1), cor));
    c.fillStyle = g; c.beginPath(); c.arc(d / 2, d / 2, r, 0, Math.PI * 2); c.fill();
    return s;
  }

  // mede o espaço livre entre o título e o painel/texto de baixo, para centralizar a onda nele
  const area = { cy: 0, gap: 0 };
  function medir() {
    const hb = hero.getBoundingClientRect();
    const t = hero.querySelector("h1");
    const baixo = [ui, hero.querySelector(".lead"), hero.querySelector(".hero-actions")]
      .filter(Boolean).map(e => e.getBoundingClientRect().top - hb.top);
    const topo = t ? t.getBoundingClientRect().bottom - hb.top : H * 0.3;
    const base = baixo.length ? Math.min(...baixo) : H * 0.85;
    area.cy = (topo + base) / 2;
    area.gap = Math.max(140, base - topo);
  }

  function tamanho() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = hero.clientWidth; H = hero.clientHeight;
    medir();
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    raio = Math.min(4.4, Math.max(2.2, W / 360));
    N = W < 700 ? 16 : 24;
    M = Math.round((W * 0.92) / (raio * 1.85));
    prata = criarSprite(raio * 2, ["#f4f4fa", "#9a9aac", "#2a2a34"]);
    escura = criarSprite(raio * 2, ["#77778a", "#3a3a48", "#121218"]);
  }

  // número "aleatório" fixo para cada bolinha (sempre o mesmo)
  const hash = (i, j) => { const x = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return x - Math.floor(x); };

  const pts = [];
  /* desenha uma fita de partículas
     o: { fios, j0, cy, A, larg, fase, dir, jit, tJit, tipo(i,j) → sprite } */
  function fita(o) {
    const span = W * 0.92, cx = W / 2, D = 520;
    for (let jj = 0; jj < o.fios; jj++) {
      const s = jj / (o.fios - 1) - 0.5;
      for (let i = 0; i < M; i++) {
        const u = i / (M - 1);
        const env = 0.18 + 0.82 * Math.sin(Math.PI * u);
        const f = o.fase * o.dir;
        const meio = o.A * env * (0.6 * Math.sin(Math.PI * 2 * 1.1 * u + f * 0.8)
                                + 0.4 * Math.sin(Math.PI * 2 * 2.2 * u - f * 0.55 + 1));
        const ang = Math.PI * 2 * 1.3 * u + f * 0.5;
        const w = o.larg * env;
        let tremor = 0;
        if (o.jit) tremor = o.jit * Math.sin(o.tJit + hash(i, jj + o.j0) * 6.283);
        const z = s * w * Math.cos(ang);
        const p = D / (D + z);
        pts.push([cx + (u - 0.5) * span * p, o.cy + (meio + s * w * Math.sin(ang) + tremor) * p, z, p, o.tipo(i, jj + o.j0)]);
      }
    }
  }

  /* ----- estado de cada modo ----- */
  const est = { fase: 0, fase2: 0, tJit: 0, k: 0, temp: 0.35, ph: 7, txt: "" };
  const status = ui && ui.querySelector(".wave-status");
  const escrever = t => { if (status && t !== est.txt) { status.innerHTML = t; est.txt = t; } };

  if (modo === "cinetica") {
    const r = ui.querySelector("input"), out = ui.querySelector("output");
    const nome = v => (v < 0.2 ? "fria" : v < 0.45 ? "morna" : v < 0.75 ? "quente" : "muito quente");
    r.addEventListener("input", () => { est.temp = r.value / 100; out.textContent = nome(est.temp); });
    r.addEventListener("change", () => {                  // a mascote comenta quando solta o controle
      const T = est.temp;
      if (T >= 0.8) window.miku?.("brava", "Ei, tá <b>quente demais</b>! As moléculas tão batendo pra todo lado… e é por isso que a reação acelera.");
      else if (T <= 0.15) window.miku?.("normal", "Brrr… no frio as moléculas ficam <b>preguiçosas</b>. Poucas colisões, reação lenta.");
      else window.miku?.("explicando", "Mais calor → mais <b>energia</b> e mais <b>colisões</b> → reação mais rápida.");
    });
  }
  if (modo === "equilibrio") {
    ui.querySelector("button").addEventListener("click", () => {
      est.k = 0; est.avisou = false;
      window.miku?.("explicando", "Opa, entrou mais reagente! A reação direta acelera pra consumir o excesso. Isso é <b>Le Chatelier</b>.");
    });
  }
  if (modo === "ph") {
    const r = ui.querySelector("input"), out = ui.querySelector("output");
    r.addEventListener("input", () => { est.ph = +r.value; out.textContent = virgula(est.ph); });
    r.addEventListener("change", () => {
      const ph = est.ph;
      if (ph < 3) window.miku?.("brava", "Cuidado! pH " + virgula(ph) + " é <b>muito ácido</b>, tipo suco gástrico.");
      else if (ph > 11) window.miku?.("brava", "pH " + virgula(ph) + " é <b>muito básico</b>! Coisa de produto de limpeza, não encosta.");
      else if (Math.abs(ph - 7) < 0.3) window.miku?.("feliz", "Neutro, igual água pura. <b>Paz</b>. 😌");
      else window.miku?.("explicando", ph < 7 ? "Levemente ácido, tipo café ou refrigerante." : "Levemente básico, tipo água do mar ou creme dental.");
    });
  }

  function desenhar(dt) {
    ctx.clearRect(0, 0, W, H);
    pts.length = 0;
    const pequeno = W < 700;
    const cy = area.cy;
    const A = Math.min(H * (pequeno ? 0.07 : 0.11), area.gap * 0.2);
    const larg = Math.min(H * (pequeno ? 0.13 : 0.2), area.gap * 0.4);
    const sempre = () => prata;

    if (modo === "cinetica") {
      const T = est.temp;
      est.fase += dt * (0.35 + 2.4 * T);                 // mais quente → onda mais rápida
      est.tJit += dt * (6 + 16 * T);                     // vibração das moléculas
      fita({ fios: N, j0: 0, cy, A: A * (0.55 + 0.8 * T), larg, fase: est.fase, dir: 1,
             jit: raio * 3.5 * T ** 1.5, tJit: est.tJit, tipo: sempre });
    } else if (modo === "equilibrio") {
      est.k += (1 - est.k) * Math.min(1, dt * 0.4);      // as velocidades vão se igualando (~8 s)
      const fora = 1 - est.k;
      est.fase += dt * (1 + 1.3 * fora);                 // direta começa rápida…
      est.fase2 += dt * (1 - 0.85 * fora);               // …inversa começa lenta
      const sep = Math.min(H * (pequeno ? 0.05 : 0.065), area.gap * 0.16), n = Math.round(N / 2);
      fita({ fios: n, j0: 0, cy: cy - sep, A: A * (1 + 0.5 * fora), larg: larg * 0.55, fase: est.fase, dir: 1, tipo: () => prata });
      fita({ fios: n, j0: 100, cy: cy + sep, A: A * (1 - 0.65 * fora), larg: larg * 0.55, fase: est.fase2, dir: -1, tipo: () => escura });
      escrever(est.k > 0.97
        ? "<b>Equilíbrio dinâmico:</b> v₁ = v₂. As duas reações continuam, na mesma velocidade."
        : "v₁ &gt; v₂: a reação direta ainda é mais rápida… as velocidades estão se igualando.");
      if (est.k > 0.97 && !est.avisou) {
        est.avisou = true;
        window.miku?.("feliz", "Isso! <b>v₁ = v₂</b>, chegou no equilíbrio! ✨ Agora aperta “+ Reagente” pra bagunçar.");
      }
    } else if (modo === "ph") {
      est.fase += dt;
      const fracH = (14 - est.ph) / 14;                  // pH baixo → mais H₃O⁺
      fita({ fios: N, j0: 0, cy, A, larg, fase: est.fase, dir: 1, tipo: (i, j) => (hash(i, j) < fracH ? prata : escura) });
      const ph = est.ph;
      escrever(Math.abs(ph - 7) < 0.05
        ? "pH 7 · <b>neutro</b>: H₃O⁺ e OH⁻ em quantidades iguais."
        : ph < 7
          ? `pH ${virgula(ph)} · <b>ácido</b>: predominam os íons H₃O⁺ (partículas claras).`
          : `pH ${virgula(ph)} · <b>básico</b>: predominam os íons OH⁻ (partículas escuras).`);
    } else {
      est.fase += dt;
      fita({ fios: N, j0: 0, cy, A, larg, fase: est.fase, dir: 1, tipo: sempre });
    }

    pts.sort((a, b) => b[2] - a[2]);                       // de trás para a frente
    for (const [x, y, , p, spr] of pts) {
      const tam = (spr.width / 2) * p;
      ctx.globalAlpha = Math.min(1, 0.55 + 0.45 * (p - 0.85) / 0.3);
      ctx.drawImage(spr, x - tam / 2, y - tam / 2, tam, tam);
    }
    ctx.globalAlpha = 1;
  }

  tamanho();
  // recalcula quando o hero muda de tamanho (girar o celular, fontes carregando…)
  new ResizeObserver(() => { tamanho(); if (PARADO) desenhar(0); }).observe(hero);
  document.fonts && document.fonts.ready.then(() => { medir(); if (PARADO) desenhar(0); });
  setTimeout(medir, 1600);                                 // depois da animação de entrada do texto
  if (PARADO) {                                            // sem animação: desenha só uma vez
    est.fase = 3; est.k = 1; desenhar(0);
    ui && ui.addEventListener("input", () => desenhar(0));
    return;
  }
  new IntersectionObserver(e => { visivel = e[0].isIntersecting; }).observe(hero);
  let ultimo = 0;
  (function loop(agora) {
    const dt = Math.min(0.1, (agora - ultimo) / 1000);
    if (visivel && agora - ultimo > 30) { ultimo = agora; desenhar(dt); }
    else if (!visivel) ultimo = agora;
    requestAnimationFrame(loop);
  })(0);
})();

/* =========================================================
   Mascote: Miku de jaleco, que dá dicas e REAGE ao que você faz.
   Expressões em img/miku/: normal, explicando, feliz, brava.
   Clique nela para ver a próxima dica da página.
   Outras partes do site chamam  window.miku("feliz", "texto")  para ela reagir.
   ========================================================= */
(function mascote() {
  const IMG = {
    normal: "img/miku/normal.webp",
    explicando: "img/miku/explicando.webp",
    feliz: "img/miku/feliz.webp",
    brava: "img/miku/brava.webp",
  };
  Object.values(IMG).forEach(src => { new Image().src = src; });   // pré-carrega

  const DICAS = {
    "index.html": [
      "Oii! Eu sou a ajudante de laboratório do grupo. Bora aprender cinética e equilíbrio?",
      "Aquela onda lá em cima? São <b>moléculas</b>! Em cada página ela faz uma química diferente.",
      "Começa pela <b>Cinética Química</b>, lá dá pra esquentar as moléculas.",
    ],
    "cinetica.html": [
      "Arrasta a <b>temperatura</b> lá no topo e vê o que acontece com as moléculas!",
      "No simulador de colisões, liga o <b>catalisador</b>. A diferença é absurda.",
      "Geladeira é basicamente um freio de reações: frio = moléculas preguiçosas.",
    ],
    "equilibrio.html": [
      "Espera as duas fitas ficarem na mesma velocidade… e depois aperta <b>+ Reagente</b>!",
      "Equilíbrio não é parado, tá? As reações continuam, só que na <b>mesma velocidade</b>.",
      "No simulador de Le Chatelier, testa a <b>pressão</b>. É a pegadinha favorita do ENEM.",
    ],
    "equilibrio-ionico.html": [
      "Arrasta o <b>pH</b> lá em cima: claras são H₃O⁺, escuras são OH⁻.",
      "Cada unidade de pH vale <b>10 vezes</b>. pH 3 é 10.000× mais ácido que a água!",
      "Faz o teste do <b>repolho-roxo</b> em casa. Fica lindo (e é ciência).",
    ],
    "audiovisual.html": [
      "Esse vídeo foi gravado pelo <b>nosso grupo</b>! Dá o play aí.",
      "O KI é o catalisador: ele acelera tudo e <b>não é consumido</b>.",
    ],
    "enem.html": [
      "Tenta resolver <b>antes</b> de abrir a resolução, hein!",
      "ENEM ama perguntar de <b>Le Chatelier</b> e <b>catalisador</b>. Anota aí.",
    ],
  };
  const pagina = location.pathname.split("/").pop() || "index.html";
  const dicas = DICAS[pagina] || DICAS["index.html"];

  document.body.insertAdjacentHTML("beforeend", `
    <div class="mascote">
      <div class="mascote-fala" role="status" aria-live="polite" hidden>
        <button class="mascote-fechar" type="button" aria-label="Fechar fala">×</button>
        <span class="mascote-nome">Miku · laboratório</span>
        <p></p>
      </div>
      <button class="mascote-corpo" type="button" aria-label="Mascote: clique para ver uma dica">
        <img src="${IMG.normal}" alt="" width="700" height="700">
      </button>
    </div>`);

  const raiz = document.querySelector(".mascote");
  const fala = raiz.querySelector(".mascote-fala");
  const texto = fala.querySelector("p");
  const img = raiz.querySelector("img");
  let i = -1, timer, ultimoTexto = "";

  function mostrar(expr, html, ms = 10000) {
    img.src = IMG[expr] || IMG.normal;
    raiz.classList.remove("pulo"); void raiz.offsetWidth; raiz.classList.add("pulo");
    if (html !== ultimoTexto || fala.hidden) {
      texto.innerHTML = html; ultimoTexto = html;
      fala.hidden = false;
      raiz.classList.remove("falando"); void raiz.offsetWidth; raiz.classList.add("falando");
    }
    clearTimeout(timer);
    timer = setTimeout(() => { fala.hidden = true; img.src = IMG.normal; }, ms);
  }
  window.miku = mostrar;

  raiz.querySelector(".mascote-corpo").addEventListener("click", () => {
    i = (i + 1) % dicas.length;
    mostrar("explicando", dicas[i]);
  });
  raiz.querySelector(".mascote-fechar").addEventListener("click", () => {
    fala.hidden = true; img.src = IMG.normal; clearTimeout(timer);
  });

  /* reações a coisas da própria página */
  document.querySelectorAll("video").forEach(v => v.addEventListener("play", () =>
    mostrar("feliz", "Esse é o nosso experimento! Repara: a espuma sai <b>quente</b>, a reação é exotérmica."), { once: true }));
  document.querySelectorAll(".acc-btn").forEach(b => b.addEventListener("click", () =>
    mostrar("brava", "Ei! Tentou resolver antes de abrir? 😤 …tá bom, pode olhar."), { once: true }));
  const cat = document.querySelector('[name="cat"]');
  cat && cat.addEventListener("change", () => cat.checked
    ? mostrar("feliz", "Catalisador ligado! A <b>energia de ativação caiu</b>, olha quanta reação!")
    : mostrar("normal", "Sem catalisador as colisões precisam de mais energia pra dar certo."));

  setTimeout(() => { if (fala.hidden) { i = 0; mostrar("explicando", dicas[0]); } }, 2500);   // primeira fala (se ela ainda não estiver falando)
})();

/* ---------- Header e footer ---------- */
(function montarLayout() {
  const atual = location.pathname.split("/").pop() || "index.html";

  const links = SITE.paginas
    .map(p => `<li><a href="${p.href}"${p.href === atual ? ' class="active" aria-current="page"' : ""}>${p.nome}</a></li>`)
    .join("");

  const header = document.createElement("header");
  header.className = "site-header";
  header.innerHTML = `
    <div class="container nav">
      <a class="brand" href="index.html">${SITE.marca}</a>
      <button class="nav-toggle" aria-label="Abrir menu" aria-expanded="false"><span></span></button>
      <ul class="nav-links">${links}</ul>
    </div>`;
  document.body.prepend(header);

  const footer = document.createElement("footer");
  footer.className = "site-footer";
  footer.innerHTML = `<div class="container"><span>${SITE.rodape}</span><span>Instituto Federal</span><small class="creditos">${SITE.creditos}</small></div>`;
  document.body.append(footer);

  const toggle = header.querySelector(".nav-toggle");
  toggle.addEventListener("click", () => {
    const aberto = document.body.classList.toggle("nav-open");
    toggle.setAttribute("aria-expanded", aberto);
  });
  header.querySelectorAll(".nav-links a").forEach(a =>
    a.addEventListener("click", () => document.body.classList.remove("nav-open"))
  );

  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 20);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();

/* ---------- Aparecer ao rolar ---------- */
const io = new IntersectionObserver(
  entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
  }),
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

/* ---------- Acordeão ---------- */
document.querySelectorAll(".acc-btn").forEach(btn => {
  btn.setAttribute("aria-expanded", "false");
  btn.addEventListener("click", () => {
    const item = btn.closest(".acc-item");
    const aberto = item.classList.toggle("open");
    btn.setAttribute("aria-expanded", aberto);
  });
});
