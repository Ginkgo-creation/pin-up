// Pequeño servidor para probar la app en el PC: node servidor-local.js  →  http://127.0.0.1:8090
const http = require('http');
const fs = require('fs');
const path = require('path');

const RAIZ = __dirname;
const PUERTO = 8090;
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.gz': 'application/gzip', '.webmanifest': 'application/manifest+json', '.json': 'application/json'
};

http.createServer((req, res) => {
  let ruta = decodeURIComponent(req.url.split('?')[0]);
  if (ruta.endsWith('/')) ruta += 'index.html';
  const archivo = path.normalize(path.join(RAIZ, ruta));
  if (!archivo.startsWith(RAIZ) || !TIPOS[path.extname(archivo)]) { res.writeHead(404); return res.end(); }
  fs.readFile(archivo, (err, datos) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)], 'Cache-Control': 'no-cache' });
    res.end(datos);
  });
}).listen(PUERTO, '127.0.0.1', () => console.log('Pin Up! en http://127.0.0.1:' + PUERTO));
