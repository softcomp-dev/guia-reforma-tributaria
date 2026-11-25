#!/usr/bin/env node
/*
 * Gera uma versão do guia em um único arquivo HTML, para envio ao mantenedor do site.
 *
 * - CSS de <link rel="stylesheet" href="css/..."> vira <style> embutido.
 * - JS de <script src="js/..."> vira <script> embutido.
 * - Imagens locais (src/href em assets/) viram data URI em base64.
 * - Recursos externos (Google Fonts, links para sites) ficam como estão.
 *
 * Uso: node scripts/gerar-html-unico.mjs
 * Saída: dist/guia-reforma-tributaria.html
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pastaSaida = join(raiz, 'dist');
const arquivoSaida = join(pastaSaida, 'guia-reforma-tributaria.html');

const tiposMime = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
};

const ehLocal = (caminho) => !/^(https?:|data:|\/\/|#|mailto:)/i.test(caminho);

function lerLocal(caminho) {
  const completo = join(raiz, caminho);
  if (!existsSync(completo)) {
    throw new Error(`Arquivo referenciado não encontrado: ${caminho}`);
  }
  return completo;
}

const cacheDataUri = new Map();
function paraDataUri(caminho) {
  if (cacheDataUri.has(caminho)) return cacheDataUri.get(caminho);
  const mime = tiposMime[extname(caminho).toLowerCase()];
  if (!mime) throw new Error(`Tipo de arquivo sem MIME conhecido: ${caminho}`);
  const base64 = readFileSync(lerLocal(caminho)).toString('base64');
  const uri = `data:${mime};base64,${base64}`;
  cacheDataUri.set(caminho, uri);
  return uri;
}

// Embute url(...) locais dentro do CSS (caminhos relativos à pasta do arquivo CSS).
function embutirUrlsCss(css, pastaCss) {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (trecho, aspas, url) => {
    if (!ehLocal(url)) return trecho;
    const relativo = join(pastaCss, url).replace(/\\/g, '/');
    return `url("${paraDataUri(relativo)}")`;
  });
}

let html = readFileSync(join(raiz, 'index.html'), 'utf8');

// 1. Folhas de estilo locais
html = html.replace(/<link\s+rel="stylesheet"\s+href="([^"]+)"\s*>/g, (trecho, href) => {
  if (!ehLocal(href)) return trecho;
  const css = embutirUrlsCss(readFileSync(lerLocal(href), 'utf8'), dirname(href));
  return `<style>\n${css.replace(/<\/style/gi, '<\\/style')}\n</style>`;
});

// 2. Scripts locais
html = html.replace(/<script\s+src="([^"]+)"\s*><\/script>/g, (trecho, src) => {
  if (!ehLocal(src)) return trecho;
  const js = readFileSync(lerLocal(src), 'utf8');
  return `<script>\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>`;
});

// 3. Imagens e favicon locais
html = html.replace(/\b(src|href)="(assets\/[^"]+)"/g, (trecho, atributo, caminho) => {
  return `${atributo}="${paraDataUri(caminho)}"`;
});

// Confere se sobrou alguma referência local a css/, js/ ou assets/.
const restantes = html.match(/\b(?:src|href)="(?:css|js|assets)\/[^"]*"/g);
if (restantes) {
  throw new Error(`Referências locais não embutidas:\n${restantes.join('\n')}`);
}

mkdirSync(pastaSaida, { recursive: true });
// A pasta dist/ é gerada; o .gitignore interno evita que ela vá para o repositório.
writeFileSync(join(pastaSaida, '.gitignore'), '*\n');
writeFileSync(arquivoSaida, html, 'utf8');

const tamanhoMb = (Buffer.byteLength(html) / 1024 / 1024).toFixed(2);
console.log(`Gerado: ${arquivoSaida} (${tamanhoMb} MB)`);
