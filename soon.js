(function () {
  var d = document, r = d.documentElement, calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var abre = d.querySelector(".abre"), passe = d.querySelector(".passe"), sai = d.querySelector(".sai");
  r.classList.add("js");

  // lista: um item por tempo do compasso
  var itens = [].slice.call(d.querySelectorAll(".lista li")), n = 2;
  function marca() { itens.forEach(function (li, i) { li.classList.toggle("on", i === n); }); }
  setTimeout(marca, calmo ? 0 : 2500);
  if (!calmo) setTimeout(function () { setInterval(function () { if (!abre.classList.contains("fora")) { n = (n + 1) % itens.length; marca(); } }, 1200); }, 2500);

  // anima só o que está na tela
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { passe.classList.toggle("fora", !e.isIntersecting); });
    }).observe(passe);
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) passe.classList.add("viu"); });
    }, { threshold: .3 }).observe(passe);
  } else passe.classList.add("viu");

  if (!calmo) {
    // rolagem: a abertura recua enquanto o ingresso chega
    var pede = false;
    addEventListener("scroll", function () {
      if (pede) return; pede = true;
      requestAnimationFrame(function () {
        pede = false; var p = Math.max(0, Math.min(1, scrollY / innerHeight));
        abre.style.setProperty("--p", p.toFixed(3)); abre.classList.toggle("fora", p >= 1);
      });
    }, { passive: true });

    // mouse: profundidade entre foto, texto e ingresso
    if (matchMedia("(hover: hover)").matches) {
      var x = 0, y = 0, ax = 0, ay = 0, roda = false;
      function passo() {
        ax += (x - ax) * .08; ay += (y - ay) * .08;
        r.style.setProperty("--x", ax.toFixed(3)); r.style.setProperty("--y", ay.toFixed(3));
        if (Math.abs(x - ax) + Math.abs(y - ay) > .004) requestAnimationFrame(passo); else roda = false;
      }
      addEventListener("pointermove", function (e) {
        x = e.clientX / innerWidth * 2 - 1; y = e.clientY / innerHeight * 2 - 1;
        if (!roda) { roda = true; requestAnimationFrame(passo); }
      });
    }
  }

  // saída: o logo vai ao lugar onde a abertura do /portifolio começa
  [].forEach.call(d.querySelectorAll("a[data-ir]"), function (a) {
    a.addEventListener("click", function (e) {
      var alvo = sai.querySelector("img");
      if (calmo || !alvo.animate || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (sai.classList.contains("on")) return;
      var de = (a.closest(".passe") ? d.querySelector(".ilogo") : d.querySelector(".logo")).getBoundingClientRect(), pra = alvo.getBoundingClientRect();
      sai.classList.add("on");
      alvo.animate([
        { transformOrigin: "0 0", transform: "translate(" + (de.left - pra.left) + "px," + (de.top - pra.top) + "px) scale(" + de.width / pra.width + ")" },
        { transformOrigin: "0 0", transform: "none" }
      ], { duration: 620, easing: "cubic-bezier(.65,0,.25,1)" });
      setTimeout(function () { location.href = a.href; }, 640);
    });
  });
  addEventListener("pageshow", function (e) { if (e.persisted) sai.classList.remove("on"); });
})();
