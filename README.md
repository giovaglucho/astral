# Astral

App personal (PWA estática). La versión publicada en `docs/` está **cifrada** (AES-256-GCM, clave derivada con PBKDF2) y se descifra en el navegador al ingresar la clave.

- `docs/index.html`: app cifrada + pantalla de ingreso.
- `src.enc`: código fuente cifrado (misma clave).
- `scripts/crypt.mjs`: `ASTRAL_PW='…' node scripts/crypt.mjs build | pack | unpack`.

Los datos que cargues en la app se guardan solo en tu navegador (localStorage).
