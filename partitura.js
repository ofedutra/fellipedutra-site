(function () {
  "use strict";
  var API = "https://uzctugowowdqbarqgpkw.supabase.co/rest/v1/rpc/entrar_lista_partitura";
  var KEY = "sb_publishable_6lTseMUW47zjoCBnDjcl3A_tM7uIVRo"; // chave pública: só permite enviar, não ler
  var form = document.getElementById("form"), ok = document.getElementById("ok"), btn = form.querySelector("[type=submit]");
  var PERGUNTAS = ["le", "objetivo", "preco", "turma"];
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

  form.addEventListener("input", function (ev) { if (ev.target.name && ev.target.name !== "site") erro(ev.target.name); });

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (enviando) return;
    var tel = telefone(valor("whatsapp")), email = valor("email"), falhas = [];
    function checa(id, certo, msg) { erro(id, certo ? "" : msg); if (!certo) falhas.push(id); }
    erro("geral");
    checa("nome", valor("nome").length >= 2, "Escreva seu nome.");
    checa("whatsapp", tel, "Confira o número com DDD. Exemplo: 11\u00a099999-9999.");
    checa("email", !email || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), "Confira o e-mail ou deixe em branco.");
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
    form.classList.add("saiu"); ok.hidden = false;
    compasso.classList.add("fechado");
    ajusta(); ok.focus({ preventScroll: true });
    mostra();
    if (atual > piso && !mexeu) history.go(piso - atual); // confirmado: o próximo "voltar" sai da página
  }

  /* ---------- um compasso, quatro tempos: cada resposta escreve um tempo ---------- */
  var compasso = document.getElementById("compasso"), lista = document.getElementById("lista");
  var tempos = [].slice.call(compasso.querySelectorAll(".tempo")), etapas = [].slice.call(form.querySelectorAll(".etapa"));
  var volta = document.getElementById("volta"), segue = document.getElementById("segue");
  var CONTATO = PERGUNTAS.length, GUARDA = "partitura-respostas";
  var atual = 0, retorno = null, espera = 0, setas = false, fim = false, chegou = 0;

  function faltando() { for (var i = 0; i < CONTATO; i++) if (!valor(PERGUNTAS[i])) return i; return CONTATO; }

  function pinta() {
    var f = faltando();
    etapas.forEach(function (e, i) { e.classList.toggle("on", i === atual); });
    tempos.forEach(function (t, i) {
      var v = valor(PERGUNTAS[i]), agora = i === atual && !fim;
      t.classList.toggle("cheio", !!v);
      t.disabled = fim || enviando || i > f;
      if (agora) t.setAttribute("aria-current", "step"); else t.removeAttribute("aria-current");
      t.setAttribute("aria-label", etapas[i].querySelector("legend").textContent + (v ? " Resposta: " + v + "." : ""));
    });
    lista.setAttribute("data-luz", fim ? "fim" : PERGUNTAS.filter(valor).length); // cada resposta acende um facho do palco
    form.classList.toggle("no-contato", atual === CONTATO);
    volta.hidden = atual === 0 || enviando;
    segue.hidden = atual === CONTATO || !valor(PERGUNTAS[atual]);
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
  function mostra() {
    var r = lista.getBoundingClientRect(), fundo = compasso.getBoundingClientRect().bottom;
    if (r.top < -8 || fundo > innerHeight) leva(fundo - r.top);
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
    clearTimeout(espera); pinta(); guarda();
    if (setas) return; // passear com as setas escolhe, mas não avança
    var teclado = ev.target.matches(":focus-visible");
    espera = setTimeout(function () { avanca(teclado); }, 420);
  });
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
    [[".l1 .alta", 1, 1], [".l2 .alta", 1, 1], [".o1 .alta", 1, 1], [".o2 .alta", 1, 1]].forEach(function (r) {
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

  // rola sem criar entrada "#lista" no histórico
  document.querySelector(".capa .btn").addEventListener("click", function (ev) {
    ev.preventDefault();
    leva(compasso.getBoundingClientRect().bottom - lista.getBoundingClientRect().top);
    etapas[atual].querySelector("legend, .perg").focus({ preventScroll: true });
  });
})();
