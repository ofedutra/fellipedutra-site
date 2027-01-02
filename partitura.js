(function () {
  "use strict";
  var API = "https://uzctugowowdqbarqgpkw.supabase.co/rest/v1/rpc/entrar_lista_partitura";
  var KEY = "sb_publishable_6lTseMUW47zjoCBnDjcl3A_tM7uIVRo"; // chave pública: só permite enviar, não ler
  var form = document.getElementById("form"), ok = document.getElementById("ok"), btn = form.querySelector("[type=submit]");
  var PERGUNTAS = ["le", "objetivo", "turma", "preco"];
  var enviando = false;

  // De onde a pessoa veio: ?o=bio ou ?utm_source=..., senão o site anterior, senão "direto".
  var origem = (function () {
    var q = new URLSearchParams(location.search), o = q.get("o") || q.get("utm_source");
    if (o) return o;
    try {
      var h = new URL(document.referrer).hostname.replace(/^(www|l|lm|m)\./, "");
      return h && h !== location.hostname ? h : "direto";
    } catch (e) { return "direto"; }
  })();

  // Celular do Brasil vira 55 + DDD + número. Outro país: só com + na frente.
  function telefone(v) {
    var n = v.replace(/\D/g, "");
    if (/^\s*\+/.test(v) && n.slice(0, 2) !== "55") return /^\d{10,15}$/.test(n) ? n : "";
    n = n.replace(/^0+/, "");
    if (n.length > 11 && n.slice(0, 2) === "55") n = n.slice(2);
    return /^[1-9][1-9](9\d{8}|[2-9]\d{7})$/.test(n) ? "55" + n : "";
  }
  function erro(id, msg) {
    var e = document.getElementById("e-" + id), c = document.getElementById(id);
    e.textContent = msg || ""; e.hidden = !msg;
    if (c) { if (msg) c.setAttribute("aria-invalid", "true"); else c.removeAttribute("aria-invalid"); }
  }
  function valor(n) { return form.elements[n].value.trim(); }

  // (11) 99999-9999 enquanto a pessoa escreve. Número de outro país, com + na frente, fica como veio.
  function mascara(v) {
    var n = v.replace(/\D/g, "");
    if (/^\s*\+/.test(v) && n.slice(0, 2) !== "55") return v;
    if (/^\s*\+/.test(v) && n.length < 5) return v;
    n = n.replace(/^0+/, "");
    if ((n.length > 11 || /^\s*\+/.test(v)) && n.slice(0, 2) === "55") n = n.slice(2);
    if (n.length > 11) return v;
    if (n.length < 3) return n;
    var corte = n.length > 10 ? 7 : 6;
    return "(" + n.slice(0, 2) + ") " + n.slice(2, corte) + (n.length > corte ? "-" + n.slice(corte) : "");
  }
  var AVISO = { nome: "Escreva seu nome.", whatsapp: "Confira o DDD e o número.", email: "Confira o e-mail ou deixe em branco." };
  function certo(id) {
    var v = valor(id);
    return id === "nome" ? v.length >= 2 : id === "whatsapp" ? !!telefone(v) : !v || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
  }
  function confere(c) { c.parentNode.classList.toggle("certo", !!c.value.trim() && certo(c.name)); }
  form.addEventListener("input", function (ev) {
    var c = ev.target;
    if (!c.name || c.name === "site") return;
    erro(c.name);
    if (!AVISO[c.name]) return;
    if (c.name === "whatsapp" && c.selectionStart === c.value.length && !/^delete/.test(ev.inputType || "")) c.value = mascara(c.value);
    confere(c);
  });
  // saiu do campo com algo errado: avisa ali mesmo, sem esperar o envio
  form.addEventListener("focusout", function (ev) {
    var c = ev.target;
    if (!AVISO[c.name] || !c.value.trim()) return;
    if (c.name === "whatsapp" && telefone(c.value)) c.value = mascara(c.value);
    erro(c.name, certo(c.name) ? "" : AVISO[c.name]); confere(c);
  });
  // "seguinte" do teclado vai para o próximo campo; no e-mail, envia
  form.addEventListener("keydown", function (ev) {
    var prox = { nome: "whatsapp", whatsapp: "email" }[ev.target.name];
    if (ev.key === "Enter" && prox && !ev.isComposing) { ev.preventDefault(); form.elements[prox].focus(); }
  });

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (enviando) return;
    var tel = telefone(valor("whatsapp")), email = valor("email"), falhas = [];
    function checa(id, vale, msg) { erro(id, vale ? "" : msg); if (!vale) falhas.push(id); }
    erro("geral");
    ["nome", "whatsapp", "email"].forEach(function (id) { checa(id, certo(id), AVISO[id]); });
    PERGUNTAS.forEach(function (p) { checa(p, valor(p), "Escolha uma opção."); });
    if (falhas.length) {
      var q = PERGUNTAS.indexOf(falhas[0]);
      if (q >= 0) vai(q); else form.elements[falhas[0]].focus();
      return;
    }
    if (form.elements.site.value) return pronto(); // robô

    enviando = true; btn.disabled = true; pinta(); btn.textContent = "Enviando…";
    var corta = new AbortController(), t = setTimeout(function () { corta.abort(); }, 15000);
    fetch(API, {
      method: "POST", signal: corta.signal,
      headers: { "apikey": KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_nome: valor("nome"), p_whatsapp: tel, p_email: email, p_le: valor("le"), p_objetivo: valor("objetivo"), p_preco: valor("preco"), p_turma: valor("turma"), p_origem: origem })
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      try { window.goatcounter.count({ path: "partitura-inscrito", title: "Entrou na lista de partitura", event: true }); } catch (e) {}
      pronto();
    }).catch(function () {
      erro("geral", "Não consegui salvar agora. Suas respostas continuam aqui: tente de novo em instantes.");
      if (document.activeElement) document.activeElement.blur(); // fecha o teclado, que cobriria o aviso
      document.getElementById("e-geral").scrollIntoView({ block: "nearest" });
    }).finally(function () {
      clearTimeout(t); enviando = false; btn.disabled = false; btn.textContent = "Entrar na lista de espera"; if (!fim) pinta();
    });
  });

  function pronto() {
    fim = true; esquece(); pinta();
    if (document.activeElement) document.activeElement.blur(); // fecha o teclado
    // mostra o número salvo: quem errou um dígito percebe na hora
    if (telefone(valor("whatsapp"))) document.getElementById("oks").innerHTML = "Quando abrir, você fica sabendo primeiro, no WhatsApp <b></b>.";
    var num = document.querySelector("#oks b"); if (num) num.textContent = mascara(valor("whatsapp")).replace(/ /g, "\u00a0");
    form.classList.add("saiu"); ok.hidden = false;
    compasso.classList.add("fechado");
    ajusta(); ok.focus({ preventScroll: true });
    mostra(); setTimeout(function () { soa(); }, 700);
    if (atual > piso && !mexeu) history.go(piso - atual); // confirmado: o próximo "voltar" sai da página
  }

  /* ---------- um compasso, quatro tempos: cada resposta escreve um tempo ---------- */
  var compasso = document.getElementById("compasso"), lista = document.getElementById("lista");
  var tempos = [].slice.call(compasso.querySelectorAll(".tempo")), etapas = [].slice.call(form.querySelectorAll(".etapa"));
  var passo = document.getElementById("passo"), nota = document.getElementById("nota"), SPAM = nota.innerHTML;
  var volta = document.getElementById("volta"), segue = document.getElementById("segue");
  var CONTATO = PERGUNTAS.length, GUARDA = "partitura-respostas";
  var atual = 0, retorno = null, espera = 0, setas = false, fim = false, chegou = 0;

  /* A batida de sempre (bumbo no 1 e no 3, caixa no 2 e no 4), do básico ao avançado. A primeira resposta escolhe o nível:
     0 = só colcheias, 1 = entra o bumbo em semicolcheia, 2 = entram as caixas fantasmas, 3 = chimbal em semicolcheias e virada.
     Dentro do nível, cada opção acrescenta um elemento no tempo dela.
     FIGURAS[nível] = [tempo 1, [tempo 2 por opção], [tempo 3 por opção], [tempo 4 por opção]].
     Cada figura tem as quatro semicolcheias do tempo separadas por espaço ("-" = nada).
     H chimbal, o aberto, c caixa, g caixa fantasma, b bumbo, t tom, s surdo. Uma voz só, hastes para cima. */
  var NIVEIS = ["rock básico", "bumbo em semicolcheia", "com notas fantasmas", "chimbal em semicolcheia"];
  var FIGURAS = [
    ["Hb - H -", ["Hc - H -", "Hc - Hb -", "Hc - o -", "Hc - H b"], ["Hb - Hb -", "Hb - H -", "H - Hb -", "Hb - H b"], ["Hc - H -", "Hc - o -", "Hc - c c", "Hc - Hb -"]],
    ["Hb - H b", ["Hc - H -", "Hc - Hb -", "Hc - o -", "Hc - H b"], ["H b Hb -", "Hb - Hb -", "H - Hb b", "Hb - H b"], ["Hc - H -", "Hc - o -", "Hc - c c", "Hc - Hb -"]],
    ["Hb - H b", ["Hc g H -", "Hc g Hb -", "Hc g o -", "Hc g H b"], ["H g Hb -", "Hb g Hb -", "H b Hb g", "H g Hb b"], ["Hc g H g", "Hc g o -", "Hc - t s", "Hc g H b"]],
    ["Hb H H Hb", ["Hc H H H", "Hc g H g", "Hc H o -", "Hc g H Hb"], ["H Hb Hb H", "Hb H Hb H", "H g Hb Hb", "H Hb H Hb"], ["Hc g H g", "Hc H o -", "c c t s", "Hc g H Hb"]]
  ];
  var CABECA = "M.39.5C.74.5 1.18.17 1.18-.17 1.18-.37 1.02-.5.79-.5.35-.5 0-.18 0 .17 0 .38.17.5.39.5Z", ALTURA = { H: -5, o: -5, t: 5, c: 15, g: 15, s: 25, b: 35 };
  function figura(f, tempo, nome) {
    var X0 = 12, P = 19.5, T = -37, o = "", ks = [], pecas = f.split(" ");
    pecas.forEach(function (ps, k) { if (ps !== "-") ks.push(k); });
    ks.forEach(function (k) {
      var ps = pecas[k], X = X0 + k * P, c = "", base = -5, forca = [];
      ps.split("").forEach(function (p) {
        var prato = p === "H" || p === "o";
        if (prato) c += '<path class="t" d="M' + (X - 4.4) + ' -9.2l8.8 8.4m0-8.4l-8.8 8.4"/>';
        else if (p === "g") c += '<path transform="translate(' + (X - 4) + ' 15) scale(7.6)" d="' + CABECA + '"/>';
        else c += '<path transform="translate(' + (X - 5.9) + " " + ALTURA[p] + ') scale(10)" d="' + CABECA + '"/>';
        if (p === "o") c += '<path class="ab" d="M' + (X + 2.1) + ' -44a3 3 0 1 0 6 0a3 3 0 1 0-6 0z"/>';
        if (p === "g") c += '<path class="ab" d="M' + (X - 5.8) + " 10q-3 5 0 10M" + (X + 6.6) + ' 10q3 5 0 10"/>';
        base = Math.max(base, ALTURA[p] - (prato ? 0 : 1.7));
        forca.push(p === "g" ? .42 : prato ? [1, .7, .86, .7][k] : k % 2 && (p === "b" || p === "c") ? .9 : 1);
      });
      c += '<path d="M' + (X + 4.3) + " " + T + "h1.6V" + base + 'h-1.6z"/>';
      o += '<g class="m' + k + " d" + k + '"><g class="nt" data-b="0" data-t="' + k / 4 + '" data-s="' + ps.replace("g", "c") + '" data-v="' + forca + '">' + c + "</g></g>";
    });
    function trave(a, b, y, toco) { // toco: meia trave, de uma semicolcheia sozinha ao lado de uma colcheia
      o += '<g class="m' + a + " d" + b + '"><g class="tv" data-b="0" data-t="' + b / 4 + '"><rect ' + (toco ? "" : 'class="w' + (b - a) + '" ') + 'x="' + (X0 + a * P + (toco < 0 ? -2.1 : 4.3)) + '" y="' + y + '" width="' + (toco ? 8 : (b - a) * P + 1.6) + '" height="5"/></g></g>';
    }
    trave(ks[0], ks[ks.length - 1], T);
    for (var i = 0, a; i < ks.length; i++) { // segunda trave: só nas semicolcheias
      var curta = function (n) { return n < ks.length && (n + 1 < ks.length ? ks[n + 1] : 4) - ks[n] === 1; };
      if (!curta(i)) continue;
      for (a = i; curta(i + 1);) i++;
      if (i > a) trave(ks[a], ks[i], T + 7.5); else trave(ks[a], ks[a], T + 7.5, a ? -1 : 1);
    }
    if (nome) o += '<text class="fala" x="7" y="-52" transform="rotate(-2 7 -52)">' + nome + "</text>"; // a caneta diz o nível
    return o;
  }

  function faltando() { for (var i = 0; i < CONTATO; i++) if (!valor(PERGUNTAS[i])) return i; return CONTATO; }

  function pinta() {
    var f = faltando();
    etapas.forEach(function (e, i) { e.classList.toggle("on", i === atual); });
    tempos.forEach(function (t, i) {
      var v = valor(PERGUNTAS[i]), agora = i === atual && !fim;
      t.classList.toggle("cheio", !!v);
      var nivel = etapas[0].querySelectorAll("input"), n = [].findIndex.call(nivel, function (x) { return x.checked; }), o = [].findIndex.call(etapas[i].querySelectorAll("input"), function (x) { return x.checked; });
      var qual = v ? n + "." + o : "";
      if ((t.dataset.fig || "") !== qual) { // troca o desenho inteiro: a entrada anima de novo
        t.dataset.fig = qual; var g = t.querySelector(".g"), novo = g.cloneNode(false);
        novo.innerHTML = v ? figura(i ? FIGURAS[n][i][o] : FIGURAS[n][0], i, !i && NIVEIS[n]) : ""; g.replaceWith(novo);
      }
      t.disabled = fim || enviando || i > f;
      if (agora) t.setAttribute("aria-current", "step"); else t.removeAttribute("aria-current");
      t.setAttribute("aria-label", etapas[i].querySelector("legend").textContent + (v ? " Resposta: " + v + "." : ""));
    });
    lista.setAttribute("data-luz", fim ? "fim" : PERGUNTAS.filter(valor).length); // cada resposta acende um facho do palco
    form.classList.toggle("no-contato", atual === CONTATO);
    lista.classList.toggle("no-contato", atual === CONTATO && !fim);
    form.classList.remove("indo");
    passo.textContent = fim ? "" : atual === CONTATO ? "Último passo" : (atual + 1) + " de " + CONTATO;
    nota.innerHTML = atual === 0 ? "São 4 toques, o seu contato, e o groove toca." : SPAM;
    volta.hidden = atual === 0 || enviando || fim;
    segue.hidden = atual === CONTATO || !valor(PERGUNTAS[atual]);
    requestAnimationFrame(tracaFio);
  }

  /* Botão voltar do celular = etapa anterior. Cada etapa tem a sua entrada no histórico:
     piso = etapa da entrada mais antiga; topo = etapa da mais nova. */
  var piso = 0, topo = 0, vaiTeclado = false, plano = 0, mexeu = false;
  function marca(n, nova) { try { history[nova ? "pushState" : "replaceState"]({ etapa: n, piso: piso }, ""); } catch (e) {} }
  function vai(n, teclado) {
    if (enviando || fim || n === atual) return;
    clearTimeout(espera); clearTimeout(plano);
    if (n > topo) { for (var i = topo + 1; i <= n; i++) marca(i, true); topo = n; return irPara(n, teclado); }
    if (n < piso) { piso = topo = n; marca(n); return irPara(n, teclado); }
    vaiTeclado = teclado;
    history.go(n - atual);
    plano = setTimeout(function () { if (atual !== n) irPara(n, teclado); }, 400); // navegador que não avisa
  }
  addEventListener("popstate", function (ev) {
    clearTimeout(plano); clearTimeout(espera);
    if (fim) return;
    if (enviando) { mexeu = true; return marca(atual, true); } // não sai da etapa no meio do envio
    var n = ev.state && typeof ev.state.etapa === "number" ? Math.min(ev.state.etapa, faltando()) : piso, t = vaiTeclado;
    vaiTeclado = false;
    if (n !== atual) irPara(n, t);
  });

  // teclado = foco direto na opção; toque ou leitor de tela = foco na pergunta
  function irPara(n, teclado) {
    if (enviando || fim) return;
    clearTimeout(espera);
    form.style.setProperty("--de", n < atual ? "-18px" : "18px");
    atual = n; chegou = performance.now(); pinta();
    var alvo = etapas[n].querySelector("legend, .perg");
    if (teclado) alvo = n === CONTATO ? form.elements.nome : etapas[n].querySelector("input:checked") || etapas[n].querySelector("input");
    alvo.focus({ preventScroll: true });
    mostra();
  }
  function avanca(teclado) {
    var n = retorno !== null ? retorno : atual + 1;
    retorno = null;
    vai(Math.min(n, faltando()), teclado);
  }
  // só rola se a etapa não couber inteira onde está
  function base() { return Math.max(form.getBoundingClientRect().bottom, compasso.getBoundingClientRect().bottom); }
  function mostra() {
    var r = lista.getBoundingClientRect(), fundo = base();
    if (r.top < -8 || fundo > innerHeight || (atual === CONTATO && r.top > 8)) leva(fundo - r.top);
  }
  // tela baixa ou deitada: se compasso e etapa não cabem juntos, mostra a etapa
  function leva(alto) { (alto > innerHeight ? (fim ? ok : etapas[atual]) : lista).scrollIntoView({ block: "start" }); }

  form.addEventListener("keydown", function (ev) {
    if (ev.target.type !== "radio") return;
    setas = /^Arrow/.test(ev.key);
    if (ev.key === "Enter") { ev.preventDefault(); if (ev.target.checked) avanca(true); }
  });
  form.addEventListener("keyup", function () { setTimeout(function () { setas = false; }, 0); });
  form.addEventListener("click", function (ev) {
    if (ev.target.type !== "radio" || enviando) return;
    if (ev.detail && performance.now() - chegou < 350) return ev.preventDefault(); // toque duplo não responde a pergunta seguinte
    clearTimeout(espera); pinta(); guarda(); soa(PERGUNTAS.indexOf(ev.target.name));
    if (setas) return; // passear com as setas escolhe, mas não avança
    form.classList.add("indo"); // a escolhida fica, as outras apagam
    var teclado = ev.target.matches(":focus-visible");
    espera = setTimeout(function () { avanca(teclado); }, 420);
  });
  // cada resposta soa só o tempo que acabou de escrever; o groove inteiro, só depois do envio. O alto-falante no topo desliga
  var som = document.getElementById("som"), ligado = true;
  try { ligado = localStorage.getItem("partitura-som") !== "nao"; } catch (e) {}
  function soa(tempo) { if (ligado && window.meuGroove) window.meuGroove.toca(tempo); }
  function alto() { som.setAttribute("aria-pressed", ligado); }
  som.addEventListener("click", function () {
    ligado = !ligado; alto(); try { localStorage.setItem("partitura-som", ligado ? "sim" : "nao"); } catch (e) {}
    if (!ligado && window.meuGroove) window.meuGroove.para();
  });
  alto();
  if (window.IntersectionObserver) new IntersectionObserver(function (v, o) { if (v[0].isIntersecting && window.meuGroove) { o.disconnect(); window.meuGroove.prepara(); } }).observe(lista);
  volta.addEventListener("click", function (ev) { retorno = null; vai(atual - 1, ev.detail === 0); });
  segue.addEventListener("click", function (ev) { avanca(ev.detail === 0); });
  tempos.forEach(function (t, i) {
    t.addEventListener("click", function (ev) { if (i !== atual) { retorno = faltando() === i ? null : Math.max(atual, retorno || 0); vai(i, ev.detail === 0); } });
  });

  // Recarregar ou sair e voltar na mesma aba não perde as respostas (nome, WhatsApp e e-mail não são guardados). Some quando a inscrição entra.
  function guarda() {
    var d = {};
    PERGUNTAS.forEach(function (n) { d[n] = form.elements[n].value; });
    try { sessionStorage.setItem(GUARDA, JSON.stringify(d)); } catch (e) {}
  }
  function esquece() { try { sessionStorage.removeItem(GUARDA); } catch (e) {} }
  try {
    var d = JSON.parse(sessionStorage.getItem(GUARDA) || "{}");
    PERGUNTAS.forEach(function (n) { if (d[n]) form.elements[n].value = d[n]; });
  } catch (e) {}

  document.documentElement.classList.add("js");
  atual = faltando();
  try { // recarregou no meio: continua na mesma etapa e na mesma entrada do histórico
    history.scrollRestoration = "manual";
    if (history.state && typeof history.state.etapa === "number") { atual = Math.min(history.state.etapa, atual); piso = Math.min(history.state.piso || 0, atual); topo = atual; }
    else piso = topo = atual;
    marca(atual);
  } catch (e) {}
  pinta();
  if (atual > 0) lista.scrollIntoView({ behavior: "instant", block: "start" });

  // fumaça e fachos param quando a seção sai da tela
  if (window.IntersectionObserver) new IntersectionObserver(function (v) { lista.classList.toggle("longe", !v[0].isIntersecting); }).observe(lista);

  // Letra ampliada pelo aparelho ou fonte que não carregou: as linhas do pôster encolhem até caber.
  function ajusta() {
    var largo = matchMedia("(min-width: 700px)").matches;
    [[".o1 .alta", 1, 1], [".o2 .alta", 1, 1]].forEach(function (r) {
      var t = document.querySelector(r[0]), linha = t.parentNode, faixa = document.createRange();
      linha.style.fontSize = "";
      var max = linha.parentNode.clientWidth * (largo ? r[2] : r[1]);
      if (!max) return;
      faixa.selectNodeContents(t);
      var larg = faixa.getBoundingClientRect().width;
      if (larg > max * 1.025) linha.style.fontSize = parseFloat(getComputedStyle(linha).fontSize) * max / larg + "px";
    });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajusta);
  addEventListener("resize", ajusta);

  // fotos atrás dos títulos: de preto e branco para a cor delas conforme a pessoa rola (o mesmo gesto do portfólio)
  var fotos = [].slice.call(document.querySelectorAll(".atras")), quadro = 0;
  function cor() {
    quadro = 0; var H = innerHeight;
    fotos.forEach(function (f) {
      var r = f.getBoundingClientRect(); if (!r.height || r.bottom < -200 || r.top > H + 200) return;
      var m = r.top + r.height * .42, t = Math.min(1, Math.max(0, (H * .9 - m) / (H * .4)));
      f.lastElementChild.style.opacity = (1 - t * t * (3 - 2 * t)).toFixed(3);
    });
  }
  function pede() { if (!quadro) quadro = requestAnimationFrame(cor); }
  addEventListener("scroll", pede, { passive: true }); addEventListener("resize", pede); addEventListener("load", pede); pede();
  // a caneta anota a partitura quando ela aparece inteira
  [].forEach.call(document.querySelectorAll(".cobre li"), function (l) {
    if (!window.IntersectionObserver) return l.classList.add("viu");
    new IntersectionObserver(function (v, o) { if (v[0].isIntersecting) { o.disconnect(); l.classList.add("viu"); } }, { threshold: .55 }).observe(l.querySelector(".ex"));
  });

  /* O fio: sai da seta da capa, desce pela margem, troca de lado no fim de cada parte e entra na pauta vazia da lista.
     A ponta é uma nota que acompanha a leitura, a 70% da altura da tela. */
  var fio = document.querySelector(".fio"), andado = 0, alvoFio = 0, total = 0, alturas = [], rodando = 0, medida = "";
  var P = 14; // de quanto em quanto a altura da linha é anotada
  function tracaFio() {
    if (!fio) return;
    var largo = matchMedia("(min-width: 700px)").matches, W = document.documentElement.clientWidth, o = fio.parentNode.getBoundingClientRect();
    function cx(q) { return document.querySelector(q).getBoundingClientRect(); }
    var seta = cx("#desce svg"), q = cx(".quem"), c = cx(".cobre"), a = cx(".antes"), l = lista.getBoundingClientRect(), pauta = compasso.querySelector(".linhas").getBoundingClientRect();
    var E = largo ? Math.max(8, q.left - 28) : 7, D = largo ? Math.min(W - 8, q.right + 28) : W - 7, fimQ = cx(".quem .liga").bottom + 26, fimC = cx(".cobre .liga").bottom + 26;
    var x = seta.left + seta.width / 2, pts = [[x, seta.bottom + 7], [x, q.top + 6], [E, q.top + 6], [E, fimQ], [D, fimQ], [D, fimC], [E, fimC], [E, largo || fim || atual === CONTATO ? l.top - 14 : pauta.top]];
    var d = pts.map(function (p, i) {
      var X = p[0] - o.left, Y = p[1] - o.top;
      if (!i || i === pts.length - 1) return (i ? "L" : "M") + X.toFixed(1) + " " + Y.toFixed(1);
      function perto(v) { var dx = v[0] - p[0], dy = v[1] - p[1], n = Math.abs(dx) + Math.abs(dy) || 1, r = Math.min(20, n / 2); return (X + dx / n * r).toFixed(1) + " " + (Y + dy / n * r).toFixed(1); }
      return "L" + perto(pts[i - 1]) + "Q" + X.toFixed(1) + " " + Y.toFixed(1) + " " + perto(pts[i + 1]);
    }).join("");
    if (d === medida) return;
    medida = d; fio.children[0].setAttribute("d", d); fio.children[1].setAttribute("d", d);
    total = fio.children[1].getTotalLength(); alturas = [];
    for (var s = 0; s <= total; s += P) alturas.push(fio.children[1].getPointAtLength(s).y);
    fio.children[1].style.strokeDasharray = total + " " + total;
    segueFio();
  }
  function segueFio() {
    var y = innerHeight * .7 - fio.parentNode.getBoundingClientRect().top, a = 0, b = alturas.length;
    while (a < b) { var m = a + b >> 1; if (alturas[m] <= y) a = m + 1; else b = m; }
    alvoFio = a === alturas.length ? total : a * P;
    if (!rodando) rodando = requestAnimationFrame(andaFio);
  }
  function andaFio() {
    var falta = alvoFio - andado; rodando = 0;
    andado = Math.abs(falta) < 1 ? alvoFio : andado + falta * .16;
    var p = fio.children[1].getPointAtLength(andado);
    fio.children[1].style.strokeDashoffset = total - andado;
    fio.children[2].setAttribute("transform", "translate(" + p.x.toFixed(1) + " " + p.y.toFixed(1) + ") rotate(-20) scale(" + Math.min(1, andado / 24).toFixed(2) + ")");
    if (andado !== alvoFio) rodando = requestAnimationFrame(andaFio);
  }
  addEventListener("scroll", segueFio, { passive: true });
  if (window.ResizeObserver) { var olhaFio = new ResizeObserver(tracaFio); [document.body, form, compasso].forEach(function (e) { olhaFio.observe(e); }); }
  addEventListener("load", tracaFio);

  // o gancho da capa leva para a próxima parte
  document.getElementById("desce").addEventListener("click", function () { document.querySelector(".quem").scrollIntoView({ block: "start" }); });
})();
