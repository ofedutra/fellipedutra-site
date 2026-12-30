// Foto da abertura em 2.5D: um mapa de profundidade (R), o prato (G) e o fundo (B)
// deixam o shader mover cada plano separado, balançar o prato e passar luz por trás.
window.FotoViva = function (caixa, img) {
  var cv = document.createElement("canvas"), gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  var VS = "attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}";
  var FS = [
    "precision highp float;varying vec2 v;uniform sampler2D foto,mapa;uniform vec2 res,pos,par,toque;uniform float t,zoom,luz,bate,h,tensao;",
    "const vec2 F=vec2(1200.,1798.);const vec2 C=vec2(.62,.165);const vec2 ROSTO=vec2(.55,.52);",
    "float feixe(vec2 p,vec2 o,float a,float l){vec2 d=p-o;float g=atan(d.x,d.y)-a;return exp(-g*g/(l*l))*smoothstep(1.9,.1,length(d));}",
    "float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}",
    "void main(){",
    "float e=max(res.x/F.x,res.y/F.y);vec2 vis=res/(F*e);vec2 u=(1.-vis)*pos+v*vis;",
    "u=ROSTO+(u-ROSTO)/zoom;",
    "float en=exp(-h*2.4);vec2 q=(u-toque)*vec2(1.,F.y/F.x);float r=length(q);float anel=exp(-pow((r-h*1.1)*9.,2.))*en;u-=normalize(q+1e-4)*anel*.012;",
    "vec2 o=vec2(0.);for(int i=0;i<10;i++){float d=texture2D(mapa,u+o).r;o=mix(o,-(par+(u-ROSTO)*tensao)*(d-.42),.5);}",
    "u+=o;",
    "vec3 m=texture2D(mapa,u).rgb;float w=m.g*(en*sin(h*30.)*.03+sin(t*1.1)*.004);vec2 k=(u-C)*vec2(1.,F.y/F.x);u+=vec2(-k.y,k.x*F.x/F.y)*w+vec2(0.,m.g*en*sin(h*30.+1.)*.006);",
    "float s=.0012+en*.005;vec3 c=vec3(texture2D(foto,u+vec2(s,0.)).r,texture2D(foto,u).g,texture2D(foto,u-vec2(s,0.)).b);",
    "float fundo=m.b;vec2 p=vec2(u.x,u.y*F.y/F.x);",
    "vec3 L=vec3(1.,.13,.58)*feixe(p,vec2(1.02,.2),-.5+sin(t*.55)*.42,.13);",
    "L+=vec3(.12,.45,1.)*feixe(p,vec2(.12,.1),.22+sin(t*.47+1.)*.4,.12);",
    "L+=vec3(.6,.3,1.)*feixe(p,vec2(.6,-.1),sin(t*.36+2.)*.7,.09);",
    "L+=vec3(.4,.88,1.)*feixe(p,vec2(1.1,.3),-.95+sin(t*.8+4.)*.3,.05)*.8;",
    "c+=L*(.2+fundo*.95)*(.6+bate*.8)*(1.-c*.5);",
    "c+=c*m.g*(en*.9+bate*.1);",
    "vec2 g=vec2(p.x*26.+sin(t*.3)*.6,p.y*26.+t*.5);vec2 id=floor(g);float n=rnd(id);vec2 f=fract(g)-.5-(vec2(n,rnd(id+7.))-.5)*.7;c+=smoothstep(.075,0.,length(f))*step(.9,n)*(.2+.8*(L.r+L.b))*(.5+.5*sin(t*1.7+n*40.))*(.08+.7*fundo);",
    "vec2 z=(u-ROSTO)*vec2(1.,F.y/F.x);c*=1.+.4*exp(-dot(z,z)*14.);c*=luz;c+=(rnd(v*res+fract(t))-.5)*.025;gl_FragColor=vec4(c,1.);}"
  ].join("\n");
  function sh(tipo, src) { var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var U = {};
  function inicia() {
    var P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return false;
    gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(P, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ["foto", "mapa", "res", "pos", "par", "toque", "t", "zoom", "luz", "bate", "h", "tensao"].forEach(function (n) { U[n] = gl.getUniformLocation(P, n); });
    return true;
  }
  if (!inicia()) return null;
  function tex(i, im) {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
  }
  var api = { pronta: false, tela: cv };
  var mapa = new Image(), falta = 2;
  function texturas() { tex(0, img); tex(1, mapa); gl.uniform1i(U.foto, 0); gl.uniform1i(U.mapa, 1); api.pronta = true; }
  function chegou() { if (!--falta) try { texturas(); } catch (e) { api.pronta = false; } }
  mapa.onload = chegou; mapa.src = "img/cover2-mapa.png";
  if (img.complete && img.naturalWidth) chegou(); else img.addEventListener("load", chegou);
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); api.pronta = false; caixa.classList.remove("viva"); });
  cv.addEventListener("webglcontextrestored", function () { if (inicia()) { cv.width = 0; mede(); if (falta < 1) texturas(); } });
  function mede() {
    var k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.2e6 / Math.max(1, caixa.clientWidth * caixa.clientHeight))), l = Math.round(caixa.clientWidth * k), al = Math.round(caixa.clientHeight * k);
    if (cv.width !== l || cv.height !== al) { cv.width = l; cv.height = al; gl.viewport(0, 0, l, al); }
  }
  addEventListener("resize", mede);
  caixa.insertBefore(cv, img.nextSibling); mede();
  api.desenha = function (s) {
    if (!api.pronta) return;
    gl.uniform2f(U.res, cv.width, cv.height); gl.uniform2f(U.pos, .5, s.py); gl.uniform2f(U.par, s.x, s.y); gl.uniform2f(U.toque, s.tx, s.ty);
    gl.uniform1f(U.t, s.t); gl.uniform1f(U.zoom, s.zoom); gl.uniform1f(U.luz, s.luz); gl.uniform1f(U.bate, s.bate); gl.uniform1f(U.h, s.h); gl.uniform1f(U.tensao, s.tensao);
    gl.drawArrays(gl.TRIANGLES, 0, 3); caixa.classList.add("viva");
  };
  return api;
};
