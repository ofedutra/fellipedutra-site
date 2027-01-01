/* Toca a notação que já está desenhada no HTML: bateria acústica gravada (partitura-bateria.js) em WebAudio e luz nas notas, no mesmo relógio (AudioContext).
   Cada <svg data-c> traz os compassos (x do tempo 1, largura de um tempo, y do sistema e, se preciso, pares tempo,x); cada .nt traz compasso, tempo e peças. */
(function () {
  "use strict";
  /* ---------- som de reserva: se as gravações não chegarem, cada peça é sintetizada em memória ---------- */
  var ctx = null, saida, kit = {}, mesa = {};
  function sintetiza() {
    var R = ctx.sampleRate, PI2 = Math.PI * 2;
    function faz(seg, fn) {
      var b = ctx.createBuffer(1, Math.ceil(seg * R), R), d = b.getChannelData(0), pico = 0, i;
      var st = {};
      for (i = 0; i < d.length; i++) { d[i] = fn(i / R, st); pico = Math.max(pico, Math.abs(d[i])); }
      for (i = 0; i < d.length; i++) d[i] *= Math.min(1, (d.length - i) / (R * .01)) / pico;
      return b;
    }
    function rui() { return Math.random() * 2 - 1; }
    // passa-altas e passa-baixas de um polo, por nota
    function pa(st, k, v, f) { var a = 1 / (1 + PI2 * f / R), o = a * ((st[k] || 0) + v - (st[k + "i"] || 0)); st[k + "i"] = v; return st[k] = o; }
    function pb(st, k, v, f) { var a = 1 - Math.exp(-PI2 * f / R); return st[k] = (st[k] || 0) + a * (v - (st[k] || 0)); }
    function metal(t, fs) { var o = 0; for (var i = 0; i < fs.length; i++) o += (t * fs[i]) % 1 < .5 ? 1 : -1; return o / fs.length; }
    var M = [2437, 3271, 4119, 5333, 6089, 7411];
    kit.b = faz(.42, function (t, s) {
      var f = 56 * t + 7.5 * (1 - Math.exp(-t * 26)) / 1.15; // queda rápida de afinação
      var c = Math.sin(PI2 * f) * Math.exp(-t * 12) + pb(s, "a", rui(), 3800) * 1.1 * Math.exp(-t * 210) + Math.sin(PI2 * 2100 * t) * .3 * Math.exp(-t * 190);
      return Math.tanh(c * 1.9);
    });
    kit.c = faz(.34, function (t, s) {
      var n = rui(), corpo = Math.sin(PI2 * (196 * t + .7 * (1 - Math.exp(-t * 60)))) * Math.exp(-t * 24) + .5 * Math.sin(PI2 * 331 * t) * Math.exp(-t * 34);
      var est = pb(s, "b", pa(s, "a", n, 1500), 8200) * (.95 * Math.exp(-t * 17) + .7 * Math.exp(-t * 120));
      return Math.tanh((corpo * .75 + est * 1.25) * 1.5);
    });
    function chim(q, seg) { return faz(seg, function (t, s) { return pa(s, "b", pa(s, "a", metal(t, M) * .8 + rui() * .55, 7200), 7200) * (Math.exp(-t * q) + .5 * Math.exp(-t * 260)); }); }
    kit.h = chim(58, .11); kit.H = chim(36, .16);
    kit.p = faz(1.7, function (t, s) { return pa(s, "b", pa(s, "a", metal(t, M) * .45 + rui(), 2600), 3400) * (Math.exp(-t * 2.7) + .8 * Math.exp(-t * 32)); });
    function tom(f, q) { return faz(.5, function (t, s) { return Math.tanh(1.5 * (Math.sin(PI2 * (f * t + 1.5 * (1 - Math.exp(-t * 24)) * f / 150)) * Math.exp(-t * q) + .22 * Math.sin(PI2 * f * 1.59 * t) * Math.exp(-t * q * 2) + .45 * Math.sin(PI2 * Math.max(3 * f, 330) * t) * Math.exp(-t * q * 1.6) + pb(s, "a", rui(), 4200) * .6 * Math.exp(-t * 170))); }); }
    kit.t = tom(168, 9); kit.m = tom(126, 8); kit.s = tom(84, 6.5);
    var sala = ctx.createConvolver(), ir = ctx.createBuffer(2, Math.ceil(R * .38), R);
    for (var c = 0; c < 2; c++) for (var d = ir.getChannelData(c), i = 0, lp = 0; i < d.length; i++) { lp += .38 * (rui() - lp); d[i] = lp * Math.exp(-i / R * 15); }
    sala.buffer = ir;
    var molhado = ctx.createGain(); molhado.gain.value = .3; sala.connect(molhado); molhado.connect(mesa.seco);
    mesa.sala = sala;
  }
  function montaMesa() {
    var comp = ctx.createDynamicsCompressor(), geral = ctx.createGain();
    comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = .012; comp.release.value = .16;
    geral.gain.value = .8; comp.connect(geral);
    var teto = ctx.createDynamicsCompressor(); // segura só os picos
    teto.threshold.value = -4; teto.knee.value = 3; teto.ratio.value = 20; teto.attack.value = .001; teto.release.value = .08;
    var fim = ctx.createGain(); fim.gain.value = .86; geral.connect(teto); teto.connect(fim); fim.connect(ctx.destination); mesa.seco = comp;
  }

  /* ---------- som: batidas gravadas, com mais de uma versão por peça para não soar repetido ---------- */
  var baixa = {}, grava = {}, kits = {}; // por timbre: worship, pop e rock
  function busca(qual) { // baixa o arquivo das gravações uma vez; se falhar, a próxima tentativa recomeça
    return baixa[qual] = baixa[qual] || new Promise(function (ok, ruim) {
      function tem() { return window.BATERIAS && window.BATERIAS[qual]; }
      if (tem()) return ok(tem());
      var s = document.createElement("script"); s.src = "partitura-bateria" + (qual === "worship" ? "" : "-" + qual) + ".js"; s.async = true;
      s.onload = function () { if (tem()) ok(tem()); else ruim(); };
      s.onerror = function () { baixa[qual] = null; s.remove(); ruim(); };
      document.head.appendChild(s);
    });
  }
  function abre(b64) {
    for (var t = atob(b64), u = new Uint8Array(t.length), i = 0; i < u.length; i++) u[i] = t.charCodeAt(i);
    return new Promise(function (ok, ruim) { ctx.decodeAudioData(u.buffer, ok, ruim); }).then(function (b) {
      // o mp3 traz um silêncio no começo que varia por navegador: a batida parte do ataque
      for (var d = b.getChannelData(0), e = b.getChannelData(b.numberOfChannels - 1), i = 0; i < d.length && Math.abs(d[i]) < .05 && Math.abs(e[i]) < .05; i++);
      return { b: b, de: Math.max(0, i / b.sampleRate - .0015) };
    });
  }
  // sala: eco curto de ambiente, igual para todas as peças, para soarem no mesmo lugar
  function ambiente(seg) {
    var R = ctx.sampleRate, ir = ctx.createBuffer(2, Math.ceil(seg * R), R), pre = Math.round(.018 * R);
    for (var c = 0; c < 2; c++) for (var d = ir.getChannelData(c), i = pre, lp = 0, hp = 0; i < d.length; i++) {
      var x = i / R, a = .62 - .4 * Math.min(1, x / seg); // o agudo morre antes do grave
      lp += a * (Math.random() * 2 - 1 - lp); hp += .035 * (lp - hp); d[i] = (lp - hp) * Math.exp(-6.2 * x / seg);
    }
    return ir;
  }
  function prepara(qual) { // nomes das gravações: peça, camada de força (0 = mais leve) e versão
    return grava[qual] = grava[qual] || busca(qual).then(function (js) {
      var nomes = Object.keys(js.som);
      return Promise.all(nomes.map(function (n) { return abre(js.som[n]); })).then(function (v) {
        var k = {}; v.forEach(function (x, i) { var p = nomes[i][0], c = +nomes[i][1]; k[p] = k[p] || []; (k[p][c] = k[p][c] || []).push(x); });
        var eco = ctx.createConvolver(), nivel = ctx.createGain();
        eco.buffer = ambiente(js.sala[0]); nivel.gain.value = js.sala[1]; eco.connect(nivel); nivel.connect(mesa.seco);
        kits[qual] = { som: k, vol: js.vol, envio: js.sala[2], eco: eco };
      });
    }).catch(function () { grava[qual] = null; });
  }
  var giro = {};
  var VOL = { b: .8, c: .8, h: .5, H: .72, p: .55, t: .62, m: .64, s: .7 }, PAN = { h: -.22, H: -.22, p: .25, t: -.15, m: .1, s: .28 };
  // contagem nos compassos de pausa: um toque curto e baixo, como de baqueta
  function clique(quando) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle"; o.frequency.value = 1900; g.gain.setValueAtTime(0, quando); g.gain.linearRampToValueAtTime(.16, quando + .001); g.gain.exponentialRampToValueAtTime(.0005, quando + .045);
    o.connect(g); g.connect(saida); o.start(quando); o.stop(quando + .06);
  }
  // v = força escrita na partitura (0 a 1, padrão 1): abaixo de .62 entra a gravação da peça tocada de leve
  function bate(p, quando, v) {
    if (p === "x") return clique(quando);
    var forca = Math.pow(10, ((v || 1) - 1) * .85);
    if (saida.kit) {
      if (p === "h") { p = "H"; v = (v || 1) * .72; forca = Math.pow(10, (v - 1) * .85); }
      var K = saida.kit, cam = K.som[p], c = v && v < .74 ? 0 : cam.length - 1, o = cam[c], id = p + c, x = o[(giro[id] = (giro[id] || 0) + 1) % o.length];
      var n = ctx.createBufferSource(), vol = ctx.createGain(), eco = ctx.createGain();
      // mão de gente: força e tempo variam um pouco, mais nos pratos do que no bumbo
      var solto = "Hor".indexOf(p) >= 0 ? 1 : .4; quando += (p === "c" ? .003 : 0) + Math.random() * .006 * solto;
      n.buffer = x.b; vol.gain.value = K.vol[p] * forca * (1 + (Math.random() - .5) * .2 * solto); eco.gain.value = K.envio[p];
      if (p === "H" && saida.aberto) saida.aberto.gain.setTargetAtTime(0, quando, .015); // o chimbal fecha e corta o aberto
      if (p === "o") { saida.aberto = vol; }
      n.connect(vol); vol.connect(saida); vol.connect(eco); eco.connect(saida.eco); n.start(quando, x.de); return;
    }
    var f = ctx.createBufferSource(), g = ctx.createGain(), fim = g;
    f.buffer = kit[p]; g.gain.value = VOL[p] * forca; f.connect(g);
    if (PAN[p] && ctx.createStereoPanner) { fim = ctx.createStereoPanner(); fim.pan.value = PAN[p]; g.connect(fim); }
    fim.connect(saida); f.start(quando);
  }

  /* ---------- transporte: um só som por vez ---------- */
  var tocando = null, calmo = window.calmo || matchMedia("(prefers-reduced-motion: reduce)");
  function Peca(op) { this.kit = "worship"; for (var k in op) this[k] = op[k]; this.nome = op.botao.getAttribute("aria-label"); this.texto = op.botao.textContent; }
  // Lê os compassos de um svg na ordem em que soam. Compasso de repetição (sem peças) toca o anterior.
  function leSvg(svg) {
    var comp = svg.dataset.c.split(";").map(function (c) { return c.split(",").map(Number); }), ev = [], trechos = [], notas = {};
    svg.querySelectorAll(".nt,.tv").forEach(function (e) { (notas[e.dataset.b] = notas[e.dataset.b] || []).push(e); });
    var antes = null, forca = svg.dataset.forca && svg.dataset.forca.split(",").map(function (f) { return f.split("-").map(Number); });
    (svg.dataset.ordem || comp.map(function (_, i) { return i; }).join()).split(",").forEach(function (b, k) {
      var toca = notas[b].filter(function (e) { return "s" in e.dataset; });
      if (toca.length) antes = toca;
      antes.forEach(function (e) {
        var t = e.dataset.t;
        ev.push({ t: k * 4 + +t, f: forca && forca[k][0] + (forca[k][1] - forca[k][0]) * t / 4, som: e.dataset.s, v: e.dataset.v && e.dataset.v.split(","), els: toca.length ? notas[b].filter(function (o) { return o.dataset.t === t; }) : [] });
      });
      trechos.push({ c: comp[b], el: toca.length ? null : notas[b][0] });
    });
    ev.sort(function (a, b) { return a.t - b.t; });
    return { ev: ev, trechos: trechos, total: trechos.length * 4, bpm: +svg.dataset.bpm, repete: "repete" in svg.dataset, pagina: "pagina" in svg.dataset, kit: svg.dataset.kit || "worship", ordem: (svg.dataset.ordem || "").split(","), ensaio: svg.dataset.ensaio && svg.dataset.ensaio.split(";").map(function (e) { e = e.split(":"); return { t: +e[0], nome: e[1] }; }), cur: svg.querySelector(".cur") };
  }
  // x do tempo t. Compasso apertado traz depois do y pares tempo,x das notas que saem do espaçamento regular.
  function lugar(c, t) {
    var t0 = 0, x0 = c[0], i = 3;
    for (; i < c.length; i += 2) {
      if (t < c[i]) return x0 + (t - t0) * (c[i + 1] - x0) / (c[i] - t0);
      t0 = c[i]; x0 = c[i + 1];
    }
    return x0 + (t - t0) * c[1];
  }
  Peca.prototype.limpa = function () {
    this.ev.forEach(function (e) { e.els.forEach(function (n) { n.classList.remove("on"); }); });
    (this.trechos || []).forEach(function (k) { if (k.el) k.el.classList.remove("on"); });
    this.host.classList.remove("tocando");
    if (this.pag != null) this.folha(null);
  };
  // Um quadro: pos = tempos desde o início, já no relógio do som.
  Peca.prototype.quadro = function (pos) {
    if (pos < 0) return;
    var volta = this.repete ? pos % this.total : pos, ult = 0;
    this.host.classList.add("tocando");
    if (this.pagina && document.documentElement.classList.contains("motion")) return; // a faixa de capa.js desenha no lugar do svg
    // desliga antes de ligar: no ritornelo o mesmo desenho aparece em dois momentos
    this.ev.forEach(function (e) { var i = volta - e.t; if (i >= 0) ult = e.t; if (i < 0 || i >= .3) e.els.forEach(function (n) { n.classList.remove("on"); }); });
    this.ev.forEach(function (e) {
      var i = volta - e.t;
      e.els.forEach(function (n) { if (i >= 0 && i < .3) n.classList.add("on"); });
    });
    if (!this.trechos) return;
    var k = Math.min(this.trechos.length - 1, Math.floor(volta / 4)), c = this.trechos[k].c, t = (calmo.matches ? ult : volta) - k * 4;
    this.trechos.forEach(function (x, j) { if (x.el && j !== k) x.el.classList.remove("on"); });
    if (this.trechos[k].el) this.trechos[k].el.classList.add("on");
    if (this.pagina && this.pag !== k) this.folha(k); // capa parada: um compasso por vez
    if (this.cur) this.cur.setAttribute("transform", "translate(" + lugar(c, Math.max(0, t)).toFixed(2) + " " + c[2] + ")");
  };
  // Mostra só o compasso k da partitura, com a marca de ensaio em cima; null = como a página abriu.
  Peca.prototype.folha = function (k) {
    var vb = this.host.viewBox.baseVal, x = k == null ? 0 : this.trechos[k].c[0], t = this.host.querySelector(".ens"), nome;
    this.marca = this.marca || t.textContent; nome = k == null ? this.marca : ""; // antes da primeira marca, nada escrito
    this.pag = k; vb.x = x > 60 ? x - 13 : 0; vb.width = x > 60 ? 342 : 381;
    this.ensaio.forEach(function (e) { if (k != null && e.t <= k * 4) nome = e.nome; });
    var b = k == null ? "0" : this.ordem[k]; // o svg é mais largo que o compasso: esconde os vizinhos
    this.host.querySelectorAll(".fx").forEach(function (g) { g.style.display = g.dataset.b === b ? "" : "none"; });
    t.textContent = nome; t.setAttribute("x", vb.x + (vb.x ? 7 : 49));
  };
  Peca.prototype.rotulo = function (sim) {
    var b = this.botao;
    b.classList.toggle("on", sim);
    if (this.nome) b.setAttribute("aria-label", sim ? "Parar" : this.nome); else b.textContent = sim ? "Parar" : this.texto;
  };
  Peca.prototype.alterna = function () { if (tocando === this) this.para(); else this.toca(); };
  // iPhone no silencioso corta o som de páginas. Quem tocou no play quer ouvir: pede ao aparelho para tratar como música.
  // iOS 16.4+ tem audioSession; antes disso (ou dentro de outra página, como na prévia) um áudio mudo em repetição faz o mesmo papel.
  var apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1), mudo;
  function abreSom() {
    var a = navigator.audioSession, ok = false;
    try { if (a) { a.type = "playback"; ok = a.type === "playback"; } } catch (e) {}
    if (!apple || (ok && window.top === window)) return;
    if (!mudo) { mudo = new Audio("silencio.wav"); mudo.loop = true; mudo.setAttribute("playsinline", ""); }
    var p = mudo.play(); if (p) p.catch(function () {});
  }
  function contexto() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" }); montaMesa();
    ctx.onstatechange = function () { if (ctx.state !== "running" && tocando && tocando.saida) tocando.para(); };
  }
  Peca.prototype.toca = function () {
    if (tocando) tocando.para();
    if (!this.discreto) abreSom(); // discreto: som que a pessoa não pediu respeita o celular no silencioso
    var eu = this;
    contexto();
    tocando = this; this.rotulo(true);
    var vez = eu.vez = {}, pedido = performance.now();
    function falhou() { if (tocando === eu && eu.vez === vez && !eu.saida) eu.para(); } // o navegador não liberou o som: o botão volta ao normal
    var solto = ctx.resume(), som = kits[this.kit] ? null : Promise.race([prepara(this.kit), new Promise(function (ok) { setTimeout(ok, 8000); })]);
    solto.then(function () { return som; }).then(function () {
      if (tocando !== eu || eu.vez !== vez) return;
      if (ctx.state !== "running") return falhou();
      if (eu.discreto && performance.now() - pedido > 700) return eu.para(); // as gravações demoraram: a batida atrasada só confunde
      if (!kits[eu.kit] && !kit.b) sintetiza();
      eu.comeca();
    }).catch(falhou);
    setTimeout(function () { if (ctx.state !== "running") falhou(); }, 1500);
  };
  Peca.prototype.comeca = function () {
    var eu = this, beat = 60 / this.bpm, inicio = this.inicio = ctx.currentTime + (this.pagina ? .6 : this.repete ? .3 : .09), n = 0, tot = this.total;
    saida = this.saida = ctx.createGain(); saida.connect(mesa.seco); saida.eco = ctx.createGain(); saida.kit = kits[this.kit]; if (saida.kit) saida.eco.connect(saida.kit.eco); else saida.connect(mesa.sala);
    function agenda() { // só enfileira; a hora exata de cada batida é a do AudioContext
      for (;;) {
        var volta = Math.floor(n / eu.ev.length), e = eu.ev[n % eu.ev.length], q = inicio + (volta * tot + e.t) * beat;
        if ((volta && !eu.repete) || q > ctx.currentTime + .25) return;
        if (q >= ctx.currentTime - .02) e.som.split("").forEach(function (p, i) { bate(p, Math.max(q, ctx.currentTime), (e.v ? +e.v[i] : 1) * (e.f || 1)); });
        n++;
      }
    }
    clearInterval(this.fila); agenda(); this.fila = setInterval(agenda, 40);
    (function anda() {
      if (tocando !== eu) return;
      var atraso = ctx.outputLatency || ctx.baseLatency || 0, pos = (ctx.currentTime - atraso - inicio) / beat;
      if (!eu.repete && pos >= tot) return eu.para(true);
      eu.quadro(pos);
      eu.raf = requestAnimationFrame(anda);
    })();
  };
  Peca.prototype.para = function (fim) {
    if (tocando !== this) return;
    tocando = null; clearInterval(this.fila); cancelAnimationFrame(this.raf);
    var s = this.saida; this.saida = null;
    if (s) { if (!fim) { s.gain.setTargetAtTime(0, ctx.currentTime, .015); s.eco.gain.setTargetAtTime(0, ctx.currentTime, .015); } setTimeout(function () { s.disconnect(); s.eco.disconnect(); }, fim ? 3400 : 150); }
    this.limpa(); this.rotulo(false);
    if (mudo) setTimeout(function () { if (!tocando) mudo.pause(); }, fim ? 3400 : 150);
  };
  // Gancho para a capa (capa.js): tempo do groove agora, no relógio do som; null quando não está soando.
  Peca.prototype.agora = function () { return tocando === this && this.saida ? (ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) - this.inicio) * this.bpm / 60 : null; };
  Peca.prototype.ativo = function () { return tocando === this || this.mudo != null; };
  // Uma passada em silêncio ao abrir a página, para mostrar que a pauta toca.
  Peca.prototype.mostra = function () {
    if (calmo.matches) return;
    var eu = this, t0 = performance.now() + 1500, beat = 60000 / this.bpm;
    (function anda(agora) {
      if (tocando) { eu.mudo = null; if (tocando !== eu) eu.limpa(); return; }
      var pos = (agora - t0) / beat;
      eu.mudo = pos >= 4 || pos < 0 ? null : pos;
      if (pos >= 4) return eu.limpa();
      eu.quadro(pos); requestAnimationFrame(anda);
    })(performance.now());
  };

  if (!window.AudioContext && !window.webkitAudioContext) return;
  document.documentElement.classList.add("audio");
  var pecas = [];
  function liga(op) { var p = new Peca(op); pecas.push(p); op.botao.addEventListener("click", function () { p.alterna(); }); return p; }
  // Estilos da capa: cada um tem a sua partitura e o seu timbre. Tocar no estilo já põe para soar.
  var folhas = [];
  function estilos(p) {
    var bs = [].slice.call(document.querySelectorAll("[data-estilo]"));
    function adianta() { bs.reduce(function (f, b) { return f.then(function () { return busca(document.getElementById(b.dataset.estilo).dataset.kit); }); }, Promise.resolve()).catch(function () {}); }
    bs.forEach(function (b) {
      var svg = document.getElementById(b.dataset.estilo); folhas.push(svg);
      if (svg !== p.host) svg.addEventListener("click", function () { p.alterna(); });
      b.addEventListener("click", function () {
        if (p.host !== svg) {
          if (tocando) tocando.para();
          p.limpa(); p.host.setAttribute("hidden", ""); svg.removeAttribute("hidden");
          var op = leSvg(svg); for (var k in op) p[k] = op[k];
          p.host = svg; p.marca = null; p.mudo = null;
          bs.forEach(function (o) { o.setAttribute("aria-pressed", o === b); });
          if (window.capaLe) window.capaLe(svg);
        } else if (tocando === p) return p.para();
        p.toca();
      });
    });
    // os outros timbres só descem quando a pessoa mostra interesse pelo som
    p.botao.addEventListener("click", adianta, { once: true }); bs[0].parentNode.addEventListener("pointerenter", adianta, { once: true });
  }
  document.querySelectorAll("[data-toca]").forEach(function (b) {
    var svg = document.getElementById(b.dataset.toca), op = leSvg(svg);
    op.botao = b; op.host = svg;
    var p = liga(op);
    svg.addEventListener("click", function () { p.alterna(); });
    if (op.pagina) { window.groove = p; estilos(p); if (!document.documentElement.classList.contains("motion")) p.mostra(); }
  });
  // O groove que as respostas escrevem: cada tempo do compasso é a figura da opção escolhida.
  var comp = document.getElementById("compasso"), meu = new Peca({ botao: document.getElementById("ouvir"), host: comp, vigia: document.getElementById("lista"), bpm: 92, repete: false, total: 0, ev: [] });
  pecas.push(meu);
  function le(so) { // so = um tempo só (0 a 3); sem ele, o compasso inteiro
    var ev = [];
    comp.querySelectorAll(".tempo").forEach(function (q, i) {
      if (so != null) { if (i !== so) return; i = 0; }
      q.querySelectorAll(".g .nt").forEach(function (e) {
        var t = e.dataset.t;
        ev.push({ t: i + +t, som: e.dataset.s, v: e.dataset.v.split(","), els: [].filter.call(q.querySelectorAll(".g .nt,.g .tv"), function (o) { return o.dataset.t === t; }) });
      });
    });
    ev.sort(function (a, b) { return a.t - b.t; });
    if (so == null) { // o groove inteiro: duas voltas e a batida que fecha no prato
      ev = ev.concat(ev.map(function (e) { return { t: e.t + 4, som: e.som, v: e.v, els: e.els }; }));
      if (ev.length) ev.push({ t: 8, som: "pb", v: [1, 1], els: [] });
    }
    meu.ev = ev; meu.total = so == null ? 9 : 1;
  }
  window.meuGroove = {
    prepara: function () { contexto(); prepara("worship"); },
    toca: function (so) { meu.para(); le(so); meu.discreto = true; if (meu.ev.length) meu.toca(); },
    para: function () { meu.para(); }
  };
  meu.botao.addEventListener("click", function () { if (tocando === meu) return meu.para(); le(); meu.discreto = false; meu.toca(); });
  // as gravações descem depois que a página abriu, para o primeiro play sair na hora sem pesar no carregamento
  function adianta() { if (!(navigator.connection && navigator.connection.saveData)) setTimeout(function () { busca("worship").catch(function () {}); }, 1200); }
  if (document.readyState === "complete") adianta(); else addEventListener("load", adianta);
  function cala() { if (tocando) tocando.para(); }
  document.addEventListener("visibilitychange", function () { if (document.hidden) cala(); });
  addEventListener("pagehide", cala);
  if (window.IntersectionObserver) {
    var olho = new IntersectionObserver(function (v) { v.forEach(function (e) { if (!e.isIntersecting && tocando && (tocando.vigia || tocando.host) === e.target) cala(); }); });
    pecas.map(function (p) { return p.vigia || p.host; }).concat(folhas).forEach(function (h) { olho.observe(h); });
  }
})();
