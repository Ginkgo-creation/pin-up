/* Lectura y escritura de archivos Excel (.xlsx) sin librería externa.
   - crearXlsx(hojas): genera un archivo Excel con varias hojas.
   - leerHojaXlsx(archivo, nombreHoja): devuelve las filas de una hoja. */
(function () {
  'use strict';

  // ---------- ZIP (sin compresión) ----------
  const TABLA_CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = TABLA_CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function crearZip(archivos) {
    const enc = new TextEncoder();
    const partes = [];
    const central = [];
    let offset = 0;
    const ahora = new Date();
    const hora = (ahora.getHours() << 11) | (ahora.getMinutes() << 5) | (ahora.getSeconds() >> 1);
    const fecha = ((ahora.getFullYear() - 1980) << 9) | ((ahora.getMonth() + 1) << 5) | ahora.getDate();

    for (const a of archivos) {
      const nombre = enc.encode(a.nombre);
      const datos = typeof a.contenido === 'string' ? enc.encode(a.contenido) : a.contenido;
      const crc = crc32(datos);

      const cab = new DataView(new ArrayBuffer(30));
      cab.setUint32(0, 0x04034b50, true);
      cab.setUint16(4, 20, true);
      cab.setUint16(6, 0x0800, true);
      cab.setUint16(8, 0, true);
      cab.setUint16(10, hora, true);
      cab.setUint16(12, fecha, true);
      cab.setUint32(14, crc, true);
      cab.setUint32(18, datos.length, true);
      cab.setUint32(22, datos.length, true);
      cab.setUint16(26, nombre.length, true);
      cab.setUint16(28, 0, true);
      partes.push(new Uint8Array(cab.buffer), nombre, datos);

      const cd = new DataView(new ArrayBuffer(46));
      cd.setUint32(0, 0x02014b50, true);
      cd.setUint16(4, 20, true);
      cd.setUint16(6, 20, true);
      cd.setUint16(8, 0x0800, true);
      cd.setUint16(10, 0, true);
      cd.setUint16(12, hora, true);
      cd.setUint16(14, fecha, true);
      cd.setUint32(16, crc, true);
      cd.setUint32(20, datos.length, true);
      cd.setUint32(24, datos.length, true);
      cd.setUint16(28, nombre.length, true);
      cd.setUint32(42, offset, true);
      central.push(new Uint8Array(cd.buffer), nombre);

      offset += 30 + nombre.length + datos.length;
    }
    const tamCentral = central.reduce((s, p) => s + p.length, 0);
    const fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true);
    fin.setUint16(8, archivos.length, true);
    fin.setUint16(10, archivos.length, true);
    fin.setUint32(12, tamCentral, true);
    fin.setUint32(16, offset, true);
    return new Blob([...partes, ...central, new Uint8Array(fin.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  // ---------- Escritura XLSX ----------
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

  function columna(i) {
    let s = '';
    i++;
    while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); }
    return s;
  }

  function hojaXml(filas, anchos) {
    let cols = '';
    if (anchos && anchos.length) {
      cols = '<cols>' + anchos.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>';
    }
    const cuerpo = filas.map((fila, r) => {
      const celdas = fila.map((v, c) => {
        if (v === null || v === undefined || v === '') return '';
        const ref = columna(c) + (r + 1);
        const estilo = r === 0 ? ' s="1"' : '';
        if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${estilo}><v>${v}</v></c>`;
        return `<c r="${ref}" t="inlineStr"${estilo}><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
      }).join('');
      return `<row r="${r + 1}">${celdas}</row>`;
    }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      (filas.length > 1 ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : '') +
      cols + `<sheetData>${cuerpo}</sheetData></worksheet>`;
  }

  /* hojas: [{ nombre, filas: [[...]], anchos: [..], oculta: bool }] */
  function crearXlsx(hojas) {
    const archivos = [];
    archivos.push({ nombre: '[Content_Types].xml', contenido:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      hojas.map((h, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') +
      '</Types>' });
    archivos.push({ nombre: '_rels/.rels', contenido:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>' });
    archivos.push({ nombre: 'xl/workbook.xml', contenido:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      hojas.map((h, i) => `<sheet name="${esc(h.nombre)}" sheetId="${i + 1}"${h.oculta ? ' state="hidden"' : ''} r:id="rId${i + 1}"/>`).join('') +
      '</sheets></workbook>' });
    archivos.push({ nombre: 'xl/_rels/workbook.xml.rels', contenido:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      hojas.map((h, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
      `<Relationship Id="rId${hojas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
      '</Relationships>' });
    archivos.push({ nombre: 'xl/styles.xml', contenido:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
      '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
      '</styleSheet>' });
    hojas.forEach((h, i) => archivos.push({ nombre: `xl/worksheets/sheet${i + 1}.xml`, contenido: hojaXml(h.filas, h.anchos) }));
    return crearZip(archivos);
  }

  // ---------- Lectura XLSX ----------
  async function descomprimir(datos, metodo) {
    if (metodo === 0) return datos;
    if (metodo !== 8) throw new Error('Formato de compresión no soportado');
    if (typeof DecompressionStream === 'undefined') throw new Error('Este teléfono no puede leer este archivo. Actualiza iOS.');
    const flujo = new Blob([datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(flujo).arrayBuffer());
  }

  async function leerZip(buffer) {
    const v = new DataView(buffer);
    let fin = -1;
    for (let i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 66000); i--) {
      if (v.getUint32(i, true) === 0x06054b50) { fin = i; break; }
    }
    if (fin < 0) throw new Error('El archivo no es un Excel válido');
    const total = v.getUint16(fin + 10, true);
    let p = v.getUint32(fin + 16, true);
    const dec = new TextDecoder();
    const archivos = {};
    for (let n = 0; n < total; n++) {
      const metodo = v.getUint16(p + 10, true);
      const tamComp = v.getUint32(p + 20, true);
      const lenNom = v.getUint16(p + 28, true);
      const lenExtra = v.getUint16(p + 30, true);
      const lenCom = v.getUint16(p + 32, true);
      const offLocal = v.getUint32(p + 42, true);
      const nombre = dec.decode(new Uint8Array(buffer, p + 46, lenNom));
      const lnom = v.getUint16(offLocal + 26, true);
      const lext = v.getUint16(offLocal + 28, true);
      const ini = offLocal + 30 + lnom + lext;
      archivos[nombre] = { metodo, datos: new Uint8Array(buffer, ini, tamComp) };
      p += 46 + lenNom + lenExtra + lenCom;
    }
    return {
      async texto(nombre) {
        const a = archivos[nombre];
        if (!a) return null;
        return dec.decode(await descomprimir(a.datos, a.metodo));
      }
    };
  }

  function textoNodo(nodo) {
    if (!nodo) return '';
    return Array.from(nodo.getElementsByTagName('t')).map((t) => t.textContent).join('');
  }

  /* Devuelve un array de filas (cada fila = array de textos) de la hoja indicada. */
  async function leerHojaXlsx(archivo, nombreHoja) {
    const zip = await leerZip(await archivo.arrayBuffer());
    const parser = new DOMParser();
    const libro = parser.parseFromString(await zip.texto('xl/workbook.xml'), 'application/xml');
    const rels = parser.parseFromString(await zip.texto('xl/_rels/workbook.xml.rels'), 'application/xml');
    const todas = Array.from(libro.getElementsByTagName('sheet'));
    const hoja = nombreHoja ? todas.find((s) => s.getAttribute('name') === nombreHoja) : todas[0];
    if (!hoja) return null;
    const rid = hoja.getAttribute('r:id') || hoja.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const rel = Array.from(rels.getElementsByTagName('Relationship')).find((r) => r.getAttribute('Id') === rid);
    let destino = rel.getAttribute('Target').replace(/^\//, '');
    if (!destino.startsWith('xl/')) destino = 'xl/' + destino;

    let compartidas = [];
    const ss = await zip.texto('xl/sharedStrings.xml');
    if (ss) {
      const d = parser.parseFromString(ss, 'application/xml');
      compartidas = Array.from(d.getElementsByTagName('si')).map(textoNodo);
    }
    const doc = parser.parseFromString(await zip.texto(destino), 'application/xml');
    const filas = [];
    for (const fila of Array.from(doc.getElementsByTagName('row'))) {
      const valores = [];
      for (const c of Array.from(fila.getElementsByTagName('c'))) {
        const ref = c.getAttribute('r') || '';
        const letras = ref.replace(/[0-9]/g, '');
        let col = 0;
        for (const ch of letras) col = col * 26 + (ch.charCodeAt(0) - 64);
        const tipo = c.getAttribute('t');
        let val = '';
        if (tipo === 'inlineStr') val = textoNodo(c.getElementsByTagName('is')[0]);
        else {
          const vn = c.getElementsByTagName('v')[0];
          val = vn ? vn.textContent : '';
          if (tipo === 's') val = compartidas[parseInt(val, 10)] || '';
        }
        valores[Math.max(0, col - 1)] = val;
      }
      filas.push(valores);
    }
    return filas;
  }

  async function nombresHojas(archivo) {
    const zip = await leerZip(await archivo.arrayBuffer());
    const libro = new DOMParser().parseFromString(await zip.texto('xl/workbook.xml'), 'application/xml');
    return Array.from(libro.getElementsByTagName('sheet')).map((s) => s.getAttribute('name'));
  }

  window.Excel = { crearXlsx, leerHojaXlsx, nombresHojas };
})();
