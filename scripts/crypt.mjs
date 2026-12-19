// Uso: ASTRAL_PW='clave' node scripts/crypt.mjs build|pack|unpack
// - build:  src/  ->  docs/index.html  (app completa CIFRADA con AES-256-GCM + PBKDF2)
// - pack:   src/  ->  src.enc          (código fuente cifrado, para versionar sin exponer datos)
// - unpack: src.enc -> src/
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { webcrypto as crypto } from 'node:crypto';
const ITER = 600000, b64 = b => Buffer.from(b).toString('base64');
const norm = s => s.trim().replace(/\s+/g, ' ').toUpperCase();
const pw = process.env.ASTRAL_PW; if (!pw) { console.error('Falta ASTRAL_PW'); process.exit(1); }
async function key(salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(norm(pw)), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
async function enc(buf) { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(salt), buf)); return { s: b64(salt), i: b64(iv), c: b64(ct) }; }
const cmd = process.argv[2];
if (cmd === 'build') {
  const r = f => readFileSync('src/' + f, 'utf8');
  const order = ['astronomy.min', 'natal', 'guia', 'astro', 'core', 'v_hoy', 'v_plan', 'v_mapa', 'sync', 'main'];
  const icon = 'data:image/svg+xml;base64,' + b64(readFileSync('src/icon.svg'));
  let html = r('index.html').replace('<link rel="stylesheet" href="css/styles.css">', () => '<style>' + r('css/styles.css') + '</style>')
    .replace(/<link rel="manifest"[^>]*>\n?/, '').replace('href="icon.svg"', `href="${icon}"`)
    .replace(/<script src="js\/[^"]+"><\/script>\n?/g, '');
  const js = '<script>window.__ENC=true;</script>' + order.map(f => '<script>' + r(`js/${f}.js`).replace(/<\/script/gi, '<\\/script') + '</script>').join('\n');
  html = html.replace('</body>', () => js + '\n</body>');
  const o = await enc(new TextEncoder().encode(html));
  const gate = readFileSync('scripts/gate.html', 'utf8').replace('__DATA__', () => JSON.stringify(o)).replace('__ITER__', () => ITER);
  mkdirSync('docs', { recursive: true }); writeFileSync('docs/index.html', gate); writeFileSync('docs/.nojekyll', '');
  console.log('docs/index.html', (gate.length / 1024).toFixed(0) + ' KB');
} else if (cmd === 'pack') {
  execSync('tar czf /tmp/astral-src.tgz src', { stdio: 'inherit' });
  writeFileSync('src.enc', JSON.stringify(await enc(readFileSync('/tmp/astral-src.tgz')))); rmSync('/tmp/astral-src.tgz'); console.log('src.enc listo');
} else if (cmd === 'unpack') {
  if (existsSync('src')) { console.error('src/ ya existe'); process.exit(1); }
  const o = JSON.parse(readFileSync('src.enc', 'utf8')), d = x => Uint8Array.from(Buffer.from(x, 'base64'));
  const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d(o.i) }, await key(d(o.s)), d(o.c));
  writeFileSync('/tmp/astral-src.tgz', Buffer.from(buf)); execSync('tar xzf /tmp/astral-src.tgz', { stdio: 'inherit' }); rmSync('/tmp/astral-src.tgz'); console.log('src/ restaurado');
} else console.log('Comandos: build | pack | unpack');
