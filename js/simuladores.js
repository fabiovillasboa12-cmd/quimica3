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
  const COR = { A: "#ffffff", B: "#6e6e6e", P: "#ffffff" };
  let W, H, parts = [], reacoes = [], total = 0, rodando = true;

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
    parts = []; reacoes = []; total = 0;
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

  function loop() {
    if (rodando) { passo(); desenhar(); }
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
  const marker = root.querySelector(".ph-marker");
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

  lista.innerHTML = SUBST.map((s, i) => `<button data-i="${i}">${s[0]} (${faixa(s)})</button>`).join("");

  function atualizar() {
    const ph = +input.value, poh = 14 - ph;
    marker.style.left = `${(ph / 14) * 100}%`;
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

/* ---------- Quiz do ENEM (enem.html) ---------- */
(function quiz() {
  const questoes = [...document.querySelectorAll(".quiz")];
  if (!questoes.length) return;
  const placar = document.querySelector("[data-placar]");
  let acertos = 0, respondidas = 0;

  function terminou() {
    if (respondidas < questoes.length) return;
    if (acertos === questoes.length) window.miku?.("feliz", `<b>${acertos}/${questoes.length}!</b> Gabaritou! Já pode fazer o ENEM. ✨`, 14000);
    else if (acertos >= questoes.length / 2) window.miku?.("explicando", `Você fez <b>${acertos}/${questoes.length}</b>. Nada mal! Lê as resoluções das que errou.`, 14000);
    else window.miku?.("brava", `Só <b>${acertos}/${questoes.length}</b>?! Volta pras páginas de cinética e equilíbrio e tenta de novo. 😤`, 14000);
  }

  questoes.forEach(q => {
    const certa = q.dataset.certa;
    const res = q.querySelector(".quiz-resolucao");
    const veredito = q.querySelector(".quiz-veredito");
    const fechar = () => { q.classList.add("respondida"); res.hidden = false; q.querySelector(`[data-alt="${certa}"]`).classList.add("certa"); respondidas++; };

    q.querySelectorAll(".quiz-alts button").forEach(b => b.addEventListener("click", () => {
      if (q.classList.contains("respondida")) return;
      const ok = b.dataset.alt === certa;
      if (!ok) b.classList.add("errada");
      fechar();
      if (ok) { acertos++; veredito.innerHTML = "✔ <b>Acertou!</b>"; window.miku?.("feliz", "Isso aí! Acertou! 🎉"); }
      else { veredito.innerHTML = `✘ <b>Errou.</b> Você marcou ${b.dataset.alt}, a certa é ${certa}.`; window.miku?.("brava", "Errou… mas lê a resolução que faz sentido, prometo."); }
      placar.textContent = acertos;
      terminou();
    }));
    q.querySelector(".quiz-ver").addEventListener("click", () => {
      if (q.classList.contains("respondida")) return;
      veredito.innerHTML = "Resolução aberta sem responder.";
      fechar(); terminou();
    });
  });

  document.querySelector("[data-recomecar]")?.addEventListener("click", () => {
    acertos = respondidas = 0; placar.textContent = 0;
    questoes.forEach(q => {
      q.classList.remove("respondida");
      q.querySelector(".quiz-resolucao").hidden = true;
      q.querySelectorAll(".quiz-alts button").forEach(b => b.classList.remove("certa", "errada"));
    });
    questoes[0].scrollIntoView({ behavior: "smooth", block: "start" });
  });
})();

/* ---------- Simulador de Le Chatelier ---------- */
document.querySelectorAll('[data-sim="lechatelier"]').forEach(root => {
  const esq = root.querySelector('[data-lado="esq"]');
  const dir = root.querySelector('[data-lado="dir"]');
  const setaDir = root.querySelector('[data-seta="dir"]');
  const setaEsq = root.querySelector('[data-seta="esq"]');
  const res = root.querySelector(".lc-result");

  const casos = {
    addN2: ["dir", "Adicionando N<sub>2</sub>, o sistema tenta <b>consumir o excesso</b>: a reação direta acelera e o equilíbrio se desloca para a <b>direita</b>, formando mais NH<sub>3</sub>."],
    remNH3: ["dir", "Retirando NH<sub>3</sub>, o sistema tenta <b>repor o que foi retirado</b>: o equilíbrio se desloca para a <b>direita</b>. Na indústria, a amônia é retirada continuamente para aumentar o rendimento."],
    addNH3: ["esq", "Adicionando NH<sub>3</sub>, o sistema consome o excesso: o equilíbrio se desloca para a <b>esquerda</b>, regenerando N<sub>2</sub> e H<sub>2</sub>."],
    pMais: ["dir", "Aumentar a pressão desloca o equilíbrio para o lado de <b>menor volume gasoso</b>. À esquerda há 4 mol de gás (1 N<sub>2</sub> + 3 H<sub>2</sub>), à direita só 2 mol (NH<sub>3</sub>): deslocamento para a <b>direita</b>."],
    pMenos: ["esq", "Diminuir a pressão favorece o lado de <b>maior volume gasoso</b> (4 mol à esquerda): o equilíbrio se desloca para a <b>esquerda</b>."],
    tMais: ["esq", "A reação direta é <b>exotérmica</b> (ΔH &lt; 0). Aquecer favorece o sentido <b>endotérmico</b>, que absorve o calor: deslocamento para a <b>esquerda</b>, e o rendimento de NH<sub>3</sub> diminui."],
    tMenos: ["dir", "Resfriar favorece o sentido <b>exotérmico</b>, que repõe o calor retirado: deslocamento para a <b>direita</b>. Porém, a reação fica lenta. Por isso a indústria usa um meio-termo (cerca de 450–500 °C)."],
    cat: ["nenhum", "O catalisador acelera <b>igualmente</b> as reações direta e inversa. O equilíbrio é atingido <b>mais rápido</b>, mas <b>não se desloca</b>: o rendimento e a constante de equilíbrio não mudam."],
  };

  root.querySelectorAll("[data-caso]").forEach(btn => {
    btn.addEventListener("click", () => {
      const [lado, texto] = casos[btn.dataset.caso];
      root.querySelectorAll("[data-caso]").forEach(b => b.classList.toggle("active", b === btn));
      dir.classList.toggle("win", lado === "dir");
      esq.classList.toggle("win", lado === "esq");
      setaDir.classList.toggle("on", lado === "dir");
      setaEsq.classList.toggle("on", lado === "esq");
      res.innerHTML = texto;
    });
  });
});
