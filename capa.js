/* Movimento da capa: os feixes de luz da foto e a faixa do groove, no relógio do som (window.groove, em pauta.js).
   A foto é imagem pronta; aqui só entram a luz por cima dela e as notas. Sem este arquivo a capa continua inteira.
   Só canvas, transform e opacity; para fora da tela e com a aba oculta. Com movimento reduzido, um quadro parado. */
(function () {
  "use strict";
  var raiz = document.documentElement, menos = matchMedia("(prefers-reduced-motion: reduce)");
  // A classe "move" no <html> liga a animação para todo mundo, até com movimento reduzido no aparelho (pedido de Fellipe). Sem ela, a capa respeita o aparelho.
  var calmo = window.calmo = { get matches() { return menos.matches && !raiz.classList.contains("move"); } };
  var capa = document.querySelector(".capa"), cena = capa.querySelector(".cena"), quadro = cena.querySelector(".quadro"), cartaz = capa.querySelector(".cartaz"), frente = capa.querySelector(".frente"), titulo = capa.querySelector("h1");
  var logo = capa.querySelector(".logo"), faixa = capa.querySelector(".faixa"), pauta = document.getElementById("groove");
  var rato = matchMedia("(hover: hover) and (pointer: fine)");
  var luz = document.createElement("canvas"), trilho = document.createElement("canvas"), F = luz.getContext("2d"), T = trilho.getContext("2d");
  if (!F || !T || !window.Path2D) return;
  luz.className = "luz"; trilho.className = "trilho"; trilho.setAttribute("aria-hidden", "true");
  quadro.appendChild(luz);
  function poeTrilho() { faixa.appendChild(trilho); document.documentElement.classList.add("motion"); }
  if (!calmo.matches) poeTrilho();

  // A partitura, lida do svg da página: os compassos diferentes, a ordem em que soam e a força de cada um.
  // LEVADA guarda, por semicolcheia tocada, { peça: força }.
  var LEVADA;
  var ORDEM, PAUSA, BPM, FORCA, TOTAL, PASSOS, ENSAIO, GRUPO, X1, formas, ALTO = 144, TOPO = 78, ANTES = 16; // altura da faixa e posição da 5ª linha, nas unidades do svg; folga antes do tempo 1
  function forcaEm(t) { var k = Math.min(ORDEM.length - 1, Math.max(0, Math.floor(t / 4))), f = FORCA[k]; return f[0] + (f[1] - f[0]) * (t / 4 - k); }
  var LIMA = "201,243,29", BEAT = +pauta.dataset.c.split(",")[1], G = {}, dpr = Math.min(2, devicePixelRatio || 1);
  // medidas da foto (img/partitura-foto.webp) e dos feixes de luz que aparecem nela, em fração da largura e da altura
  var FOTO = { w: 1440, h: 2157 }, NO = [.42, .5], FEIXES = [[0, .155], [.42, .165], [1, .15]];

  /* ---------- o compasso, lido do próprio svg da página ---------- */
  function le() {
    LEVADA = {}; ORDEM = pauta.dataset.ordem.split(",").map(Number); PAUSA = +pauta.dataset.pausa; BPM = +pauta.dataset.bpm;
    FORCA = pauta.dataset.forca.split(",").map(function (f) { return f.split("-").map(Number); });
    TOTAL = ORDEM.length * 4; PASSOS = TOTAL * 4;
    ENSAIO = pauta.dataset.ensaio.split(";").map(function (e) { e = e.split(":"); return { t: +e[0], nome: e[1] }; });
    ORDEM.forEach(function (b, k) {
      if (b === PAUSA) return;
      pauta.querySelectorAll('.nt[data-b="' + b + '"]').forEach(function (e) {
        var o = {}, v = e.dataset.v ? e.dataset.v.split(",") : [];
        e.dataset.s.split("").forEach(function (p, i) { o[p] = +v[i] * forcaEm(k * 4 + +e.dataset.t); });
        if (e.dataset.s) LEVADA[k * 16 + e.dataset.t * 4] = o;
      });
    });
    // grupos de compassos de pausa seguidos, no máximo 4 por grupo, como na partitura
    var LEVA = []; GRUPO = {};
    ORDEM.forEach(function (b, k) { if (b === PAUSA) { var g = LEVA[LEVA.length - 1]; if (!g || g.de + g.n !== k || g.n === 4) LEVA.push(g = { de: k, n: 0 }); g.n++; GRUPO[k] = g; } });
    X1 = pauta.dataset.c.split(";").map(function (c) { return +c.split(",")[0]; }); // x do tempo 1 de cada compasso
    formas = X1.map(function (_, b) {
      return [].map.call(b === PAUSA ? [] : pauta.querySelectorAll('.fx[data-b="' + b + '"] path,.fx[data-b="' + b + '"] rect'), function (e) {
        var p, m = /translate\(([-\d.]+) ([-\d.]+)\)(?: scale\(([-\d.]+)\))?/.exec(e.getAttribute("transform") || "");
        if (e.tagName === "rect") { p = new Path2D(); p.rect(+e.getAttribute("x"), +e.getAttribute("y"), +e.getAttribute("width"), +e.getAttribute("height")); }
        else p = new Path2D(e.getAttribute("d"));
        return { p: p, m: m && [+m[1], +m[2], +(m[3] || 1)], traco: e.getAttribute("class") === "t" };
      });
    });
  }
  function ladrilhos(cor, e) {
    return formas.map(function (l, b) {
      var c = document.createElement("canvas"), k = c.getContext("2d");
      c.width = Math.ceil((4 * BEAT + ANTES + 12) * e); c.height = Math.ceil(ALTO * e);
      k.setTransform(e, 0, 0, e, (ANTES - X1[b]) * e, TOPO * e); k.fillStyle = k.strokeStyle = cor;
      l.forEach(function (f) {
        k.save(); if (f.m) { k.translate(f.m[0], f.m[1]); k.scale(f.m[2], f.m[2]); }
        if (f.traco) { k.lineWidth = 2.3; k.stroke(f.p); } else k.fill(f.p);
        k.restore();
      });
      k.fillRect(X1[b] - 11.8, 0, 1.6, 40);
      return c;
    });
  }

  function mede() {
    var W = capa.clientWidth, H = capa.clientHeight, f = faixa.offsetHeight, u = f / ALTO, w = quadro.offsetWidth, h = quadro.offsetHeight;
    var s = Math.max(w / FOTO.w, h / FOTO.h), css = getComputedStyle(capa), pc = function (n) { return parseFloat(css.getPropertyValue(n)) / 100; };
    G = { W: W, H: H, w: w, h: h, fw: FOTO.w * s, fh: FOTO.h * s, topo: capa.getBoundingClientRect().top + scrollY, u: u };
    G.x = (w - G.fw) * pc("--ox"); G.y = (h - G.fh) * pc("--oy");
    G.e = .5; luz.width = Math.round(w * G.e); luz.height = Math.round(h * G.e); // luz é borrada: meia resolução basta
    G.et = dpr; trilho.width = Math.round(W * dpr); trilho.height = Math.round(f * dpr);
    G.branco = ladrilhos("#fff", u * dpr); G.lima = ladrilhos("rgb(" + LIMA + ")", u * dpr);
  }
  function vai(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

  /* ---------- luz: os feixes da própria foto acendem com o bumbo e estouram em branco com a caixa ---------- */
  function feixes(resp, bumbo, caixa) {
    var nx = G.x + NO[0] * G.fw, ny = G.y + NO[1] * G.fh, a = resp * .1 + bumbo * .75, g;
    FEIXES.forEach(function (f, i) {
      var x = G.x + f[0] * G.fw, y = G.y + f[1] * G.fh, forte = Math.min(1, a * (1 + (i === 1 ? -.35 : 0)) + caixa * .5);
      [[.05, .1], [.018, .3], [.006, .9]].forEach(function (k) { // halo largo, halo curto e o fio de luz
        g = F.createLinearGradient(nx, ny, x, y); var cor = caixa > .15 ? "240,255,190" : LIMA;
        g.addColorStop(.1, "rgba(" + cor + ",0)"); g.addColorStop(.3, "rgba(" + cor + "," + (forte * k[1]).toFixed(3) + ")"); g.addColorStop(1, "rgba(" + cor + "," + (forte * k[1] * .5).toFixed(3) + ")");
        F.strokeStyle = g; F.lineWidth = Math.max(1, G.fw * k[0]); F.beginPath(); F.moveTo(nx, ny); F.lineTo(x, y); F.stroke();
      });
    });
    // clarão na fumaça e nos pratos
    [[.42, .2, .42, bumbo * .34 + resp * .06], [.78, .6, .3, caixa * .4 + bumbo * .1]].forEach(function (c) {
      if (c[3] < .005) return;
      var x = G.x + c[0] * G.fw, y = G.y + c[1] * G.fh, r = c[2] * G.fw;
      g = F.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(" + LIMA + "," + c[3].toFixed(3) + ")"); g.addColorStop(1, "rgba(" + LIMA + ",0)");
      F.fillStyle = g; F.fillRect(x - r, y - r, 2 * r, 2 * r);
    });
  }
  // A luz grande pisca no máximo 2,6 vezes por segundo (o limite seguro é 3): batida que chega antes disso não acende os feixes.
  var golpe = { t: -1e6, b: 0, c: 0 };
  function pisca(t, db, dc) {
    var ms = 60000 / BPM, quando = t - Math.min(db.d, dc.d) * ms, junto = .02;
    if (quando - golpe.t >= 380) golpe = { t: quando, b: db.d <= dc.d + junto ? db.v : 0, c: dc.d <= db.d + junto ? dc.v : 0 };
    var d = Math.max(0, t - golpe.t) / ms;
    return { b: Math.exp(-d * 3.4) * Math.pow(golpe.b, 1.6), c: d < .22 ? (1 - d / .22) * Math.pow(golpe.c, 2) : 0 };
  }
  // última batida de uma peça: há quantos tempos e com que força
  function desde(pos, p) {
    for (var n = Math.floor(pos * 4 + 1e-6); n >= 0 && n > pos * 4 - 9; n--) { var e = LEVADA[n % PASSOS]; if (e && e[p]) return { d: pos - n / 4, v: e[p] }; }
    return { d: 99, v: 0 };
  }
  // quanto a música já cresceu, de 0 a 1; nas pausas a luz baixa
  function nivel(pos) { var k = Math.floor(pos / 4) % ORDEM.length; return ORDEM[k] === PAUSA ? .04 : Math.pow(Math.max(0, forcaEm(pos % TOTAL) - .5) / .5, 1.5); }

  /* ---------- faixa: o groove corre e cada nota cruza o marcador na hora do som ---------- */
  function corre(pos, forca, bumbo, caixa) {
    var W = trilho.width, e = G.u * G.et, m = W / 2, i;
    T.setTransform(1, 0, 0, 1, 0, 0); T.clearRect(0, 0, W, trilho.height);
    T.fillStyle = "rgba(255,255,255,.72)"; for (i = 0; i < 5; i++) T.fillRect(0, Math.round((TOPO + i * 10) * e), W, Math.max(1, Math.round(1.2 * e)));
    var n = ORDEM.length, k0 = Math.floor((pos - m / e / BEAT) / 4), k1 = Math.floor((pos + m / e / BEAT) / 4), k;
    // a pauta vai de ponta a ponta da tela e nunca acaba: antes do começo e depois do fim a música dá a volta
    function onde(t) { return m + (t - pos) * BEAT * e; }
    function passa(l, de) {
      for (k = Math.max(k0, de); k <= k1; k++) {
        var r = ((k % n) + n) % n; if (GRUPO[r] && GRUPO[r].de !== r) continue; // a pausa longa não tem barra no meio
        T.drawImage(l[ORDEM[r]], Math.round(onde(k * 4) - ANTES * e), 0);
      }
    }
    T.globalAlpha = .92; passa(G.branco, k0);
    if (forca > .01) { // depois do marcador a nota já soou: fica verde
      T.save(); T.beginPath(); T.rect(0, 0, m, trilho.height); T.clip(); T.globalAlpha = forca; passa(G.lima, tocava ? 0 : k0); T.restore();
    }
    T.globalAlpha = 1; pausas(k0, k1, onde, m, e, forca);
    var bate = Math.max(bumbo, caixa, forca * .25), r = 34 * e, g = T.createLinearGradient(m - r, 0, m + r, 0), a = bate * .5;
    if (a > .01) { g.addColorStop(0, "rgba(" + LIMA + ",0)"); g.addColorStop(.5, "rgba(" + LIMA + "," + a + ")"); g.addColorStop(1, "rgba(" + LIMA + ",0)"); T.fillStyle = g; T.fillRect(m - r, 0, 2 * r, ALTO * e); }
    var lm = (2 + bate * 2) * G.et; T.fillStyle = "rgb(" + LIMA + ")"; T.fillRect(m - lm / 2, 0, lm, 128 * e);
    ensaio(m, e, forca);
    // prato: faíscas curtas acima da pauta
    if (forca > .5) {
      var d = Math.min(desde(posSom, "p").d, desde(posSom, "r").d); if (d < .4) {
        var k = 1 - d / .4, n = Math.floor(posSom * 2 + 1e-6); T.strokeStyle = "rgba(245,255,200," + Math.pow(k, 1.5) + ")"; T.lineWidth = 1.5 * G.et; T.beginPath();
        for (i = 0; i < 7; i++) { var an = -3 + i * .47 + (n % 2) * .2, r0 = (9 + 20 * (1 - k * k)) * e, r1 = r0 + (5 + 3 * ((i * 5 + n) % 3)) * k * e; T.moveTo(m + Math.cos(an) * r0, (TOPO - 10) * e + Math.sin(an) * r0); T.lineTo(m + Math.cos(an) * r1, (TOPO - 10) * e + Math.sin(an) * r1); }
        T.stroke();
      }
    }
  }

  // compassos de pausa: a barra com o número, como na partitura, e a contagem "1 2 3 4, 2 2 3 4" embaixo
  function pausas(k0, k1, onde, m, e, forca) {
    var n = ORDEM.length, k, i;
    T.textAlign = "center"; T.textBaseline = "alphabetic";
    for (k = k0; k <= k1; k++) {
      var r = ((k % n) + n) % n, base = k - r, g = GRUPO[r]; if (!g) continue;
      if (k === k0 || r === g.de) {
        var x0 = onde((base + g.de) * 4) + 8 * e, x1 = onde((base + g.de + g.n) * 4) - 30 * e;
        T.fillStyle = "#fff"; T.fillRect(x0, (TOPO + 16) * e, x1 - x0, 8 * e); T.fillRect(x0, (TOPO + 9) * e, 1.8 * e, 22 * e); T.fillRect(x1, (TOPO + 9) * e, 1.8 * e, 22 * e);
        T.font = "400 " + 25 * e + "px Anton, sans-serif"; T.fillText(g.n, (x0 + x1) / 2, (TOPO - 8) * e);
      }
      T.font = "400 " + 21 * e + "px Anton, sans-serif";
      for (i = 0; i < 4; i++) {
        var x = onde(k * 4 + i), soa = forca > .5 && k >= 0 && passeio >= k * 4 + i;
        T.fillStyle = soa ? "rgb(" + LIMA + ")" : "rgba(255,255,255,.75)"; T.fillText(i ? i + 1 : r - g.de + 1, x, (TOPO + 63) * e);
      }
    }
  }
  // As marcas de ensaio em cima da pauta: chegam com o compasso e ficam presas à esquerda até a próxima parte chegar
  function ensaio(m, e, forca) {
    var preso = trilho.width * (G.W < 700 ? .1 : .16), base = Math.floor(passeio / TOTAL) * TOTAL, l = [], i;
    T.font = "400 " + 16 * e + "px Anton, sans-serif"; T.textAlign = "center"; T.textBaseline = "alphabetic";
    for (i = -1; i < 2; i++) ENSAIO.forEach(function (s) { l.push({ x: m + (base + i * TOTAL + s.t - passeio) * BEAT * e - 6 * e, w: T.measureText(s.nome).width + 14 * e, s: s }); });
    l.forEach(function (a, i) {
      var prox = l[i + 1] ? l[i + 1].x : 1e9; if (prox <= preso) return; // já saiu
      var x = a.x < preso ? Math.min(preso, prox - a.w - 10 * e) : a.x; if (x > trilho.width) return;
      var viva = forca > .5 && a.x <= m && prox > m, y = 8 * e, h = 22 * e;
      // só o contorno e a letra, como na partitura impressa: discreta parada, verde enquanto a parte soa
      T.fillStyle = T.strokeStyle = viva ? "rgb(" + LIMA + ")" : "rgba(255,255,255,.72)"; T.lineWidth = 1.3 * e;
      T.strokeRect(x, y, a.w, h); T.fillText(a.s.nome, x + a.w / 2, y + 17.2 * e);
    });
  }

  /* ---------- quadro ---------- */
  var batida = -1, cresce = 0, t0 = 0, raf = 0, visto = true, ultimo = 0, som = 0, posSom = 0, passeio = 13.4, falta = 0, tocava = false, mx = 0, my = 0, ax = 0, ay = 0, rolou = -1, lento = 0, medidos = 0, par = false, pesado = false;
  function desenha(t, dt) {
    var g = window.groove, pos = g && g.agora ? g.agora() : null, toca = pos !== null, vivo = toca && pos >= 0 ? 1 : 0;
    if (toca) {
      posSom = pos;
      if (!tocava) falta = Math.min(16, passeio % TOTAL) - pos; // a faixa volta ao começo da música
      var volta = Math.max(0, Math.min(1, -pos / .66)); // chega ao lugar antes da primeira batida
      if (pos >= 0) falta = 0;
      passeio = pos + falta * volta * volta * (3 - 2 * volta);
    } else passeio += dt / 1000 * BPM / 60 * .36;
    tocava = toca;
    som += ((toca ? 1 : 0) - som) * Math.min(1, dt / (toca ? 90 : 260));
    var db = vivo ? desde(pos, "b") : { d: 99, v: 0 }, dc = vivo ? desde(pos, "c") : db, nv = vivo ? nivel(pos) : 0;
    cresce += (nv - cresce) * Math.min(1, dt / 140);
    var bumbo = Math.exp(-db.d * 3.4) * Math.pow(db.v, 1.6), caixa = dc.d < .22 ? (1 - dc.d / .22) * Math.pow(dc.v, 2) : 0;
    F.setTransform(G.e, 0, 0, G.e, 0, 0); F.clearRect(0, 0, G.w, G.h);
    // a faixa do título leva a pancada de cada tempo
    var tempo = vivo && !calmo.matches ? Math.floor(pos) : -1;
    if (tempo !== batida) { batida = tempo; if (tempo >= 0 && titulo.animate) titulo.animate([{ scale: "1 1.05" }, { scale: "1 1" }], { duration: 280, easing: "cubic-bezier(.2,.8,.3,1)" }); }
    var cl = pisca(t, db, dc);
    feixes(calmo.matches ? .5 : (.5 + .5 * Math.sin(t / 1000 * 1.2)) * (1 - som) + cresce * 1.6, cl.b, cl.c);
    if (!calmo.matches) corre(passeio, som, bumbo, caixa);
    var p = calmo.matches ? 0 : Math.max(0, Math.min(1, (scrollY - G.topo) / G.H));
    if (p !== rolou || Math.abs(ax - mx) > .002 || Math.abs(ay - my) > .002) { rolou = p; camadas(p); }
  }
  // a foto cresce e sobe mais devagar que o texto; o mouse desloca cada plano num tanto
  function camadas(p) {
    var H = G.H;
    cena.style.transform = "translate3d(" + (-ax * Math.min(9, G.W * .011)).toFixed(2) + "px," + (-ay * 5 + p * H * .28).toFixed(2) + "px,0) scale(" + ((rato.matches ? 1.025 : 1) + p * .5).toFixed(4) + ")";
    frente.style.transform = cena.style.transform; // o recorte anda colado na foto
    cartaz.style.transform = p || rato.matches ? "translate3d(" + (-ax * 3).toFixed(2) + "px," + (-p * H * .1).toFixed(2) + "px,0)" : "";
    logo.style.opacity = 1 - vai(.02, .2, p);
  }
  function anda(agora) {
    raf = 0; if (!visto || document.hidden) return;
    raf = requestAnimationFrame(anda);
    if (!t0) { t0 = ultimo = agora; }
    var dt = Math.min(60, agora - ultimo), t = agora - t0, quieto = t > 1500 && som < .02 && !(window.groove && window.groove.ativo()) && scrollY === anda.sy && Math.abs(mx - ax) < .01;
    anda.sy = scrollY; par = !par; if (quieto && pesado && par && dt < 40) return; // aparelho lento e parado: metade dos quadros
    ultimo = agora;
    if (t > 1600 && ++medidos <= 60) { if (dt > 24) lento++; if (medidos === 60) { if (lento > 25) { if (dpr > 1) { dpr = Math.max(1, dpr - .5); mede(); } else pesado = true; } medidos = lento = 0; } }
    ax += (mx - ax) * Math.min(1, dt / 160); ay += (my - ay) * Math.min(1, dt / 160);
    desenha(t, dt);
  }
  function acorda() { if (calmo.matches) return; if (!raf && visto && !document.hidden) { ultimo = performance.now(); raf = requestAnimationFrame(anda); } }
  function refaz() { mede(); rolou = -1; if (calmo.matches) desenha(9999, 0); else if (!raf) desenha(9999, 0); }

  // outro estilo: a faixa passa a ler a partitura nova, do começo
  window.capaLe = function (svg) { pauta = svg; le(); passeio = 0; falta = 0; tocava = false; refaz(); };
  le(); mede();
  if (calmo.matches) desenha(9999, 0); else raf = requestAnimationFrame(anda);
  if (window.ResizeObserver) new ResizeObserver(refaz).observe(capa); else addEventListener("resize", refaz);
  if (window.IntersectionObserver) new IntersectionObserver(function (v) { visto = v[v.length - 1].isIntersecting; if (visto) acorda(); }).observe(capa);
  document.addEventListener("visibilitychange", acorda);
  if (rato.matches) addEventListener("pointermove", function (e) { if (visto && !calmo.matches) { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
})();
