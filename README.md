# Controle Financeiro by Porto

App financeiro estatico para uso local ou publicacao no GitHub Pages.

## Como abrir localmente

Abra o arquivo `ABRIR_APP.html` ou `index.html` no navegador.

Nao abra `app.js` diretamente. Se ele for aberto com duplo clique, ele mostra apenas um aviso. O aplicativo principal fica em `app.mjs` e e carregado pelo navegador.

Acesso demo:

- E-mail: `admin@demo.com`
- Senha: `admin123`

## Como publicar no GitHub Pages

1. Crie um repositorio no GitHub.
2. Envie estes arquivos para a raiz do repositorio:
   - `ABRIR_APP.html`
   - `index.html`
   - `styles.css`
   - `app.js`
   - `app.mjs`
   - `.nojekyll`
3. No GitHub, abra `Settings`.
4. Entre em `Pages`.
5. Em `Build and deployment`, escolha:
   - Source: `Deploy from a branch`
   - Branch: `main`
   - Folder: `/root`
6. Salve e aguarde alguns minutos.
7. Abra o link mostrado em `Visit site`.

## Se der erro ao abrir

- Erro 404: confirme que o arquivo se chama exatamente `index.html` e esta na raiz da fonte publicada.
- Tela branca: confirme que `app.mjs` e `styles.css` tambem foram enviados para a mesma pasta do `index.html`.
- Alteracao nao aparece: aguarde alguns minutos e limpe o cache do navegador.
- Repositorio privado: no plano gratuito, normalmente use repositorio publico para GitHub Pages.

## Importante sobre dados online

O GitHub Pages hospeda apenas arquivos estaticos. Ele nao salva dados em banco online nem envia e-mail real.

Nesta versão, os dados ficam no navegador de cada pessoa usando `localStorage`. Para vários usuários acessarem os mesmos dados de computadores diferentes, será necessário conectar um backend e uma base de dados online.
