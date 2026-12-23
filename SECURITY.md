# Segurança

Este repositório é o site público https://fellipedutra.com (página de links de Fellipe Dutra).

## Como avisar sobre um problema
Mande uma mensagem direta no Instagram https://www.instagram.com/ofedutra com o assunto "Segurança".
Não abra issue pública com detalhes de uma falha.

## O que o site faz e não faz
- É uma página estática: sem servidor, sem banco de dados, sem login.
- Não guarda nem envia o que o visitante digita. Nome, data e local viram texto de mensagem que abre no WhatsApp ou no Instagram do próprio visitante.
- Sem cookies, sem rastreadores. As fontes são servidas pelo próprio site.
- Terceiros: player do Spotify, miniaturas do YouTube e capas de álbum do Spotify.
- Política de conteúdo (CSP) limita de onde o navegador aceita scripts, imagens, vídeos e quadros.

## Regras do repositório
- Nada de senhas, chaves ou tokens no código. A varredura de segredos do GitHub e a checagem automática em `.github/workflows` barram isso.
- Publicação só pela branch `main`, depois da aprovação do dono.
