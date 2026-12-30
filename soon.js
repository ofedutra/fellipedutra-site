(function () {
  var d = document, r = d.documentElement;
  // o sistema pede menos movimento? respeita , a não ser com data-mov="sim" no <html> (pedido do Fellipe)
  var mov = r.dataset.mov === "sim" || !matchMedia("(prefers-reduced-motion: reduce)").matches;
  r.classList.add("js"); r.classList.toggle("mov", mov);

  d.addEventListener("DOMContentLoaded", function () {
    var $ = function (s) { return d.querySelector(s); }, $$ = function (s) { return [].slice.call(d.querySelectorAll(s)); };
    var abre = $(".abre"), palco = $(".palco"), passe = $(".passe"), sai = $(".sai"), caixa = $(".foto");
    var giga = $$(".giga i");
    var deitado = matchMedia("(min-aspect-ratio: 1/1)"), foto = null, ligado = false;
    // cada variável vai só em quem usa, para não recalcular a página toda a cada quadro
    var emP = $$(".desce"), emPasse = $$(".fundo, .gira, .brilho");
    var mx = 0, my = 0, ax = 0, ay = 0, p = 0, q = 0, alvoP = 0, alvoQ = 0, t0 = 0, hit = -9, tempo = -1;
    var B = .6; // 100 bpm

    function poe(els, k, v) { for (var i = 0; i < els.length; i++) els[i].style.setProperty(k, v); }
    function lim(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function chegou() { passe.classList.add("viu"); }

    function golpe(agora) {
      hit = agora;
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
      requestAnimationFrame(quadro);
      if (foto && foto.caiu) foto = planos();
      // a entrada só começa quando a cena está pronta (ou depois de 2,5 s, com a foto simples)
      var espera = foto && !foto.pronta && agora - chamou < 2500 && !comecou;
      caixa.classList.toggle("espera", !!espera); if (espera) t0 = agora; else comecou = true;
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
        poe(emP, "--p", p.toFixed(4));
      }
      if (verP) { poe(emPasse, "--x", X); poe(emPasse, "--y", Y); emPasse[0].style.setProperty("--b", Bt); }
      if (b !== tempo) {
        tempo = b;
        if (verA && b >= 4 && b % 8 === 4 && p < .3) golpe(t);
        if (verP && giga[0].animate) giga[b % giga.length].animate([{ transform: "none" }, { transform: "translateY(-.09em) scaleY(1.06)", offset: .3 }, { transform: "none" }], { duration: 560, easing: "ease-out" });
      }
      if (foto && verA) {
        var e = curva((t - .15) / 2.4), D = deitado.matches;
        foto.desenha({ t: t, x: ax * (D ? .05 : .04), y: ay * (D ? .034 : .028), D: D, p: p, enche: curva((t - .62) / 1.1), zoom: 1.03 + (1 - e) * .3 + Math.sin(t * .25) * .02 + p * .3 + q * .5, tensao: (1 - e) * .14 + p * .08 + q * .08, luz: acende(t), bate: pulso, h: Math.max(0, t - hit), tx: .62, ty: .2 });
      }
    }

    var chamou = 0, comecou = false;
    function planos() { return window.FotoPlanos ? FotoPlanos(caixa, caixa.querySelector("img"), $(".logo")) : null; }
    function inicia() {
      ligado = true; t0 = chamou = performance.now(); hit = -9; tempo = -1;
      if (!foto && window.FotoViva) foto = FotoViva(caixa, caixa.querySelector("img"), $(".simbolo"), $(".nome")) || planos();
      rola(); p = alvoP; q = alvoQ; requestAnimationFrame(quadro);
    }
    if (mov) inicia(); else chegou();

    // o canhoto do ingresso solta do picote e cai por cima da passagem, sem atrasar o toque
    var ing = $(".ing"), canh = $(".canh"), solto = [];
    function mede() { ing.style.setProperty("--ch", canh.offsetHeight + "px"); }
    mede(); addEventListener("resize", mede); if (d.fonts && d.fonts.ready) d.fonts.ready.then(mede);
    function rasga(T) {
      var r = canh.getBoundingClientRect(), w = canh.offsetWidth, h = canh.offsetHeight, t = d.createElement("div"), c = d.createElement("div"), i, f, x;
      t.className = "toco"; t.setAttribute("aria-hidden", "true"); t.inert = true; t.appendChild(canh.cloneNode(true));
      t.style.cssText = "left:" + (r.left + (r.width - w) / 2) + "px;top:" + (r.top + (r.height - h) / 2) + "px;width:" + w + "px;--m:12px;--base:#6a4aa8";
      d.body.appendChild(t); ing.classList.add("foi"); solto = [t, c];
      t.animate([
        { transform: "perspective(800px) rotate(-1deg)", easing: "cubic-bezier(.2,.7,.4,1)" },
        { transform: "perspective(800px) translate(6px,-16px) rotate(7deg) rotateX(-22deg)", offset: .24, easing: "cubic-bezier(.5,0,.85,.7)" },
        { transform: "perspective(800px) translate(-22px," + (innerHeight - r.top + 260) + "px) rotate(-16deg) rotateX(48deg) rotateY(-18deg)" }
      ], { duration: T, fill: "forwards" }).onfinish = function () { t.remove(); };
      c.className = "picos"; c.setAttribute("aria-hidden", "true"); d.body.appendChild(c);
      for (i = 0; i < 11; i++) {
        f = d.createElement("i"); x = r.left + r.width * (i + .6) / 11; f.style.left = x + "px"; f.style.top = r.top + "px"; c.appendChild(f);
        f.animate([{ opacity: 1, transform: "none" }, { opacity: 1, offset: .7 }, { opacity: 0, transform: "translate(" + ((i * 37 % 11) * 9 - 45) + "px," + (70 + i * 53 % 110) + "px) rotate(" + (i % 2 ? 1 : -1) * (160 + i * 41 % 200) + "deg)" }], { duration: T * .92, delay: i * 8, fill: "both", easing: "cubic-bezier(.2,.4,.7,1)" });
      }
    }

    // saída: o logo voa para o lugar que ocupa no topo do /portifolio
    $$("a[data-ir]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        var alvo = sai.querySelector(".sl");
        if (!mov || !alvo.animate || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (sai.classList.contains("on")) return;
        var pra = alvo.getBoundingClientRect(), emPe = matchMedia("(max-aspect-ratio: 1/1)").matches, de;
        if (emPe) { // celular: volta para a foto com o logo embaixo, como na abertura, e ele sobe até o topo do portfólio
          var s = $(".simbolo").getBoundingClientRect(), o = palco.getBoundingClientRect();
          de = { left: s.left - o.left, top: s.top - o.top, width: s.width / .43 };
        } else de = $(".ilogo").getBoundingClientRect();
        rasga(emPe ? 760 : 600);
        sai.classList.add("on");
        var k = de.width / (pra.width / 1.3), m = pra.width * 150 / 1300; // a imagem acesa tem 150 px de brilho em volta
        var ini = "translate(" + (de.left - m * k - pra.left) + "px," + (de.top - m * k - pra.top) + "px) scale(" + k + ")", T = emPe ? 1250 : 620;
        alvo.animate([
          { transformOrigin: "0 0", transform: ini, offset: 0 },
          { transformOrigin: "0 0", transform: ini, offset: emPe ? .3 : 0, easing: "cubic-bezier(.65,0,.25,1)" },
          { transformOrigin: "0 0", transform: "none", offset: 1 }
        ], { duration: T });
        setTimeout(function () { location.href = a.href; }, T + 20);
      });
    });
    addEventListener("pageshow", function (e) { if (!e.persisted) return; sai.classList.remove("on"); ing.classList.remove("foi"); solto.forEach(function (x) { x.remove(); }); solto = []; });
  });
})();
