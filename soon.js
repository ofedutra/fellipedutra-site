(function () {
  var d = document, r = d.documentElement, pediu = null;
  try { pediu = localStorage.getItem("fdmov"); } catch (e) {}
  // o sistema pede menos movimento? respeita, a não ser que a pessoa ligue no botão
  var mov = pediu === "1" || (pediu !== "0" && (r.dataset.mov === "sim" || !matchMedia("(prefers-reduced-motion: reduce)").matches));
  r.classList.add("js"); r.classList.toggle("mov", mov);

  d.addEventListener("DOMContentLoaded", function () {
    var $ = function (s) { return d.querySelector(s); }, $$ = function (s) { return [].slice.call(d.querySelectorAll(s)); };
    var abre = $(".abre"), palco = $(".palco"), passe = $(".passe"), sai = $(".sai"), liga = $(".liga"), caixa = $(".foto");
    var itens = $$(".lista li"), letras = $$(".l2 i"), giga = $$(".giga i"), n = 2;
    var deitado = matchMedia("(min-aspect-ratio: 1/1)"), foto = null, ligado = false, volta = 0;
    // cada variável vai só em quem usa, para não recalcular a página toda a cada quadro
    var emX = $$("h1, .l1, .l2, .l3, .vulto"), emP = $$(".l1, .l2, .l3, .vulto, .logo, .lista, .lado nav, .desce"), emPasse = $$(".fundo, .gira, .brilho");
    var mx = 0, my = 0, ax = 0, ay = 0, p = 0, q = 0, alvoP = 0, alvoQ = 0, t0 = 0, hit = -9, tempo = -1;
    var B = .6; // 100 bpm

    function marca() { itens.forEach(function (li, i) { li.classList.toggle("on", i === n); }); }
    function poe(els, k, v) { for (var i = 0; i < els.length; i++) els[i].style.setProperty(k, v); }
    function lim(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function chegou() { passe.classList.add("viu"); }
    marca();

    function golpe(agora) {
      hit = agora;
      if (letras[0].animate) letras.forEach(function (l, i) {
        l.animate([{ transform: "none" }, { transform: "translateY(-.13em) rotate(" + (i % 2 ? 3 : -3) + "deg)", offset: .25 }, { transform: "translateY(.03em)", offset: .6 }, { transform: "none" }], { duration: 520, delay: i * 38, easing: "ease-out" });
      });
    }
    function rola() {
      if (!ligado) return;
      var h = palco.offsetHeight;
      alvoP = lim(scrollY / Math.max(1, abre.offsetHeight - h), 0, 1);
      alvoQ = lim((scrollY + h - passe.offsetTop) / h, 0, 1);
      if (alvoQ > .62) chegou();
    }
    addEventListener("scroll", rola, { passive: true }); addEventListener("resize", rola);
    addEventListener("pointermove", function (e) { var k = e.pointerType === "touch" ? .8 : 1; mx = (e.clientX / innerWidth * 2 - 1) * k; my = (e.clientY / innerHeight * 2 - 1) * k; }, { passive: true });
    ["pointerup", "pointercancel"].forEach(function (x) { addEventListener(x, function (e) { if (e.pointerType === "touch") mx = my = 0; }); });
    addEventListener("deviceorientation", function (e) {
      if (e.gamma == null) return;
      var g = e.gamma, b = e.beta - 45, a = (screen.orientation && screen.orientation.angle) || 0;
      if (a === 90) { g = e.beta; b = -e.gamma - 45; } else if (a === 270) { g = -e.beta; b = e.gamma - 45; }
      mx = lim(g / 22, -1, 1); my = lim(b / 28, -1, 1);
    });
    palco.addEventListener("click", function (e) { if (ligado && !e.target.closest("a")) golpe((performance.now() - t0) / 1000); });
    passe.addEventListener("focusin", chegou);

    function curva(x) { x = lim(x, 0, 1); return 1 - Math.pow(1 - x, 3); }
    // luz de palco acendendo: três piscadas no total (limite seguro para fotossensíveis; não acelerar nem somar outra)
    function acende(t) { if (t < .18) return 0; if (t < .3) return .75; if (t < .46) return .06; if (t < .6) return .95; if (t < .72) return .25; return 1 + .9 * Math.exp(-(t - .72) * 2.6); }

    function quadro(agora) {
      if (!ligado) return;
      volta = requestAnimationFrame(quadro);
      var t = (agora - t0) / 1000;
      // deriva própria: nunca fica parado, nem sem mouse
      var gx = lim(mx + Math.sin(t * .62) * .55, -1.1, 1.1), gy = lim(my + Math.cos(t * .47) * .45, -1.1, 1.1);
      ax += (gx - ax) * .07; ay += (gy - ay) * .07; p += (alvoP - p) * .18; q += (alvoQ - q) * .22;
      if (Math.abs(alvoP - p) < .0005) p = alvoP; if (Math.abs(alvoQ - q) < .0005) q = alvoQ;
      var verA = q < .97, verP = q > 0, X = ax.toFixed(3), Y = ay.toFixed(3);
      var b = Math.floor(t / B), f = t / B - b, pulso = Math.exp(-f * 3.2) * (b % 4 === 0 ? 1 : .55), Bt = pulso.toFixed(3);
      abre.classList.toggle("fora", !verA); passe.classList.toggle("fora", !verP); palco.classList.toggle("sumiu", p > .3);
      palco.style.opacity = lim((.97 - q) / .4, 0, 1).toFixed(3);
      if (verA) {
        poe(emX, "--x", X); poe(emX, "--y", Y); poe(emP, "--p", p.toFixed(4)); emX[4].style.setProperty("--b", Bt);
        if (foto) { foto.tela.style.setProperty("--x", X); foto.tela.style.setProperty("--y", Y); }
      }
      if (verP) { poe(emPasse, "--x", X); poe(emPasse, "--y", Y); emPasse[0].style.setProperty("--b", Bt); }
      if (b !== tempo) {
        tempo = b;
        if (verA && b > 3 && b % 2 === 0) { n = (n + 1) % itens.length; marca(); }
        if (verA && b >= 4 && b % 8 === 4 && p < .3) golpe(t);
        if (verP && giga[0].animate) giga[b % giga.length].animate([{ transform: "none" }, { transform: "translateY(-.09em) scaleY(1.06)", offset: .3 }, { transform: "none" }], { duration: 560, easing: "ease-out" });
      }
      if (foto && verA) {
        var e = curva((t - .15) / 2.4), D = deitado.matches;
        foto.desenha({ t: t, x: ax * (D ? .045 : .034), y: ay * (D ? .03 : .024), py: D ? .54 : .52, zoom: (D ? 1.1 : 1.2) + (1 - e) * .42 + Math.sin(t * .25) * .02 + p * .3 + q * .5, tensao: (1 - e) * .14 + p * .08 + q * .08, luz: acende(t), bate: pulso, h: Math.max(0, t - hit), tx: .62, ty: .2 });
      }
    }

    function inicia() {
      ligado = true; t0 = performance.now(); hit = -9; tempo = -1;
      if (!foto && window.FotoViva) foto = FotoViva(caixa, caixa.querySelector("img"));
      rola(); p = alvoP; q = alvoQ; volta = requestAnimationFrame(quadro);
    }
    function para() {
      ligado = false; cancelAnimationFrame(volta); caixa.classList.remove("viva"); chegou();
      emX.concat(emP, emPasse).forEach(function (el) { ["--x", "--y", "--p", "--b"].forEach(function (k) { el.style.removeProperty(k); }); });
      palco.style.opacity = ""; palco.classList.remove("sumiu"); abre.classList.remove("fora"); passe.classList.remove("fora");
    }
    function rotulo() { var s = mov ? "Pausar animação" : "Ligar animação"; liga.setAttribute("aria-label", s); liga.title = s; liga.querySelector("span").textContent = s; }
    liga.hidden = false; rotulo();
    liga.addEventListener("click", function () {
      var noPasse = passe.getBoundingClientRect().top < innerHeight / 2;
      mov = !mov; try { localStorage.setItem("fdmov", mov ? "1" : "0"); } catch (e) {}
      r.classList.toggle("mov", mov); rotulo();
      r.style.scrollBehavior = "auto"; scrollTo(0, noPasse ? passe.offsetTop : 0); r.style.scrollBehavior = "";
      if (mov) inicia(); else para();
    });
    if (mov) inicia(); else chegou();

    // saída: o logo vai ao lugar onde a abertura do /portifolio começa
    $$("a[data-ir]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        var alvo = sai.querySelector("img");
        if (!mov || !alvo.animate || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (sai.classList.contains("on")) return;
        var de = (a.closest(".passe") ? $(".ilogo") : $(".logo")).getBoundingClientRect(), pra = alvo.getBoundingClientRect();
        sai.classList.add("on");
        alvo.animate([
          { transformOrigin: "0 0", transform: "translate(" + (de.left - pra.left) + "px," + (de.top - pra.top) + "px) scale(" + de.width / pra.width + ")" },
          { transformOrigin: "0 0", transform: "none" }
        ], { duration: 620, easing: "cubic-bezier(.65,0,.25,1)" });
        setTimeout(function () { location.href = a.href; }, 640);
      });
    });
    addEventListener("pageshow", function (e) { if (e.persisted) sai.classList.remove("on"); });
  });
})();
