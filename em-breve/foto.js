// Foto da abertura em 2.5D: um mapa de profundidade (R), o prato (G) e o fundo (B)
// deixam o shader mover cada plano separado, balançar o prato e passar luz por trás.
// O logo (símbolo + nome) é uma peça só: mesma luz, mesmo volume, mesmo movimento.
window.FotoViva = function (caixa, img, simbolo, nome) {
  var cv = document.createElement("canvas"), gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  var VS = "attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}";
  var FS = [
    "precision highp float;varying vec2 v;uniform sampler2D foto,mapa,logo,halo;uniform vec2 res,par,toque,vira;uniform vec4 qf,qs,qn;uniform float t,zoom,luz,bate,h,tensao,D,p,enche,dp;",
    "const vec2 F=vec2(1200.,1798.);const vec2 C=vec2(.62,.165);const vec2 ROSTO=vec2(.55,.52);",
    "float feixe(vec2 p,vec2 o,float a,float l){vec2 d=p-o;float g=atan(d.x,d.y)-a;return exp(-g*g/(l*l))*smoothstep(1.9,.1,length(d));}",
    "float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}",
    "float marca(vec2 l,vec2 a,vec2 b){vec2 k=step(vec2(0.),l)*step(l,vec2(1.));return texture2D(logo,(a+l*b)/vec2(1024.,512.),-.6).r*k.x*k.y;}",
    "vec2 brilho(vec2 l,vec2 q,float lado){vec2 k=vec2((l.x+.5)*.5,((l.y-.5)*q.y/q.x+1.)*.5);vec2 s=step(vec2(0.),k)*step(k,vec2(1.));return texture2D(halo,vec2((k.x*.98+.01+lado)*.5,k.y)).rg*s.x*s.y;}",
    "vec3 tom(float x){float k=.5+.5*sin(x*2.6+t*.35-.9);return mix(mix(vec3(1.,.12,.56),vec3(.6,.3,1.),smoothstep(0.,.55,k)),vec3(.16,.5,1.),smoothstep(.55,1.,k));}",
    "void main(){vec2 px=v*res;",
    "vec2 u0=(px-qf.xy)/qf.zw,u=ROSTO+(u0-ROSTO)/zoom;",
    "float en=exp(-h*2.4);vec2 q=(u-toque)*vec2(1.,F.y/F.x);float r=length(q);float anel=exp(-pow((r-h*1.1)*9.,2.))*en;u-=normalize(q+1e-4)*anel*.012;",
    "vec2 o=vec2(0.);for(int i=0;i<10;i++){float d=texture2D(mapa,u+o).r;o=mix(o,-(par+(u-ROSTO)*tensao)*(d-.42),.5);}",
    "u+=o;",
    "vec3 m=texture2D(mapa,u).rgb;float w=m.g*(en*sin(h*30.)*.03+sin(t*1.1)*.004);vec2 k=(u-C)*vec2(1.,F.y/F.x);u+=vec2(-k.y,k.x*F.x/F.y)*w+vec2(0.,m.g*en*sin(h*30.+1.)*.006);",
    "float s=.0012+en*.005;vec3 c=vec3(texture2D(foto,u+vec2(s,0.)).r,texture2D(foto,u).g,texture2D(foto,u-vec2(s,0.)).b);",
    "float fundo=m.b;vec2 pp=vec2(u.x,u.y*F.y/F.x);",
    "vec3 L=vec3(1.,.13,.58)*feixe(pp,vec2(1.02,.2),-.5+sin(t*.55)*.42,.13);",
    "L+=vec3(.12,.45,1.)*feixe(pp,vec2(.12,.1),.22+sin(t*.47+1.)*.4,.12);",
    "L+=vec3(.6,.3,1.)*feixe(pp,vec2(.6,-.1),sin(t*.36+2.)*.7,.09);",
    "c+=L*(.12+fundo*.95)*(.6+bate*.6)*(1.-c*.5);",
    "c+=c*m.g*(en*.9+bate*.1);",
    "vec2 z=(u-ROSTO)*vec2(1.,F.y/F.x);c*=1.+.45*exp(-dot(z,z)*14.);",
    "float vis=mix(smoothstep(0.,.05,u0.x)*smoothstep(1.,.95,u0.x),smoothstep(.02,.36,u0.x),D);",
    "float alto=px.y/res.y;c*=vis*mix((smoothstep(.94,.68,alto)*.94+.06),smoothstep(1.12,.72,alto),D);",
    "float aS=clamp(2.6-p*3.2,0.,1.);float larg=qn.x+qn.z-qs.x;vec2 cs=qs.xy+vec2(larg,qs.w)*.5;float es=1.+p*p*2.+en*sin(h*22.)*.012+bate*.004;",
    "vec2 pl=(px-cs-par*larg*.07)/es+cs,ls=(pl-qs.xy)/qs.zw,ln=(pl-qn.xy)/qn.zw;",
    "vec2 hl=min(brilho(ls,qs.zw,0.)+brilho(ln,qn.zw,1.),vec2(1.))*aS;float lig=luz*(.35+.65*enche);",
    "vec3 cor=tom((pl.x-qs.x)/larg*1.3+ls.y*.3);float pulsa=.84+.22*bate+en*.3;",
    "c+=(c*2.2+.06)*cor*hl.y*pulsa*lig;",
    "vec2 cel=fract(px/mix(4.,6.,D))-.5;float led=smoothstep(.34,.12,length(cel));",
    "c+=cor*(hl.y*.36+hl.x*.7)*(.5+led)*pulsa*lig;",
    "float face=max(marca(ls,vec2(12.),vec2(430.,330.)),marca(ln,vec2(492.,27.),vec2(520.,240.))),lat=0.;vec2 dir=vira*qs.z*.8;",
    "if(hl.y>.004)for(int i=1;i<9;i++){float f=float(i)/8.;lat=max(lat,max(marca(ls-dir*f/qs.zw,vec2(12.),vec2(430.,330.)),marca(ln-dir*f/qn.zw,vec2(492.,27.),vec2(520.,240.)))*(1.-f*.6));}",
    "float sobe=smoothstep(0.,.18,enche*1.2-(1.-ls.y));",
    "vec3 cf=mix(vec3(1.),mix(cor,vec3(1.),.35),.3*(1.-sobe))*mix(.35,1.,sobe);",
    "c=mix(c,cor*.85*luz*lat,smoothstep(.02,.3,lat)*aS*(1.-face));",
    "c=mix(c,cf*min(luz,1.25)*(1.03+.05*bate),face*aS);",
    "float lz=mix(luz,1.,face*aS);c*=lz;",
    "c+=(rnd(px*dp+fract(t))-.5)*.025;gl_FragColor=vec4(c,1.);}"
  ].join("\n");
  function sh(tipo, src) { var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var U = {};
  function inicia() {
    var P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return false;
    gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(P, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ["foto", "mapa", "logo", "halo", "res", "par", "toque", "vira", "qf", "qs", "qn", "t", "zoom", "luz", "bate", "h", "tensao", "D", "p", "enche", "dp"].forEach(function (n) { U[n] = gl.getUniformLocation(P, n); });
    return true;
  }
  if (!inicia()) return null;
  function tex(i, im) {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
  }
  // logo sobre preto (some a sombra do arquivo) e o halo dele: vermelho = brilho curto, verde = luz que se espalha
  function tela(l, a) { var x = document.createElement("canvas"); x.width = l; x.height = a; x = x.getContext("2d"); x.fillStyle = "#000"; x.fillRect(0, 0, l, a); return x; }
  function borra(a, L, A, r) {
    for (var n = 0; n < 6; n++) {
      var b = new Float32Array(a.length), hz = n % 2 === 0, N = hz ? A : L, M = hz ? L : A, i, j, k, s;
      for (i = 0; i < N; i++) for (s = 0, j = -r; j < M; j++) {
        k = j + r; if (k < M) s += hz ? a[i * L + k] : a[k * L + i];
        k = j - r - 1; if (k >= 0) s -= hz ? a[i * L + k] : a[k * L + i];
        if (j >= 0) b[hz ? i * L + j : j * L + i] = s / (2 * r + 1);
      }
      a = b;
    }
    return a;
  }
  function texLogo() {
    var x = tela(1024, 512); x.drawImage(marca, 12, 12); tex(2, x.canvas);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    var T = 128, y = tela(T * 2, T), im = y.getImageData(0, 0, T * 2, T);
    [[0, 0, 430, 330], [480, 15, 520, 240]].forEach(function (c, i) {
      var z = tela(T, T), al = 64 * c[3] / c[2]; z.drawImage(marca, c[0], c[1], c[2], c[3], 32, 64 - al / 2, 64, al);
      var d = z.getImageData(0, 0, T, T).data, a = new Float32Array(T * T);
      for (var k = 0; k < a.length; k++) a[k] = d[k * 4];
      var p = borra(a, T, T, 2), g = borra(a, T, T, 9);
      for (k = 0; k < a.length; k++) { var o = ((k / T | 0) * T * 2 + k % T + i * T) * 4; im.data[o] = p[k]; im.data[o + 1] = Math.min(255, g[k] * 1.7); }
    });
    y.putImageData(im, 0, 0); tex(3, y.canvas);
  }
  var api = { pronta: false, tela: cv };
  var mapa = new Image(), marca = new Image(), falta = 3;
  function texturas() { tex(0, img); tex(1, mapa); texLogo(); gl.uniform1i(U.foto, 0); gl.uniform1i(U.mapa, 1); gl.uniform1i(U.logo, 2); gl.uniform1i(U.halo, 3); api.pronta = true; }
  function chegou() { if (!--falta) try { texturas(); } catch (e) { api.pronta = false; } }
  mapa.onload = chegou; mapa.src = "img/cover2-mapa.png";
  marca.onload = chegou; marca.src = "img/logo.png?v=2";
  if (img.complete && img.naturalWidth) chegou(); else img.addEventListener("load", chegou);
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); api.pronta = false; api.caiu = true; caixa.classList.remove("viva"); });
  cv.addEventListener("webglcontextrestored", function () { if (!api.caiu && inicia()) { cv.width = 0; mede(); if (falta < 1) texturas(); } });
  var q = {};
  function lugar(n, e) { var a = caixa.getBoundingClientRect(), b = e.getBoundingClientRect(); q[n] = [b.left - a.left, b.top - a.top, b.width, b.height]; }
  function mede() {
    lugar("qf", img); lugar("qs", simbolo); lugar("qn", nome); q.res = [caixa.clientWidth, caixa.clientHeight];
    var k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.2e6 / Math.max(1, caixa.clientWidth * caixa.clientHeight))), l = Math.round(caixa.clientWidth * k), al = Math.round(caixa.clientHeight * k);
    if (cv.width !== l || cv.height !== al) { cv.width = l; cv.height = al; gl.viewport(0, 0, l, al); }
  }
  addEventListener("resize", mede);
  caixa.insertBefore(cv, img.nextSibling); mede();
  api.desenha = function (s) {
    if (!api.pronta) return;
    gl.uniform2f(U.res, q.res[0], q.res[1]); gl.uniform1f(U.dp, cv.width / q.res[0]);
    ["qf", "qs", "qn"].forEach(function (n) { gl.uniform4fv(U[n], q[n]); });
    gl.uniform2f(U.vira, -.022 - s.x * .5, .034 + s.y * .4); gl.uniform1f(U.D, s.D ? 1 : 0); gl.uniform1f(U.p, s.p); gl.uniform1f(U.enche, s.enche);
    gl.uniform2f(U.par, s.x, s.y); gl.uniform2f(U.toque, s.tx, s.ty);
    gl.uniform1f(U.t, s.t); gl.uniform1f(U.zoom, s.zoom); gl.uniform1f(U.luz, s.luz); gl.uniform1f(U.bate, s.bate); gl.uniform1f(U.h, s.h); gl.uniform1f(U.tensao, s.tensao);
    gl.drawArrays(gl.TRIANGLES, 0, 3); caixa.classList.add("viva");
  };
  return api;
};

// Sem placa de vídeo (aceleração gráfica desligada no navegador): a mesma cena em planos recortados da foto,
// que se movem separados só com transform e opacity. Recortes gerados por planos.py.
window.FotoPlanos = function (caixa, img, logo) {
  var d = document, cx = d.createElement("div"), api = { pronta: false }, falta = 4, P = [], F = [];
  function chegou() { if (!--falta) { api.pronta = true; } }
  function plano(src, prof) {
    var i = d.createElement("img"); i.alt = ""; i.onload = i.onerror = chegou; i.src = src; cx.appendChild(i); P.push([i, prof]);
  }
  cx.className = "planos";
  plano("img/cover2-fundo.webp", .12);
  var fx = d.createElement("div"); fx.className = "feixes";
  for (var n = 0; n < 3; n++) { F.push(d.createElement("i")); fx.appendChild(F[n]); }
  cx.appendChild(fx);
  plano("img/cover2-pessoa.webp", .5); plano("img/cover2-frente.webp", .8);
  var aceso = d.createElement("img"); aceso.className = "aceso"; aceso.alt = ""; aceso.onload = aceso.onerror = chegou; aceso.src = "img/logo-luz.webp"; logo.appendChild(aceso);
  caixa.insertBefore(cx, img.nextSibling);
  api.desenha = function (s) {
    if (!api.pronta) return;
    var W = P[0][0].offsetWidth, en = Math.exp(-s.h * 2.4), luz = Math.min(1, s.luz);
    P.forEach(function (o, i) {
      var k = o[1] - .42, z = s.zoom + s.tensao * k + (i ? .03 : .08) + Math.sin(s.t * .8) * k * .07;
      o[0].style.transform = "translate3d(" + (-s.x * k * W * 2.4).toFixed(2) + "px," + (-s.y * k * W * 2).toFixed(2) + "px,0) scale(" + z.toFixed(4) + ")" + (i === 2 ? " rotate(" + (en * Math.sin(s.h * 30) * .5 + Math.sin(s.t * 1.1) * .3).toFixed(3) + "deg)" : "");
    });
    F[0].style.transform = "rotate(" + (24 + Math.sin(s.t * .8) * 30).toFixed(2) + "deg)";
    F[1].style.transform = "rotate(" + (-12 + Math.sin(s.t * .7 + 1) * 30).toFixed(2) + "deg)";
    F[2].style.transform = "rotate(" + (Math.sin(s.t * .6 + 2) * 42).toFixed(2) + "deg)";
    fx.style.opacity = (.55 + s.bate * .45).toFixed(3);
    cx.style.opacity = luz.toFixed(3);
    var op = Math.max(0, Math.min(1, 2.6 - s.p * 3.2));
    logo.style.opacity = (op * luz).toFixed(3);
    logo.style.transform = "translate3d(" + (-s.x * 260).toFixed(2) + "px," + (-s.y * 260).toFixed(2) + "px,0) scale(" + (1 + s.p * s.p * 2 + en * Math.sin(s.h * 22) * .012 + s.bate * .016).toFixed(4) + ")";
    aceso.style.opacity = ((.45 + .55 * s.bate) * (.35 + .65 * s.enche)).toFixed(3);
    caixa.classList.add("plana");
  };
  return api;
};
