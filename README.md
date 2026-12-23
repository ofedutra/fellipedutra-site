# Fonte do site fellipedutra.com

Esta branch (`fonte`) guarda o código-fonte que gera o site. Ela **não é publicada**: o site vem só da branch `main`.

## Arquivos
- `body.html`: toda a página (estilo, estrutura e JavaScript) em um arquivo só.
- `build.py`: junta tudo e gera `index.html`, `config.js` e a versão da prévia. Aqui ficam a lista de artistas, as fotos, o enquadramento, a ordem e os álbuns do streaming.
- `head.py`: título, descrição, prévia do link, ícones e dados para o Google.
- `csp.py`: política de segurança (CSP) com os hashes calculados sozinhos a cada build.

## Como gerar o site
1. Clone o repositório inteiro (o `build.py` lê o histórico da `main`, commit `ae4a9e2`).
2. Coloque estes arquivos em uma pasta fora do site e rode:
   `SITE_REPO=/caminho/do/clone/ python3 build.py`
3. Copie `index.html` (saída `repo_index.html`) e `config.js` para a raiz do clone, na branch de rascunho.
4. Teste, commite no rascunho e só depois passe para a `main`.

## Regras
- Nada vai para a `main` sem o aval do dono.
- Depois de mudar o `body.html`, o build recalcula o CSP. Não edite o `index.html` à mão.
