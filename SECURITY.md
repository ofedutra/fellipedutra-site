# Segurança

Este repositório é o site público https://fellipedutra.com (página de links de Fellipe Dutra).

## Como avisar sobre um problema
Mande uma mensagem direta no Instagram https://www.instagram.com/ofedutra com o assunto "Segurança".
Não abra issue pública com detalhes de uma falha.

## O que o site faz e não faz
- Páginas estáticas no GitHub Pages, sem login. O banco (Supabase, em São Paulo) guarda só três coisas: curtidas, mensagens para os artistas e a lista de espera de `/partitura`.
- A chave que aparece no código é pública. Com ela dá para enviar, mas não para ler a lista de espera nem as mensagens ainda não aprovadas.
- A conversa do Agendamento acontece no aparelho do visitante e só sai dele quando ele envia pelo WhatsApp ou Instagram. O pedido de aula abre um formulário do Google.
- Visitas contadas com GoatCounter, sem cookies. Terceiros: Spotify, YouTube (sem cookies até dar o play) e Google Formulários.
- Política de conteúdo (CSP) limita de onde o navegador aceita scripts, imagens, vídeos e quadros.
- Dados pessoais: https://fellipedutra.com/privacidade

## Regras do repositório
- Nada de senhas, chaves ou tokens no código. A varredura de segredos do GitHub e a checagem automática em `.github/workflows` barram isso.
- Publicação só pela branch `main`, depois da aprovação do dono.
