/* =========================================================
   Simuladores interativos
   - Colisões (cinetica.html): <div class="sim" data-sim="colisoes">
   - Le Chatelier (equilibrio.html): <div class="sim" data-sim="lechatelier">
   ========================================================= */

/* ---------- Simulador de colisões ---------- */
document.querySelectorAll('[data-sim="colisoes"]').forEach(root => {
  const canvas = root.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const tempIn = root.querySelector('[name="temp"]');
  const concIn = root.querySelector('[name="conc"]');
  const catIn = root.querySelector('[name="cat"]');
  const out = n => root.querySelector(`[data-out="${n}"]`);
  const R = 6;
  const COR = { A: "#ede9fe", B: "#8b5cf6", P: "#c4b5fd" };
  const hist = root.querySelector(".hist-energia"), hx = hist && hist.getContext("2d");
  let W, H, parts = [], reacoes = [], choques = [], total = 0, rodando = true;

  function tamanho() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const base = () => 0.6 + tempIn.value * 0.35;          // velocidade média (temperatura)
  const limiar = () => (catIn.checked ? 2.4 : 4.6);      // "energia de ativação"

  function velocidade() {
    const ang = Math.random() * Math.PI * 2;
    const v = base() * (0.3 + Math.random() * 1.4);
    return [Math.cos(ang) * v, Math.sin(ang) * v];
  }

  function reiniciar() {
    parts = []; reacoes = []; choques = []; total = 0;
    const n = +concIn.value;
    for (const tipo of ["A", "B"]) {
      for (let i = 0; i < n; i++) {
        const [vx, vy] = velocidade();
        parts.push({ x: R + Math.random() * (W - 2 * R), y: R + Math.random() * (H - 2 * R), vx, vy, tipo });
      }
    }
  }

  function reescalar() {                                  // muda a temperatura sem reiniciar
    parts.forEach(p => {
      const v = Math.hypot(p.vx, p.vy) || 1;
      const alvo = base() * (0.3 + Math.random() * 1.4);
      p.vx = (p.vx / v) * alvo; p.vy = (p.vy / v) * alvo;
    });
  }

  function passo() {
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < R) { p.x = R; p.vx *= -1; }
      if (p.x > W - R) { p.x = W - R; p.vx *= -1; }
      if (p.y < R) { p.y = R; p.vy *= -1; }
      if (p.y > H - R) { p.y = H - R; p.vy *= -1; }
    }
    const remover = new Set();
    for (let i = 0; i < parts.length; i++) {
      const a = parts[i];
      if (remover.has(a)) continue;
      for (let j = i + 1; j < parts.length; j++) {
        const b = parts[j];
        if (remover.has(b)) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d >= 2 * R || d === 0) continue;
        const rel = Math.hypot(a.vx - b.vx, a.vy - b.vy);
        const par = a.tipo !== b.tipo && a.tipo !== "P" && b.tipo !== "P";
        if (par && (a.ultimo !== b || b.ultimo !== a)) { choques.push([performance.now(), rel, rel > limiar()]); a.ultimo = b; b.ultimo = a; }
        if (par && rel > limiar()) {                       // colisão efetiva → produto
          a.tipo = "P"; a.vx = (a.vx + b.vx) / 2; a.vy = (a.vy + b.vy) / 2;
          remover.add(b);
          reacoes.push(performance.now()); total++;
          a.flash = 12;
          break;
        }
        // colisão não efetiva: quicam
        const nx = dx / d, ny = dy / d;
        const p = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (p > 0) { a.vx -= p * nx; a.vy -= p * ny; b.vx += p * nx; b.vy += p * ny; }
        const sobra = (2 * R - d) / 2;
        a.x -= nx * sobra; a.y -= ny * sobra; b.x += nx * sobra; b.y += ny * sobra;
      }
    }
    if (remover.size) parts = parts.filter(p => !remover.has(p));
  }

  function desenhar() {
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      if (p.flash) {
        ctx.fillStyle = `rgba(255,255,255,${p.flash / 24})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, R + p.flash, 0, Math.PI * 2); ctx.fill();
        p.flash--;
      }
      ctx.beginPath(); ctx.arc(p.x, p.y, p.tipo === "P" ? R + 2 : R, 0, Math.PI * 2);
      if (p.tipo === "P") {                      // produto: anel branco vazado
        ctx.strokeStyle = COR.P; ctx.lineWidth = 1.5; ctx.stroke();
      } else {
        ctx.fillStyle = COR[p.tipo]; ctx.fill();
      }
    }
    const agora = performance.now();
    reacoes = reacoes.filter(t => agora - t < 5000);
    out("rapidez").textContent = reacoes.length;
    out("total").textContent = total;
    out("restantes").textContent = parts.filter(p => p.tipo === "A").length;
  }

  // histograma: energia (velocidade relativa) de cada choque entre A e B nos últimos 6 s
  function desenharHist() {
    if (!hx) return;
    const w = hist.clientWidth, h = hist.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (hist.width !== Math.round(w * dpr)) { hist.width = w * dpr; hist.height = h * dpr; }
    hx.setTransform(dpr, 0, 0, dpr, 0, 0); hx.clearRect(0, 0, w, h);
    const agora = performance.now();
    choques = choques.filter(c => agora - c[0] < 6000);
    const MAX = 12, NB = 24, bins = new Array(NB).fill(0);
    choques.forEach(c => { bins[Math.min(NB - 1, Math.floor(c[1] / MAX * NB))]++; });
    const topo = Math.max(4, ...bins), bw = (w - 20) / NB, lim = limiar();
    bins.forEach((n, i) => {
      const x = 10 + i * bw, bh = (n / topo) * (h - 26), acima = (i + 0.5) / NB * MAX > lim;
      hx.fillStyle = acima ? "#8b5cf6" : "rgba(196,181,253,.28)";
      hx.fillRect(x + 1, h - 16 - bh, bw - 2, bh);
    });
    const xl = 10 + (lim / MAX) * (w - 20);
    hx.strokeStyle = "#f5f3ff"; hx.setLineDash([5, 4]); hx.lineWidth = 1.5;
    hx.beginPath(); hx.moveTo(xl, 6); hx.lineTo(xl, h - 16); hx.stroke(); hx.setLineDash([]);
    hx.fillStyle = "#f5f3ff"; hx.font = "600 12px Montserrat, sans-serif"; hx.fillText("Ea", xl + 5, 16);
    hx.fillStyle = "#a49cc4"; hx.font = "11px Montserrat, sans-serif";
    hx.fillText("menos energia", 10, h - 3); hx.fillText("mais energia →", w - 98, h - 3);
    const ef = choques.filter(c => c[2]).length;
    out("pct").textContent = choques.length ? Math.round(ef / choques.length * 100) + "%" : "0%";
  }

  function loop() {
    if (rodando) { passo(); desenhar(); desenharHist(); }
    requestAnimationFrame(loop);
  }

  tempIn.addEventListener("input", () => { out("temp").textContent = tempIn.value; reescalar(); });
  concIn.addEventListener("input", () => { out("conc").textContent = concIn.value; reiniciar(); });
  root.querySelector('[data-acao="reiniciar"]').addEventListener("click", reiniciar);

  new IntersectionObserver(e => { rodando = e[0].isIntersecting; }).observe(canvas);
  window.addEventListener("resize", () => { tamanho(); });

  tamanho(); reiniciar(); loop();
});

/* ---------- Escala de pH interativa (equilibrio-ionico.html) ---------- */
document.querySelectorAll('[data-sim="ph"]').forEach(root => {
  // valores de pH do livro (tabela de produtos do dia a dia)
  const SUBST = [
    ["Suco gástrico", 1.6, 1.8], ["Suco de limão", 2.2, 2.4], ["Vinagre", 2.6, 3.0],
    ["Suco de laranja", 3.0, 4.0], ["Suco de tomate", 4.1, 4.2], ["Café", 5.0, 5.1],
    ["Leite de vaca", 6.3, 6.6], ["Água pura", 7, 7], ["Sangue humano", 7.3, 7.5],
    ["Água do mar", 8.2, 8.3], ["Creme dental", 9.8, 9.9], ["Leite de magnésia", 10.5, 10.6],
    ["Limpador com amoníaco", 11.8, 12.4], ["NaOH 1 mol/L", 14, 14],
  ];
  const input = root.querySelector('[name="ph"]');
  const marca = root.querySelector(".regua-marca");
  const liquido = root.querySelector(".tubo-liquido");
  // cores aproximadas do indicador universal ao longo da escala (vermelho → verde → roxo)
  const CORES = [[0, [214, 40, 40]], [3, [242, 101, 34]], [5, [250, 190, 50]], [6, [196, 210, 60]], [7, [56, 168, 82]], [8.5, [32, 150, 160]], [10, [52, 96, 200]], [12, [102, 60, 190]], [14, [120, 40, 150]]];
  const corDe = ph => {
    let i = 0; while (i < CORES.length - 2 && ph > CORES[i + 1][0]) i++;
    const [p0, c0] = CORES[i], [p1, c1] = CORES[i + 1], u = Math.min(1, Math.max(0, (ph - p0) / (p1 - p0)));
    return `rgb(${c0.map((c, k) => Math.round(c + (c1[k] - c) * u)).join(",")})`;
  };
  const nomeCor = ph => (ph < 3 ? "vermelho" : ph < 5 ? "laranja" : ph < 6.5 ? "amarelo" : ph < 7.6 ? "verde" : ph < 9.5 ? "verde-azulado" : ph < 11.5 ? "azul" : "roxo");
  const out = n => root.querySelector(`[data-out="${n}"]`);
  const lista = root.querySelector("[data-substancias]");
  const num = (v, d = 1) => v.toFixed(d).replace(".", ",");
  const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
  const cientifico = v => {
    let exp = Math.floor(Math.log10(v) + 1e-9);
    let mant = v / 10 ** exp;
    if (mant >= 9.95) { mant = 1; exp++; }
    return `${num(mant)} × 10${String(exp).split("").map(c => SUP[c]).join("")}`;
  };
  const faixa = ([, a, b]) => (a === b ? num(a) : `${num(a)}–${num(b)}`);

  lista.innerHTML = SUBST.map((s, i) => `<button type="button" data-i="${i}"><i style="background:${corDe((s[1] + s[2]) / 2)}"></i><span>${s[0]}</span><small>pH ${faixa(s)}</small></button>`).join("");

  function atualizar() {
    const ph = +input.value, poh = 14 - ph;
    marca.style.bottom = `${(ph / 14) * 100}%`;
    liquido.style.fill = corDe(ph);
    out("cor").textContent = `indicador: ${nomeCor(ph)} · ${Math.abs(ph - 7) < 0.05 ? "neutro" : ph < 7 ? "ácido" : "básico"}`;
    out("ph").textContent = out("ph2").textContent = num(ph);
    out("poh").textContent = num(poh);
    out("h").textContent = cientifico(10 ** -ph);
    out("oh").textContent = cientifico(10 ** -poh);

    let texto;
    if (Math.abs(ph - 7) < 0.05) texto = "Solução <b>neutra</b>: [H<sup>+</sup>] = [OH<sup>−</sup>], como na água pura.";
    else if (ph < 7) {
      const x = Math.round(10 ** (7 - ph)).toLocaleString("pt-BR", { maximumSignificantDigits: 2 });
      texto = `Solução <b>ácida</b>: tem cerca de <b>${x} vezes</b> mais H<sup>+</sup> que a água pura.`;
    } else {
      const x = Math.round(10 ** (ph - 7)).toLocaleString("pt-BR", { maximumSignificantDigits: 2 });
      texto = `Solução <b>básica</b>: tem cerca de <b>${x} vezes</b> mais OH<sup>−</sup> que a água pura.`;
    }
    const perto = SUBST.map(s => [s, Math.abs((s[1] + s[2]) / 2 - ph)]).sort((a, b) => a[1] - b[1])[0];
    if (perto[1] <= 0.6) texto += ` Perto de: <b>${perto[0][0]}</b> (pH ${faixa(perto[0])}).`;
    out("desc").innerHTML = texto;
    lista.querySelectorAll("button").forEach(b => {
      const s = SUBST[b.dataset.i];
      b.classList.toggle("active", s === perto[0] && perto[1] <= 0.6);
    });
  }

  input.addEventListener("input", atualizar);
  lista.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    const s = SUBST[b.dataset.i];
    input.value = (s[1] + s[2]) / 2;
    atualizar();
  });
  atualizar();
});

/* ---------- Simulado do ENEM (enem.html) ----------
   Uma questão por vez: escolha a alternativa, clique em "Conferir resposta",
   um carimbo diz se acertou e a resolução aparece. Setas para navegar.     */
(function quiz() {
  const questoes = [...document.querySelectorAll(".quiz")];
  if (!questoes.length) return;
  const placar = document.querySelector("[data-placar]");
  const caixaPlacar = document.querySelector(".quiz-placar");
  let acertos = 0, respondidas = 0, atual = 0;

  // navegação: ← anterior · bolinhas · próxima →
  const nav = document.createElement("div");
  nav.className = "quiz-nav";
  nav.innerHTML = `<button type="button" class="btn small ghost" data-nav="-1">← Anterior</button>
    <div class="quiz-dots">${questoes.map((_, i) => `<button type="button" aria-label="Questão ${i + 1}" data-ir="${i}"></button>`).join("")}</div>
    <button type="button" class="btn small" data-nav="1">Próxima →</button>`;
  caixaPlacar.after(nav);
  const contador = document.createElement("span");
  contador.className = "quiz-contador";
  caixaPlacar.prepend(contador);

  function mostrar(i) {
    atual = Math.max(0, Math.min(questoes.length - 1, i));
    questoes.forEach((q, k) => q.classList.toggle("ativa", k === atual));
    nav.querySelectorAll("[data-ir]").forEach((d, k) => {
      d.classList.toggle("on", k === atual);
      const q = questoes[k];
      d.classList.toggle("ok", q.dataset.resultado === "ok");
      d.classList.toggle("erro", q.dataset.resultado === "erro");
    });
    nav.querySelector('[data-nav="-1"]').disabled = atual === 0;
    nav.querySelector('[data-nav="1"]').disabled = atual === questoes.length - 1;
    contador.textContent = `Questão ${atual + 1} de ${questoes.length}`;
  }
  nav.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.nav) mostrar(atual + +b.dataset.nav);
    if (b.dataset.ir) mostrar(+b.dataset.ir);
  });

  function terminou() {
    if (respondidas < questoes.length) return;
    if (acertos === questoes.length) window.miku?.("feliz", `<b>${acertos}/${questoes.length}!</b> Gabaritou o simulado! Já pode fazer o ENEM. ✨`, 14000);
    else if (acertos >= questoes.length / 2) window.miku?.("explicando", `Você fez <b>${acertos}/${questoes.length}</b>. Nada mal! Lê as resoluções das que errou.`, 14000);
    else window.miku?.("brava", `Só <b>${acertos}/${questoes.length}</b>?! Volta pras páginas de cinética e equilíbrio e tenta de novo. 😤`, 14000);
  }

  questoes.forEach(q => {
    const certa = q.dataset.certa;
    const res = q.querySelector(".quiz-resolucao");
    const veredito = q.querySelector(".quiz-veredito");
    const alts = [...q.querySelectorAll(".quiz-alts button")];
    let escolhida = null;

    const conferir = document.createElement("button");
    conferir.type = "button"; conferir.className = "btn quiz-conferir"; conferir.textContent = "Conferir resposta"; conferir.disabled = true;
    q.querySelector(".quiz-ver").before(conferir);
    const carimbo = document.createElement("span");
    carimbo.className = "carimbo"; carimbo.setAttribute("aria-hidden", "true");
    q.append(carimbo);

    const fechar = resultado => {
      q.classList.add("respondida"); res.hidden = false; respondidas++;
      q.querySelector(`[data-alt="${certa}"]`).classList.add("certa");
      q.dataset.resultado = resultado; mostrar(atual);
    };
    alts.forEach(b => b.addEventListener("click", () => {
      if (q.classList.contains("respondida")) return;
      alts.forEach(x => x.classList.toggle("selecionada", x === b));
      escolhida = b; conferir.disabled = false;
    }));
    conferir.addEventListener("click", () => {
      if (!escolhida || q.classList.contains("respondida")) return;
      const ok = escolhida.dataset.alt === certa;
      if (!ok) escolhida.classList.add("errada");
      carimbo.textContent = ok ? "CERTO!" : "ERRADO";
      carimbo.className = `carimbo mostra ${ok ? "c-ok" : "c-erro"}`;
      fechar(ok ? "ok" : "erro");
      if (ok) { acertos++; window.confete?.(carimbo); veredito.innerHTML = "✔ <b>Acertou!</b>"; window.miku?.("feliz", "Isso aí! Acertou! 🎉"); }
      else { veredito.innerHTML = `✘ <b>Errou.</b> Você marcou ${escolhida.dataset.alt}, a certa é ${certa}.`; window.miku?.("brava", "Errou… mas lê a resolução que faz sentido, prometo."); }
      placar.textContent = acertos;
      terminou();
    });
    q.querySelector(".quiz-ver").addEventListener("click", () => {
      if (q.classList.contains("respondida")) return;
      veredito.innerHTML = "Resolução aberta sem responder.";
      fechar("visto"); terminou();
    });
    q._reset = () => {
      escolhida = null; conferir.disabled = true; carimbo.className = "carimbo"; carimbo.textContent = "";
      delete q.dataset.resultado;
    };
  });

  document.querySelector("[data-recomecar]")?.addEventListener("click", () => {
    acertos = respondidas = 0; placar.textContent = 0;
    questoes.forEach(q => {
      q.classList.remove("respondida");
      q.querySelector(".quiz-resolucao").hidden = true;
      q.querySelectorAll(".quiz-alts button").forEach(b => b.classList.remove("certa", "errada", "selecionada"));
      q._reset();
    });
    mostrar(0);
    caixaPlacar.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  mostrar(0);
})();

/* ---------- A "montanha" da energia de ativação (cinetica.html) ----------
   Uma bolinha (a molécula) percorre o gráfico de energia. Se a energia dela
   for menor que a energia de ativação, ela sobe um pouco e volta.            */
document.querySelectorAll("[data-montanha]").forEach(root => {
  const fig = root.previousElementSibling;
  const svg = fig && fig.querySelector("svg");
  if (!svg) return;
  const NS = "http://www.w3.org/2000/svg";
  const caminho = d => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); p.setAttribute("fill", "none"); svg.append(p); return p; };
  const semCat = caminho("M70,240 L150,240 C215,240 225,70 300,70 C375,70 390,280 460,280 L600,280");
  const comCat = caminho("M70,240 L150,240 C215,240 235,160 300,160 C365,160 390,280 460,280 L600,280");
  const bola = document.createElementNS(NS, "circle");
  bola.setAttribute("r", "9"); bola.setAttribute("class", "montanha-bola");
  bola.setAttribute("cx", "70"); bola.setAttribute("cy", "231");
  svg.append(bola);

  const ener = root.querySelector('[name="energia"]'), out = root.querySelector("output");
  const cat = root.querySelector('[name="cat-m"]'), status = root.querySelector(".montanha-status");
  const nome = v => (v < 60 ? "baixa" : v < 110 ? "média" : v < 160 ? "alta" : "muito alta");
  ener.addEventListener("input", () => { out.textContent = nome(+ener.value); });
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let anim = 0;

  root.querySelector('[data-acao="lancar"]').addEventListener("click", () => {
    cancelAnimationFrame(anim);
    const rota = cat.checked ? comCat : semCat, L = rota.getTotalLength();
    const limite = 240 - (+ener.value);                   // altura máxima que a molécula alcança
    let volta = null;
    for (let s = 0; s <= L; s += 2) if (rota.getPointAtLength(s).y < limite) { volta = s; break; }
    const passa = volta === null;
    const pos = s => { const p = rota.getPointAtLength(s); bola.setAttribute("cx", p.x); bola.setAttribute("cy", p.y - 9); };
    const fim = () => {
      if (passa) {
        status.innerHTML = `<b>Passou!</b> A molécula tinha energia maior que a energia de ativação${cat.checked ? " (mais baixa com catalisador)" : ""}: colisão efetiva, virou produto.`;
        window.miku?.("feliz", "Passou por cima da montanha! <b>Colisão efetiva</b>. ✨");
      } else {
        status.innerHTML = `<b>Não passou.</b> A energia não chegou à energia de ativação: a molécula subiu e voltou, a colisão não foi efetiva.${cat.checked ? "" : " Tente com catalisador."}`;
        window.miku?.("brava", cat.checked ? "Nem com catalisador… precisa de <b>mais energia</b>!" : "Faltou energia! Aumenta a energia ou usa o <b>catalisador</b>.");
      }
    };
    if (reduzido) { pos(passa ? L : 0); fim(); return; }
    const alvo = passa ? L : volta, ida = Math.max(0.6, alvo / 240), total = passa ? ida : ida * 2;
    const t0 = performance.now();
    bola.classList.remove("passou");
    (function quadro(agora) {
      const t = (agora - t0) / 1000;
      if (t >= total) { pos(passa ? L : 0); if (passa) bola.classList.add("passou"); fim(); return; }
      let s;
      if (passa) { const u = t / total; s = alvo * (u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2); }
      else if (t < ida) { const u = t / ida; s = alvo * (1 - (1 - u) ** 2); }       // sobe perdendo velocidade
      else { const u = (t - ida) / ida; s = alvo * (1 - u * u); }                   // desce ganhando velocidade
      pos(s);
      anim = requestAnimationFrame(quadro);
    })(t0);
  });
});

/* ---------- Simulador de equilíbrio por partículas (equilibrio.html) ----------
   Cada molécula de reagente (R) pode virar produto (P) e cada P pode voltar a R.
   O gráfico ao lado é desenhado ao vivo com a quantidade de R e de P.          */
document.querySelectorAll('[data-sim="equilibrio"]').forEach(root => {
  const caixa = root.querySelector(".eq-caixa"), cx = caixa.getContext("2d");
  const graf = root.querySelector(".eq-grafico"), gx = graf.getContext("2d");
  const out = n => root.querySelector(`[data-out="${n}"]`);
  const KF = 0.8, KR = 0.2, N0 = 100, JANELA = 40;   // chances por segundo; 40 s no gráfico
  let parts = [], serie = [], t = 0, v1 = 0, v2 = 0, estavel = 0, avisou = false, rodando = true;
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ajustar(c, g) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const nova = (tipo) => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25, tipo, flash: 0 });
  function recomecar() {
    parts = Array.from({ length: N0 }, () => nova("R"));
    serie = []; t = 0; v1 = v2 = 0; estavel = 0; avisou = false;
  }

  function passo(dt) {
    t += dt;
    let ida = 0, volta = 0;
    for (const p of parts) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 0 || p.x > 1) { p.vx *= -1; p.x = Math.min(1, Math.max(0, p.x)); }
      if (p.y < 0 || p.y > 1) { p.vy *= -1; p.y = Math.min(1, Math.max(0, p.y)); }
      if (p.flash > 0) p.flash -= dt;
      if (p.tipo === "R" && Math.random() < KF * dt) { p.tipo = "P"; p.flash = .35; ida++; }
      else if (p.tipo === "P" && Math.random() < KR * dt) { p.tipo = "R"; p.flash = .35; volta++; }
    }
    const a = Math.min(1, dt * 1.5);                      // média móvel das velocidades
    v1 += (ida / dt - v1) * a; v2 += (volta / dt - v2) * a;
    const nR = parts.filter(p => p.tipo === "R").length;
    serie.push([t, nR, parts.length - nR]);
    if (serie.length && t - serie[0][0] > JANELA) serie.shift();
    estavel = Math.abs(v1 - v2) < Math.max(1.5, 0.18 * v1) && t > 2 ? estavel + dt : 0;
  }

  function desenharCaixa() {
    const W = caixa.clientWidth, H = caixa.clientHeight, r = W < 360 ? 4 : 5;
    cx.clearRect(0, 0, W, H);
    for (const p of parts) {
      const x = 8 + p.x * (W - 16), y = 8 + p.y * (H - 16);
      if (p.flash > 0) { cx.fillStyle = `rgba(245,243,255,${p.flash * 0.8})`; cx.beginPath(); cx.arc(x, y, r + 6 * p.flash / .35, 0, 7); cx.fill(); }
      cx.beginPath(); cx.arc(x, y, r, 0, 7);
      if (p.tipo === "R") { cx.fillStyle = "#e9e5ff"; cx.fill(); }
      else { cx.fillStyle = "#7c3aed"; cx.fill(); cx.strokeStyle = "#c4b5fd"; cx.lineWidth = 1.5; cx.stroke(); }
    }
  }

  function desenharGrafico() {
    const W = graf.clientWidth, H = graf.clientHeight, L = 34, B = H - 22, T = 10, R = W - 10;
    gx.clearRect(0, 0, W, H);
    gx.strokeStyle = "rgba(196,181,253,.35)"; gx.lineWidth = 1;
    gx.beginPath(); gx.moveTo(L, T); gx.lineTo(L, B); gx.lineTo(R, B); gx.stroke();
    gx.fillStyle = "#a49cc4"; gx.font = "11px Montserrat, sans-serif";
    gx.fillText("quantidade", 4, T + 8); gx.fillText("tempo →", R - 50, H - 6);
    if (serie.length < 2) return;
    const t0 = serie[0][0], escalaX = (R - L) / JANELA, max = Math.max(N0, ...serie.map(s => s[1] + s[2]));
    const X = tt => L + (tt - t0) * escalaX, Y = n => B - (n / max) * (B - T);
    const linha = (i, cor) => {
      gx.strokeStyle = cor; gx.lineWidth = 2.5; gx.beginPath();
      serie.forEach((s, k) => (k ? gx.lineTo(X(s[0]), Y(s[i])) : gx.moveTo(X(s[0]), Y(s[i]))));
      gx.stroke();
    };
    linha(1, "#e9e5ff"); linha(2, "#a78bfa");
    const u = serie.at(-1);
    gx.fillStyle = "#e9e5ff"; gx.fillText("reagentes", Math.min(X(u[0]) + 4, R - 64), Y(u[1]) - 6);
    gx.fillStyle = "#c4b5fd"; gx.fillText("produtos", Math.min(X(u[0]) + 4, R - 58), Y(u[2]) - 6);
  }

  function atualizarTexto() {
    out("v1").textContent = Math.round(v1);
    out("v2").textContent = Math.round(v2);
    out("status").innerHTML = estavel > 1.5
      ? "<b>Equilíbrio dinâmico:</b> v<sub>1</sub> ≈ v<sub>2</sub>. As moléculas continuam reagindo nos dois sentidos, mas as quantidades pararam de mudar."
      : "v<sub>1</sub> &gt; v<sub>2</sub>: ainda se forma mais produto do que se desfaz… as quantidades estão mudando.";
    if (estavel > 1.5 && !avisou) { avisou = true; window.miku?.("feliz", "Olha os números: <b>v₁ ≈ v₂</b>! Chegou no equilíbrio, mas as moléculas não pararam. ✨"); }
  }

  root.querySelector('[data-acao="recomecar"]').addEventListener("click", recomecar);
  root.querySelector('[data-acao="reagente"]').addEventListener("click", () => {
    for (let i = 0; i < 40; i++) parts.push(nova("R"));
    estavel = 0; avisou = false;
    window.miku?.("explicando", "Mais reagente! A reação direta acelera para consumir o excesso. Isso é <b>Le Chatelier</b>.");
  });

  const tamanho = () => { ajustar(caixa, cx); ajustar(graf, gx); };
  new ResizeObserver(tamanho).observe(root);
  new IntersectionObserver(e => { rodando = e[0].isIntersecting; }).observe(root);
  tamanho(); recomecar();
  if (reduzido) { for (let i = 0; i < 400; i++) passo(0.05); desenharCaixa(); desenharGrafico(); atualizarTexto(); return; }
  let ultimo = 0, txt = 0;
  (function loop(agora) {
    const dt = Math.min(0.1, (agora - ultimo) / 1000); ultimo = agora;
    if (rodando && dt > 0) {
      passo(dt); desenharCaixa(); desenharGrafico();
      if ((txt += dt) > 0.25) { txt = 0; atualizarTexto(); }
    }
    requestAnimationFrame(loop);
  })(0);
});

/* ---------- Simulador de Le Chatelier ---------- */
document.querySelectorAll('[data-sim="lechatelier"]').forEach(root => {
  const esq = root.querySelector('[data-lado="esq"]');
  const dir = root.querySelector('[data-lado="dir"]');
  const viga = root.querySelector(".viga");
  const res = root.querySelector(".lc-result");

  const casos = {
    addN2: ["dir", "Adicionando N<sub>2</sub>, o sistema tenta <b>consumir o excesso</b>: a reação direta acelera e o equilíbrio se desloca para a <b>direita</b>, formando mais NH<sub>3</sub>."],
    remNH3: ["dir", "Retirando NH<sub>3</sub>, o sistema tenta <b>repor o que foi retirado</b>: o equilíbrio se desloca para a <b>direita</b>."],
    addNH3: ["esq", "Adicionando NH<sub>3</sub>, o sistema consome o excesso: o equilíbrio se desloca para a <b>esquerda</b>, regenerando N<sub>2</sub> e H<sub>2</sub>."],
    pMais: ["dir", "Aumentar a pressão desloca o equilíbrio para o lado de <b>menor volume gasoso</b>. À esquerda há 4 mol de gás (1 N<sub>2</sub> + 3 H<sub>2</sub>), à direita só 2 mol (NH<sub>3</sub>): deslocamento para a <b>direita</b>."],
    pMenos: ["esq", "Diminuir a pressão favorece o lado de <b>maior volume gasoso</b> (4 mol à esquerda): o equilíbrio se desloca para a <b>esquerda</b>."],
    tMais: ["esq", "A reação direta é <b>exotérmica</b> (ΔH &lt; 0). Aquecer favorece o sentido <b>endotérmico</b>, que absorve o calor: deslocamento para a <b>esquerda</b>, e o rendimento de NH<sub>3</sub> diminui."],
    tMenos: ["dir", "Resfriar favorece o sentido <b>exotérmico</b>, que repõe o calor retirado: deslocamento para a <b>direita</b>. Porém, a reação fica lenta. Por isso a indústria usa um meio-termo (cerca de 500 °C)."],
    cat: ["nenhum", "O catalisador acelera <b>igualmente</b> as reações direta e inversa. O equilíbrio é atingido <b>mais rápido</b>, mas <b>não se desloca</b>: o rendimento e a constante de equilíbrio não mudam."],
  };

  root.querySelectorAll("[data-caso]").forEach(btn => {
    btn.addEventListener("click", () => {
      const [lado, texto] = casos[btn.dataset.caso];
      root.querySelectorAll("[data-caso]").forEach(b => b.classList.toggle("active", b === btn));
      dir.classList.toggle("win", lado === "dir");
      esq.classList.toggle("win", lado === "esq");
      if (viga) {                                   // a gangorra inclina para o lado favorecido
        viga.style.transform = `rotate(${lado === "dir" ? 11 : lado === "esq" ? -11 : 0}deg)`;
        viga.classList.remove("balanca"); void viga.getBBox(); if (lado === "nenhum") viga.classList.add("balanca");
      }
      res.innerHTML = texto;
    });
  });
});
