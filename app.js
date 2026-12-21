/* Pin Up! — gestión de pedidos y entregas de pines.
   Todo se guarda en el teléfono (localStorage). */
(function () {
  'use strict';

  // =====================================================================
  // Constantes
  // =====================================================================
  const CLAVE = 'mispines.datos.v1';
  const ESTADOS = [
    { id: 'coordinar', nombre: 'Por coordinar' },
    { id: 'faltahora', nombre: 'Falta hora' },
    { id: 'confirmado', nombre: 'Confirmado' },
    { id: 'entregado', nombre: 'Entregado' },
    { id: 'cancelado', nombre: 'Cancelado' }
  ];
  const COLOR = { coordinar: '#6b7280', faltahora: '#ea580c', confirmado: '#2563eb', entregado: '#16a34a', cancelado: '#dc2626' };
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const ORDEN_DIAS = [1, 2, 3, 4, 5, 6, 0];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  const MENSAJES_BASE = {
    propuesta: '¡Hola {cliente}! 😊 Gracias por tu pedido de pines:\n{pines}\nTotal: {total}\n\n¿Cuándo te queda bien la entrega? Tengo estos horarios disponibles:\n{horarios}\n\nRespóndeme con el que prefieras 🙌',
    confirmacion: '¡Hola {cliente}! ✅ Te confirmo la entrega de tus pines:\n📅 {fecha}\n🕒 {hora}\n📍 {lugar}\n\n{pines}\nTotal: {total}\n{estado_pago}\n\n¡Nos vemos!',
    recordatorio: '¡Hola {cliente}! 👋 Te recuerdo que hoy nos vemos a las {hora} en {lugar} para entregarte tus pines 📌\n{pines}\n{estado_pago}',
    cobro: '¡Hola {cliente}! 😊 Te escribo por el pago de tus pines:\n{pines}\nTotal: {total}\n\n¿Me confirmas cuándo puedes realizar el pago? ¡Gracias!'
  };
  const NOMBRES_MENSAJES = {
    propuesta: 'Proponer horarios',
    confirmacion: 'Confirmar la entrega',
    recordatorio: 'Recordatorio del día',
    cobro: 'Recordar el pago'
  };

  // Dibujos del tema (perrito, balón, huella)
  const SVG_PERRO = `<svg class="mascota" viewBox="0 0 120 120" aria-hidden="true">
    <ellipse cx="60" cy="112" rx="32" ry="5" fill="#000" opacity=".08"/>
    <path d="M32 38C13 40 8 78 22 87c10 4 15-16 17-31Z" fill="#8a5a2b"/>
    <path d="M88 38c19 2 24 40 10 49-10 4-15-16-17-31Z" fill="#8a5a2b"/>
    <ellipse cx="60" cy="60" rx="32" ry="30" fill="#e9b97c"/>
    <ellipse cx="60" cy="77" rx="19" ry="14" fill="#fbe6c8"/>
    <circle cx="48" cy="56" r="4.6" fill="#1f2937"/><circle cx="72" cy="56" r="4.6" fill="#1f2937"/>
    <circle cx="49.6" cy="54.4" r="1.5" fill="#fff"/><circle cx="73.6" cy="54.4" r="1.5" fill="#fff"/>
    <ellipse cx="60" cy="69.5" rx="6.5" ry="4.8" fill="#1f2937"/>
    <path d="M60 74v5m-8 1q8 6 16 0" stroke="#1f2937" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M56.5 82.5q3.5 8 7 0Z" fill="#f472b6"/>
    <path d="M33 92q27 13 54 0" stroke="#1b6b3a" stroke-width="7" fill="none" stroke-linecap="round"/>
    <circle cx="60" cy="100" r="7.5" fill="#f2b705"/><circle cx="60" cy="100" r="4.6" fill="#fff"/>
    <path d="M60 97.4l2.4 1.8-.9 2.9h-3l-.9-2.9Z" fill="#14432a"/>
  </svg>`;
  const SVG_BALON = `<svg class="ico-tema" viewBox="-12 -12 24 24" aria-hidden="true"><g stroke="#1b6b3a" stroke-linecap="round" fill="none">
    <circle r="10.5" stroke-width="1.6"/><path d="M0-4.3 4.1-1.3 2.5 3.5h-5L-4.1-1.3Z" fill="#1b6b3a" stroke-width="1"/>
    <path d="M0-4.3V-10.4M4.1-1.3 9.9-3.2M2.5 3.5 6.1 8.4M-2.5 3.5-6.1 8.4M-4.1-1.3-9.9-3.2" stroke-width="1.4"/></g></svg>`;
  const SVG_HUELLA = `<svg class="ico-tema" viewBox="-16 -20 32 34" aria-hidden="true"><g fill="#8a5a2b">
    <ellipse cx="0" cy="6" rx="10" ry="8"/><ellipse cx="-10" cy="-6" rx="3.8" ry="5"/><ellipse cx="-3.6" cy="-12" rx="3.8" ry="5"/>
    <ellipse cx="3.6" cy="-12" rx="3.8" ry="5"/><ellipse cx="10" cy="-6" rx="3.8" ry="5"/></g></svg>`;
  const vacio = (svg, texto) => `<div class="vacio">${svg}${texto}</div>`;

  // =====================================================================
  // Utilidades
  // =====================================================================
  const $ = (s) => document.querySelector(s);
  const h = (s) => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (p) => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? 0 : n; };

  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function hoyISO() { return iso(new Date()); }
  function aFecha(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function sumarDias(s, n) { const d = aFecha(s); d.setDate(d.getDate() + n); return iso(d); }
  function lunesDe(s) { const d = aFecha(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); }
  function fechaCorta(s) { if (!s) return 'Sin fecha'; const d = aFecha(s); return DIAS_CORTOS[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1); }
  function fechaLarga(s) { const d = aFecha(s); return cap(DIAS[d.getDay()]) + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()]; }
  function dinero(n) {
    n = Math.round((n || 0) * 100) / 100;
    return (Number.isInteger(n) ? String(n) : n.toFixed(2)) + ' ' + (D.ajustes.moneda || 'Bs');
  }
  function nombreEstado(id) { const e = ESTADOS.find((x) => x.id === id); return e ? e.nombre : id; }

  /* Mensaje flotante. Con «deshacer», muestra un botón «Deshacer» durante 6 segundos. */
  function aviso(msg, deshacer) {
    const a = $('#aviso');
    a.innerHTML = `<span>${h(msg)}</span>` + (deshacer ? '<button type="button" class="deshacer">Deshacer</button>' : '');
    a.classList.toggle('con-accion', !!deshacer);
    if (deshacer) a.querySelector('.deshacer').onclick = () => { a.classList.remove('visible'); deshacer(); };
    a.classList.add('visible');
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => a.classList.remove('visible'), deshacer ? 6000 : 2600);
  }

  /* Ejecuta un cambio rápido y ofrece «Deshacer» (vuelve exactamente al estado anterior). */
  function conDeshacer(msg, accion) {
    const antes = JSON.stringify(D);
    accion();
    guardar();
    if (hojaActual && !hojaActual.confirmarCierre) refrescarHoja();
    render();
    aviso(msg, () => {
      D = normalizar(JSON.parse(antes));
      guardar();
      if (hojaActual && !hojaActual.confirmarCierre) refrescarHoja();
      render();
      aviso('Cambio deshecho');
    });
  }

  // =====================================================================
  // Datos
  // =====================================================================
  function estadoVacio() {
    return {
      version: 1,
      categorias: [],
      pines: [],
      lugares: [],
      disponibilidad: [],
      pedidos: [],
      ajustes: { moneda: 'Bs', repartidorNombre: '', repartidorTelefono: '', ultimoRespaldo: null, importadoExcel: false },
      mensajes: Object.assign({}, MENSAJES_BASE)
    };
  }
  function normalizar(d) {
    const v = estadoVacio();
    d = d && typeof d === 'object' ? d : {};
    for (const k of Object.keys(v)) if (d[k] === undefined) d[k] = v[k];
    d.ajustes = Object.assign({}, v.ajustes, d.ajustes);
    d.mensajes = Object.assign({}, MENSAJES_BASE, d.mensajes);
    d.pedidos.forEach((p) => { if (!p.items) p.items = {}; });
    return d;
  }
  function cargar() {
    try { const t = localStorage.getItem(CLAVE); if (t) return normalizar(JSON.parse(t)); } catch (e) { /* datos dañados */ }
    return normalizar(null);
  }
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(D)); }
    catch (e) { alert('No se pudo guardar en el teléfono: ' + e.message); }
  }

  let D = cargar();
  const ui = {
    tab: 'hoy', semana: lunesDe(hoyISO()), diaSel: hoyISO(), filtro: 'activos', busqueda: '',
    propSel: new Set(), horDias: new Set(),
    msg: null,            // hoja de mensaje: { id, tipo, texto }
    rutaDia: hoyISO(),    // día mostrado en «Ruta del día»
    ronda: null,          // recordatorios uno por uno: { ids, i }
    recibir: {},          // cantidades de la recepción de mercadería
    buscaCliente: ''
  };

  const pin = (id) => D.pines.find((x) => x.id === id);
  const cat = (id) => D.categorias.find((x) => x.id === id);
  const lugar = (id) => D.lugares.find((x) => x.id === id);
  const pedido = (id) => D.pedidos.find((x) => x.id === id);
  const pinesVisibles = () => D.pines.filter((p) => !p.archivado);
  const activo = (p) => p.estado !== 'entregado' && p.estado !== 'cancelado';

  // =====================================================================
  // Precios (unidad + lotes por categoría, se elige siempre el más barato)
  // =====================================================================
  function precioCategoria(c, n) {
    if (n <= 0) return { total: 0, desglose: '', sinPrecio: false };
    const u = num(c.precioUnidad);
    const lotes = (c.lotes || []).map((l) => ({ c: Math.round(num(l.cantidad)), p: num(l.precio) })).filter((l) => l.c > 0 && l.p > 0);
    const INF = Infinity;
    const dp = new Array(n + 1).fill(INF);
    const el = new Array(n + 1).fill(null);
    dp[0] = 0;
    for (let i = 1; i <= n; i++) {
      if (u > 0 && dp[i - 1] + u < dp[i]) { dp[i] = dp[i - 1] + u; el[i] = { c: 1, p: u, unidad: true }; }
      for (const l of lotes) if (l.c <= i && dp[i - l.c] + l.p < dp[i]) { dp[i] = dp[i - l.c] + l.p; el[i] = l; }
    }
    if (dp[n] === INF) return { total: 0, desglose: 'sin precio', sinPrecio: true };
    const cuenta = new Map();
    let i = n;
    while (i > 0) {
      const e = el[i];
      const k = e.unidad ? 'u' : e.c + '|' + e.p;
      if (!cuenta.has(k)) cuenta.set(k, { e, v: 0 });
      cuenta.get(k).v++;
      i -= e.c;
    }
    const partes = [];
    for (const { e, v } of cuenta.values()) {
      if (e.unidad) partes.push(v + ' × ' + dinero(u));
      else partes.push(v + (v > 1 ? ' lotes' : ' lote') + ' de ' + e.c + ' (' + dinero(e.p) + ')');
    }
    return { total: dp[n], desglose: partes.join(' + '), sinPrecio: false };
  }

  function calcular(p) {
    const porCat = {};
    let cantidad = 0;
    for (const [pid, q] of Object.entries(p.items || {})) {
      if (!q) continue;
      const pn = pin(pid);
      const cid = pn ? pn.categoriaId : '?';
      porCat[cid] = (porCat[cid] || 0) + q;
      cantidad += q;
    }
    const lineas = [];
    let total = 0, sinPrecio = false;
    for (const [cid, q] of Object.entries(porCat)) {
      const c = cat(cid) || { nombre: 'Sin categoría', precioUnidad: 0, lotes: [] };
      const r = precioCategoria(c, q);
      total += r.total;
      if (r.sinPrecio) sinPrecio = true;
      lineas.push(Object.assign({ nombre: c.nombre, cantidad: q }, r));
    }
    const especial = p.precioEspecial !== null && p.precioEspecial !== undefined && p.precioEspecial !== '' && !isNaN(Number(p.precioEspecial));
    return { cantidad, lineas, calculado: total, total: especial ? Number(p.precioEspecial) : total, especial, sinPrecio: sinPrecio && !especial };
  }

  const congelado = (p) => p.estado === 'entregado' || p.pagado;
  function totalPedido(p) {
    const c = calcular(p);
    if (c.especial) return c.total;
    if (congelado(p) && p.totalGuardado > 0) return p.totalGuardado;
    return c.total;
  }

  function listaPines(p, sep, prefijo) {
    const orden = D.pines.map((x) => x.id);
    return Object.entries(p.items || {})
      .filter(([, q]) => q > 0)
      .sort((a, b) => orden.indexOf(a[0]) - orden.indexOf(b[0]))
      .map(([pid, q]) => (prefijo || '') + q + ' × ' + (pin(pid) ? pin(pid).nombre : '¿?'))
      .join(sep);
  }

  // =====================================================================
  // Stock: se descuenta cuando un pedido pasa a "Entregado"
  // =====================================================================
  function reservado(pid, excepto) {
    return D.pedidos.filter((p) => activo(p) && p.id !== excepto).reduce((s, p) => s + (p.items[pid] || 0), 0);
  }
  function disponible(pid) { const pn = pin(pid); return (pn ? pn.stock || 0 : 0) - reservado(pid); }
  function moverStock(p, signo) {
    for (const [pid, q] of Object.entries(p.items || {})) {
      const pn = pin(pid);
      if (pn && q) pn.stock = (pn.stock || 0) + signo * q;
    }
  }
  function cambiarEstado(p, nuevo) {
    const antes = congelado(p);
    if (p.estado === 'entregado' && nuevo !== 'entregado') {
      if (p.stockDescontado) moverStock(p, +1);
      p.stockDescontado = false;
      delete p.sinStock;
    }
    if (nuevo === 'entregado' && !p.stockDescontado && !p.sinStock) { moverStock(p, -1); p.stockDescontado = true; }
    p.estado = nuevo;
    if (!antes && congelado(p)) p.totalGuardado = calcular(p).calculado;
  }
  function faltantes() {
    return pinesVisibles().map((pn) => ({ pn, d: disponible(pn.id) })).filter((x) => x.d < 0);
  }

  // =====================================================================
  // WhatsApp
  // =====================================================================
  function telefonoWa(t) {
    let d = String(t || '').replace(/\D/g, '');
    if (d.length === 8) d = '591' + d; // número boliviano sin código de país
    return d;
  }
  function abrirWhatsApp(tel, texto) {
    const n = telefonoWa(tel);
    const url = 'https://wa.me/' + n + '?text=' + encodeURIComponent(texto);
    if (!n) aviso('Sin teléfono: elige el contacto en WhatsApp');
    window.open(url, '_blank');
  }
  function rellenar(plantilla, p, extra) {
    const tot = totalPedido(p);
    const lug = lugar(p.lugarId);
    const vars = {
      cliente: p.cliente || '',
      fecha: p.fecha ? fechaLarga(p.fecha) : '(por definir)',
      hora: p.hora || '(por definir)',
      lugar: lug ? lug.nombre : '(por definir)',
      pines: listaPines(p, '\n', '• '),
      total: dinero(tot),
      estado_pago: p.pagado ? 'Ya está pagado ✅' : 'A pagar en la entrega: ' + dinero(tot),
      horarios: (extra && extra.horarios) || ''
    };
    return plantilla.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  }

  function proximosHorarios(dias) {
    const res = [];
    const ahora = new Date();
    const hhmm = String(ahora.getHours()).padStart(2, '0') + ':' + String(ahora.getMinutes()).padStart(2, '0');
    const hoy = hoyISO();
    for (let i = 0; i <= dias; i++) {
      const f = sumarDias(hoy, i);
      const dw = aFecha(f).getDay();
      D.disponibilidad.filter((s) => s.dia === dw).sort((a, b) => a.desde.localeCompare(b.desde)).forEach((s) => {
        if (i === 0 && s.hasta <= hhmm) return;
        const ocupados = D.pedidos.filter((p) => activo(p) && p.fecha === f && p.hora && p.hora >= s.desde && p.hora < s.hasta).length;
        res.push({ k: f + '|' + s.desde + '|' + s.lugarId, fecha: f, desde: s.desde, hasta: s.hasta, lugarId: s.lugarId, ocupados });
      });
    }
    return res;
  }
  function textoHorario(x) {
    const l = lugar(x.lugarId);
    return '• ' + fechaLarga(x.fecha) + ', de ' + x.desde + ' a ' + x.hasta + (l ? ' en ' + l.nombre : '');
  }

  /* Copia un texto para pegarlo en Messenger (Marketplace) u otra app. */
  async function copiarTexto(texto) {
    try {
      await navigator.clipboard.writeText(texto);
    } catch (e) {
      const t = document.createElement('textarea');
      t.value = texto;
      t.setAttribute('readonly', '');
      t.style.cssText = 'position:absolute;left:-9999px;top:0';
      document.body.appendChild(t);
      t.select();
      t.setSelectionRange(0, texto.length);
      try { document.execCommand('copy'); } catch (e2) { /* nada */ }
      t.remove();
    }
    aviso('Texto copiado ✓ Pégalo en Messenger o WhatsApp');
  }

  // =====================================================================
  // Acciones rápidas
  // =====================================================================
  /* «Entregado y cobrado» en un solo toque, con posibilidad de deshacer. */
  function entregarRapido(id) {
    const p = pedido(id);
    if (!p) return;
    const yaPagado = p.pagado;
    conDeshacer(p.cliente + (yaPagado ? ': entregado ✓' : ': entregado y cobrado ✓'), () => {
      if (!p.pagado) { p.pagado = true; p.pagadoEn = hoyISO(); }
      cambiarEstado(p, 'entregado');
    });
  }

  /* Entregas pendientes de un día, ordenadas por hora. */
  function entregasDelDia(fecha) {
    return D.pedidos.filter((p) => p.fecha === fecha && activo(p)).sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99'));
  }

  /* Próxima entrega pendiente (hoy o después). */
  function proximaEntrega() {
    const hoy = hoyISO();
    const ps = D.pedidos.filter((p) => activo(p) && p.fecha && p.fecha >= hoy)
      .sort((a, b) => (a.fecha + (a.hora || '99')).localeCompare(b.fecha + (b.hora || '99')));
    return ps[0] || null;
  }

  /* Número en el ícono de la app: entregas pendientes de hoy. */
  function actualizarInsignia() {
    if (!('setAppBadge' in navigator)) return;
    const n = entregasDelDia(hoyISO()).length;
    (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  }

  // =====================================================================
  // Clientes (se arman solos a partir de los pedidos)
  // =====================================================================
  function clientes() {
    const mapa = new Map();
    const ordenados = D.pedidos.slice().sort((a, b) => ((a.fecha || '') + (a.creado || '')).localeCompare((b.fecha || '') + (b.creado || '')));
    for (const p of ordenados) {
      const k = sinAcentos(p.cliente);
      if (!k) continue;
      if (!mapa.has(k)) mapa.set(k, { clave: k, nombre: p.cliente.trim(), telefono: '', lugarId: '', pedidos: [], total: 0, ultima: '' });
      const c = mapa.get(k);
      c.nombre = p.cliente.trim();
      if (p.telefono) c.telefono = p.telefono;
      if (p.lugarId) c.lugarId = p.lugarId;
      c.pedidos.push(p);
      if (p.estado !== 'cancelado') c.total += totalPedido(p);
      if ((p.fecha || '') > c.ultima) c.ultima = p.fecha || '';
    }
    return Array.from(mapa.values()).sort((a, b) => (b.ultima || '').localeCompare(a.ultima || '') || a.nombre.localeCompare(b.nombre));
  }
  function buscarClientes(texto, max) {
    const q = sinAcentos(texto);
    if (!q) return [];
    const qd = String(texto).replace(/\D/g, '');
    return clientes().filter((c) => c.clave.includes(q) || (qd.length >= 3 && c.telefono.replace(/\D/g, '').includes(qd))).slice(0, max || 50);
  }

  // =====================================================================
  // Lectura de un mensaje del cliente (Marketplace / WhatsApp) → pedido
  // =====================================================================
  const NUMEROS = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
  const PALABRAS_VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'y', 'jr', 'pin', 'pins', 'pines']);
  const DIAS_SIN = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];

  function leerCantidad(tok) {
    if (tok === undefined) return null;
    if (NUMEROS[tok]) return NUMEROS[tok];
    const m = tok.match(/^x?(\d{1,2})x?$/);
    if (m && Number(m[1]) > 0 && Number(m[1]) <= 50) return Number(m[1]);
    return null;
  }

  function interpretarMensaje(texto) {
    const res = { items: {}, telefono: '', lugarId: '', fecha: '', hora: '', nombre: '', detalles: [] };
    const plano = sinAcentos(texto);
    const toks = plano.replace(/[^a-z0-9ñ:+]+/g, ' ').split(' ').filter(Boolean);
    const usados = new Set();
    const menciones = {}; // pin → cantidades leídas (null = sin cantidad)

    // Pines: por nombre completo o por una palabra significativa del nombre (ej. «Ronaldo»)
    for (const pn of pinesVisibles()) {
      const palabrasNombre = sinAcentos(pn.nombre).replace(/[^a-z0-9ñ]+/g, ' ').split(' ').filter(Boolean);
      const variantes = [palabrasNombre].concat(palabrasNombre.filter((w) => w.length >= 4 && !PALABRAS_VACIAS.has(w)).map((w) => [w]));
      for (const v of variantes) {
        for (let i = 0; i + v.length <= toks.length; i++) {
          let coincide = true;
          for (let j = 0; j < v.length; j++) {
            const t = toks[i + j], w = v[j];
            if (!(t === w || t === w + 's' || t === w + 'es')) { coincide = false; break; }
          }
          if (!coincide || usados.has(i)) continue;
          for (let j = 0; j < v.length; j++) usados.add(i + j);
          const fin = i + v.length;
          let q = leerCantidad(toks[i - 1]);
          if (q === null && ['x', 'de'].includes(toks[i - 1])) q = leerCantidad(toks[i - 2]);
          if (q === null) q = leerCantidad(toks[fin]);
          if (q === null && toks[fin] === 'x') q = leerCantidad(toks[fin + 1]);
          (menciones[pn.id] = menciones[pn.id] || []).push(q);
        }
      }
    }

    // Si el pin se nombra varias veces («¿tienes Messi? … quiero 2 Messi»), cuentan solo las cantidades dichas
    for (const [id, qs] of Object.entries(menciones)) {
      const dichas = qs.filter((q) => q !== null);
      res.items[id] = dichas.length ? dichas.reduce((a, b) => a + b, 0) : 1;
    }

    // Teléfono boliviano (8 cifras que empiezan por 6 o 7, con o sin +591)
    const tel = texto.match(/(\+?591[\s-]?)?([67]\d{3}[\s-]?\d{4})/);
    if (tel) res.telefono = '+591 ' + tel[2].replace(/\D/g, '');

    // Lugar conocido
    for (const l of D.lugares) {
      const n = sinAcentos(l.nombre);
      const clave = n.replace(/\(.*\)/, '').trim();
      if (plano.includes(clave) || clave.split(' ').some((w) => w.length >= 6 && toks.includes(w))) { res.lugarId = l.id; break; }
    }

    // Día
    const hoy = hoyISO();
    if (/pasado manana/.test(plano)) res.fecha = sumarDias(hoy, 2);
    else if (/\bhoy\b/.test(plano)) res.fecha = hoy;
    else if ((plano.match(/\bmanana\b/g) || []).length > (plano.match(/\bla manana\b/g) || []).length) res.fecha = sumarDias(hoy, 1); // «mañana», pero no «en la mañana»
    else {
      const d = DIAS_SIN.findIndex((x) => new RegExp('\\b' + x + '\\b').test(plano));
      if (d >= 0) { const hoyD = aFecha(hoy).getDay(); res.fecha = sumarDias(hoy, (d - hoyD + 7) % 7); }
    }

    // Hora: «16:30», «4pm», «a las 4», «a las 4 y media»
    let hh = null, mm = 0;
    let m = plano.match(/\b(\d{1,2})[:h](\d{2})\b/);
    if (m) { hh = Number(m[1]); mm = Number(m[2]); }
    else if ((m = plano.match(/\b(\d{1,2})\s*(am|pm)\b/))) { hh = Number(m[1]) % 12 + (m[2] === 'pm' ? 12 : 0); }
    else if ((m = plano.match(/a las (\d{1,2})( y media)?/))) {
      hh = Number(m[1]); mm = m[2] ? 30 : 0;
      if (hh >= 1 && hh <= 8 && !/de la manana/.test(plano)) hh += 12; // «a las 4» = 16:00
    }
    if (hh !== null && hh < 24 && mm < 60) res.hora = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');

    // Nombre: «soy Ana», «me llamo Ana»
    m = texto.match(/(?:soy|me llamo|mi nombre es)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ]+)/i);
    if (m && !['de', 'la', 'el'].includes(m[1].toLowerCase())) res.nombre = cap(m[1].toLowerCase());

    // Resumen legible
    const pinesTxt = Object.entries(res.items).map(([id, q]) => q + ' × ' + pin(id).nombre).join(', ');
    if (pinesTxt) res.detalles.push(pinesTxt);
    if (res.nombre) res.detalles.push('cliente: ' + res.nombre);
    if (res.telefono) res.detalles.push('tel. ' + res.telefono);
    if (res.lugarId) res.detalles.push(lugar(res.lugarId).nombre);
    if (res.fecha) res.detalles.push(fechaCorta(res.fecha));
    if (res.hora) res.detalles.push(res.hora);
    return res;
  }

  // =====================================================================
  // Hoja deslizante (formularios)
  // =====================================================================
  let hojaActual = null;
  let borrador = null;
  let original = null;

  function abrirHoja(cfg) {
    hojaActual = cfg;
    pintarHoja();
    $('#hoja-cuerpo').scrollTop = 0;
    $('#hoja').classList.add('abierta');
    $('#hoja-fondo').classList.add('abierta');
  }
  function pintarHoja() {
    const c = hojaActual;
    const izq = c.volver ? '<button class="cerrar" data-accion="hoja-volver">‹ Volver</button>' : (c.izq || '<span class="cerrar"></span>');
    const der = c.der || '<button class="cerrar" data-accion="hoja-cerrar">Cerrar</button>';
    $('#hoja').innerHTML = `<div class="hoja-cab">${izq}<h2>${h(c.titulo)}</h2>${der}</div><div id="hoja-cuerpo">${c.render()}</div>`;
  }
  function refrescarHoja() {
    if (!hojaActual) return;
    const st = $('#hoja-cuerpo').scrollTop;
    pintarHoja();
    $('#hoja-cuerpo').scrollTop = st;
  }
  function cerrarHoja() {
    hojaActual = null;
    borrador = null;
    original = null;
    $('#hoja').classList.remove('abierta');
    $('#hoja-fondo').classList.remove('abierta');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // cierra el teclado
    render();
  }
  function intentarCerrar() {
    if (hojaActual && hojaActual.confirmarCierre && !confirm('¿Salir sin guardar los cambios?')) return;
    cerrarHoja();
  }

  // =====================================================================
  // Tarjeta de pedido
  // =====================================================================
  function tarjeta(p) {
    const lug = lugar(p.lugarId);
    const c = calcular(p);
    const det = [p.fecha ? fechaCorta(p.fecha) : 'Sin fecha', p.hora || 'sin hora', lug ? lug.nombre : 'sin lugar'].join(' · ');
    const pines = listaPines(p, ', ', '');
    const precio = c.sinPrecio && !(p.totalGuardado > 0) ? '<span class="naranja negrita">Precio ?</span>' : `<span class="total">${dinero(totalPedido(p))}</span>`;
    return `<div class="pedido b-${p.estado}">
      <div class="cab">
        <div class="crece" data-accion="editar" data-id="${p.id}">
          <div class="cliente">${h(p.cliente)}</div>
          <div class="det">${h(det)}</div>
        </div>
        <button class="estado st-${p.estado}" data-accion="menu-estado" data-id="${p.id}">${nombreEstado(p.estado)} ▾</button>
      </div>
      <div class="pines" data-accion="editar" data-id="${p.id}">${pines ? '📌 ' + h(pines) : '<span class="suave">Sin pines</span>'}</div>
      ${p.notas ? `<div class="det peq" data-accion="editar" data-id="${p.id}">📝 ${h(p.notas)}</div>` : ''}
      <div class="acciones">
        ${precio}
        <button class="pago ${p.pagado ? 'si' : 'no'}" data-accion="toggle-pago" data-id="${p.id}">${p.pagado ? '✓ Pagado' : 'No pagado'}</button>
        <span class="crece"></span>
        <button class="btn chico ico-btn" data-accion="menu-wa" data-id="${p.id}" aria-label="Mensaje al cliente">💬</button>
        ${activo(p) ? `<button class="btn primario chico" data-accion="entregar" data-id="${p.id}">✓ Entregar</button>` : ''}
      </div>
    </div>`;
  }

  // =====================================================================
  // Vista: Hoy (tablero)
  // =====================================================================
  function vistaHoy() {
    const hoy = hoyISO();
    const ahora = new Date();
    let html = '';

    if (!D.pedidos.length && !D.ajustes.importadoExcel) {
      html += `<div class="carta bienvenida">${SVG_PERRO}<h2>¡Bienvenida a Pin Up!</h2>
        <p>Puedes recuperar tus pedidos de tu Excel: elige el archivo (desde Archivos, iCloud o WhatsApp). Se lee aquí mismo, en tu teléfono.</p>
        <button class="btn primario ancho" data-accion="importar-excel">📥 Importar mi Excel de pedidos</button></div>`;
    }

    html += `<div class="fecha-hoy">${fechaLarga(hoy)}</div>`;

    // Próxima entrega
    const px = proximaEntrega();
    if (px) {
      const l = lugar(px.lugarId);
      const esHoy = px.fecha === hoy;
      const atrasada = esHoy && px.hora && px.hora < String(ahora.getHours()).padStart(2, '0') + ':' + String(ahora.getMinutes()).padStart(2, '0');
      html += `<div class="proxima">
        <div class="etq">${atrasada ? '⏰ Entrega pendiente' : 'Próxima entrega'}</div>
        <div class="fila entre"><div class="cuando">${esHoy ? '' : h(fechaCorta(px.fecha)) + ' · '}${h(px.hora || 'sin hora')}</div>
          <div class="${px.pagado ? 'verde' : 'cobrar'}">${px.pagado ? '✓ Pagado' : 'Cobrar ' + dinero(totalPedido(px))}</div></div>
        <div class="quien" data-accion="editar" data-id="${px.id}">${h(px.cliente)} · <span>${h(l ? l.nombre : 'lugar por definir')}</span></div>
        <div class="que">📌 ${h(listaPines(px, ', ', ''))}</div>
        <div class="grupo-btn">
          <button class="btn" data-accion="mensaje" data-id="${px.id}" data-valor="${esHoy ? 'recordatorio' : 'confirmacion'}">💬 ${esHoy ? 'Recordar' : 'Confirmar'}</button>
          <button class="btn primario" data-accion="entregar" data-id="${px.id}">✓ ${px.pagado ? 'Entregado' : 'Entregado y cobrado'}</button>
        </div>
      </div>`;
    } else if (D.pedidos.length) {
      html += vacio(SVG_PERRO.replace('class="mascota"', 'class="mascota chica"'), 'No hay entregas pendientes. ¡Buen trabajo!');
    }

    // 4 cifras que se pueden tocar
    const deHoy = entregasDelDia(hoy);
    const porCobrar = D.pedidos.filter((p) => !p.pagado && p.estado !== 'cancelado').reduce((s, p) => s + totalPedido(p), 0);
    const porCoordinar = D.pedidos.filter((p) => activo(p) && (!p.fecha || !p.hora || p.estado === 'coordinar' || p.estado === 'faltahora')).length;
    const stockBajo = pinesVisibles().filter((pn) => disponible(pn.id) <= 1).length;
    html += `<div class="tiles">
      <button class="tile" data-accion="ver-ruta"><span class="n">${deHoy.length}</span><span class="l">Entregas hoy</span></button>
      <button class="tile" data-accion="ir-filtro" data-id="nopagados"><span class="n ${porCobrar ? 'rojo' : ''}">${dinero(porCobrar)}</span><span class="l">Por cobrar</span></button>
      <button class="tile" data-accion="ir-filtro" data-id="coordinar"><span class="n ${porCoordinar ? 'naranja' : ''}">${porCoordinar}</span><span class="l">Por coordinar</span></button>
      <button class="tile" data-accion="abrir-catalogo"><span class="n ${stockBajo ? 'rojo' : ''}">${stockBajo}</span><span class="l">Stock bajo</span></button>
    </div>`;

    // Accesos rápidos
    html += `<div class="rapidos">
      <button data-accion="pegar-pedido"><span>📋</span>Pegar pedido</button>
      <button data-accion="ver-ruta"><span>🛵</span>Ruta del día</button>
      <button data-accion="abrir-recibir"><span>📦</span>Llegó mercadería</button>
      <button data-accion="abrir-clientes"><span>👥</span>Clientes</button>
    </div>`;

    html += alertasGenerales();

    // Ventas
    const lunes = lunesDe(hoy), domingo = sumarDias(lunes, 6), mes = hoy.slice(0, 7);
    const vendidos = D.pedidos.filter((p) => p.estado === 'entregado' && p.fecha);
    const suma = (ps) => ({ bs: ps.reduce((s, p) => s + totalPedido(p), 0), n: ps.reduce((s, p) => s + calcular(p).cantidad, 0) });
    const semana = suma(vendidos.filter((p) => p.fecha >= lunes && p.fecha <= domingo));
    const delMes = suma(vendidos.filter((p) => p.fecha.slice(0, 7) === mes));
    html += `<div class="carta"><h2>💰 Ventas</h2><div class="ventas">
      <div><div class="val">${dinero(semana.bs)}</div><div class="lbl">Esta semana · ${semana.n} pines</div></div>
      <div><div class="val">${dinero(delMes.bs)}</div><div class="lbl">${cap(MESES[aFecha(hoy).getMonth()])} · ${delMes.n} pines</div></div>
    </div>`;
    const top = {};
    vendidos.filter((p) => p.fecha.slice(0, 7) === mes).forEach((p) => Object.entries(p.items).forEach(([id, q]) => { top[id] = (top[id] || 0) + q; }));
    const lista = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (lista.length) {
      const max = lista[0][1];
      html += '<h3>Más vendidos del mes</h3>' + lista.map(([id, q]) => `<div class="barra"><span class="nom">${h((pin(id) || {}).nombre || '¿?')}</span>
        <span class="pista"><span style="width:${Math.round(q / max * 100)}%"></span></span><span class="cant">${q}</span></div>`).join('');
    }
    html += '</div>';

    // Pines a preparar (todos los pedidos pendientes)
    const filas = pinesVisibles().map((pn) => ({ pn, r: reservado(pn.id), s: pn.stock || 0 })).filter((x) => x.r > 0);
    if (filas.length) {
      html += '<div class="carta"><h2>📌 Pines a preparar</h2><table class="tabla"><tr><th>Pin</th><th class="num">Pedidos</th><th class="num">Stock</th><th class="num">Quedan</th></tr>' +
        filas.map((x) => { const d = x.s - x.r; return `<tr><td>${h(x.pn.nombre)}</td><td class="num negrita">${x.r}</td><td class="num">${x.s}</td><td class="num ${d < 0 ? 'rojo negrita' : d <= 2 ? 'naranja' : ''}">${d}</td></tr>`; }).join('') +
        '</table></div>';
    }

    // Copia de seguridad
    const ult = D.ajustes.ultimoRespaldo;
    const diasSin = ult ? Math.floor((Date.now() - new Date(ult).getTime()) / 86400000) : null;
    if (D.pedidos.length && (diasSin === null || diasSin >= 7)) {
      html += `<div class="alerta">💾 ${diasSin === null ? 'Todavía no guardaste una copia de tus datos' : 'Tu última copia es de hace ' + diasSin + ' días'}.
        <div class="grupo-btn"><button class="btn primario" data-accion="respaldo-excel">Guardar copia en Excel</button></div></div>`;
    }
    return html;
  }

  function alertasGenerales() {
    let html = '';
    const f = faltantes();
    if (f.length) {
      html += `<div class="alerta roja">⚠️ Falta stock para los pedidos: ${f.map((x) => h(-x.d + ' ' + x.pn.nombre)).join(', ')}</div>`;
    }
    if (D.pedidos.some((p) => p.estado !== 'cancelado' && calcular(p).sinPrecio && !(p.totalGuardado > 0))) {
      html += '<div class="alerta">💲 Hay pedidos sin precio. Configura tus precios en <b>Más → Precios</b>.</div>';
    }
    return html;
  }

  // =====================================================================
  // Vista: Agenda
  // =====================================================================
  function vistaAgenda() {
    const hoy = hoyISO();
    const dias = [0, 1, 2, 3, 4, 5, 6].map((i) => sumarDias(ui.semana, i));
    const a = aFecha(dias[0]), b = aFecha(dias[6]);
    const rango = a.getMonth() === b.getMonth()
      ? `${a.getDate()} – ${b.getDate()} de ${MESES[b.getMonth()]}`
      : `${a.getDate()} ${MESES_CORTOS[a.getMonth()]} – ${b.getDate()} ${MESES_CORTOS[b.getMonth()]}`;

    let html = '';
    html += alertasGenerales();

    html += `<div class="semana-nav">
      <button data-accion="semana-ant" aria-label="Semana anterior">‹</button>
      <div class="rango">${rango}</div>
      <button data-accion="semana-sig" aria-label="Semana siguiente">›</button></div>`;
    html += '<div class="semana">';
    for (const f of dias) {
      const ps = D.pedidos.filter((p) => p.fecha === f && p.estado !== 'cancelado');
      const d = aFecha(f);
      html += `<button class="dia ${f === hoy ? 'hoy' : ''} ${f === ui.diaSel ? 'sel' : ''}" data-accion="dia" data-id="${f}">
        <span class="nom">${DIAS_CORTOS[d.getDay()]}</span><span class="num">${d.getDate()}</span>
        <span class="cant">${ps.length ? ps.length : ''}</span>
        <span class="puntos">${ps.map((p) => `<span class="punto" style="background:${COLOR[p.estado]}"></span>`).join('')}</span>
      </button>`;
    }
    html += '</div>';
    html += '<div class="leyenda">' + ESTADOS.filter((e) => e.id !== 'cancelado').map((e) => `<span><span class="punto" style="background:${COLOR[e.id]}"></span>${e.nombre}</span>`).join('') + '</div>';

    // Día seleccionado
    const delDia = D.pedidos.filter((p) => p.fecha === ui.diaSel)
      .sort((x, y) => (x.hora || '99').localeCompare(y.hora || '99'));
    const pendientesDia = delDia.filter(activo);
    html += `<div class="seccion-titulo">${fechaLarga(ui.diaSel)}${ui.diaSel === hoy ? ' · hoy' : ''}</div>`;
    if (pendientesDia.length) {
      html += `<button class="btn primario ancho" style="margin-bottom:10px" data-accion="ver-ruta" data-id="${ui.diaSel}">🛵 Ruta del día (${pendientesDia.length} entrega${pendientesDia.length > 1 ? 's' : ''})</button>`;
    }
    html += delDia.length ? delDia.map(tarjeta).join('') : vacio(SVG_HUELLA, 'No hay entregas este día.');

    // Por coordinar
    const porCoordinar = D.pedidos.filter((p) => activo(p) && (!p.fecha || !p.hora || p.estado === 'coordinar' || p.estado === 'faltahora'))
      .sort((x, y) => (x.fecha || '9999').localeCompare(y.fecha || '9999'));
    html += `<div class="seccion-titulo">Por coordinar (${porCoordinar.length})</div>`;
    html += porCoordinar.length ? porCoordinar.map(tarjeta).join('') : vacio(SVG_BALON, '¡Todo está coordinado!');
    return html;
  }

  // =====================================================================
  // Vista: Pedidos
  // =====================================================================
  const FILTROS = [
    { id: 'activos', nombre: 'Pendientes' },
    { id: 'coordinar', nombre: 'Por coordinar' },
    { id: 'nopagados', nombre: 'Sin pagar' },
    { id: 'entregados', nombre: 'Entregados' },
    { id: 'todos', nombre: 'Todos' }
  ];
  function listaFiltrada() {
    let ps = D.pedidos.slice();
    if (ui.filtro === 'activos') ps = ps.filter(activo);
    if (ui.filtro === 'coordinar') ps = ps.filter((p) => activo(p) && (!p.fecha || !p.hora || p.estado === 'coordinar' || p.estado === 'faltahora'));
    if (ui.filtro === 'nopagados') ps = ps.filter((p) => !p.pagado && p.estado !== 'cancelado');
    if (ui.filtro === 'entregados') ps = ps.filter((p) => p.estado === 'entregado');
    const q = ui.busqueda.trim().toLowerCase();
    if (q) {
      ps = ps.filter((p) => [p.cliente, p.telefono, p.notas, listaPines(p, ' ', ''), (lugar(p.lugarId) || {}).nombre].join(' ').toLowerCase().includes(q));
    }
    const clave = (p) => (p.fecha || '9999-99-99') + (p.hora || '99');
    if (ui.filtro === 'activos' || ui.filtro === 'nopagados' || ui.filtro === 'coordinar') ps.sort((a, b) => clave(a).localeCompare(clave(b)));
    else ps.sort((a, b) => clave(b).localeCompare(clave(a)));
    return ps;
  }
  function htmlListaPedidos() {
    const ps = listaFiltrada();
    return ps.length ? ps.map(tarjeta).join('') : vacio(SVG_HUELLA, 'No hay pedidos aquí.');
  }
  function vistaPedidos() {
    return `<input class="buscar" id="buscar" type="search" placeholder="🔎 Buscar cliente, pin, lugar…" value="${h(ui.busqueda)}">
      <div class="chips">${FILTROS.map((f) => `<button class="${ui.filtro === f.id ? 'on' : ''}" data-accion="filtro" data-id="${f.id}">${f.nombre}</button>`).join('')}</div>
      <div id="lista-pedidos">${htmlListaPedidos()}</div>`;
  }

  // =====================================================================
  // Vista: Más
  // =====================================================================
  function vistaMas() {
    const items = [
      ['abrir-clientes', '👥', 'Clientes'],
      ['abrir-catalogo', '📌', 'Catálogo de pines y stock'],
      ['abrir-recibir', '📦', 'Llegó mercadería'],
      ['abrir-precios', '💲', 'Precios por categoría'],
      ['abrir-horarios', '🗓️', 'Mis horarios disponibles'],
      ['abrir-lugares', '📍', 'Lugares de entrega'],
      ['abrir-repartidor', '🛵', 'Repartidor'],
      ['abrir-mensajes', '💬', 'Textos de los mensajes'],
      ['abrir-respaldo', '💾', 'Copia de seguridad (Excel)'],
      ['abrir-instalar', '📱', 'Instalar en el iPhone']
    ];
    let html = items.map(([a, i, t]) => `<button class="menu-item" data-accion="${a}"><span class="ico">${i}</span>${t}<span class="flecha">›</span></button>`).join('');
    html += '<button class="menu-item" data-accion="importar-excel"><span class="ico">📥</span>Importar pedidos desde un Excel<span class="flecha">›</span></button>';
    // Número en el ícono: en iPhone necesita el permiso de notificaciones
    if ('setAppBadge' in navigator && 'Notification' in window) {
      html += Notification.permission === 'granted'
        ? '<div class="menu-item suave"><span class="ico">🔴</span>Número de entregas en el ícono: activado</div>'
        : '<button class="menu-item" data-accion="activar-insignia"><span class="ico">🔴</span>Mostrar las entregas del día en el ícono<span class="flecha">›</span></button>';
    }
    return html;
  }

  // =====================================================================
  // Render principal
  // =====================================================================
  const TITULOS = { hoy: 'Hoy', agenda: 'Agenda', pedidos: 'Pedidos', mas: 'Más' };
  function render() {
    $('#titulo').textContent = TITULOS[ui.tab];
    $('#topbar-acciones').innerHTML = ui.tab === 'agenda' ? '<button data-accion="hoy">Hoy</button>'
      : ui.tab === 'hoy' ? '<button data-accion="pegar-pedido">📋 Pegar pedido</button>' : '';
    const v = $('#vista');
    if (ui.tab === 'hoy') v.innerHTML = vistaHoy();
    if (ui.tab === 'agenda') v.innerHTML = vistaAgenda();
    if (ui.tab === 'pedidos') v.innerHTML = vistaPedidos();
    if (ui.tab === 'mas') v.innerHTML = vistaMas();
    document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('activo', b.dataset.tab === ui.tab));
    $('#fab').style.display = ui.tab === 'mas' ? 'none' : '';
    actualizarInsignia();
  }
  function irA(tab) {
    ui.tab = tab;
    if (hojaActual) cerrarHoja(); else render();
    $('#vista').scrollTop = 0;
  }

  // =====================================================================
  // Formulario de pedido
  // =====================================================================
  function abrirEditor(id, previo) {
    original = id ? pedido(id) : null;
    borrador = original ? JSON.parse(JSON.stringify(original)) : Object.assign({
      id: null, cliente: '', telefono: '', fecha: '', hora: '', lugarId: '', estado: 'coordinar',
      pagado: false, notas: '', items: {}, precioEspecial: null
    }, previo ? JSON.parse(JSON.stringify(previo)) : {});
    if (!original) borrador.estado = !borrador.fecha ? 'coordinar' : !borrador.hora ? 'faltahora' : 'confirmado';
    abrirHoja({
      titulo: original ? 'Editar pedido' : 'Nuevo pedido',
      confirmarCierre: true,
      izq: '<button class="cerrar" data-accion="hoja-cerrar">Cancelar</button>',
      der: '<button class="cerrar" data-accion="ed-guardar">Guardar</button>',
      render: htmlEditor,
      onInput: inputEditor
    });
  }

  function dispEditor(pid) {
    const pn = pin(pid);
    return (pn ? pn.stock || 0 : 0) - reservado(pid, borrador.id);
  }

  function htmlEditor() {
    const b = borrador;
    let html = `<label>Cliente</label><input data-campo="cliente" value="${h(b.cliente)}" placeholder="Nombre" autocomplete="off" autocapitalize="words">
      <div id="ed-sugerencias" class="sugerencias"></div>
      <label>Teléfono (WhatsApp)</label><input data-campo="telefono" type="tel" inputmode="tel" value="${h(b.telefono)}" placeholder="+591 7xxxxxxx">
      <label>Pines</label>`;
    const visibles = D.pines.filter((pn) => !pn.archivado || b.items[pn.id]);
    if (!visibles.length) {
      html += '<div class="alerta">Todavía no hay pines. Agrégalos en <b>Más → Catálogo</b>.</div>';
    }
    const cats = D.categorias.concat([{ id: '?', nombre: 'Sin categoría' }]);
    for (const c of cats) {
      const ps = visibles.filter((pn) => (cat(pn.categoriaId) ? pn.categoriaId : '?') === c.id);
      if (!ps.length) continue;
      if (D.categorias.length > 1) html += `<div class="cat-titulo">${h(c.nombre)}</div>`;
      for (const pn of ps) {
        const q = b.items[pn.id] || 0;
        const d = dispEditor(pn.id);
        html += `<div class="pin-fila"><div class="nombre">${h(pn.nombre)}<small id="disp-${pn.id}" class="${d - q < 0 ? 'rojo' : ''}">${textoDisp(d, q)}</small></div>
          <div class="contador"><button class="menos" data-accion="ed-menos" data-id="${pn.id}">−</button><span class="n" id="n-${pn.id}">${q}</span><button data-accion="ed-mas" data-id="${pn.id}">+</button></div></div>`;
      }
    }
    html += `<div class="caja-total" id="ed-total">${htmlTotal()}</div>
      <div class="interruptor"><b>Pagado</b><input type="checkbox" data-campo="pagado" ${b.pagado ? 'checked' : ''}></div>
      <label>Estado</label><div class="segmentos" id="ed-estados">${htmlSegEstados()}</div>
      <div class="fila"><div class="crece"><label>Fecha</label><input type="date" data-campo="fecha" value="${h(b.fecha)}"></div>
      <div class="crece"><label>Hora</label><input type="time" data-campo="hora" value="${h(b.hora)}"></div></div>
      <label>Lugar de entrega</label><select data-campo="lugarId">${htmlOpcionesLugar(b.lugarId)}</select>
      <label>Precio especial (opcional)</label><input type="number" inputmode="decimal" data-campo="precioEspecial" value="${b.precioEspecial === null || b.precioEspecial === undefined ? '' : h(b.precioEspecial)}" placeholder="Vacío = precio automático">
      <label>Notas</label><textarea data-campo="notas" placeholder="Ej.: quiere envío, pagará por QR…">${h(b.notas)}</textarea>
      <div class="grupo-btn"><button class="btn primario ancho" data-accion="ed-guardar">Guardar pedido</button></div>`;
    if (original) html += '<div class="grupo-btn"><button class="btn peligro ancho" data-accion="ed-eliminar">Eliminar pedido</button></div>';
    return html;
  }
  function textoDisp(d, q) {
    const resta = d - q;
    if (resta < 0) return `¡Faltan ${-resta}! (stock libre: ${Math.max(d, 0)})`;
    return `Stock libre: ${resta}`;
  }
  function htmlSegEstados() {
    return ESTADOS.map((e) => `<button class="${borrador.estado === e.id ? 'on' : ''}" style="${borrador.estado === e.id ? 'background:' + COLOR[e.id] : ''}" data-accion="ed-estado" data-id="${e.id}">${e.nombre}</button>`).join('');
  }
  function htmlOpcionesLugar(sel) {
    return '<option value="">— Elegir —</option>' +
      D.lugares.map((l) => `<option value="${l.id}" ${l.id === sel ? 'selected' : ''}>${h(l.nombre)}</option>`).join('') +
      '<option value="__nuevo">＋ Nuevo lugar…</option>';
  }
  function htmlTotal() {
    const c = calcular(borrador);
    let html = `<div class="fila entre"><span class="suave">${c.cantidad} pin${c.cantidad === 1 ? '' : 'es'}</span><span class="grande">${dinero(c.total)}</span></div>`;
    if (D.categorias.length > 1 || c.lineas.some((l) => l.desglose)) {
      html += c.lineas.map((l) => `<div class="peq suave">${l.cantidad} ${h(l.nombre)}: ${l.sinPrecio ? '<span class="naranja">sin precio</span>' : dinero(l.total) + ' — ' + h(l.desglose)}</div>`).join('');
    }
    if (c.especial) html += `<div class="peq naranja">Precio especial (el automático sería ${dinero(c.calculado)})</div>`;
    if (c.sinPrecio) html += '<div class="peq naranja">Falta configurar el precio en Más → Precios.</div>';
    return html;
  }
  function actualizarTotal() { const t = $('#ed-total'); if (t) t.innerHTML = htmlTotal(); }

  function inputEditor(e) {
    const el = e.target;
    const campo = el.dataset.campo;
    if (!campo || !borrador) return;
    const b = borrador;
    if (campo === 'pagado') b.pagado = el.checked;
    else if (campo === 'precioEspecial') { b.precioEspecial = el.value === '' ? null : num(el.value); actualizarTotal(); }
    else if (campo === 'lugarId') {
      if (el.value === '__nuevo') {
        const n = (prompt('Nombre del nuevo lugar de entrega:') || '').trim();
        if (n) {
          const l = { id: uid('lug'), nombre: n };
          D.lugares.push(l);
          guardar();
          b.lugarId = l.id;
        }
        el.innerHTML = htmlOpcionesLugar(b.lugarId);
      } else b.lugarId = el.value;
    } else b[campo] = el.value;

    if (campo === 'cliente' && !original) pintarSugerencias();

    if ((campo === 'fecha' || campo === 'hora') && activo(b)) {
      if (!b.fecha) b.estado = 'coordinar';
      else if (!b.hora) b.estado = 'faltahora';
      else if (b.estado === 'coordinar' || b.estado === 'faltahora') b.estado = 'confirmado';
      $('#ed-estados').innerHTML = htmlSegEstados();
    }
  }

  /* Mientras escribe el nombre: clientes conocidos (toque = completa teléfono y lugar). */
  function pintarSugerencias() {
    const caja = $('#ed-sugerencias');
    if (!caja) return;
    const t = borrador.cliente.trim();
    const cs = t.length >= 2 ? buscarClientes(t, 4).filter((c) => c.clave !== sinAcentos(t) || !borrador.telefono) : [];
    caja.innerHTML = cs.map((c) => `<button type="button" data-accion="ed-cliente" data-id="${h(c.clave)}">
      <b>${h(c.nombre)}</b><small>${h([c.telefono, (lugar(c.lugarId) || {}).nombre, c.pedidos.length + ' pedido' + (c.pedidos.length > 1 ? 's' : '')].filter(Boolean).join(' · '))}</small></button>`).join('');
  }

  function cambiarCantidad(pid, delta) {
    const b = borrador;
    const q = Math.max(0, (b.items[pid] || 0) + delta);
    if (q) b.items[pid] = q; else delete b.items[pid];
    $('#n-' + pid).textContent = q;
    const d = dispEditor(pid);
    const s = $('#disp-' + pid);
    s.textContent = textoDisp(d, q);
    s.className = d - q < 0 ? 'rojo' : '';
    actualizarTotal();
  }

  function guardarEditor() {
    const b = borrador;
    b.cliente = b.cliente.trim();
    if (!b.cliente) { aviso('Escribe el nombre del cliente'); return; }
    if (!calcular(b).cantidad) { aviso('Agrega al menos un pin'); return; }

    const mismosItems = original && JSON.stringify(original.items) === JSON.stringify(b.items);
    // Stock: deshacer lo del pedido original y aplicar lo nuevo
    if (original && original.stockDescontado) moverStock(original, +1);
    b.stockDescontado = false;
    if (b.estado === 'entregado') {
      if (original && original.sinStock && mismosItems) b.sinStock = true;
      else { delete b.sinStock; moverStock(b, -1); b.stockDescontado = true; }
    } else delete b.sinStock;

    if (!(mismosItems && original && congelado(original) && original.totalGuardado > 0)) b.totalGuardado = calcular(b).calculado;
    if (b.pagado && !(original && original.pagado)) b.pagadoEn = hoyISO();

    if (original) Object.assign(original, b);
    else { b.id = uid('ped'); b.creado = new Date().toISOString(); D.pedidos.push(b); }
    guardar();
    cerrarHoja();
    aviso('Pedido guardado ✓');
  }

  // =====================================================================
  // Hojas: estado y WhatsApp de un pedido
  // =====================================================================
  function abrirMenuEstado(id) {
    const p = pedido(id);
    abrirHoja({
      titulo: 'Estado de ' + p.cliente,
      render: () => '<div class="opciones">' + ESTADOS.map((e) =>
        `<button data-accion="set-estado" data-id="${p.id}" data-valor="${e.id}"><span class="estado st-${e.id}">${e.nombre}</span>${p.estado === e.id ? ' ✓' : ''}</button>`).join('') + '</div>'
    });
  }

  function abrirMenuWa(id) {
    const p = pedido(id);
    const tel = p.telefono ? '📞 ' + h(p.telefono) : 'Sin teléfono: podrás copiar el texto para Messenger.';
    abrirHoja({
      titulo: 'Mensaje a ' + p.cliente,
      render: () => `<p class="suave peq">${tel}</p><div class="opciones">
        <button data-accion="wa" data-id="${p.id}" data-valor="propuesta">🗓️ Proponer horarios<small>Le envías tus próximos horarios libres</small></button>
        <button data-accion="wa" data-id="${p.id}" data-valor="confirmacion">✅ Confirmar la entrega<small>Fecha, hora, lugar y total</small></button>
        <button data-accion="wa" data-id="${p.id}" data-valor="recordatorio">⏰ Recordatorio del día<small>Para enviar el mismo día de la entrega</small></button>
        <button data-accion="wa" data-id="${p.id}" data-valor="cobro">💵 Recordar el pago<small>Total pendiente de pago</small></button>
        ${p.telefono ? `<button data-accion="wa" data-id="${p.id}" data-valor="libre">💬 Abrir el chat de WhatsApp<small>Sin mensaje preparado</small></button>` : ''}
      </div>`
    });
  }

  function abrirPropuesta(id) {
    const p = pedido(id);
    const hs = proximosHorarios(14);
    ui.propSel = new Set(hs.slice(0, 4).map((x) => x.k));
    abrirHoja({
      titulo: 'Proponer horarios',
      volver: () => abrirMenuWa(id),
      render: () => {
        if (!hs.length) {
          return `<div class="alerta">No tienes horarios disponibles configurados.</div>
            <button class="btn primario ancho" data-accion="abrir-horarios">Configurar mis horarios</button>`;
        }
        return `<p class="suave peq">Marca los horarios que quieres proponer a ${h(p.cliente)}:</p>` +
          hs.map((x) => `<label class="interruptor" style="margin-top:6px"><span>${h(textoHorario(x).slice(2))}${x.ocupados ? `<br><small class="suave">Ya tienes ${x.ocupados} entrega${x.ocupados > 1 ? 's' : ''}</small>` : ''}</span>
            <input type="checkbox" data-k="${h(x.k)}" ${ui.propSel.has(x.k) ? 'checked' : ''}></label>`).join('') +
          `<div class="grupo-btn"><button class="btn primario ancho" data-accion="wa-enviar-propuesta" data-id="${p.id}">Preparar el mensaje</button></div>`;
      },
      onInput: (e) => {
        const k = e.target.dataset.k;
        if (!k) return;
        if (e.target.checked) ui.propSel.add(k); else ui.propSel.delete(k);
      }
    });
  }

  /* Muestra el mensaje listo (se puede retocar) con «WhatsApp» y «Copiar el texto». */
  function abrirMensaje(cfg) {
    ui.msg = cfg; // { titulo, texto, telefono, volver }
    abrirHoja({
      titulo: cfg.titulo,
      volver: cfg.volver,
      render: () => `<textarea id="msg-texto" class="msg-texto" rows="9">${h(ui.msg.texto)}</textarea>
        <div class="grupo-btn">
          <button class="btn wa" data-accion="msg-wa">WhatsApp</button>
          <button class="btn primario" data-accion="msg-copiar">📋 Copiar el texto</button>
        </div>
        <p class="suave peq">«Copiar el texto» sirve para pegarlo en Messenger (Marketplace). ${ui.msg.telefono ? '' : 'Sin teléfono, WhatsApp te pedirá elegir el contacto.'}</p>`,
      onInput: (e) => { if (e.target.id === 'msg-texto') ui.msg.texto = e.target.value; }
    });
  }

  function mensajeRepartidor(fecha) {
    const ps = D.pedidos.filter((p) => p.fecha === fecha && activo(p)).sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99'));
    let t = `🛵 Entregas del ${fechaLarga(fecha).toLowerCase()} (${ps.length})\n`;
    ps.forEach((p, i) => {
      const l = lugar(p.lugarId);
      t += `\n${i + 1}) ${p.hora || 'Sin hora'} · ${l ? l.nombre : 'Lugar por definir'}\n`;
      t += `👤 ${p.cliente}${p.telefono ? ' · 📞 ' + p.telefono : ''}\n`;
      t += `📌 ${listaPines(p, ', ', '')}\n`;
      t += p.pagado ? '✅ Ya pagado\n' : `💵 Cobrar: ${dinero(totalPedido(p))}\n`;
      if (p.notas) t += `📝 ${p.notas}\n`;
    });
    const aCobrar = ps.filter((p) => !p.pagado).reduce((s, p) => s + totalPedido(p), 0);
    t += `\nTotal a cobrar: ${dinero(aCobrar)}`;
    return t;
  }

  // =====================================================================
  // Pegar un pedido (texto del cliente desde Messenger / WhatsApp)
  // =====================================================================
  function abrirPegar(texto) {
    ui.pegado = texto || '';
    ui.nombreCaptura = '';
    abrirHoja({
      titulo: 'Pegar pedido',
      render: () => {
        const r = interpretarMensaje(ui.pegado);
        const algo = Object.keys(r.items).length;
        return '<p class="suave peq">Haz capturas de la conversación (Messenger o WhatsApp) o copia los mensajes del cliente. Pin Up! reconoce los pines, las cantidades, el día, la hora, el lugar y el teléfono.</p>' +
          '<button class="btn primario ancho" data-accion="leer-capturas">📷 Leer capturas de la conversación</button>' +
          '<div id="ocr-estado" class="peq suave"></div>' +
          '<div class="grupo-btn"><button class="btn" data-accion="pegar-portapapeles">📋 Pegar lo que copié</button>' +
          (ui.pegado ? '<button class="btn" data-accion="pegar-borrar">Borrar</button>' : '') + '</div>' +
          '<textarea id="pegar-texto" class="msg-texto" rows="5" placeholder="Ej.: Hola, quiero 2 de Messi y 1 Snoopy, ¿mañana a las 4 en el Obelisco?">' + h(ui.pegado) + '</textarea>' +
          '<div id="pegar-resultado">' + htmlPegado(r, algo) + '</div>';
      },
      onInput: (e) => {
        if (e.target.id !== 'pegar-texto') return;
        ui.pegado = e.target.value;
        const r = interpretarMensaje(ui.pegado);
        $('#pegar-resultado').innerHTML = htmlPegado(r, Object.keys(r.items).length);
      }
    });
  }
  function htmlPegado(r, algo) {
    if (!ui.pegado.trim()) return '';
    return (algo ? '<div class="caja-total"><b>Encontré:</b><br>' + h(r.detalles.join(' · ')) + '</div>'
      : '<div class="alerta">No reconocí ningún pin. Puedes crear el pedido igual y elegirlos a mano.</div>') +
      '<div class="grupo-btn"><button class="btn primario ancho" data-accion="pegar-crear">Continuar con el pedido ›</button></div>';
  }

  // =====================================================================
  // Lectura de capturas de pantalla (todo en el teléfono, nada sale a internet)
  // =====================================================================
  let lector = null;
  function cargarScript(src) {
    return new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = () => mal(new Error('No se pudo cargar ' + src));
      document.head.appendChild(s);
    });
  }
  async function obtenerLector(progreso) {
    if (lector) return lector;
    if (!window.Tesseract) await cargarScript('ocr/tesseract.min.js');
    const base = new URL('ocr/', location.href).href;
    let fallar;
    const error = new Promise((_, mal) => { fallar = mal; });
    const espera = setTimeout(() => fallar(new Error('tiempo agotado')), 180000);
    try {
      lector = await Promise.race([Tesseract.createWorker('spa', 1, {
        workerPath: base + 'worker.min.js',
        corePath: base + 'core',
        langPath: base + 'lang',
        workerBlobURL: false,
        logger: progreso,
        errorHandler: (e) => fallar(e instanceof Error ? e : new Error(String(e)))
      }), error]);
    } finally { clearTimeout(espera); }
    return lector;
  }

  /* Convierte el texto TSV del lector en líneas con su posición. */
  function lineasTSV(tsv) {
    const mapa = new Map();
    tsv.split('\n').forEach((fila) => {
      const c = fila.split('\t');
      if (c.length < 12 || c[0] !== '5') return; // nivel 5 = palabra
      const conf = Number(c[10]), txt = c.slice(11).join('\t').trim();
      if (!txt || conf < 0) return;
      const k = c[2] + '-' + c[3] + '-' + c[4];
      const x0 = Number(c[6]), y0 = Number(c[7]), x1 = x0 + Number(c[8]), y1 = y0 + Number(c[9]);
      if (!mapa.has(k)) mapa.set(k, { palabras: [], x0, y0, x1, y1, conf: 0 });
      const l = mapa.get(k);
      l.palabras.push(txt); l.conf += conf;
      l.x0 = Math.min(l.x0, x0); l.y0 = Math.min(l.y0, y0); l.x1 = Math.max(l.x1, x1); l.y1 = Math.max(l.y1, y1);
    });
    return Array.from(mapa.values()).map((l) => ({ texto: l.palabras.join(' '), conf: l.conf / l.palabras.length, x0: l.x0, y0: l.y0, x1: l.x1, y1: l.y1, n: l.palabras.length, cortas: l.palabras.filter((w) => w.length <= 1).length }))
      .sort((a, b) => a.y0 - b.y0);
  }

  /* Separa las líneas de una captura: nombre del cliente (arriba), mensajes del cliente (izquierda),
     mensajes propios (derecha) y textos del sistema (horas, barra de escribir, teclado…). */
  function clasificarCaptura(lineas, W, H) {
    const res = { nombre: '', cliente: [], propias: 0, todas: [] };
    const letras = (t) => (t.match(/[A-Za-zÁÉÍÓÚÑáéíóúñ]/g) || []).length;
    let mejorNombre = null;
    for (const l of lineas) {
      const cy = (l.y0 + l.y1) / 2;
      if (letras(l.texto) < 2 || l.conf < 40) continue;
      if (l.n >= 4 && l.cortas / l.n > 0.6) continue; // teclado
      // Cabecera: nombre del contacto (la línea de texto más grande, arriba)
      if (cy < H * 0.14) {
        if (cy > H * 0.035 && l.x0 > W * 0.08 && l.x0 < W * 0.55 && !/activ|línea|linea|ahora|online|escrib|messenger|marketplace/i.test(l.texto)) {
          const alto = l.y1 - l.y0;
          if (!mejorNombre || alto > mejorNombre.alto) mejorNombre = { alto, texto: l.texto };
        }
        continue;
      }
      if (cy > H * 0.9) continue; // barra para escribir
      res.todas.push(l.texto);
      const izq = l.x0, der = W - l.x1;
      if (izq < W * 0.22 && izq < der) res.cliente.push(l.texto);        // burbuja del cliente
      else if (Math.abs(izq - der) < W * 0.12 && l.x1 - l.x0 < W * 0.6) continue; // centrado: hora o aviso
      else res.propias++;                                                   // mensaje propio (derecha)
    }
    if (mejorNombre) {
      const n = mejorNombre.texto.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ' .-]/g, ' ').replace(/\s+/g, ' ').trim();
      if (n.length >= 2 && n.length <= 40) res.nombre = n;
    }
    return res;
  }

  async function leerCapturas(archivos) {
    const est = (t) => { const e = $('#ocr-estado'); if (e) e.innerHTML = t; };
    const lista = Array.from(archivos).slice(0, 8);
    if (!lista.length) return;
    let actual = 0;
    const progreso = (m) => {
      if (m.status === 'recognizing text') est('🔎 Leyendo captura ' + (actual + 1) + ' de ' + lista.length + '… ' + Math.round(m.progress * 100) + '%');
      else if (/load|initializ/.test(m.status || '')) est('⏳ Preparando el lector… (la primera vez se descarga, necesita internet)');
    };
    est('⏳ Preparando el lector…');
    let w;
    try { w = await obtenerLector(progreso); }
    catch (e) { lector = null; est('<span class="rojo">No se pudo preparar el lector. La primera vez necesitas internet; vuelve a intentarlo.</span>'); return; }
    const vistas = new Set(sinAcentos(ui.pegado).split('\n').map((x) => x.trim()).filter(Boolean));
    const nuevas = [];
    let propias = 0, sinCliente = 0;
    for (actual = 0; actual < lista.length; actual++) {
      try {
        const img = await createImageBitmap(lista[actual]);
        const cv = document.createElement('canvas');
        cv.width = img.width; cv.height = img.height;
        cv.getContext('2d').drawImage(img, 0, 0);
        const { data } = await w.recognize(cv, {}, { tsv: true });
        const r = clasificarCaptura(lineasTSV(data.tsv || ''), img.width, img.height);
        if (r.nombre && !ui.nombreCaptura) ui.nombreCaptura = r.nombre;
        propias += r.propias;
        let lineas = r.cliente;
        if (!lineas.length && r.todas.length) { lineas = r.todas; sinCliente++; } // diseño desconocido: se guarda todo
        for (const t of lineas) {
          const k = sinAcentos(t).trim();
          if (k && !vistas.has(k)) { vistas.add(k); nuevas.push(t); }
        }
      } catch (e) { sinCliente++; }
    }
    if (nuevas.length) ui.pegado = (ui.pegado.trim() ? ui.pegado.trim() + '\n' : '') + nuevas.join('\n');
    if (hojaActual && hojaActual.titulo === 'Pegar pedido') refrescarHoja();
    est((nuevas.length ? '✓ ' + nuevas.length + ' línea' + (nuevas.length > 1 ? 's' : '') + ' del cliente leída' + (nuevas.length > 1 ? 's' : '') : 'No encontré texto nuevo') +
      (propias ? ' · ignoré ' + propias + ' de tus mensajes' : '') +
      (ui.nombreCaptura ? ' · cliente: <b>' + h(ui.nombreCaptura) + '</b>' : '') +
      (sinCliente ? '<br><span class="naranja">En ' + sinCliente + ' captura' + (sinCliente > 1 ? 's' : '') + ' no distinguí los mensajes del cliente: revisa el texto.</span>' : ''));
  }

  // =====================================================================
  // Ruta del día y recordatorios uno por uno
  // =====================================================================
  function abrirRuta(fecha) {
    ui.rutaDia = fecha || hoyISO();
    abrirHoja({
      titulo: ui.rutaDia === hoyISO() ? 'Ruta de hoy' : 'Ruta · ' + fechaCorta(ui.rutaDia),
      render: () => {
        const f = ui.rutaDia;
        const ps = entregasDelDia(f);
        let html = '<div class="chips">' + [-1, 0, 1, 2].map((i) => { const d = sumarDias(hoyISO(), i); return '<button class="' + (d === f ? 'on' : '') + '" data-accion="ruta-dia" data-id="' + d + '">' + (i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : fechaCorta(d)) + '</button>'; }).join('') + '</div>';
        if (!ps.length) return html + vacio(SVG_HUELLA, 'No hay entregas pendientes este día.');
        const aCobrar = ps.filter((p) => !p.pagado).reduce((s, p) => s + totalPedido(p), 0);
        const nPines = ps.reduce((s, p) => s + calcular(p).cantidad, 0);
        html += '<div class="caja-total"><div class="fila entre"><span>' + ps.length + ' entrega' + (ps.length > 1 ? 's' : '') + ' · ' + nPines + ' pines</span><b>Cobrar ' + dinero(aCobrar) + '</b></div></div>';
        html += '<div class="grupo-btn"><button class="btn primario" data-accion="ronda-iniciar">⏰ Recordar a cada cliente</button><button class="btn" data-accion="repartidor-dia" data-id="' + f + '">🛵 Repartidor</button></div>';
        // Agrupado por lugar, en el orden de la primera hora
        const grupos = [];
        ps.forEach((p) => {
          let g = grupos.find((x) => x.lugarId === (p.lugarId || ''));
          if (!g) { g = { lugarId: p.lugarId || '', ps: [] }; grupos.push(g); }
          g.ps.push(p);
        });
        grupos.forEach((g) => {
          const l = lugar(g.lugarId);
          html += '<div class="seccion-titulo">📍 ' + h(l ? l.nombre : 'Lugar por definir') + '</div>';
          html += g.ps.map((p) => '<div class="parada"><div class="crece" data-accion="editar" data-id="' + p.id + '"><div><b>' + h(p.hora || 'Sin hora') + '</b> · ' + h(p.cliente) + '</div>' +
            '<div class="peq suave">📌 ' + h(listaPines(p, ', ', '')) + '</div><div class="peq ' + (p.pagado ? 'verde' : 'cobrar') + '">' + (p.pagado ? '✓ Pagado' : 'Cobrar ' + dinero(totalPedido(p))) + '</div></div>' +
            '<button class="btn chico ico-btn" data-accion="mensaje" data-id="' + p.id + '" data-valor="recordatorio" aria-label="Recordatorio">💬</button>' +
            '<button class="btn primario chico" data-accion="entregar" data-id="' + p.id + '">✓</button></div>').join('');
        });
        return html;
      }
    });
  }
  function abrirRonda() {
    const r = ui.ronda;
    const p = pedido(r.ids[r.i]);
    if (!p) { cerrarHoja(); return; }
    ui.msg = { texto: rellenar(D.mensajes.recordatorio, p), telefono: p.telefono };
    abrirHoja({
      titulo: 'Recordatorio ' + (r.i + 1) + ' de ' + r.ids.length,
      volver: () => abrirRuta(ui.rutaDia),
      render: () => '<div class="fila entre"><b>' + h(p.cliente) + '</b><span class="suave peq">' + h(p.telefono || 'sin teléfono') + '</span></div>' +
        '<textarea id="msg-texto" class="msg-texto" rows="8">' + h(ui.msg.texto) + '</textarea>' +
        '<div class="grupo-btn"><button class="btn wa" data-accion="msg-wa">WhatsApp</button><button class="btn" data-accion="msg-copiar">📋 Copiar</button></div>' +
        '<div class="grupo-btn"><button class="btn primario ancho" data-accion="ronda-sig">' + (r.i + 1 < r.ids.length ? 'Siguiente cliente ›' : 'Terminar ✓') + '</button></div>',
      onInput: (e) => { if (e.target.id === 'msg-texto') ui.msg.texto = e.target.value; }
    });
  }

  // =====================================================================
  // Llegó mercadería (sumar stock de varios pines de una vez)
  // =====================================================================
  function abrirRecibir() {
    ui.recibir = {};
    abrirHoja({
      titulo: 'Llegó mercadería',
      der: '<button class="cerrar" data-accion="recibir-guardar">Sumar</button>',
      render: () => {
        const ps = pinesVisibles();
        if (!ps.length) return '<div class="alerta">Todavía no hay pines. Agrégalos en el catálogo.</div><button class="btn primario ancho" data-accion="abrir-catalogo">Abrir el catálogo</button>';
        let html = '<p class="suave peq">Indica cuántos llegaron de cada pin. Se suman al stock al tocar «Sumar».</p>';
        const cats = D.categorias.concat([{ id: '?', nombre: 'Sin categoría' }]);
        for (const c of cats) {
          const lista = ps.filter((pn) => (cat(pn.categoriaId) ? pn.categoriaId : '?') === c.id);
          if (!lista.length) continue;
          if (D.categorias.length > 1) html += '<div class="cat-titulo">' + h(c.nombre) + '</div>';
          html += lista.map((pn) => { const q = ui.recibir[pn.id] || 0; return '<div class="pin-fila"><div class="nombre">' + h(pn.nombre) + '<small>Stock actual: ' + (pn.stock || 0) + '</small></div>' +
            '<div class="contador"><button class="menos" data-accion="recibir-menos" data-id="' + pn.id + '">−</button><span class="n" id="rc-' + pn.id + '">' + q + '</span><button data-accion="recibir-mas" data-id="' + pn.id + '">+</button><button class="mas5" data-accion="recibir-mas5" data-id="' + pn.id + '">+5</button></div></div>'; }).join('');
        }
        return html + '<div class="grupo-btn"><button class="btn primario ancho" data-accion="recibir-guardar">Sumar al stock</button></div>';
      }
    });
  }
  function cambiarRecibido(pid, d) {
    const q = Math.max(0, (ui.recibir[pid] || 0) + d);
    if (q) ui.recibir[pid] = q; else delete ui.recibir[pid];
    $('#rc-' + pid).textContent = q;
  }

  // =====================================================================
  // Clientes
  // =====================================================================
  function abrirClientes() {
    ui.buscaCliente = '';
    abrirHoja({
      titulo: 'Clientes',
      render: () => '<input class="buscar" id="buscar-cliente" type="search" placeholder="🔎 Nombre o teléfono" value="' + h(ui.buscaCliente) + '" autocomplete="off">' +
        '<div id="lista-clientes">' + htmlClientes() + '</div>',
      onInput: (e) => {
        if (e.target.id !== 'buscar-cliente') return;
        ui.buscaCliente = e.target.value;
        $('#lista-clientes').innerHTML = htmlClientes();
      }
    });
  }
  function htmlClientes() {
    const cs = ui.buscaCliente.trim() ? buscarClientes(ui.buscaCliente) : clientes();
    if (!cs.length) return vacio(SVG_PERRO.replace('class="mascota"', 'class="mascota chica"'), D.pedidos.length ? 'Ningún cliente con ese nombre.' : 'Los clientes aparecen aquí solos, a partir de los pedidos.');
    return '<ul class="lista-simple">' + cs.map((c) => '<li data-accion="cliente-ver" data-id="' + h(c.clave) + '"><div class="fila entre"><b>' + h(c.nombre) + '</b><span class="peq suave">' + c.pedidos.length + ' pedido' + (c.pedidos.length > 1 ? 's' : '') + '</span></div>' +
      '<div class="peq suave">' + h([c.telefono, c.ultima ? 'último: ' + fechaCorta(c.ultima) : ''].filter(Boolean).join(' · ')) + '</div></li>').join('') + '</ul>';
  }
  function abrirCliente(clave) {
    const c = clientes().find((x) => x.clave === clave);
    if (!c) return abrirClientes();
    const debe = c.pedidos.filter((p) => !p.pagado && p.estado !== 'cancelado').reduce((s, p) => s + totalPedido(p), 0);
    abrirHoja({
      titulo: c.nombre,
      volver: () => abrirClientes(),
      render: () => '<div class="cifras"><div class="cifra"><div class="val">' + c.pedidos.length + '</div><div class="lbl">Pedidos</div></div>' +
        '<div class="cifra"><div class="val">' + dinero(c.total) + '</div><div class="lbl">Compró en total</div></div></div>' +
        (debe ? '<div class="alerta roja">Debe ' + dinero(debe) + '</div>' : '') +
        '<p class="peq">' + (c.telefono ? '📞 ' + h(c.telefono) : '<span class="suave">Sin teléfono</span>') + (c.lugarId && lugar(c.lugarId) ? ' · 📍 ' + h(lugar(c.lugarId).nombre) : '') + '</p>' +
        '<div class="grupo-btn"><button class="btn primario" data-accion="cliente-repetir" data-id="' + h(c.clave) + '">🔁 Repetir el último pedido</button><button class="btn" data-accion="cliente-nuevo" data-id="' + h(c.clave) + '">＋ Pedido nuevo</button></div>' +
        '<div class="seccion-titulo">Historial</div>' +
        c.pedidos.slice().reverse().map(tarjeta).join('')
    });
  }

  // =====================================================================
  // Hojas de configuración
  // =====================================================================
  function abrirCatalogo() {
    abrirHoja({
      titulo: 'Catálogo y stock',
      render: () => {
        let html = '<p class="suave peq">Usa − y + para ajustar el stock (los pines que tienes en mano). Al marcar un pedido como «Entregado», el stock baja solo.</p>';
        const vis = pinesVisibles();
        if (!vis.length) html += '<div class="vacio">Todavía no hay pines.</div>';
        const cats = D.categorias.concat([{ id: '?', nombre: 'Sin categoría' }]);
        for (const c of cats) {
          const ps = vis.filter((pn) => (cat(pn.categoriaId) ? pn.categoriaId : '?') === c.id);
          if (!ps.length) continue;
          html += `<div class="cat-titulo">${h(c.nombre)}</div>`;
          for (const pn of ps) {
            const r = reservado(pn.id);
            const d = (pn.stock || 0) - r;
            html += `<div class="pin-fila"><div class="nombre" data-accion="pin-editar" data-id="${pn.id}"><b>${h(pn.nombre)}</b> ✏️
              <small>En pedidos: ${r} · <span class="${d < 0 ? 'rojo negrita' : ''}">Quedan: ${d}</span></small></div>
              <div class="contador"><button class="menos" data-accion="pin-stock" data-id="${pn.id}" data-valor="-1">−</button>
              <span class="n" data-accion="pin-stock-set" data-id="${pn.id}">${pn.stock || 0}</span>
              <button data-accion="pin-stock" data-id="${pn.id}" data-valor="1">+</button></div></div>`;
          }
        }
        html += '<div class="grupo-btn"><button class="btn primario ancho" data-accion="pin-editar">＋ Agregar un pin</button></div>';
        return html;
      }
    });
  }

  function htmlOpcionesCategoria(sel) {
    return D.categorias.map((c) => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${h(c.nombre)}</option>`).join('') +
      '<option value="__nueva">＋ Nueva categoría…</option>';
  }
  function crearCategoria(nombre) {
    const c = { id: uid('cat'), nombre, precioUnidad: 0, lotes: [] };
    D.categorias.push(c);
    guardar();
    return c;
  }

  function abrirPin(id) {
    const pn = id ? pin(id) : null;
    if (!D.categorias.length) crearCategoria('General');
    const f = { nombre: pn ? pn.nombre : '', categoriaId: pn ? pn.categoriaId : D.categorias[0].id, stock: pn ? pn.stock || 0 : 0 };
    abrirHoja({
      titulo: pn ? 'Editar pin' : 'Nuevo pin',
      volver: abrirCatalogo,
      render: () => `<label>Nombre del pin</label><input data-f="nombre" value="${h(f.nombre)}" placeholder="Ej.: Messi, Goku, Bandera…">
        <label>Categoría</label><select data-f="categoriaId">${htmlOpcionesCategoria(f.categoriaId)}</select>
        <label>Stock actual (cuántos tienes)</label><input data-f="stock" type="number" inputmode="numeric" value="${f.stock}">
        <div class="grupo-btn"><button class="btn primario ancho" data-accion="pin-guardar" data-id="${pn ? pn.id : ''}">Guardar</button></div>
        ${pn ? `<div class="grupo-btn"><button class="btn peligro ancho" data-accion="pin-eliminar" data-id="${pn.id}">Eliminar este pin</button></div>` : ''}`,
      onInput: (e) => {
        const k = e.target.dataset.f;
        if (!k) return;
        if (k === 'categoriaId' && e.target.value === '__nueva') {
          const n = (prompt('Nombre de la nueva categoría:') || '').trim();
          if (n) f.categoriaId = crearCategoria(n).id;
          e.target.innerHTML = htmlOpcionesCategoria(f.categoriaId);
          return;
        }
        f[k] = k === 'stock' ? Math.round(num(e.target.value)) : e.target.value;
      },
      datos: f
    });
  }

  function abrirPrecios() {
    abrirHoja({
      titulo: 'Precios',
      render: () => {
        let html = '<p class="suave peq">Cada categoría tiene un precio por unidad y, si quieres, precios por lote (ej.: 3 pines = 50 Bs). La app calcula siempre el precio más conveniente para el cliente.</p>';
        if (!D.categorias.length) html += '<div class="vacio">No hay categorías todavía.</div>';
        for (const c of D.categorias) {
          const usados = D.pines.filter((p) => p.categoriaId === c.id && !p.archivado).length;
          html += `<div class="carta">
            <label style="margin-top:0">Categoría</label><input data-cat="${c.id}" data-campo="nombre" value="${h(c.nombre)}">
            <label>Precio por unidad (${h(D.ajustes.moneda)})</label><input data-cat="${c.id}" data-campo="precioUnidad" type="number" inputmode="decimal" value="${c.precioUnidad || ''}" placeholder="0">
            <label>Lotes</label>
            ${(c.lotes || []).map((l, i) => `<div class="lote-fila"><span>Lote de</span><input data-cat="${c.id}" data-lote="${i}" data-campo="cantidad" type="number" inputmode="numeric" value="${l.cantidad || ''}" placeholder="3">
              <span>pines =</span><input data-cat="${c.id}" data-lote="${i}" data-campo="precio" type="number" inputmode="decimal" value="${l.precio || ''}" placeholder="50">
              <button class="btn peligro chico" data-accion="lote-eliminar" data-id="${c.id}" data-valor="${i}">✕</button></div>`).join('')}
            <button class="btn chico" data-accion="lote-agregar" data-id="${c.id}">＋ Agregar un lote</button>
            <div class="peq suave" style="margin-top:10px" id="ej-${c.id}">${ejemplosPrecio(c)}</div>
            <div class="peq suave" style="margin-top:6px">${usados} pin${usados === 1 ? '' : 'es'} en esta categoría</div>
            ${usados ? '' : `<div class="grupo-btn"><button class="btn peligro chico" data-accion="cat-eliminar" data-id="${c.id}">Eliminar categoría</button></div>`}
          </div>`;
        }
        html += '<button class="btn primario ancho" data-accion="cat-nueva">＋ Nueva categoría</button>';
        return html;
      },
      onInput: (e) => {
        const el = e.target;
        const c = cat(el.dataset.cat);
        if (!c) return;
        const campo = el.dataset.campo;
        if (el.dataset.lote !== undefined) c.lotes[+el.dataset.lote][campo] = num(el.value);
        else if (campo === 'nombre') c.nombre = el.value;
        else c.precioUnidad = num(el.value);
        guardar();
        const ej = $('#ej-' + c.id);
        if (ej) ej.innerHTML = ejemplosPrecio(c);
      }
    });
  }
  function ejemplosPrecio(c) {
    const ns = [1, 2, 3, 4, 5, 6, 10];
    const r = ns.map((n) => ({ n, p: precioCategoria(c, n) })).filter((x) => !x.p.sinPrecio);
    if (!r.length) return '<span class="naranja">Sin precio configurado</span>';
    return 'Ejemplos: ' + r.map((x) => `<b>${x.n}</b> = ${dinero(x.p.total)}`).join(' · ');
  }

  function abrirLugares() {
    abrirHoja({
      titulo: 'Lugares de entrega',
      render: () => '<div class="carta"><ul class="lista-simple">' + (D.lugares.length ? D.lugares.map((l) =>
        `<li class="fila"><span class="crece">📍 ${h(l.nombre)}</span>
          <button class="btn chico" data-accion="lugar-renombrar" data-id="${l.id}">✏️</button>
          <button class="btn peligro chico" data-accion="lugar-eliminar" data-id="${l.id}">✕</button></li>`).join('') : '<li class="vacio">No hay lugares.</li>') +
        '</ul></div><button class="btn primario ancho" data-accion="lugar-nuevo">＋ Nuevo lugar</button>'
    });
  }

  function abrirHorarios() {
    const f = hojaActual && hojaActual.datosHorario ? hojaActual.datosHorario : { desde: '15:00', hasta: '18:00', lugarId: D.lugares[0] ? D.lugares[0].id : '' };
    abrirHoja({
      titulo: 'Mis horarios',
      datosHorario: f,
      render: () => {
        const lista = D.disponibilidad.slice().sort((a, b) => ORDEN_DIAS.indexOf(a.dia) - ORDEN_DIAS.indexOf(b.dia) || a.desde.localeCompare(b.desde));
        let html = '<p class="suave peq">Indica cuándo y dónde puedes entregar. Estos horarios se proponen a los clientes por WhatsApp.</p><div class="carta"><ul class="lista-simple">';
        html += lista.length ? lista.map((s) => `<li class="fila"><span class="crece"><b>${cap(DIAS[s.dia])}</b> · ${s.desde} a ${s.hasta}<br><span class="suave peq">${h((lugar(s.lugarId) || {}).nombre || 'Sin lugar')}</span></span>
          <button class="btn peligro chico" data-accion="horario-eliminar" data-id="${s.id}">✕</button></li>`).join('') : '<li class="vacio">Todavía no hay horarios.</li>';
        html += `</ul></div><div class="carta"><h2>Agregar un horario</h2>
          <label style="margin-top:0">Días (puedes elegir varios)</label>
          <div class="segmentos">${ORDEN_DIAS.map((d) => `<button class="${ui.horDias.has(d) ? 'on neutro' : ''}" data-accion="horario-dia" data-id="${d}">${DIAS_CORTOS[d]}</button>`).join('')}</div>
          <div class="fila"><div class="crece"><label>Desde</label><input type="time" data-h="desde" value="${f.desde}"></div>
          <div class="crece"><label>Hasta</label><input type="time" data-h="hasta" value="${f.hasta}"></div></div>
          <label>Lugar</label><select data-h="lugarId"><option value="">— Elegir —</option>${D.lugares.map((l) => `<option value="${l.id}" ${l.id === f.lugarId ? 'selected' : ''}>${h(l.nombre)}</option>`).join('')}</select>
          <div class="grupo-btn"><button class="btn primario ancho" data-accion="horario-agregar">Agregar</button></div></div>`;
        return html;
      },
      onInput: (e) => { const k = e.target.dataset.h; if (k) f[k] = e.target.value; }
    });
  }

  function abrirRepartidor() {
    const f = { nombre: D.ajustes.repartidorNombre, tel: D.ajustes.repartidorTelefono };
    abrirHoja({
      titulo: 'Repartidor',
      render: () => `<p class="suave peq">La persona que hace las entregas. Desde la Agenda, el botón «Enviar entregas al repartidor» le manda por WhatsApp la lista del día: hora, lugar, cliente, teléfono, pines y monto a cobrar.</p>
        <label>Nombre</label><input data-r="nombre" value="${h(f.nombre)}">
        <label>Teléfono (WhatsApp)</label><input data-r="tel" type="tel" inputmode="tel" value="${h(f.tel)}" placeholder="+591 7xxxxxxx">
        <div class="grupo-btn"><button class="btn primario ancho" data-accion="repartidor-guardar">Guardar</button></div>`,
      onInput: (e) => { const k = e.target.dataset.r; if (k) f[k] = e.target.value; },
      datos: f
    });
  }

  function abrirMensajes() {
    abrirHoja({
      titulo: 'Mensajes',
      render: () => `<p class="suave peq">Puedes cambiar los textos. Las palabras entre llaves se reemplazan solas:
        <b>{cliente}</b>, <b>{pines}</b>, <b>{total}</b>, <b>{fecha}</b>, <b>{hora}</b>, <b>{lugar}</b>, <b>{estado_pago}</b>, <b>{horarios}</b>.</p>` +
        Object.keys(MENSAJES_BASE).map((k) => `<label>${NOMBRES_MENSAJES[k]}</label><textarea data-m="${k}" rows="7">${h(D.mensajes[k])}</textarea>`).join('') +
        '<div class="grupo-btn"><button class="btn peligro ancho" data-accion="mensajes-restaurar">Volver a los textos originales</button></div>',
      onInput: (e) => { const k = e.target.dataset.m; if (k) { D.mensajes[k] = e.target.value; guardar(); } }
    });
  }

  function abrirRespaldo() {
    const ult = D.ajustes.ultimoRespaldo;
    abrirHoja({
      titulo: 'Copia de seguridad',
      render: () => `<div class="carta"><p>Tus datos se guardan <b>solo en este teléfono</b>. Guarda una copia en Excel de vez en cuando (en Archivos, iCloud o envíatela por WhatsApp).</p>
          <p class="suave peq">Última copia: ${ult ? new Date(ult).toLocaleString('es-BO') : 'nunca'}</p>
          <button class="btn primario ancho" data-accion="respaldo-excel">💾 Guardar copia en Excel</button></div>
        <div class="carta"><p>¿Teléfono nuevo o datos perdidos? Elige un archivo de copia hecho con esta app.</p>
          <button class="btn ancho" data-accion="respaldo-restaurar">📂 Restaurar desde una copia</button>
          <input type="file" id="archivo-respaldo" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none"></div>`
    });
  }

  function abrirInstalar() {
    abrirHoja({
      titulo: 'Instalar en el iPhone',
      render: () => `<div class="carta"><ol style="padding-left:20px;line-height:1.7">
        <li>Abre esta página en <b>Safari</b>.</li>
        <li>Toca el botón <b>Compartir</b> (el cuadrado con la flecha ⬆️).</li>
        <li>Elige <b>«Agregar a pantalla de inicio»</b>.</li>
        <li>Toca <b>Agregar</b>. ¡Listo! El ícono «Pin Up!» aparece junto a tus apps.</li></ol>
        <p class="suave peq">Después funciona incluso sin internet.</p></div>`
    });
  }

  // =====================================================================
  // Excel: copia de seguridad e importación
  // =====================================================================
  async function compartirArchivo(blob, nombre) {
    const archivo = new File([blob], nombre, { type: blob.type });
    const movil = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    if (movil && navigator.canShare && navigator.canShare({ files: [archivo] })) {
      try { await navigator.share({ files: [archivo], title: nombre }); return true; }
      catch (e) { if (e.name === 'AbortError') return false; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    return true;
  }

  async function exportarExcel() {
    const usados = D.pines.filter((pn) => !pn.archivado || D.pedidos.some((p) => p.items[pn.id]));
    const cab = ['Cliente', 'Teléfono', 'Fecha', 'Hora', 'Lugar', 'Estado'].concat(usados.map((p) => p.nombre), ['Total pines', 'Total (' + D.ajustes.moneda + ')', 'Pagado', 'Notas']);
    const filasPed = [cab].concat(D.pedidos.slice().sort((a, b) => (a.fecha || '').localeCompare(b.fecha || '')).map((p) => [
      p.cliente, p.telefono, p.fecha ? fechaCorta(p.fecha) + '/' + p.fecha.slice(0, 4) : '', p.hora, (lugar(p.lugarId) || {}).nombre || '', nombreEstado(p.estado)
    ].concat(usados.map((pn) => p.items[pn.id] || 0), [calcular(p).cantidad, totalPedido(p), p.pagado ? 'Sí' : 'No', p.notas])));
    const filasStock = [['Pin', 'Categoría', 'Stock', 'En pedidos', 'Quedan']].concat(pinesVisibles().map((pn) => [
      pn.nombre, (cat(pn.categoriaId) || {}).nombre || '', pn.stock || 0, reservado(pn.id), disponible(pn.id)
    ]));
    D.ajustes.ultimoRespaldo = new Date().toISOString();
    const json = JSON.stringify(D);
    const trozos = [['NO MODIFICAR — copia de seguridad de la app Pin Up!']];
    for (let i = 0; i < json.length; i += 30000) trozos.push([json.slice(i, i + 30000)]);
    const blob = Excel.crearXlsx([
      { nombre: 'Pedidos', filas: filasPed, anchos: [16, 16, 12, 8, 20, 14].concat(usados.map(() => 10), [10, 10, 8, 40]) },
      { nombre: 'Stock', filas: filasStock, anchos: [20, 16, 8, 11, 8] },
      { nombre: 'Respaldo', filas: trozos, oculta: true }
    ]);
    const nombre = 'PinUp-copia-' + hoyISO() + '.xlsx';
    const ok = await compartirArchivo(blob, nombre);
    if (ok) { guardar(); aviso('Copia creada ✓'); if (hojaActual) refrescarHoja(); else render(); }
    else D.ajustes.ultimoRespaldo = null;
  }

  async function restaurarDesde(archivo) {
    try {
      const filas = await Excel.leerHojaXlsx(archivo, 'Respaldo');
      if (!filas || filas.length < 2) throw new Error('Este archivo no es una copia de Pin Up!');
      const json = filas.slice(1).map((f) => f[0] || '').join('');
      const nuevo = normalizar(JSON.parse(json));
      if (!confirm(`La copia tiene ${nuevo.pedidos.length} pedidos y ${nuevo.pines.length} pines.\n\nSe reemplazarán TODOS los datos actuales. ¿Continuar?`)) return;
      D = nuevo;
      guardar();
      cerrarHoja();
      aviso('Datos restaurados ✓');
    } catch (e) {
      alert('No se pudo leer la copia: ' + e.message);
    }
  }

  /* Importa pedidos desde un Excel con una fila de títulos (Cliente, Fecha, Hora, Lugar, Estado,
     una columna por pin, Pagado, Teléfono, Notas…). El archivo se lee en el teléfono: nada sale de él. */
  const sinAcentos = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  function serialAFecha(n) { const d = new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 86400000); return d.toISOString().slice(0, 10); }
  function leerFecha(v) {
    v = String(v || '').trim();
    if (!v) return '';
    if (/^\d+(\.\d+)?$/.test(v)) return serialAFecha(Number(v));
    let m = v.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[0];
    m = v.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    return '';
  }
  function leerHora(v) {
    v = String(v || '').trim();
    if (!v) return '';
    if (/^\d*\.?\d+(e-?\d+)?$/i.test(v) && Number(v) < 1) {
      const min = Math.round(Number(v) * 24 * 60);
      return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
    }
    const m = v.match(/(\d{1,2})[:h](\d{2})/);
    return m ? m[1].padStart(2, '0') + ':' + m[2] : '';
  }
  function leerEstado(v) {
    const s = sinAcentos(v);
    if (s.includes('entreg')) return 'entregado';
    if (s.includes('cancel')) return 'cancelado';
    if (s.includes('falta')) return 'faltahora';
    if (s.includes('confirm')) return 'confirmado';
    return 'coordinar';
  }

  async function importarDesdeExcel(archivo) {
    try {
      // Buscar la hoja cuya primera fila contiene "Cliente"
      let filas = null;
      for (const nombre of await Excel.nombresHojas(archivo)) {
        if (nombre === 'Respaldo') continue;
        const f = await Excel.leerHojaXlsx(archivo, nombre);
        if (f && f.length && f[0].some((c) => sinAcentos(c) === 'cliente')) { filas = f; break; }
      }
      if (!filas) throw new Error('No encontré una hoja con una columna «Cliente».');

      const cab = filas[0].map((c) => sinAcentos(c));
      const col = (...nombres) => cab.findIndex((c) => nombres.some((n) => c === n || c.startsWith(n)));
      const iC = col('cliente'), iF = col('fecha'), iH = col('hora'), iL = col('punto de entrega', 'lugar'),
        iE = col('estado'), iP = col('pagado'), iT = col('telefono'), iN = col('notas', 'nota');
      const conocidas = new Set([iC, iF, iH, iL, iE, iP, iT, iN]);
      const colPines = cab.map((c, i) => i).filter((i) => cab[i] && !conocidas.has(i) && !cab[i].startsWith('total'));

      const nuevos = [];
      for (const f of filas.slice(1)) {
        const cliente = String(f[iC] || '').trim();
        if (!cliente) continue;
        const items = {};
        colPines.forEach((i) => { const q = Math.round(num(f[i])); if (q > 0) items[i] = q; });
        let lugarTxt = iL >= 0 ? String(f[iL] || '').trim() : '';
        if (/^\d{5}$/.test(lugarTxt)) { // Excel convirtió un nombre como «20 de Octubre» en fecha
          const d = aFecha(serialAFecha(Number(lugarTxt)));
          lugarTxt = d.getDate() + ' de ' + cap(MESES[d.getMonth()]);
        }
        nuevos.push({
          cliente, items, lugarTxt,
          telefono: iT >= 0 ? String(f[iT] || '').trim() : '',
          fecha: iF >= 0 ? leerFecha(f[iF]) : '',
          hora: iH >= 0 ? leerHora(f[iH]) : '',
          estado: iE >= 0 ? leerEstado(f[iE]) : 'coordinar',
          pagado: iP >= 0 ? ['1', 'si', 'true', 'x', 'verdadero', 'pagado'].includes(sinAcentos(f[iP])) : false,
          notas: iN >= 0 ? String(f[iN] || '').trim() : ''
        });
      }
      if (!nuevos.length) throw new Error('No encontré pedidos en el archivo.');
      if (!confirm(`Encontré ${nuevos.length} pedidos en «${archivo.name}». ¿Importarlos?`)) return;

      // Pines: buscar por nombre (sin acentos) o crearlos
      const pinDeCol = {};
      for (const i of colPines) {
        const nombre = String(filas[0][i]).trim();
        let pn = D.pines.find((p) => sinAcentos(p.nombre) === sinAcentos(nombre));
        if (!pn) {
          if (!D.categorias.length) crearCategoria('General');
          pn = { id: uid('pin'), nombre, categoriaId: D.categorias[0].id, stock: 0 };
          D.pines.push(pn);
        }
        pinDeCol[i] = pn.id;
      }
      let importados = 0;
      for (const n of nuevos) {
        const items = {};
        for (const [i, q] of Object.entries(n.items)) items[pinDeCol[i]] = (items[pinDeCol[i]] || 0) + q;
        // Evitar duplicados si se importa dos veces el mismo archivo
        const firma = (p) => sinAcentos(p.cliente) + '|' + (p.fecha || '') + '|' + JSON.stringify(Object.keys(p.items).sort().map((k) => [k, p.items[k]]));
        const p = {
          id: uid('ped'), cliente: n.cliente, telefono: n.telefono, fecha: n.fecha, hora: n.hora, lugarId: '',
          estado: n.estado, pagado: n.pagado, notas: n.notas, items, precioEspecial: null, stockDescontado: false,
          creado: new Date().toISOString()
        };
        if (D.pedidos.some((x) => firma(x) === firma(p))) continue;
        if (n.lugarTxt) {
          let l = D.lugares.find((x) => sinAcentos(x.nombre) === sinAcentos(n.lugarTxt));
          if (!l) { l = { id: uid('lug'), nombre: n.lugarTxt }; D.lugares.push(l); }
          p.lugarId = l.id;
        }
        if (p.estado === 'entregado') p.sinStock = true; // ya entregados antes de usar la app
        if (p.pagado) p.pagadoEn = p.fecha || hoyISO();
        D.pedidos.push(p);
        importados++;
      }
      D.ajustes.importadoExcel = true;
      guardar();
      if (hojaActual) cerrarHoja(); else render();
      aviso(importados + ' pedidos importados ✓' + (importados < nuevos.length ? ` (${nuevos.length - importados} ya existían)` : ''));
    } catch (e) {
      alert('No se pudo importar el Excel: ' + e.message);
    }
  }

  // =====================================================================
  // Acciones (clics)
  // =====================================================================
  const ACC = {
    'hoja-cerrar': () => intentarCerrar(),
    'hoja-volver': () => { const v = hojaActual && hojaActual.volver; if (v) v(); },
    'hoy': () => { ui.diaSel = hoyISO(); ui.semana = lunesDe(ui.diaSel); render(); },
    'semana-ant': () => { ui.semana = sumarDias(ui.semana, -7); ui.diaSel = ui.semana; render(); },
    'semana-sig': () => { ui.semana = sumarDias(ui.semana, 7); ui.diaSel = ui.semana; render(); },
    'dia': (id) => { ui.diaSel = id; render(); },
    'filtro': (id) => { ui.filtro = id; render(); },
    'editar': (id) => abrirEditor(id),
    'menu-estado': (id) => abrirMenuEstado(id),
    'set-estado': (id, el) => {
      const p = pedido(id);
      cambiarEstado(p, el.dataset.valor);
      guardar();
      cerrarHoja();
      aviso(p.cliente + ': ' + nombreEstado(p.estado) + (p.estado === 'entregado' && !p.pagado ? ' — ¡ojo, no está pagado!' : ''));
    },
    'toggle-pago': (id) => {
      const p = pedido(id);
      const antes = congelado(p);
      p.pagado = !p.pagado;
      if (p.pagado) p.pagadoEn = hoyISO(); else delete p.pagadoEn;
      if (!antes && congelado(p)) p.totalGuardado = calcular(p).calculado;
      guardar();
      render();
      aviso(p.cliente + (p.pagado ? ': pagado ✓' : ': marcado como no pagado'));
    },
    'menu-wa': (id) => abrirMenuWa(id),
    'wa': (id, el) => {
      const p = pedido(id);
      const tipo = el.dataset.valor;
      if (tipo === 'propuesta') return abrirPropuesta(id);
      if (tipo === 'libre') { abrirWhatsApp(p.telefono, ''); cerrarHoja(); return; }
      abrirMensaje({ titulo: NOMBRES_MENSAJES[tipo] || 'Mensaje', texto: rellenar(D.mensajes[tipo], p), telefono: p.telefono, volver: () => abrirMenuWa(id) });
    },
    'mensaje': (id, el) => {
      const p = pedido(id);
      const tipo = el.dataset.valor;
      abrirMensaje({ titulo: NOMBRES_MENSAJES[tipo] || 'Mensaje', texto: rellenar(D.mensajes[tipo], p), telefono: p.telefono });
    },
    'msg-wa': () => { abrirWhatsApp(ui.msg.telefono, ui.msg.texto); },
    'msg-copiar': () => copiarTexto(ui.msg.texto),
    'wa-enviar-propuesta': (id) => {
      const p = pedido(id);
      const hs = proximosHorarios(14).filter((x) => ui.propSel.has(x.k));
      if (!hs.length) { aviso('Marca al menos un horario'); return; }
      abrirMensaje({ titulo: 'Proponer horarios', texto: rellenar(D.mensajes.propuesta, p, { horarios: hs.map(textoHorario).join('\n') }), telefono: p.telefono, volver: () => abrirPropuesta(id) });
    },
    'repartidor-dia': (fecha) => {
      abrirMensaje({ titulo: 'Para el repartidor', texto: mensajeRepartidor(fecha), telefono: D.ajustes.repartidorTelefono, volver: () => abrirRuta(fecha) });
    },

    // Editor de pedido
    'ed-mas': (id) => cambiarCantidad(id, +1),
    'ed-menos': (id) => cambiarCantidad(id, -1),
    'ed-estado': (id) => { borrador.estado = id; $('#ed-estados').innerHTML = htmlSegEstados(); },
    'ed-guardar': () => guardarEditor(),
    'ed-eliminar': () => {
      if (!confirm('¿Eliminar el pedido de ' + original.cliente + '? No se puede deshacer.')) return;
      if (original.stockDescontado) moverStock(original, +1);
      D.pedidos = D.pedidos.filter((p) => p !== original);
      guardar();
      cerrarHoja();
      aviso('Pedido eliminado');
    },

    // Catálogo
    'abrir-catalogo': () => abrirCatalogo(),
    'pin-stock': (id, el) => { const pn = pin(id); pn.stock = Math.max(0, (pn.stock || 0) + Number(el.dataset.valor)); guardar(); refrescarHoja(); },
    'pin-stock-set': (id) => {
      const pn = pin(id);
      const v = prompt('¿Cuántos ' + pn.nombre + ' tienes en mano?', pn.stock || 0);
      if (v === null) return;
      pn.stock = Math.max(0, Math.round(num(v)));
      guardar();
      refrescarHoja();
    },
    'pin-editar': (id) => abrirPin(id || null),
    'pin-guardar': (id) => {
      const f = hojaActual.datos;
      const nombre = (f.nombre || '').trim();
      if (!nombre) { aviso('Escribe el nombre del pin'); return; }
      if (id) Object.assign(pin(id), { nombre, categoriaId: f.categoriaId, stock: Math.max(0, f.stock) });
      else D.pines.push({ id: uid('pin'), nombre, categoriaId: f.categoriaId, stock: Math.max(0, f.stock) });
      guardar();
      abrirCatalogo();
      aviso('Pin guardado ✓');
    },
    'pin-eliminar': (id) => {
      const pn = pin(id);
      const usado = D.pedidos.some((p) => p.items[id]);
      if (!confirm(usado ? `${pn.nombre} aparece en pedidos. Se ocultará del catálogo pero los pedidos lo conservan. ¿Continuar?` : `¿Eliminar ${pn.nombre}?`)) return;
      if (usado) pn.archivado = true; else D.pines = D.pines.filter((p) => p.id !== id);
      guardar();
      abrirCatalogo();
    },

    // Precios
    'abrir-precios': () => abrirPrecios(),
    'cat-nueva': () => { const n = (prompt('Nombre de la nueva categoría:') || '').trim(); if (n) { crearCategoria(n); refrescarHoja(); } },
    'cat-eliminar': (id) => { if (!confirm('¿Eliminar esta categoría?')) return; D.categorias = D.categorias.filter((c) => c.id !== id); guardar(); refrescarHoja(); },
    'lote-agregar': (id) => { const c = cat(id); c.lotes = c.lotes || []; c.lotes.push({ cantidad: 0, precio: 0 }); guardar(); refrescarHoja(); },
    'lote-eliminar': (id, el) => { const c = cat(id); c.lotes.splice(Number(el.dataset.valor), 1); guardar(); refrescarHoja(); },

    // Lugares
    'abrir-lugares': () => abrirLugares(),
    'lugar-nuevo': () => { const n = (prompt('Nombre del lugar:') || '').trim(); if (n) { D.lugares.push({ id: uid('lug'), nombre: n }); guardar(); refrescarHoja(); } },
    'lugar-renombrar': (id) => { const l = lugar(id); const n = (prompt('Nuevo nombre:', l.nombre) || '').trim(); if (n) { l.nombre = n; guardar(); refrescarHoja(); } },
    'lugar-eliminar': (id) => {
      const l = lugar(id);
      const n = D.pedidos.filter((p) => p.lugarId === id && activo(p)).length;
      if (n) { alert(`${l.nombre} se usa en ${n} pedido(s) pendiente(s). Cámbialos antes de eliminarlo.`); return; }
      if (!confirm('¿Eliminar ' + l.nombre + '?')) return;
      D.lugares = D.lugares.filter((x) => x.id !== id);
      D.disponibilidad = D.disponibilidad.filter((s) => s.lugarId !== id);
      guardar();
      refrescarHoja();
    },

    // Horarios
    'abrir-horarios': () => abrirHorarios(),
    'horario-dia': (id) => { const d = Number(id); if (ui.horDias.has(d)) ui.horDias.delete(d); else ui.horDias.add(d); refrescarHoja(); },
    'horario-agregar': () => {
      const f = hojaActual.datosHorario;
      if (!ui.horDias.size) { aviso('Elige al menos un día'); return; }
      if (!f.desde || !f.hasta || f.hasta <= f.desde) { aviso('Revisa las horas'); return; }
      if (!f.lugarId) { aviso('Elige un lugar'); return; }
      for (const d of ui.horDias) D.disponibilidad.push({ id: uid('hor'), dia: d, desde: f.desde, hasta: f.hasta, lugarId: f.lugarId });
      ui.horDias.clear();
      guardar();
      refrescarHoja();
      aviso('Horario agregado ✓');
    },
    'horario-eliminar': (id) => { D.disponibilidad = D.disponibilidad.filter((s) => s.id !== id); guardar(); refrescarHoja(); },

    // Repartidor, mensajes, respaldo
    'abrir-repartidor': () => abrirRepartidor(),
    'repartidor-guardar': () => {
      const f = hojaActual.datos;
      D.ajustes.repartidorNombre = (f.nombre || '').trim();
      D.ajustes.repartidorTelefono = (f.tel || '').trim();
      guardar();
      cerrarHoja();
      aviso('Repartidor guardado ✓');
    },
    'abrir-mensajes': () => abrirMensajes(),
    'mensajes-restaurar': () => { if (confirm('¿Volver a los textos originales?')) { D.mensajes = Object.assign({}, MENSAJES_BASE); guardar(); refrescarHoja(); } },
    'abrir-respaldo': () => abrirRespaldo(),
    'respaldo-excel': () => exportarExcel(),
    'respaldo-restaurar': () => $('#archivo-respaldo').click(),
    'importar-excel': () => { const i = $('#archivo-importar'); i.value = ''; i.click(); },
    'abrir-instalar': () => abrirInstalar(),

    // Tablero y acciones rápidas
    'entregar': (id) => entregarRapido(id),
    'ir-filtro': (id) => { ui.filtro = id; ui.busqueda = ''; irA('pedidos'); },
    'ver-ruta': (fecha) => abrirRuta(fecha || hoyISO()),
    'ruta-dia': (fecha) => { ui.rutaDia = fecha; abrirRuta(fecha); },
    'ronda-iniciar': () => {
      const ids = entregasDelDia(ui.rutaDia).map((p) => p.id);
      if (!ids.length) return;
      ui.ronda = { ids, i: 0 };
      abrirRonda();
    },
    'ronda-sig': () => {
      ui.ronda.i++;
      if (ui.ronda.i < ui.ronda.ids.length) abrirRonda();
      else { abrirRuta(ui.rutaDia); aviso('Recordatorios terminados ✓'); }
    },
    'pegar-pedido': () => abrirPegar(''),
    'pegar-portapapeles': async () => {
      try {
        const t = await navigator.clipboard.readText();
        if (!t) { aviso('No hay texto copiado'); return; }
        ui.pegado = (ui.pegado.trim() ? ui.pegado.trim() + '\n' : '') + t.trim();
        refrescarHoja();
        aviso('Texto añadido ✓');
      } catch (e) { aviso('Mantén el dedo en el recuadro y elige «Pegar»'); $('#pegar-texto').focus(); }
    },
    'pegar-borrar': () => { ui.pegado = ''; ui.nombreCaptura = ''; refrescarHoja(); },
    'leer-capturas': () => { const i = $('#archivo-capturas'); i.value = ''; i.click(); },
    'pegar-crear': () => {
      const r = interpretarMensaje(ui.pegado);
      if (!r.nombre && ui.nombreCaptura) r.nombre = ui.nombreCaptura;
      const conocido = r.telefono ? clientes().find((c) => c.telefono.replace(/D/g, '').endsWith(r.telefono.replace(/D/g, '').slice(-8))) : null;
      abrirEditor(null, {
        cliente: r.nombre || (conocido ? conocido.nombre : ''),
        telefono: r.telefono || '',
        lugarId: r.lugarId || (conocido ? conocido.lugarId : ''),
        fecha: r.fecha, hora: r.hora, items: r.items,
        notas: ''
      });
    },
    'abrir-recibir': () => abrirRecibir(),
    'recibir-mas': (id) => cambiarRecibido(id, +1),
    'recibir-mas5': (id) => cambiarRecibido(id, +5),
    'recibir-menos': (id) => cambiarRecibido(id, -1),
    'recibir-guardar': () => {
      const entradas = Object.entries(ui.recibir).filter(([, q]) => q > 0);
      if (!entradas.length) { aviso('Indica cuántos pines llegaron'); return; }
      const total = entradas.reduce((s, [, q]) => s + q, 0);
      cerrarHoja();
      conDeshacer(total + ' pines sumados al stock ✓', () => entradas.forEach(([id, q]) => { const pn = pin(id); if (pn) pn.stock = (pn.stock || 0) + q; }));
    },
    'abrir-clientes': () => abrirClientes(),
    'cliente-ver': (clave) => abrirCliente(clave),
    'cliente-repetir': (clave) => {
      const c = clientes().find((x) => x.clave === clave);
      const u = c.pedidos[c.pedidos.length - 1];
      abrirEditor(null, { cliente: c.nombre, telefono: c.telefono, lugarId: c.lugarId, items: Object.assign({}, u.items), precioEspecial: u.precioEspecial });
    },
    'cliente-nuevo': (clave) => {
      const c = clientes().find((x) => x.clave === clave);
      abrirEditor(null, { cliente: c.nombre, telefono: c.telefono, lugarId: c.lugarId });
    },
    'ed-cliente': (clave) => {
      const c = clientes().find((x) => x.clave === clave);
      if (!c) return;
      borrador.cliente = c.nombre;
      if (c.telefono) borrador.telefono = c.telefono;
      if (c.lugarId && !borrador.lugarId) borrador.lugarId = c.lugarId;
      refrescarHoja();
      aviso('Cliente conocido: datos completados');
    },
    'activar-insignia': async () => {
      try {
        const r = await Notification.requestPermission();
        aviso(r === 'granted' ? 'Listo: el ícono mostrará las entregas del día' : 'Permiso no concedido');
      } catch (e) { aviso('Tu teléfono no lo permite'); }
      render();
    }
  };

  // =====================================================================
  // Eventos
  // =====================================================================
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-accion]');
    if (!el) return;
    const fn = ACC[el.dataset.accion];
    if (fn) { e.preventDefault(); fn(el.dataset.id, el, e); }
  });
  document.querySelectorAll('.tabbar button').forEach((b) => b.addEventListener('click', () => irA(b.dataset.tab)));
  // iPhone: bloquear el zoom con dos dedos (Safari ignora a veces user-scalable=no)
  ['gesturestart', 'gesturechange'].forEach((t) => document.addEventListener(t, (e) => e.preventDefault(), { passive: false }));
  // El zoom por doble toque ya queda bloqueado por «touch-action» en styles.css
  // (así los toques rápidos en − / + siguen funcionando).
  $('#fab').addEventListener('click', () => abrirEditor(null));
  $('#hoja-fondo').addEventListener('click', intentarCerrar);
  ['input', 'change'].forEach((tipo) => $('#hoja').addEventListener(tipo, (e) => {
    if (e.target.id === 'archivo-respaldo') {
      if (tipo === 'change' && e.target.files[0]) restaurarDesde(e.target.files[0]);
      return;
    }
    if (e.target.tagName === 'SELECT' && tipo === 'input') return; // se trata en "change"
    if (hojaActual && hojaActual.onInput) hojaActual.onInput(e);
  }));
  $('#archivo-capturas').addEventListener('change', (e) => {
    if (e.target.files.length) leerCapturas(e.target.files);
  });
  $('#archivo-importar').addEventListener('change', (e) => {
    if (e.target.files[0]) importarDesdeExcel(e.target.files[0]);
  });
  $('#vista').addEventListener('input', (e) => {
    if (e.target.id === 'buscar') {
      ui.busqueda = e.target.value;
      $('#lista-pedidos').innerHTML = htmlListaPedidos();
    }
  });

  // Si la app queda abierta de un día para otro, refrescar "hoy" al volver
  let ultimoDia = hoyISO();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && hoyISO() !== ultimoDia) {
      ultimoDia = hoyISO();
      ui.diaSel = ultimoDia;
      ui.semana = lunesDe(ultimoDia);
      if (!hojaActual) render();
    }
  });

  // iPhone, app abierta desde su ícono: iOS anuncia una altura demasiado pequeña
  // (le resta la barra de estado), lo que deja un hueco abajo. Usamos la altura real de la pantalla.
  function ajustarAltura() {
    const b = document.body;
    const instalada = navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    b.style.height = '';
    document.documentElement.style.height = '';
    b.style.bottom = '';
    const translucida = (document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]') || {}).content === 'black-translucent';
    if (!instalada || !ios || !translucida) return; // con la barra de la hora opaca, iOS da la altura correcta
    // Instalada en iPhone, la app ocupa siempre toda la pantalla: usamos esa altura.
    // (No nos fiamos de innerHeight: iOS puede anunciar la altura completa y aun así dejar el hueco.)
    const vertical = window.matchMedia('(orientation: portrait)').matches;
    const alto = vertical ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
    b.style.bottom = 'auto';
    b.style.height = alto + 'px';
    document.documentElement.style.height = alto + 'px';
  }
  window.addEventListener('resize', ajustarAltura);
  window.addEventListener('pageshow', ajustarAltura);

  // Teclado del iPhone: mientras está abierto, la hoja ocupa solo la parte visible
  // de la pantalla (encima del teclado), con la cabecera «Cerrar / Guardar» siempre visible.
  function ajustarTeclado() {
    const vv = window.visualViewport;
    if (!vv) return;
    const raiz = document.documentElement.style;
    raiz.setProperty('--vv-h', Math.round(vv.height) + 'px');
    raiz.setProperty('--vv-top', Math.round(vv.offsetTop) + 'px');
    const enCampo = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    const teclado = enCampo && (document.body.getBoundingClientRect().height - vv.height > 150);
    $('#hoja').classList.toggle('teclado', !!teclado);
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', ajustarTeclado);
    window.visualViewport.addEventListener('scroll', ajustarTeclado);
  }
  document.addEventListener('focusin', (e) => {
    if (!e.target.closest || !e.target.closest('#hoja')) return;
    setTimeout(() => {
      ajustarTeclado();
      // el campo elegido queda a la vista, desplazando solo el cuerpo de la hoja
      const cuerpo = $('#hoja-cuerpo');
      if (!cuerpo || !cuerpo.contains(e.target)) return;
      const rc = cuerpo.getBoundingClientRect();
      const re = e.target.getBoundingClientRect();
      if (re.top < rc.top + 10 || re.bottom > rc.bottom - 10) {
        cuerpo.scrollTo({ top: cuerpo.scrollTop + (re.top - rc.top) - rc.height / 3, behavior: 'smooth' });
      }
    }, 350);
  });
  document.addEventListener('focusout', () => setTimeout(ajustarTeclado, 150));
  window.addEventListener('orientationchange', () => setTimeout(ajustarAltura, 300));

  // =====================================================================
  // Arranque
  // =====================================================================
  ajustarAltura();
  render();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  window.pinUp = { get datos() { return D; }, ui, calcular, precioCategoria, totalPedido };
})();
