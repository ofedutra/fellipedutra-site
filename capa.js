/* Movimento da capa: a pauta como portal. Um feixe de luz atrás do Fellipe e as 5 linhas da pauta saindo dele em
   perspectiva; as notas do groove vêm pela pista e chegam na hora da batida (relógio do som, via window.groove em pauta.js).
   Sem este arquivo a capa continua inteira. Só canvas, transform e opacity; para fora da tela e com a aba oculta. */
(function () {
  "use strict";
  var capa = document.querySelector(".capa"), cartaz = capa.querySelector(".cartaz"), fotos = capa.querySelectorAll(".foto"), foto = fotos[0];
  var titulo = capa.querySelector(".l1 .alta"), para = capa.querySelector(".para"), bat = capa.querySelector(".l3 .alta"), pauta = document.getElementById("groove");
  var dica = capa.querySelector(".dica"), pe = capa.querySelector(".pe"), topo = [capa.querySelector(".logo"), capa.querySelector(".selo")];
  var calmo = matchMedia("(prefers-reduced-motion: reduce)"), rato = matchMedia("(hover: hover) and (pointer: fine)");
  var fundo = document.createElement("canvas"), frente = document.createElement("canvas"), F = fundo.getContext("2d"), P = frente.getContext("2d");
  if (!F || !P) return;
  [fundo, frente].forEach(function (c, i) { c.className = i ? "palco-f" : "palco-t"; c.setAttribute("aria-hidden", "true"); });
  cartaz.insertBefore(fundo, cartaz.firstChild); cartaz.appendChild(frente);
  document.documentElement.classList.add("motion");

  // O groove da capa, por colcheia: [peças, faixa da pista]. A pista é a pauta deitada: 1º espaço à esquerda, chimbal à direita.
  var GROOVE = [["H", "b"], ["H"], ["H", "c"], ["H"], ["H", "b"], ["H", "b"], ["H", "c"], ["H"]], FAIXA = { b: -1.5, c: .5, H: 2.5 };
  var K = .8, LONGE = 6; // tempos -> profundidade; profundidade do portal
  var LIMA = "201,243,29", G = {}, dpr = Math.min(2, devicePixelRatio || 1);

  function mede() {
    var W = document.documentElement.clientWidth, c = capa.getBoundingClientRect(), q = cartaz.getBoundingClientRect(), base = scrollY;
    var larga = matchMedia("(min-width: 700px)").matches;
    // posições de repouso: sem os deslocamentos do scroll
    var fw = foto.offsetWidth, l1 = foto.parentNode.getBoundingClientRect(), cs = getComputedStyle(foto);
    var fx = l1.left + parseFloat(cs.left) + (larga ? 0 : -.48 * fw), fy = l1.top - c.top + parseFloat(cs.top), fh = foto.offsetHeight;
    var b3 = bat.parentNode.getBoundingClientRect(), s = pauta.parentNode.getBoundingClientRect();
    G = { W: W, H: Math.round(c.height), larga: larga, topoDoc: c.top + base, fx: fx, fy: fy, fw: fw, fh: fh,
      vx: fx + fw * .47, vy: fy + fh * .5, pl: fw * .335, oy: fy + fh * .42,
      chega: larga ? Math.min(c.height - 50, fy + fh * .96) : b3.bottom - c.top - 12,
      passo: larga ? fw * .2 : W * .172,
      py0: larga ? 0 : b3.top - c.top - s.width * .32, py1: larga ? 0 : b3.top - c.top };
    G.h = G.chega - G.vy;
    // o painel nunca encosta no "dá o play" (verde sobre verde)
    var mao = dica.firstElementChild, livre = q.left + dica.offsetLeft + mao.offsetLeft + mao.offsetWidth + 7, esq = Math.max(G.vx - G.pl / 2, larga ? livre : 0), dir = G.vx + G.pl / 2;
    G.px = (esq + dir) / 2; G.pl = dir - esq;
    G.c0 = Math.floor(larga ? 0 : G.py0 - 60); G.c1 = Math.min(G.H, Math.ceil(G.chega + 50)); // faixa da camada da frente
    [fundo, frente].forEach(function (k, i) {
      k.style.left = -q.left + "px"; k.style.top = c.top - q.top + (i ? G.c0 : 0) + "px"; k.style.width = W + "px";
      var alto = i ? G.c1 - G.c0 : G.H, e = i ? dpr : Math.min(dpr, larga ? 2 : 1.5); k.style.height = alto + "px"; k.dataset.e = e;
      var liga = !i || !larga; k.style.display = liga ? "" : "none";
      k.width = liga ? Math.round(W * e) : 1; k.height = liga ? Math.round(alto * e) : 1;
    });
    // o zoom do scroll nasce no portal, entre a cabeça e os tons
    fotos.forEach(function (f) { f.style.transformOrigin = "47% 42%"; });
  }
  function vai(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function sai(x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 4); }

  /* ---------- portal ---------- */
  function portal(t, bumbo, caixa, zoom, desceu, dx, dy) {
    var abre = calmo.matches ? 1 : sai((t - 230) / 620), desce = calmo.matches ? 1 : sai(t / 300), respira = calmo.matches ? 0 : Math.sin(t / 1000 * 1.15);
    function yy(y) { return G.oy + (y - G.oy) * zoom + desceu; } // acompanha o zoom da foto
    var w = Math.max(2, G.pl * abre * (1 + bumbo * .06)) * zoom * (1 + (zoom - 1) * .25), m = G.vx + (G.px - G.vx) * zoom + dx, x = m - w / 2, base = yy(G.fy + G.fh * .82);
    var h = base * desce, luz = (.84 + respira * .06 + bumbo * .16) + (1 - abre) * .15, g;
    // o painel: cor chapada, mais baixa atrás do título para o branco continuar branco
    var a = Math.max(.02, Math.min(.8, yy(G.fy + G.fh * .165) / base));
    g = F.createLinearGradient(0, 0, 0, base);
    g.addColorStop(0, "rgba(" + LIMA + ",0)"); g.addColorStop(a * .45, "rgba(" + LIMA + "," + .07 * luz + ")");
    g.addColorStop(a, "rgba(" + LIMA + "," + .3 * luz + ")"); g.addColorStop(a + (1 - a) * .3, "rgba(" + LIMA + "," + .92 * luz + ")"); g.addColorStop(1, "rgba(" + LIMA + "," + luz + ")");
    F.fillStyle = g; F.fillRect(x, 0, w, h);
    // batentes: fios de luz nas duas bordas; a caixa corta em branco
    var fio = 1.5 + caixa * 4.5, cor = caixa > .02 ? "255,255,255" : "226,255,120";
    g = F.createLinearGradient(0, 0, 0, base);
    g.addColorStop(0, "rgba(" + cor + ",0)"); g.addColorStop(a * .8, "rgba(" + cor + "," + (.35 + caixa * .65) + ")"); g.addColorStop(1, "rgba(" + cor + ",1)");
    F.fillStyle = g; F.fillRect(x - fio / 2, 0, fio, h); F.fillRect(x + w - fio / 2, 0, fio, h);
    if (abre < 1) { F.fillStyle = "rgba(255,255,255," + (1 - abre) + ")"; F.fillRect(m - 1.5, 0, 3, h); if (desce < 1) F.fillRect(m - G.pl * .5, h - 1, G.pl, 2); }
    // recorta o corpo e a bateria: onde a foto se apaga embaixo, a luz não atravessa
    if (foto.complete && foto.naturalWidth) {
      F.globalCompositeOperation = "destination-out";
      F.drawImage(foto, G.vx + ax * 6 - (G.vx - G.fx) * zoom, yy(G.fy) + ay * 4, G.fw * zoom, G.fh * zoom);
      F.globalCompositeOperation = "source-over";
    }
    // luz de palco que vaza para os lados
    var vz = w * 1.1 + G.fw * .24;
    F.save(); F.translate(m, yy(G.fy + G.fh * .36) + dy); F.scale(1, 1.08);
    g = F.createRadialGradient(0, 0, w * .3, 0, 0, vz);
    g.addColorStop(0, "rgba(" + LIMA + "," + (.2 + bumbo * .1) * abre + ")"); g.addColorStop(.5, "rgba(" + LIMA + "," + (.05 + bumbo * .04) * abre + ")"); g.addColorStop(1, "rgba(" + LIMA + ",0)");
    F.fillStyle = g; F.fillRect(-vz, -vz, 2 * vz, 2 * vz); F.restore();
  }

  /* ---------- pista: a pauta deitada ---------- */
  function X(faixa, z, dx) { return G.vx + dx + faixa * G.passo / z; }
  function Y(z) { return G.vy + G.h / z; }
  // transparência conforme a altura: na camada da frente, some atrás da pauta escrita e abaixo da chegada
  function some(y, tras) {
    var corpo = vai(G.fy + G.fh * .6, G.fy + G.fh * .74, y); // só aparece abaixo dos tons, onde a foto se apaga
    if (G.larga) return corpo * (1 - vai(G.chega, G.H - 4, y));
    var fim = 1 - vai(G.chega, G.chega + 34, y);
    return tras ? corpo * (1 - vai(G.py0 - 30, G.py0 + 30, y)) : vai(G.py0 - 30, G.py0 + 30, y) * fim;
  }
  function pista(c, tras, t, forca, batida, dx) {
    var ate = calmo.matches ? 1 : sai((t - 420) / 800), i, k, z0 = LONGE, z1 = G.larga ? .72 : .86, y0 = Y(z0), yf = y0 + (Y(z1) - y0) * ate, zf = G.h / (yf - G.vy);
    var g = c.createLinearGradient(0, y0, 0, Y(z1)), n = 24, base = .2 + forca * .22;
    for (i = 0; i <= n; i++) { var y = y0 + (Y(z1) - y0) * i / n; g.addColorStop(i / n, "rgba(" + (i < 6 ? LIMA : "255,255,255") + "," + (base * some(y, tras) * (tras || y < G.py1 ? 1 : .8)).toFixed(3) + ")"); }
    c.fillStyle = g;
    for (k = -2; k <= 2; k++) { // linha com espessura em perspectiva
      var e0 = .35, e1 = (G.larga ? 1.5 : 1.1) / zf;
      c.beginPath(); c.moveTo(X(k, z0, dx) - e0, y0); c.lineTo(X(k, z0, dx) + e0, y0); c.lineTo(X(k, zf, dx) + e1, yf); c.lineTo(X(k, zf, dx) - e1, yf); c.fill();
    }
    if (forca > 0 && batida > .01) { // linha de chegada acende com a batida
      c.fillStyle = "rgba(" + LIMA + "," + batida * some(G.chega - 4, tras) * .9 + ")"; c.fillRect(X(-2, 1, dx), G.chega - 1, G.passo * 4, 2);
    }
  }
  function cabeca(c, peca, x, y, esc, z) {
    var h = esc * .5, v = h * .62 / Math.pow(z, .25);
    if (peca === "H") {
      var e = Math.max(.8, h * .17); c.lineWidth = e; c.beginPath(); c.moveTo(x - h * .8, y - v); c.lineTo(x + h * .8, y + v); c.moveTo(x + h * .8, y - v); c.lineTo(x - h * .8, y + v); c.stroke();
    } else { c.beginPath(); c.ellipse(x, y, h * 1.12, v * .92, -.32, 0, 6.2832); c.fill(); }
  }
  // pos = tempo do groove na linha de chegada; só: só notas a partir do tempo 0 (quando o som começa)
  function notas(c, tras, pos, alfa, so, dx) {
    if (alfa < .01) return;
    var frenteT = (LONGE - 1) / K, n = Math.ceil((pos + frenteT) * 2), ult = Math.ceil((pos - .4) * 2);
    for (; n >= ult; n--) { // do fundo para a frente
      if (so && n < 0) continue;
      var d = n / 2 - pos, z = d >= 0 || !so ? Math.max(.7, 1 + d * K) : 1, y = Y(z), a = alfa * vai(LONGE, LONGE * .6, z) * some(y, tras) * (d < 0 ? 1 - vai(0, so ? .3 : .38, -d) : 1);
      if (!G.larga && !tras && y < G.py1) a *= .3; // atrás da pauta escrita, quase nada
      if (a < .01) continue;
      var peso = so && d <= 0 ? 1 : 0, cor = "rgba(" + (peso ? "255,255,255" : LIMA) + "," + a.toFixed(3) + ")";
      c.fillStyle = c.strokeStyle = cor;
      GROOVE[((n % 8) + 8) % 8].forEach(function (p) { cabeca(c, p, X(FAIXA[p], z, dx), y, G.passo * .82 / z * (so && d < 0 ? 1 - d * .5 : 1), z); });
    }
  }
  // tempos desde a última batida de uma peça
  function desde(pos, peca) {
    for (var n = Math.floor(pos * 2 + 1e-6); n >= 0 && n > pos * 2 - 9; n--) if (GROOVE[n % 8].indexOf(peca) >= 0) return pos - n / 2;
    return 99;
  }
  function faiscas(c, tras, pos, forca, dx) {
    var d = desde(pos, "H"); if (d > .42) return;
    var n = Math.floor(pos * 2 + 1e-6), x = X(FAIXA.H, 1, dx), y = G.chega, a = Math.pow(1 - d / .42, 1.6) * forca * (tras && !G.larga ? 0 : 1), r = G.passo * (.5 + .42 * sai(d / .42));
    c.strokeStyle = "rgba(240,255,190," + a.toFixed(3) + ")"; c.lineWidth = G.larga ? 2 : 1.6; c.beginPath();
    for (var i = 0; i < 6; i++) { var g = -2.95 + i * .5 + (n % 2) * .2, l = G.passo * (.14 + .08 * ((i * 5 + n) % 3)) * (1 - d); c.moveTo(x + Math.cos(g) * r, y + Math.sin(g) * r * .8); c.lineTo(x + Math.cos(g) * (r + l), y + Math.sin(g) * (r + l) * .8); }
    c.stroke();
  }

  /* ---------- quadro ---------- */
  var t0 = 0, raf = 0, visto = true, ultimo = 0, parado = 0, som = 0, posSom = 0, mx = 0, my = 0, ax = 0, ay = 0, rolou = -1, lento = 0, medidos = 0, par = false, pesado = false;
  function desenha(t, dt) {
    var g = window.groove, agora = g && g.agora ? g.agora() : null, mudo = agora === null && g && g.mudo != null, pos = mudo ? g.mudo : agora, toca = pos !== null && pos !== undefined;
    if (toca) posSom = pos; else posSom += dt / 1000 * 92 / 60;
    som += ((toca ? mudo ? .55 : 1 : 0) - som) * Math.min(1, dt / (toca ? 90 : 220));
    parado += dt / 1000 * .3; // no repouso a pista anda devagar
    var vivo = toca && pos >= 0 ? (mudo ? .5 : 1) : 0;
    var bumbo = vivo ? Math.exp(-desde(pos, "b") * 4.2) * vivo : 0, dc = vivo ? desde(pos, "c") : 9, caixa = dc < .24 ? (1 - dc / .24) * vivo : 0;
    var p = calmo.matches ? 0 : Math.max(0, Math.min(1, (scrollY - G.topoDoc) / G.H)), dx = -ax * 9;
    [F, P].forEach(function (c, i) { if (i && G.larga) return; var e = +c.canvas.dataset.e; c.setTransform(e, 0, 0, e, 0, i ? -G.c0 * e : 0); c.clearRect(0, 0, G.W, G.H); });
    portal(t, bumbo, caixa, escala(p), p * G.H * .16, dx, -ay * 5);
    var entra = calmo.matches ? 1 : vai(700, 1300, t), batida = vivo ? Math.exp(-(pos * 2 % 1) * 3) * (.45 + bumbo * .55) : 0;
    [[F, true], [P, false]].forEach(function (l) {
      if (!l[1] && G.larga) return;
      pista(l[0], l[1], t, som, batida, dx * .6);
      notas(l[0], l[1], parado + 1.25, .3 * entra * (1 - som), false, dx * .6);
      notas(l[0], l[1], posSom, som * .95, true, dx * .6);
      if (vivo) faiscas(l[0], l[1], pos, vivo * .9, dx * .6);
    });
    if (p !== rolou || Math.abs(ax - mx) > .002 || Math.abs(ay - my) > .002) { rolou = p; camadas(p); }
  }
  function escala(p) { return 1 + p * .55; }
  // velocidades diferentes por camada: a foto cresce e fica, o título sobe e some primeiro
  function camadas(p) {
    var H = G.H;
    fotos.forEach(function (f) { f.style.transform = "translate3d(" + (ax * 6).toFixed(2) + "px," + (ay * 4 + p * H * .16).toFixed(2) + "px,0) scale(" + escala(p).toFixed(4) + ")"; });
    function anda(e, y, o, x) { e.style.translate = (x || 0).toFixed(2) + "px " + (y * H * p).toFixed(2) + "px"; e.style.opacity = o; }
    anda(titulo, -.2, 1 - vai(.3, .75, p), -ax * 3);
    anda(para, -.03, 1); anda(pauta, -.075, 1); anda(dica, -.075, 1); anda(bat, -.03, 1);
    topo.forEach(function (e) { anda(e, -.28, 1 - vai(.05, .3, p)); });
  }
  function anda(agora) {
    raf = 0; if (!visto || document.hidden) return;
    raf = requestAnimationFrame(anda);
    if (!t0) { t0 = ultimo = agora; }
    var dt = Math.min(60, agora - ultimo), t = agora - t0, quieto = t > 1500 && som < .02 && !(window.groove && window.groove.ativo()) && scrollY === anda.sy && Math.abs(mx - ax) < .01;
    anda.sy = scrollY; par = !par; if (quieto && (pesado || par && dt < 24)) return; // parado: metade dos quadros basta; aparelho lento, nenhum
    ultimo = agora;
    if (t > 1600 && !quieto && ++medidos <= 60) { if (dt > 24) lento++; if (medidos === 60) { if (lento > 25) { if (dpr > 1) { dpr = Math.max(1, dpr - .5); mede(); } else pesado = true; } medidos = lento = 0; } }
    ax += (mx - ax) * Math.min(1, dt / 160); ay += (my - ay) * Math.min(1, dt / 160);
    desenha(t, dt);
  }
  function acorda() { if (calmo.matches) return; if (!raf && visto && !document.hidden) { ultimo = performance.now(); raf = requestAnimationFrame(anda); } }
  function refaz() { mede(); rolou = -1; if (calmo.matches) desenha(9999, 0); }

  mede();
  if (calmo.matches) desenha(9999, 0); else raf = requestAnimationFrame(anda);
  if (window.ResizeObserver) new ResizeObserver(refaz).observe(capa); else addEventListener("resize", refaz);
  if (window.IntersectionObserver) new IntersectionObserver(function (v) { visto = v[v.length - 1].isIntersecting; if (visto) acorda(); }).observe(capa);
  document.addEventListener("visibilitychange", acorda);
  if (rato.matches && !calmo.matches) addEventListener("pointermove", function (e) { if (visto) { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
})();
