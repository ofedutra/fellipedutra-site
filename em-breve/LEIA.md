# Página "Em breve" (fellipedutra.com)
Fontes iguais às publicadas em `main` (sem build). `foto.js` desenha a foto em 2.5D e o painel do logo; `soon.js` cuida de batida, rolagem e saída.
`mapa.py` gera `img/cover2-mapa.png` a partir de `img/cover2.jpg` (rodar na raiz do site).
`gera-logo-luz.py` gera `img/logo-luz.webp`, o logo aceso usado nas duas páginas.
O /portifolio não tem mais abertura: o quadro `.sai` precisa ser igual à capa dele (`.tlogo` e `.cvid.ph` em `body.html`).
`ingresso.py` gera as peças de papel do ingresso, `img/ingresso-*` (rodar na raiz do site).
`planos.py` gera `img/cover2-fundo|pessoa|frente.webp` e `img/facho-*.webp`, a cena que se move quando o navegador não tem aceleração gráfica (`FotoPlanos` em foto.js). Testar sempre também sem WebGL.
