# guia-reforma-tributaria
## Gerar o HTML único para envio

O projeto fica dividido em `index.html`, `css/`, `js/` e `assets/` para facilitar a manutenção.
Para enviar ao mantenedor do site, gere uma versão em um único arquivo:

```
node scripts/gerar-html-unico.mjs
```

O arquivo sai em `dist/guia-reforma-tributaria.html`, com CSS, JS e imagens embutidos
(as imagens viram base64). Só as fontes do Google Fonts continuam sendo carregadas da internet.
A pasta `dist/` não vai para o repositório.
