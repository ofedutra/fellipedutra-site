(function () {
  "use strict";
  var API = "https://uzctugowowdqbarqgpkw.supabase.co/rest/v1/rpc/entrar_lista_partitura";
  var KEY = "sb_publishable_6lTseMUW47zjoCBnDjcl3A_tM7uIVRo"; // chave pública: só permite enviar, não ler
  var form = document.getElementById("form"), ok = document.getElementById("ok"), btn = form.querySelector("button");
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
    checa("whatsapp", tel, "Confira o número com DDD. Exemplo: 11 99999-9999.");
    checa("email", !email || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), "Confira o e-mail ou deixe em branco.");
    PERGUNTAS.forEach(function (p) { checa(p, valor(p), "Escolha uma opção."); });
    if (falhas.length) {
      var alvo = form.elements[falhas[0]];
      if (!alvo.focus) alvo = alvo[0];
      alvo.focus({ preventScroll: true });
      (alvo.closest("fieldset") || alvo.closest(".campo")).scrollIntoView({ block: "center" });
      return;
    }
    if (form.elements.site.value) return pronto(); // robô

    enviando = true; btn.disabled = true; btn.textContent = "Enviando…";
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
    }).finally(function () {
      clearTimeout(t); enviando = false; btn.disabled = false; btn.textContent = "Entrar na lista de espera";
    });
  });

  function pronto() {
    form.hidden = true; ok.hidden = false;
    ok.focus({ preventScroll: true });
    document.getElementById("lista").scrollIntoView({ block: "center" });
  }
})();
