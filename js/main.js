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
   Hero: ondas em camadas (roxas) que sobem para a direita,
   com uma linha brilhante e um ponto destacado.
   Cada página escolhe um modo pelo atributo data-onda do <section class="hero">:
   - (nenhum)     → ondas decorativas
   - "cinetica"   → temperatura: ondas mais rápidas, altas e agitadas
   - "equilibrio" → linha da reação direta x inversa: as velocidades se igualam
   - "ph"         → pontos claros (H₃O⁺) e escuros (OH⁻) correndo na linha
   ========================================================= */
(function ondaHero() {
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const modo = hero.dataset.onda || "decorativa";
  const frame = hero.querySelector(".frame");

  hero.insertAdjacentHTML("afterbegin", `<canvas class="hero-wave" aria-hidden="true"></canvas>`);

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
  let W, H, visivel = true;

  function tamanho() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // número "aleatório" fixo para cada ponto (sempre o mesmo)
  const hash = (i, j) => { const x = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return x - Math.floor(x); };

  /* ----- estado de cada modo ----- */
  const est = { fase: 0, fase2: 0, fundo: 0, tJit: 0, k: 0, temp: 0.35, ph: 7, txt: "" };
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
      else window.miku?.("explicando", ph < 7 ? "Levemente ácido, tipo café ou leite." : "Levemente básico, tipo água do mar ou creme dental.");
    });
  }

  /* ----- desenho ----- */
  // altura de uma onda em xf (0 = esquerda, 1 = direita): baixa à esquerda, sobe à direita
  function curva(xf, o) {
    let y = H * (0.98 - o.sobe * Math.pow(xf, 1.25));
    y -= o.A * (0.6 * Math.sin(Math.PI * 2 * o.f1 * xf + o.fase * o.dir)
              + 0.4 * Math.sin(Math.PI * 2 * o.f2 * xf - o.fase * 0.7 * o.dir + 1.3));
    if (o.rip) y += o.rip * Math.sin(xf * 70 + o.tR);         // agitação (temperatura)
    return y;
  }
  function camada(o, cor1, cor2) {
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 6; x += 6) ctx.lineTo(x, curva(x / W, o));
    ctx.lineTo(W, H); ctx.closePath();
    const g = ctx.createLinearGradient(0, H * 0.25, 0, H);
    g.addColorStop(0, cor1); g.addColorStop(1, cor2);
    ctx.fillStyle = g; ctx.fill();
  }
  function linha(o, cor, brilho) {
    ctx.save();
    ctx.beginPath();
    for (let x = 0; x <= W + 6; x += 6) ctx.lineTo(x, curva(x / W, o));
    ctx.strokeStyle = cor; ctx.lineWidth = 2; ctx.shadowColor = brilho; ctx.shadowBlur = 14;
    ctx.stroke(); ctx.restore();
  }
  function ponto(x, y, r, cor, halo) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
    g.addColorStop(0, halo); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  function desenhar(dt) {
    ctx.clearRect(0, 0, W, H);
    const pequeno = W < 700;
    const A = H * (pequeno ? 0.045 : 0.06), sobe = pequeno ? 0.32 : 0.55;
    let vel = 1, amp = 1, rip = 0;

    if (modo === "cinetica") {
      const T = est.temp;
      vel = 0.25 + 2.6 * T; amp = 0.55 + 0.9 * T; rip = H * 0.012 * T ** 1.3;
      est.tJit += dt * (4 + 14 * T);
    }
    est.fundo += dt * 0.45 * (modo === "cinetica" ? vel : 1);
    const f = est.fundo, base = { dir: 1, rip, tR: est.tJit };

    // camadas de trás para a frente
    camada({ ...base, sobe: sobe * 0.98, A: A * 1.1 * amp, f1: 1.1, f2: 2.0, fase: f }, "rgba(167,139,250,.30)", "rgba(76,29,149,.10)");
    camada({ ...base, sobe: sobe * 0.78, A: A * amp, f1: 1.6, f2: 2.6, fase: f * 1.2 + 2, dir: -1 }, "rgba(139,92,246,.45)", "rgba(46,16,101,.55)");

    if (modo === "equilibrio") {
      est.k += (1 - est.k) * Math.min(1, dt * 0.4);       // as velocidades vão se igualando (~8 s)
      const fora = 1 - est.k;
      est.fase += dt * 0.6 * (1 + 1.3 * fora);            // direta começa rápida…
      est.fase2 += dt * 0.6 * (1 - 0.85 * fora);          // …inversa começa lenta
      const direta = { sobe: sobe * 0.88, A: A * (1 + 0.7 * fora), f1: 1.3, f2: 2.3, fase: est.fase, dir: 1 };
      const inversa = { sobe: sobe * 0.66, A: A * (1 - 0.6 * fora), f1: 1.2, f2: 2.1, fase: est.fase2, dir: -1 };
      linha(direta, "rgba(245,243,255,.95)", "rgba(221,214,254,.9)");
      linha(inversa, "rgba(167,139,250,.95)", "rgba(139,92,246,.9)");
      const xd = W * 0.62, xi = W * 0.38;
      ponto(xd, curva(0.62, direta), 5, "#f5f3ff", "rgba(221,214,254,.55)");
      ponto(xi, curva(0.38, inversa), 5, "#a78bfa", "rgba(139,92,246,.55)");
      escrever(est.k > 0.97
        ? "<b>Equilíbrio dinâmico:</b> v₁ = v₂. As duas reações continuam, na mesma velocidade."
        : "v₁ &gt; v₂: a reação direta ainda é mais rápida… as velocidades estão se igualando.");
      if (est.k > 0.97 && !est.avisou) {
        est.avisou = true;
        window.miku?.("feliz", "Isso! <b>v₁ = v₂</b>, chegou no equilíbrio! ✨ Agora aperta “+ Reagente” pra bagunçar.");
      }
    } else {
      est.fase += dt * 0.4 * vel;
      const luz = { ...base, sobe: sobe * 0.86, A: A * 0.9 * amp, f1: 1.3, f2: 2.3, fase: est.fase + 1 };
      linha(luz, "rgba(245,243,255,.9)", "rgba(196,181,253,.9)");
      if (modo === "ph") {
        const n = pequeno ? 22 : 40, fracH = (14 - est.ph) / 14;   // pH baixo → mais H₃O⁺
        for (let i = 0; i < n; i++) {
          const xf = (i + 0.5) / n, y = curva(xf, luz) - 9;
          if (hash(i, 3) < fracH) ponto(W * xf, y, 3.6, "#f5f3ff", "rgba(221,214,254,.45)");
          else ponto(W * xf, y, 3.6, "#3b0764", "rgba(124,58,237,.35)");
        }
        const ph = est.ph;
        escrever(Math.abs(ph - 7) < 0.05
          ? "pH 7 · <b>neutro</b>: H₃O⁺ e OH⁻ em quantidades iguais."
          : ph < 7
            ? `pH ${virgula(ph)} · <b>ácido</b>: predominam os íons H₃O⁺ (pontos claros).`
            : `pH ${virgula(ph)} · <b>básico</b>: predominam os íons OH⁻ (pontos escuros).`);
      } else {
        ponto(W * 0.62, curva(0.62, luz), 5, "#f5f3ff", "rgba(221,214,254,.6)");
      }
    }

    // camada da frente
    camada({ ...base, sobe: sobe * 0.5, A: A * 0.8 * amp, f1: 0.9, f2: 1.9, fase: f * 0.8 + 4 }, "rgba(109,40,217,.80)", "rgba(25,8,60,.95)");
  }

  tamanho();
  new ResizeObserver(() => { tamanho(); if (PARADO) desenhar(0); }).observe(hero);
  if (PARADO) {                                            // sem animação: desenha só uma vez
    est.k = 1; desenhar(0);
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
  // no celular, rolar a página fecha o balão (para não tapar botões)
  addEventListener("scroll", () => {
    if (innerWidth <= 480 && !fala.hidden) { fala.hidden = true; img.src = IMG.normal; clearTimeout(timer); }
  }, { passive: true });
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

/* ---------- Aparecer ao rolar ----------
   Dois jeitos ao mesmo tempo, para nada ficar invisível:
   o IntersectionObserver e uma conferência a cada rolagem
   (tudo o que já está na tela ou acima dela aparece).            */
(function aparecer() {
  const pendentes = new Set(document.querySelectorAll(".reveal"));
  const mostrar = el => { el.classList.add("visible"); pendentes.delete(el); };
  const conferir = () => {
    for (const el of pendentes) if (el.getBoundingClientRect().top < innerHeight * 0.92) mostrar(el);
  };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { mostrar(e.target); io.unobserve(e.target); }
    }), { threshold: 0, rootMargin: "0px 0px -8% 0px" });
    pendentes.forEach(el => io.observe(el));
  }
  addEventListener("scroll", conferir, { passive: true });
  addEventListener("resize", conferir);
  addEventListener("load", conferir);
  conferir();
  setTimeout(conferir, 600);
})();

/* ---------- Acordeão ---------- */
document.querySelectorAll(".acc-btn").forEach(btn => {
  btn.setAttribute("aria-expanded", "false");
  btn.addEventListener("click", () => {
    const item = btn.closest(".acc-item");
    const aberto = item.classList.toggle("open");
    btn.setAttribute("aria-expanded", aberto);
  });
});

/* =========================================================
   Efeitos: barra de progresso, luz do mouse, gráficos que se
   desenham, botão de voltar ao topo e confete (usado no quiz).
   ========================================================= */
(function efeitos() {
  // barra de progresso + botão de voltar ao topo
  const barra = document.createElement("div");
  barra.className = "progresso";
  barra.setAttribute("aria-hidden", "true");
  const topo = document.createElement("button");
  topo.className = "topo-btn";
  topo.type = "button";
  topo.setAttribute("aria-label", "Voltar ao topo");
  topo.textContent = "↑";
  document.body.append(barra, topo);
  topo.addEventListener("click", () => scrollTo({ top: 0, behavior: PARADO ? "auto" : "smooth" }));
  const aoRolar = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    barra.style.setProperty("--p", max > 0 ? Math.min(1, scrollY / max) : 0);
    topo.classList.toggle("on", scrollY > innerHeight * 0.8);
  };
  addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  if (PARADO) { window.confete = () => {}; return; }

  // luz que segue o mouse no topo (só com mouse)
  const hero = document.querySelector(".hero");
  if (hero && matchMedia("(hover: hover)").matches) {
    hero.addEventListener("pointermove", e => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
      hero.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
    });
  }

  // gráficos SVG: as curvas se desenham quando aparecem na tela
  const desenhar = fig => {
    fig.querySelectorAll(".line, .arrow").forEach((p, i) => {
      if (!p.getTotalLength) return;
      const len = p.getTotalLength();
      p.style.strokeDasharray = len;
      p.style.strokeDashoffset = len;
      p.getBoundingClientRect();
      p.style.transition = `stroke-dashoffset 1.6s cubic-bezier(.4, 0, .2, 1) ${i * 0.15}s`;
      p.style.strokeDashoffset = 0;
      setTimeout(() => { p.style.strokeDasharray = p.style.strokeDashoffset = p.style.transition = ""; }, 1800 + i * 150);
    });
  };
  const obs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { desenhar(e.target); obs.unobserve(e.target); }
  }), { threshold: 0.35 });
  document.querySelectorAll(".chart-fig").forEach(f => obs.observe(f));

  // confete: window.confete(elemento) solta pedacinhos coloridos a partir dele
  const cores = ["#a78bfa", "#c4b5fd", "#7c3aed", "#f5f3ff", "#86efac", "#fca5a5"];
  window.confete = el => {
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    for (let i = 0; i < 28; i++) {
      const c = document.createElement("span");
      c.className = "confete";
      const ang = Math.random() * Math.PI * 2, dist = 60 + Math.random() * 120;
      c.style.left = `${x}px`; c.style.top = `${y}px`;
      c.style.background = cores[i % cores.length];
      c.style.setProperty("--dx", `${Math.cos(ang) * dist}px`);
      c.style.setProperty("--dy", `${Math.sin(ang) * dist + 80}px`);
      c.style.setProperty("--r", `${Math.random() * 720 - 360}deg`);
      document.body.append(c);
      setTimeout(() => c.remove(), 1200);
    }
  };
})();
