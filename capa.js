/* Movimento da capa: a luz da cena (portal, batentes, chão) e a faixa do groove, no relógio do som (window.groove, em pauta.js).
   O cenário é imagem pronta; aqui só entram luz, as 5 linhas da pauta no chão e as notas. Sem este arquivo a capa continua inteira.
   Só canvas, transform e opacity; para fora da tela e com a aba oculta. Com movimento reduzido, um quadro parado. */
(function () {
  "use strict";
  var raiz = document.documentElement, menos = matchMedia("(prefers-reduced-motion: reduce)");
  // Quem pede menos movimento no aparelho vê a capa parada; a classe "move" existe só para a prévia, que anima sempre.
  var calmo = window.calmo = { get matches() { return menos.matches && !raiz.classList.contains("move"); } };
  var capa = document.querySelector(".capa"), cena = capa.querySelector(".cena"), foto = capa.querySelector(".foto"), cartaz = capa.querySelector(".cartaz");
  var logo = capa.querySelector(".logo"), faixa = capa.querySelector(".faixa"), pauta = document.getElementById("groove");
  var rato = matchMedia("(hover: hover) and (pointer: fine)");
  var luz = document.createElement("canvas"), trilho = document.createElement("canvas"), F = luz.getContext("2d"), T = trilho.getContext("2d");
  if (!F || !T || !window.Path2D) return;
  luz.className = "luz"; trilho.className = "trilho"; trilho.setAttribute("aria-hidden", "true");
  cena.appendChild(luz);
  function poeTrilho() { faixa.appendChild(trilho); document.documentElement.classList.add("motion"); }
  if (!calmo.matches) poeTrilho();

  // A partitura, lida do svg da página: os compassos diferentes, a ordem em que soam e a força de cada um.
  // LEVADA guarda, por semicolcheia tocada, { peça: força }. O chão é a pauta deitada: 1º espaço à esquerda, prato além da 5ª linha.
  var LEVADA, LUGAR = { b: -1.5, s: -.5, c: .5, m: 1, t: 1.5, o: 1.5, r: 2, H: 2.5, p: 2.5 }, PRATO = "Horp";
  var ORDEM, PAUSA, BPM, FORCA, TOTAL, PASSOS, ENSAIO, GRUPO, X1, formas, ALTO = 144, TOPO = 78, ANTES = 16; // altura da faixa e posição da 5ª linha, nas unidades do svg; folga antes do tempo 1
  function forcaEm(t) { var k = Math.min(ORDEM.length - 1, Math.max(0, Math.floor(t / 4))), f = FORCA[k]; return f[0] + (f[1] - f[0]) * (t / 4 - k); }
  var K = .8, LONGE = 7, LIMA = "201,243,29", BEAT = +pauta.dataset.c.split(",")[1], G = {}, dpr = Math.min(2, devicePixelRatio || 1);
  var IMG = { h: 1080, w: 1920, hor: .72, portal: 300, foco: .7 }; // medidas de img/partitura-cena.webp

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
    var W = capa.clientWidth, H = capa.clientHeight, s = Math.max(W / IMG.w, H / IMG.h), f = faixa.offsetHeight;
    var hor = IMG.hor * IMG.h * s - (IMG.h * s - H) * IMG.foco, u = f / ALTO;
    G = { W: W, H: H, vx: W / 2, vy: hor, pl: IMG.portal * s, s: s, topo: capa.getBoundingClientRect().top + scrollY, fh: f, u: u };
    G.chega = Math.max(hor + 50, H - f - 26); G.h = G.chega - hor; G.passo = Math.max(W * .19, G.pl * .42);
    G.e = Math.min(dpr, 1.5); luz.width = Math.round(W * G.e); luz.height = Math.round(H * G.e);
    G.et = dpr; trilho.width = Math.round(W * dpr); trilho.height = Math.round(f * dpr);
    G.branco = ladrilhos("#fff", u * dpr); G.lima = ladrilhos("rgb(" + LIMA + ")", u * dpr);
  }
  function vai(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

  /* ---------- luz ---------- */
  function portal(resp, bumbo, caixa) {
    var m = G.vx, w = G.pl, x = m - w / 2, hz = G.vy, g, n = .05 + resp * .05 + bumbo * .34;
    // o painel acende de baixo para cima; atrás do título quase nada, para o branco continuar legível
    g = F.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, "rgba(" + LIMA + ",0)"); g.addColorStop(.68, "rgba(" + LIMA + "," + n * .1 + ")"); g.addColorStop(.84, "rgba(" + LIMA + "," + n * .7 + ")"); g.addColorStop(1, "rgba(240,255,170," + n + ")");
    F.fillStyle = g; F.fillRect(x, 0, w, hz);
    // clarão que vaza para a fumaça
    var r = w * (1.5 + bumbo * .5), a = resp * .05 + bumbo * .26;
    if (a > .004) {
      F.save(); F.translate(m, hz); F.scale(1.5, 1);
      g = F.createRadialGradient(0, 0, w * .2, 0, 0, r); g.addColorStop(0, "rgba(" + LIMA + "," + a + ")"); g.addColorStop(.45, "rgba(" + LIMA + "," + a * .35 + ")"); g.addColorStop(1, "rgba(" + LIMA + ",0)");
      F.fillStyle = g; F.fillRect(-r, -r, 2 * r, r + G.h * .8); F.restore();
    }
    // reflexo no chão
    g = F.createLinearGradient(0, hz, 0, G.H); g.addColorStop(0, "rgba(" + LIMA + "," + (.1 + n * .9) + ")"); g.addColorStop(1, "rgba(" + LIMA + ",0)");
    F.fillStyle = g; F.beginPath(); F.moveTo(x, hz); F.lineTo(x + w, hz); F.lineTo(x + w * 1.12, G.H); F.lineTo(x - w * .12, G.H); F.fill();
    // batentes: fio de luz; a caixa corta em branco
    var fio = 1.4 + caixa * 5, cor = caixa > .02 ? "255,255,255" : "232,255,140";
    g = F.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, "rgba(" + cor + "," + (.05 + caixa * .09) + ")"); g.addColorStop(.68, "rgba(" + cor + "," + (.08 + caixa * .1) + ")"); g.addColorStop(.84, "rgba(" + cor + "," + (.4 + caixa * .6) + ")"); g.addColorStop(1, "rgba(" + cor + "," + (.5 + resp * .15 + caixa * .5) + ")");
    F.fillStyle = g; F.fillRect(x - fio / 2, 0, fio, hz); F.fillRect(x + w - fio / 2, 0, fio, hz);
    if (caixa > .02) { g = F.createLinearGradient(0, 0, G.W, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.5, "rgba(255,255,255," + caixa * .9 + ")"); g.addColorStop(1, "rgba(255,255,255,0)"); F.fillStyle = g; F.fillRect(0, hz - 1, G.W, 2); }
  }

  /* ---------- chão: a pauta deitada ---------- */
  function X(l, z) { return G.vx + l * G.passo / z; }
  function Y(z) { return G.vy + G.h / z; }
  function some(y) { return vai(G.vy + 2, G.vy + G.h * .35, y) * (1 - vai(G.chega, G.H - G.fh * .5, y)); }
  function chao(forca) {
    var z0 = 14, z1 = G.h / (G.H - G.vy), y0 = Y(z0), g = F.createLinearGradient(0, y0, 0, G.H), i, k;
    for (i = 0; i <= 10; i++) { var y = y0 + (G.H - y0) * i / 10; g.addColorStop(i / 10, "rgba(236,255,170," + ((.62 + forca * .3) * some(y)).toFixed(3) + ")"); }
    F.fillStyle = g;
    for (k = -2; k <= 2; k++) { var e = 1.3 / z1; F.beginPath(); F.moveTo(X(k, z0) - .3, y0); F.lineTo(X(k, z0) + .3, y0); F.lineTo(X(k, z1) + e, G.H); F.lineTo(X(k, z1) - e, G.H); F.fill(); }
  }
  function cabeca(p, x, y, r) {
    var v = r * Math.min(.42, G.h / G.passo * .75);
    if (PRATO.indexOf(p) >= 0) { F.lineWidth = Math.max(.8, r * .13); F.beginPath(); F.moveTo(x - r * .8, y - v); F.lineTo(x + r * .8, y + v); F.moveTo(x + r * .8, y - v); F.lineTo(x - r * .8, y + v); F.stroke(); }
    else { F.beginPath(); F.ellipse(x, y, r, v, -.12, 0, 6.2832); F.fill(); }
  }
  function notas(pos, alfa, toca) {
    var n = Math.ceil((pos + (LONGE - 1) / K) * 4), ult = Math.ceil((pos - .4) * 4);
    for (; n >= ult; n--) {
      var e = LEVADA[((n % PASSOS) + PASSOS) % PASSOS]; if (!e) continue;
      var d = n / 4 - pos, z = Math.max(.75, 1 + d * K), y = Y(z), a = alfa * vai(LONGE * .85, LONGE * .4, z) * some(y) * (d < 0 ? 1 - vai(0, .38, -d) : 1);
      if (a < .01) continue;
      F.fillStyle = F.strokeStyle = "rgba(" + (toca && d <= 0 ? "255,255,255" : "222,255,90") + "," + a.toFixed(3) + ")";
      for (var p in e) cabeca(p, X(LUGAR[p], z), y, G.passo * .2 / z);
    }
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
    T.fillStyle = "rgba(255,255,255,.5)"; for (i = 0; i < 5; i++) T.fillRect(0, Math.round((TOPO + i * 10) * e), W, Math.max(1, 1.1 * e));
    var n = ORDEM.length, k0 = Math.floor((pos - m / e / BEAT) / 4), k1 = Math.floor((pos + m / e / BEAT) / 4), k;
    if (tocava) { k0 = Math.max(0, k0); k1 = Math.min(n - 1, k1); } // tocando, a música tem começo e fim; parada, a faixa dá a volta
    function onde(t) { return m + (t - pos) * BEAT * e; }
    function passa(l) {
      for (k = k0; k <= k1; k++) {
        var r = ((k % n) + n) % n; if (GRUPO[r] && GRUPO[r].de !== r) continue; // a pausa longa não tem barra no meio
        T.drawImage(l[ORDEM[r]], Math.round(onde(k * 4) - ANTES * e), 0);
      }
    }
    T.globalAlpha = .92; passa(G.branco);
    if (forca > .01) { // depois do marcador a nota já soou: fica verde
      T.save(); T.beginPath(); T.rect(0, 0, m, trilho.height); T.clip(); T.globalAlpha = forca; passa(G.lima); T.restore();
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
        var x = onde(k * 4 + i), soa = forca > .5 && passeio >= k * 4 + i;
        T.fillStyle = soa ? "rgb(" + LIMA + ")" : "rgba(255,255,255,.75)"; T.fillText(i ? i + 1 : r - g.de + 1, x, (TOPO + 63) * e);
      }
    }
  }
  // As marcas de ensaio em cima da pauta: chegam com o compasso e ficam presas à esquerda até a próxima parte chegar
  function ensaio(m, e, forca) {
    var preso = trilho.width * (G.W < 700 ? .1 : .16), base = Math.floor(passeio / TOTAL) * TOTAL, l = [], i;
    T.font = "400 " + 23 * e + "px Anton, sans-serif"; T.textAlign = "center"; T.textBaseline = "alphabetic";
    for (i = tocava ? 0 : -1; i < (tocava ? 1 : 2); i++) ENSAIO.forEach(function (s) { l.push({ x: m + (base + i * TOTAL + s.t - passeio) * BEAT * e - 6 * e, w: T.measureText(s.nome).width + 14 * e, s: s }); });
    l.forEach(function (a, i) {
      var prox = l[i + 1] ? l[i + 1].x : 1e9; if (prox <= preso) return; // já saiu
      var x = a.x < preso ? Math.min(preso, prox - a.w - 10 * e) : a.x; if (x > trilho.width) return;
      var viva = forca > .5 && a.x <= m && prox > m, y = 2 * e, h = 29 * e;
      T.fillStyle = viva ? "rgb(" + LIMA + ")" : "#fff"; T.fillRect(x, y, a.w, h);
      T.fillStyle = "#0b0b0c"; T.fillText(a.s.nome, x + a.w / 2, y + 23.6 * e);
    });
  }

  /* ---------- quadro ---------- */
  var cresce = 0, t0 = 0, raf = 0, visto = true, ultimo = 0, som = 0, posSom = 0, passeio = 13.4, falta = 0, tocava = false, mx = 0, my = 0, ax = 0, ay = 0, rolou = -1, lento = 0, medidos = 0, par = false, pesado = false;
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
    F.setTransform(G.e, 0, 0, G.e, 0, 0); F.clearRect(0, 0, G.W, G.H);
    portal(calmo.matches ? .5 : (.5 + .5 * Math.sin(t / 1000 * 1.2)) * (1 - som) + cresce * 2.6, bumbo, caixa);
    chao(som); notas(passeio, .4 + .55 * som, toca);
    if (!calmo.matches) corre(passeio, som, bumbo, caixa);
    var p = calmo.matches ? 0 : Math.max(0, Math.min(1, (scrollY - G.topo) / G.H));
    if (p !== rolou || Math.abs(ax - mx) > .002 || Math.abs(ay - my) > .002) { rolou = p; camadas(p); }
  }
  // a cena cresce e sobe mais devagar que o texto; Fellipe, mais perto, cresce mais; o mouse desloca cada plano num tanto
  function camadas(p) {
    var H = G.H;
    cena.style.transform = "translate3d(" + (-ax * Math.min(9, G.W * .011)).toFixed(2) + "px," + (-ay * 5 + p * H * .28).toFixed(2) + "px,0) scale(" + ((rato.matches ? 1.025 : 1) + p * .5).toFixed(4) + ")";
    foto.style.transform = "translate3d(" + (ax * 9).toFixed(2) + "px," + (ay * 5 + p * H * .13).toFixed(2) + "px,0) scale(" + (1 + p * .62).toFixed(4) + ")";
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

  // outro estilo: a faixa e o chão passam a ler a partitura nova, do começo
  window.capaLe = function (svg) { pauta = svg; le(); passeio = 0; falta = 0; tocava = false; refaz(); };
  le(); mede();
  if (calmo.matches) desenha(9999, 0); else raf = requestAnimationFrame(anda);
  if (window.ResizeObserver) new ResizeObserver(refaz).observe(capa); else addEventListener("resize", refaz);
  if (window.IntersectionObserver) new IntersectionObserver(function (v) { visto = v[v.length - 1].isIntersecting; if (visto) acorda(); }).observe(capa);
  document.addEventListener("visibilitychange", acorda);
  if (rato.matches) addEventListener("pointermove", function (e) { if (visto && !calmo.matches) { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
})();
