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
    recordatorio: '¡Hola {cliente}! 👋 Te recuerdo que {cuando} nos vemos a las {hora} en {lugar} para entregarte tus pines 📌\n{pines}\n{estado_pago}',
    cobro: '¡Hola {cliente}! 😊 Te escribo por el pago de tus pines:\n{pines}\nTotal: {total}\nFalta pagar: {saldo}\n\n¿Me confirmas cuándo puedes realizar el pago? ¡Gracias!',
    catalogo: '¡Hola! 😊 Estos son los pines que tengo disponibles:\n\n{lista}\n\n¿Cuáles te gustaría? 🙌',
    compra: '¡Hola! 👋 Quisiera hacer este pedido:\n\n{lista}\n\nTotal: {total}\n\n¿Lo tienes disponible? ¡Gracias! 🙌'
  };
  const RECORDATORIO_ANTERIOR = MENSAJES_BASE.recordatorio.replace('{cuando}', 'hoy'); // texto original de las primeras versiones
  const COBRO_ANTERIOR = MENSAJES_BASE.cobro.replace('\nFalta pagar: {saldo}', '');
  const NOMBRES_MENSAJES = {
    propuesta: 'Proponer horarios',
    confirmacion: 'Confirmar la entrega',
    recordatorio: 'Recordatorio',
    cobro: 'Recordar el pago',
    catalogo: 'Lista de pines disponibles',
    compra: 'Pedido a mi proveedor'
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
  const SVG_MENSAJE = '<svg class="ico-msg" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 9h8M8 12.5h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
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
  function aviso(msg, deshacer, etiqueta) {
    const a = $('#aviso');
    a.innerHTML = `<span>${h(msg)}</span>` + (deshacer ? `<button type="button" class="deshacer">${h(etiqueta || 'Deshacer')}</button>` : '');
    a.classList.toggle('con-accion', !!deshacer);
    if (deshacer) a.querySelector('.deshacer').onclick = () => { a.classList.remove('visible'); deshacer(); };
    a.classList.add('visible');
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => a.classList.remove('visible'), deshacer ? 6000 : 2600);
  }

  /* «Deshacer» vuelve a una foto anterior de los datos: en cuanto se guarda otro cambio, deja de ofrecerse. */
  function quitarDeshacer() {
    const a = $('#aviso');
    if (!a.classList.contains('con-accion')) return;
    a.classList.remove('visible', 'con-accion');
    a.innerHTML = '';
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
      compra: null, // último pedido al proveedor que todavía no llegó: { f, items }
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
    if (d.mensajes.recordatorio === RECORDATORIO_ANTERIOR) d.mensajes.recordatorio = MENSAJES_BASE.recordatorio;
    if (d.mensajes.cobro === COBRO_ANTERIOR) d.mensajes.cobro = MENSAJES_BASE.cobro;
    d.pedidos.forEach((p) => { if (!p.items) p.items = {}; });
    return d;
  }
  let datosDanados = false;
  function cargar() {
    const t = localStorage.getItem(CLAVE);
    try { if (t) return normalizar(JSON.parse(t)); }
    catch (e) { // ilegibles: se guarda una copia aparte antes de empezar de cero
      datosDanados = true;
      try { localStorage.setItem(CLAVE + '.danado', t); } catch (e2) { /* sin espacio */ }
    }
    return normalizar(null);
  }
  function guardar() {
    quitarDeshacer();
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
    buscaCliente: '',
    buscaPin: '',         // filtro de pines en el formulario de pedido
    ordenPines: null,     // orden de los pines, fijado al abrir el formulario
    comprar: {},          // cantidades cambiadas a mano en «Qué comprar»
    comprarDias: 30,
    masCitas: false,      // mostrar todos los horarios
    masTareas: false      // mostrar todas las tareas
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

  /* Costo de un pin: el suyo o, si no tiene, el de su categoría. null = no indicado. */
  function costoPin(pid) {
    const pn = pin(pid);
    if (!pn) return null;
    if (num(pn.costo) > 0) return num(pn.costo);
    const c = cat(pn.categoriaId);
    return c && num(c.costo) > 0 ? num(c.costo) : null;
  }
  /* Al entregar se guarda el costo de ese día: si después cambia, las ventas pasadas no se alteran. */
  function fijarCostos(p) {
    const antes = p.costos || {};
    delete p.costos;
    if (p.estado !== 'entregado') return;
    const costos = {};
    Object.entries(p.items).forEach(([id, q]) => { const c = antes[id] || costoPin(id); if (q > 0 && c) costos[id] = c; });
    if (Object.keys(costos).length) p.costos = costos;
  }
  /* Ganancia de unas ventas. Las que tienen algún pin sin costo (o no tienen precio) no se cuentan, para no inflarla. */
  function ganancia(ps) {
    let bs = 0, n = 0;
    const sinCosto = new Set();
    for (const p of ps) {
      let costo = 0, completo = totalPedido(p) > 0;
      for (const [id, q] of Object.entries(p.items)) {
        if (!(q > 0)) continue;
        const c = (p.costos && p.costos[id]) || costoPin(id);
        if (c) costo += c * q; else { completo = false; sinCosto.add(id); }
      }
      if (completo) { bs += totalPedido(p) - costo; n++; }
    }
    return { bs: Math.round(bs * 100) / 100, n, sinCosto };
  }

  const congelado = (p) => p.estado === 'entregado' || p.pagado;
  function totalPedido(p) {
    const c = calcular(p);
    if (c.especial) return c.total;
    if (congelado(p) && p.totalGuardado > 0) return p.totalGuardado;
    return c.total;
  }

  /* Pagos a cuenta: p.abonos = [{ f: día, m: monto }]. «Pagado» = no debe nada más. */
  const abonado = (p) => (p.abonos || []).reduce((t, a) => t + num(a.m), 0);
  const saldo = (p) => (p.pagado ? 0 : Math.max(0, Math.round((totalPedido(p) - abonado(p)) * 100) / 100));
  const textoPago = (p) => (p.pagado ? '✓ Pagado' : 'Cobrar ' + dinero(saldo(p)));
  function marcarPagado(p) {
    if (p.pagado) return;
    const antes = congelado(p);
    p.pagado = true;
    p.pagadoEn = hoyISO();
    if (!antes) p.totalGuardado = calcular(p).calculado;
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
    if (nuevo !== 'entregado') delete p.entregadoEn;
    else if (p.estado !== 'entregado') p.entregadoEn = hoyISO();
    p.estado = nuevo;
    fijarCostos(p);
    if (!antes && congelado(p)) p.totalGuardado = calcular(p).calculado;
  }
  /* Día en que cuenta la venta: la fecha prevista o, si no había o se entregó antes, el día de la entrega. */
  function fechaVenta(p) {
    if (p.fecha && (!p.entregadoEn || p.fecha <= p.entregadoEn)) return p.fecha;
    return p.entregadoEn || p.pagadoEn || '';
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
      cuando: !p.fecha ? '(día por definir)' : p.fecha === hoyISO() ? 'hoy' : p.fecha === sumarDias(hoyISO(), 1) ? 'mañana' : 'el ' + fechaLarga(p.fecha).toLowerCase(),
      hora: p.hora || '(por definir)',
      lugar: lug ? lug.nombre : '(por definir)',
      pines: listaPines(p, '\n', '• '),
      total: dinero(tot),
      estado_pago: p.pagado ? 'Ya está pagado ✅' : (abonado(p) > 0 ? 'Pagaste a cuenta: ' + dinero(abonado(p)) + '\n' : '') + 'A pagar en la entrega: ' + dinero(saldo(p)),
      saldo: dinero(saldo(p)),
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

  // =====================================================================
  // Citas: horarios habituales convertidos en botones
  // =====================================================================
  const aMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const deMin = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

  /* Horas posibles de un horario: cada 30 min (cada hora si dura más de 4 h), sin las que ya pasaron. */
  function horasDe(x) {
    const ini = aMin(x.desde), fin = aMin(x.hasta), paso = fin - ini > 240 ? 60 : 30;
    const ahora = new Date();
    const minimo = x.fecha === hoyISO() ? ahora.getHours() * 60 + ahora.getMinutes() : -1;
    const res = [];
    for (let m = ini; m < fin; m += paso) if (m > minimo) res.push(deMin(m));
    return res;
  }
  /* Botones de horario. «sel» = cita actual { fecha, hora, lugarId }; «propio» = pedido que no cuenta como ocupado. */
  function htmlCitas(sel, propio, dias) {
    const todos = proximosHorarios(14).map((x) => ({ x, horas: horasDe(x) })).filter((g) => g.horas.length);
    if (!todos.length) return '<p class="peq suave">Guarda tus horarios en <b>Más → Mis horarios disponibles</b> y aquí podrás elegir la cita con un toque.</p>';
    const visibles = ui.masCitas ? todos : todos.slice(0, dias || 4);
    let hayOcupadas = false;
    const html = visibles.map(({ x, horas }) => {
      const l = lugar(x.lugarId);
      return '<div class="cita-dia"><div class="cita-tit"><b>' + (x.fecha === hoyISO() ? 'Hoy' : fechaCorta(x.fecha)) + '</b> · ' + h(l ? l.nombre : 'sin lugar') + '</div><div class="cita-horas">' +
        horas.map((hr) => {
          const n = D.pedidos.filter((p) => activo(p) && p.id !== propio && p.fecha === x.fecha && p.hora === hr).length;
          if (n) hayOcupadas = true;
          const on = sel && sel.fecha === x.fecha && sel.hora === hr && sel.lugarId === x.lugarId;
          return '<button type="button" class="' + (on ? 'on' : n ? 'ocupada' : '') + '" data-accion="cita-elegir" data-valor="' + x.fecha + '|' + hr + '|' + h(x.lugarId) + '">' + hr + (n ? ' <small>(' + n + ')</small>' : '') + '</button>';
        }).join('') + '</div></div>';
    }).join('');
    return html + (hayOcupadas ? '<p class="peq suave">(1) = ya tienes una entrega a esa hora.</p>' : '') +
      (todos.length > visibles.length ? '<button type="button" class="btn chico" data-accion="citas-mas">Ver más horarios</button>' : '');
  }

  // =====================================================================
  // Mensajes ya enviados (se anotan al tocar «WhatsApp» o «Copiar el texto»)
  // =====================================================================
  const citaDe = (p) => (p.fecha || '') + '|' + (p.hora || '') + '|' + (p.lugarId || '');
  const citaCompleta = (p) => !!(p.fecha && p.hora && p.lugarId);
  function anotarMensaje(id, tipo) {
    const p = pedido(id);
    if (!p || !tipo) return;
    p.avisos = Object.assign({}, p.avisos, { [tipo]: { t: new Date().toISOString(), cita: citaDe(p) } });
    guardar();
  }
  /* Fecha (ISO) del último mensaje de ese tipo. Confirmación y recordatorio dejan de valer si cambió la cita. */
  function mensajeEnviado(p, tipo) {
    const a = p.avisos && p.avisos[tipo];
    if (!a || ((tipo === 'confirmacion' || tipo === 'recordatorio') && a.cita !== citaDe(p))) return '';
    return iso(new Date(a.t));
  }
  const enviadoHaceMenosDe = (p, tipo, dias) => { const f = mensajeEnviado(p, tipo); return !!f && f > sumarDias(hoyISO(), -dias); };

  // =====================================================================
  // «Qué hacer ahora»
  // =====================================================================
  function tareas(excluir) {
    const hoy = hoyISO(), manana = sumarDias(hoy, 1);
    const ahora = deMin(new Date().getHours() * 60 + new Date().getMinutes());
    const res = [];
    const poner = (p, orden, texto, boton, accion, tipo) => res.push({ p, orden, texto, boton, accion, tipo });
    for (const p of D.pedidos) {
      if (p.estado === 'cancelado') continue;
      if (p.estado === 'entregado') {
        const f = fechaVenta(p);
        if (!p.pagado && saldo(p) > 0 && f < hoy && !enviadoHaceMenosDe(p, 'cobro', 3)) poner(p, 5, 'Debe ' + dinero(saldo(p)) + (f ? ' desde el ' + fechaCorta(f) : ''), 'Cobrar', 'mensaje', 'cobro');
        continue;
      }
      if (p.fecha && p.fecha < hoy) { poner(p, 1, 'Entrega atrasada (' + fechaCorta(p.fecha) + ')', 'Resolver', 'tarea-ver', ''); continue; }
      if (p.id === excluir) continue;
      if (!citaCompleta(p)) {
        const urge = p.fecha && p.fecha <= manana;
        if (!urge && enviadoHaceMenosDe(p, 'propuesta', 2)) continue; // esperando la respuesta del cliente
        const env = mensajeEnviado(p, 'propuesta');
        const texto = env && !p.fecha ? 'Sin respuesta desde el ' + fechaCorta(env) : !p.fecha ? 'Falta fijar la fecha' : (!p.hora ? 'Falta la hora' : 'Falta el lugar') + ' (' + fechaCorta(p.fecha) + ')';
        if (!p.fecha && !env && D.disponibilidad.length) poner(p, 3, texto, 'Proponer', 'mensaje', 'propuesta');
        else poner(p, urge ? 2 : 3, texto, 'Fijar', 'cita', 'propuesta');
        continue;
      }
      const cita = (p.fecha === hoy ? 'Hoy' : p.fecha === manana ? 'Mañana' : fechaCorta(p.fecha)) + ' ' + p.hora;
      if (p.fecha === hoy) {
        if (p.hora > ahora && !mensajeEnviado(p, 'recordatorio') && mensajeEnviado(p, 'confirmacion') !== hoy) poner(p, 2, cita + ': falta recordárselo', 'Recordar', 'mensaje', 'recordatorio');
      } else if (!mensajeEnviado(p, 'confirmacion') && !mensajeEnviado(p, 'recordatorio')) poner(p, 4, cita + ': falta confirmar', 'Confirmar', 'mensaje', 'confirmacion');
    }
    const clave = (x) => (x.p.fecha || '9999') + (x.p.hora || '99');
    return res.sort((a, b) => a.orden - b.orden || clave(a).localeCompare(clave(b)));
  }
  function htmlTareas(excluir) {
    const ts = tareas(excluir);
    if (!ts.length) return D.pedidos.some(activo) ? '<div class="al-dia">✓ Todo al día</div>' : '';
    const vis = ui.masTareas || ts.length <= 5 ? ts : ts.slice(0, 4);
    return '<div class="carta tareas"><h2>Qué hacer ahora <span class="cuenta">' + ts.length + '</span></h2>' + vis.map((t) => '<div class="tarea' + (t.orden === 1 ? ' urgente' : '') + '">' +
      '<div class="crece" data-accion="tarea-ver" data-id="' + t.p.id + '" data-valor="' + t.tipo + '"><b>' + h(t.p.cliente) + '</b><span>' + h(t.texto) + '</span></div>' +
      '<button class="btn primario chico" data-accion="' + t.accion + '" data-id="' + t.p.id + '" data-valor="' + t.tipo + '">' + t.boton + '</button></div>').join('') +
      (ts.length > vis.length ? '<button class="btn chico ancho" data-accion="tareas-mas">Ver las ' + ts.length + ' tareas</button>' : '') + '</div>';
  }

  /* Pines con stock libre y sus precios, para responder «¿qué tienes disponible?». */
  function textoDisponibles() {
    const partes = [];
    for (const c of D.categorias.concat([{ id: '?', nombre: 'Otros' }])) {
      const ps = pinesVisibles().filter((pn) => (cat(pn.categoriaId) ? pn.categoriaId : '?') === c.id && disponible(pn.id) > 0);
      if (!ps.length) continue;
      const precios = [];
      if (num(c.precioUnidad) > 0) precios.push(dinero(num(c.precioUnidad)) + ' c/u');
      (c.lotes || []).filter((l) => num(l.cantidad) > 0 && num(l.precio) > 0).sort((a, b) => a.cantidad - b.cantidad).forEach((l) => precios.push(l.cantidad + ' por ' + dinero(num(l.precio))));
      partes.push('📌 ' + c.nombre + (precios.length ? ' (' + precios.join(' · ') + ')' : '') + '\n' + ps.map((pn) => '• ' + pn.nombre).join('\n'));
    }
    return partes.join('\n\n');
  }

  // =====================================================================
  // Qué comprar: pedidos pendientes + ventas recientes − stock − lo que ya viene en camino
  // =====================================================================
  const enCamino = (pid) => (D.compra && D.compra.items[pid]) || 0;
  function vendidosDesde(dias) {
    const v = {};
    if (dias > 0) D.pedidos.forEach((p) => { if (p.estado === 'entregado' && fechaVenta(p) > sumarDias(hoyISO(), -dias)) Object.entries(p.items).forEach(([id, q]) => { v[id] = (v[id] || 0) + q; }); });
    return v;
  }
  function sugerenciasCompra() {
    const v = vendidosDesde(ui.comprarDias);
    return pinesVisibles().map((pn) => {
      const r = reservado(pn.id), vend = v[pn.id] || 0, camino = enCamino(pn.id);
      return { pn, r, vend, camino, sug: Math.max(0, r + vend - (pn.stock || 0) - camino) };
    }).sort((a, b) => b.sug - a.sug);
  }
  /* Cantidades finales: lo sugerido, salvo lo que ella cambió a mano. */
  function cantidadesCompra() {
    const items = {};
    sugerenciasCompra().forEach((x) => { const q = ui.comprar[x.pn.id] !== undefined ? ui.comprar[x.pn.id] : x.sug; if (q > 0) items[x.pn.id] = q; });
    return items;
  }
  const sumaItems = (items) => Object.values(items).reduce((a, b) => a + b, 0);
  function abrirComprar(conservar) {
    if (conservar !== true) ui.comprar = {};
    abrirHoja({
      titulo: 'Qué comprar',
      render: () => {
        if (!pinesVisibles().length) return '<div class="alerta">Todavía no hay pines. Agrégalos en el catálogo.</div>';
        const sugs = sugerenciasCompra(), items = cantidadesCompra(), n = sumaItems(items);
        let html = '<p class="suave peq">Lo necesario para tus pedidos pendientes y para vender lo mismo que en los últimos días, sin contar lo que ya tienes. Puedes cambiar las cantidades.</p>' +
          '<div class="chips">' + [[0, 'Solo pedidos'], [15, '15 días de venta'], [30, '30 días']].map(([d, t]) => '<button class="' + (ui.comprarDias === d ? 'on' : '') + '" data-accion="comprar-dias" data-valor="' + d + '">' + t + '</button>').join('') + '</div>';
        if (D.compra) html += '<div class="alerta">🚚 Ya pediste ' + sumaItems(D.compra.items) + ' pines el ' + fechaCorta(D.compra.f) + ': están descontados de esta lista.<div class="grupo-btn"><button class="btn chico" data-accion="compra-olvidar">Ya no los espero</button></div></div>';
        const fila = (x) => {
          const q = items[x.pn.id] || 0;
          const det = ['Stock ' + (x.pn.stock || 0), x.r ? 'pedidos ' + x.r : '', x.vend ? 'vendidos ' + x.vend : '', x.camino ? 'en camino ' + x.camino : ''].filter(Boolean).join(' · ');
          return '<div class="pin-fila"><div class="nombre">' + h(x.pn.nombre) + '<small>' + det + '</small></div><div class="contador"><button class="menos" data-accion="comprar-menos" data-id="' + x.pn.id + '">−</button><span class="n" id="cp-' + x.pn.id + '">' + q + '</span><button data-accion="comprar-mas" data-id="' + x.pn.id + '">+</button></div></div>';
        };
        const si = sugs.filter((x) => x.sug > 0), no = sugs.filter((x) => !x.sug);
        html += si.length ? '<div class="cat-titulo">Te conviene comprar</div>' + si.map(fila).join('') : '<div class="al-dia">✓ Tienes stock suficiente</div>';
        if (no.length) html += '<div class="cat-titulo">Otros pines</div>' + no.map(fila).join('');
        let costo = 0, sinCosto = 0;
        Object.entries(items).forEach(([id, q]) => { const c = costoPin(id); if (c === null) sinCosto++; else costo += c * q; });
        return html + '<div class="caja-total"><div class="fila entre"><span>' + n + ' pin' + (n === 1 ? '' : 'es') + '</span>' + (costo > 0 ? '<b>≈ ' + dinero(costo) + '</b>' : '') + '</div>' +
          (costo > 0 && sinCosto ? '<div class="peq suave">Sin contar ' + sinCosto + ' pin' + (sinCosto > 1 ? 'es' : '') + ' sin costo indicado</div>' : '') + '</div>' +
          '<div class="grupo-btn"><button class="btn primario ancho" data-accion="comprar-mensaje">Preparar la lista para mi proveedor</button></div>';
      }
    });
  }
  /* Al enviar o copiar la lista, esos pines quedan «en camino» hasta que llegan. */
  function anotarCompra() {
    const items = Object.assign({}, D.compra ? D.compra.items : {});
    Object.entries(ui.msg.compra).forEach(([id, q]) => { items[id] = (items[id] || 0) + q; });
    D.compra = { f: hoyISO(), items };
    ui.msg.compra = null; // enviar y copiar la misma lista no la cuenta dos veces
    ui.comprar = {};
    guardar();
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
      cambiarEstado(p, 'entregado'); // antes de marcar el pago: aquí queda fijado el precio de hoy
      marcarPagado(p);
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
    // Mismo nombre con teléfonos distintos = clientes distintos
    const tel8 = (t) => String(t || '').replace(/\D/g, '').slice(-8);
    const tels = new Map();
    for (const p of ordenados) {
      const n = sinAcentos(p.cliente);
      if (!tels.has(n)) tels.set(n, new Set());
      if (tel8(p.telefono)) tels.get(n).add(tel8(p.telefono));
    }
    for (const p of ordenados) {
      const n = sinAcentos(p.cliente);
      if (!n) continue;
      const k = tels.get(n).size > 1 ? n + '|' + tel8(p.telefono) : n;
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
    return clientes().filter((c) => sinAcentos(c.nombre).includes(q) || (qd.length >= 3 && c.telefono.replace(/\D/g, '').includes(qd))).slice(0, max || 50);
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

  const MESES_SIN = MESES.concat('setiembre');
  /* Día escrito en un mensaje (texto sin acentos): «25/12», «25 de diciembre», «el día 25», «mañana», «viernes»… */
  function leerDia(txt) {
    const hoy = hoyISO(), anio = Number(hoy.slice(0, 4));
    const fechaValida = (y, m, d) => { const x = new Date(y, m, d); return x.getMonth() === m && x.getDate() === d ? iso(x) : ''; };
    // Sin año: la próxima vez que cae ese día, si no está demasiado lejos (si no, será otra cosa)
    const cercana = (d, m) => [fechaValida(anio, m, d), fechaValida(anio + 1, m, d)].find((x) => x && x >= hoy && x <= sumarDias(hoy, 90)) || '';
    let m = txt.match(/(?:^|[^\d/])((\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?)(?![\d/])/);
    if (m) {
      const f = m[4] ? fechaValida(Number(m[4].length === 2 ? '20' + m[4] : m[4]), Number(m[3]) - 1, Number(m[2])) : cercana(Number(m[2]), Number(m[3]) - 1);
      if (f >= hoy) return { fecha: f, trozo: m[1] };
    }
    const re = new RegExp('(\\S+\\s+)?\\b((\\d{1,2}) de (' + MESES_SIN.join('|') + '))\\b', 'g');
    while ((m = re.exec(txt))) {
      if (/^(av|avenida|calle|plaza|plazuela|la|en|parada|barrio|zona|mercado)\.?\s*$/.test(m[1] || '')) continue; // «avenida 6 de agosto»
      const f = cercana(Number(m[3]), Math.min(MESES_SIN.indexOf(m[4]), 12) === 12 ? 8 : MESES_SIN.indexOf(m[4]));
      if (f) return { fecha: f, trozo: m[2] };
    }
    if ((m = txt.match(/\bdia (\d{1,2})\b/))) {
      for (let i = 0; i < 31; i++) { const f = sumarDias(hoy, i); if (Number(f.slice(8)) === Number(m[1])) return { fecha: f, trozo: m[0] }; }
    }
    if (/pasado manana/.test(txt)) return { fecha: sumarDias(hoy, 2) };
    if (/\bhoy\b/.test(txt)) return { fecha: hoy };
    if ((txt.match(/\bmanana\b/g) || []).length > (txt.match(/\bla manana\b/g) || []).length) return { fecha: sumarDias(hoy, 1) }; // «mañana», pero no «en la mañana»
    const d = DIAS_SIN.findIndex((x) => new RegExp('\\b' + x + '\\b').test(txt));
    if (d >= 0) return { fecha: sumarDias(hoy, (d - aFecha(hoy).getDay() + 7) % 7) };
    return { fecha: '' };
  }
  /* Hora escrita en un mensaje: «16:30», «4:30pm», «4 pm», «a las 4 y media», «a las 9 de la noche», «a la 1»… */
  function leerHoraTexto(txt) {
    let m = txt.match(/\b(\d{1,2})[:h](\d{2})(?!\d)/) || txt.match(/\b(\d{1,2})()(?=\s*[ap]\.?\s?m\b)/) || txt.match(/\ba las? (\d{1,2})( y media| y cuarto)?(?![\d:])/);
    if (!m) return /\b(al|a) medio ?dia\b/.test(txt) ? { hora: '12:00' } : { hora: '' };
    let hh = Number(m[1]);
    const mm = m[2] === ' y media' ? 30 : m[2] === ' y cuarto' ? 15 : Number(m[2] || 0);
    const detras = txt.slice(m.index + m[0].length).match(/^\s*(?:([ap])\.?\s?m\b\.?|(?:de|en|por) la (manana|tarde|noche)\b)/);
    const momento = detras && detras[2] ? detras[2] : /\b(en|por|de) la noche\b|\besta noche\b/.test(txt) ? 'noche' : /\b(en|por|de) la tarde\b|\besta tarde\b/.test(txt) ? 'tarde' : /\b(en|por|de) la manana\b/.test(txt) ? 'manana' : '';
    if (detras && detras[1]) hh = hh % 12 + (detras[1] === 'p' && hh <= 12 ? 12 : 0) + (hh > 12 ? 12 : 0);
    else if (momento === 'tarde' || momento === 'noche') { if (hh < 12) hh += 12; }
    else if (!momento && hh >= 1 && hh <= 8 && m[1][0] !== '0') hh += 12; // «a las 4» = 16:00
    if (hh > 23 || mm > 59) return { hora: '' };
    return { hora: String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'), trozo: m[0] + (detras ? detras[0] : '') };
  }
  function interpretarMensaje(texto) {
    const res = { items: {}, telefono: '', lugarId: '', fecha: '', hora: '', nombre: '', detalles: [] };
    const plano = sinAcentos(texto);

    // Lugar conocido. Se quita del texto para no leer «20 de Octubre» como fecha o como cantidad.
    let resto = plano;
    const palabras = plano.replace(/[^a-z0-9]+/g, ' ').split(' ');
    for (const l of D.lugares) {
      const clave = sinAcentos(l.nombre).replace(/\(.*\)/, '').trim();
      if (!clave) continue;
      const entero = plano.includes(clave);
      if (entero || clave.split(' ').some((w) => w.length >= 6 && !MESES_SIN.includes(w) && palabras.includes(w))) {
        res.lugarId = l.id;
        if (entero) resto = resto.split(clave).join(' | ');
        break;
      }
    }

    // Día y hora: también se quitan, para que sus números no se tomen por cantidades
    const quitar = (trozo) => { resto = resto.replace(trozo, ' | '); };
    const f = leerDia(resto);
    if (f.trozo) quitar(f.trozo);
    const t = leerHoraTexto(resto);
    if (t.trozo) quitar(t.trozo);
    res.fecha = f.fecha;
    res.hora = t.hora;

    // «|» separa las partes de la frase (coma, línea nueva…) para no mezclar cantidades
    const toks = resto.replace(/\b(pin|pins|pines)\s*:/g, '$1 | ').replace(/(\D):/g, '$1 ').replace(/:(\D|$)/g, ' $1')
      .replace(/[,;\n]+/g, ' | ').replace(/[^a-z0-9:+|]+/g, ' ').split(' ').filter(Boolean);
    const usados = new Set();
    const menciones = {}; // pin → cantidades leídas (null = sin cantidad)

    // Pines: primero los nombres completos (los más largos antes: «Messi Barcelona» gana a «Messi»)
    // y después una sola palabra del nombre (ej. «Ronaldo»), si no la comparten varios pines
    const nombres = pinesVisibles().map((pn) => ({ id: pn.id, v: sinAcentos(pn.nombre).replace(/[^a-z0-9]+/g, ' ').split(' ').filter(Boolean) })).filter((x) => x.v.length);
    const veces = {};
    nombres.forEach((x) => new Set(x.v).forEach((w) => { veces['_' + w] = (veces['_' + w] || 0) + 1; }));
    const sueltas = [];
    nombres.forEach((x) => { if (x.v.length > 1) x.v.forEach((w) => { if (w.length >= 4 && !PALABRAS_VACIAS.has(w) && veces['_' + w] === 1) sueltas.push({ id: x.id, v: [w] }); }); });
    const hallados = [];
    for (const { id, v } of nombres.sort((a, b) => b.v.length - a.v.length).concat(sueltas)) {
      for (let i = 0; i + v.length <= toks.length; i++) {
        if (!v.every((w, j) => !usados.has(i + j) && (toks[i + j] === w || toks[i + j] === w + 's' || toks[i + j] === w + 'es'))) continue;
        v.forEach((w, j) => usados.add(i + j));
        hallados.push({ id, i, fin: i + v.length });
      }
    }
    // Cantidades, en el orden del texto; cada número sirve para un solo pin
    const RELLENO = new Set(['x', 'de', 'del', 'pin', 'pins', 'pines']);
    const tomar = (k) => { const q = usados.has(k) ? null : leerCantidad(toks[k]); if (q !== null) usados.add(k); return q; };
    for (const { id, i, fin } of hallados.sort((a, b) => a.i - b.i)) {
      let k = i - 1;
      while (RELLENO.has(toks[k])) k--;
      let q = tomar(k);
      if (q === null) {
        k = toks[fin] === 'x' ? fin + 1 : fin;
        if (!/^(bs|bolivianos)$/.test(toks[k + 1] || '')) q = tomar(k); // «Messi 20 bs» es un precio
      }
      (menciones[id] = menciones[id] || []).push(q);
    }

    // Si el pin se nombra varias veces («¿tienes Messi? … quiero 2 Messi»), cuentan solo las cantidades dichas
    for (const [id, qs] of Object.entries(menciones)) {
      const dichas = qs.filter((q) => q !== null);
      res.items[id] = dichas.length ? dichas.reduce((a, b) => a + b, 0) : 1;
    }

    // Teléfono boliviano (8 cifras que empiezan por 6 o 7, con o sin +591)
    const tel = texto.match(/(\+?591[\s-]?)?([67]\d{3}[\s-]?\d{4})/);
    if (tel) res.telefono = '+591 ' + tel[2].replace(/\D/g, '');

    // Nombre: «soy Ana», «me llamo Ana»
    const m = texto.match(/(?:soy|me llamo|mi nombre es)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ]+)/i);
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
  let borradorInicial = null;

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
    $('#hoja').innerHTML = `<div class="hoja-cab">${izq}<h2>${h(c.titulo)}</h2>${der}</div><div id="hoja-cuerpo" class="${c.pie ? 'con-pie' : ''}">${c.render()}</div>${c.pie ? `<div class="hoja-pie">${c.pie()}</div>` : ''}`;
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
    if (hojaActual && hojaActual.confirmarCierre && JSON.stringify(borrador) !== borradorInicial && !confirm('¿Salir sin guardar los cambios?')) return;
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
      ${activo(p) && !citaCompleta(p) ? `<button class="btn chico fijar" data-accion="cita" data-id="${p.id}">📅 Fijar cita</button>` : ''}
      <div class="pines" data-accion="editar" data-id="${p.id}">${pines ? '📌 ' + h(pines) : '<span class="suave">Sin pines</span>'}</div>
      ${p.notas ? `<div class="det peq" data-accion="editar" data-id="${p.id}">📝 ${h(p.notas)}</div>` : ''}
      <div class="acciones">
        ${precio}
        <button class="pago ${p.pagado ? 'si' : p.estado === 'entregado' ? 'no' : 'luego'}" data-accion="pago" data-id="${p.id}">${p.pagado ? '✓ Pagado' : p.estado === 'entregado' && saldo(p) > 0 ? 'Debe ' + dinero(saldo(p)) : abonado(p) > 0 ? 'Falta ' + dinero(saldo(p)) : 'No pagado'}</button>
        <span class="crece"></span>
        <button class="btn chico ico-btn" data-accion="menu-wa" data-id="${p.id}" aria-label="Mensaje al cliente">${SVG_MENSAJE}</button>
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

    if (ui.versionNueva) html += '<button class="alerta version" data-accion="actualizar-app">✨ Hay una versión nueva. <b>Toca para actualizar</b></button>';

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
      const tipoPx = esHoy ? 'recordatorio' : 'confirmacion';
      const atrasada = esHoy && px.hora && px.hora < String(ahora.getHours()).padStart(2, '0') + ':' + String(ahora.getMinutes()).padStart(2, '0');
      html += `<div class="proxima">
        <div class="etq">${atrasada ? '⏰ Entrega pendiente' : 'Próxima entrega'}</div>
        <div class="fila entre"><div class="cuando ${esHoy ? '' : 'con-fecha'}">${esHoy ? '' : h(fechaCorta(px.fecha)) + ' · '}${h(px.hora || 'sin hora')}</div>
          <div class="${px.pagado ? 'verde' : 'cobrar'}">${textoPago(px)}</div></div>
        <div class="quien" data-accion="editar" data-id="${px.id}">${h(px.cliente)} · <span>${h(l ? l.nombre : 'lugar por definir')}</span></div>
        <div class="que">📌 ${h(listaPines(px, ', ', ''))}</div>
        <div class="grupo-btn">
          ${!citaCompleta(px) ? `<button class="btn" data-accion="cita" data-id="${px.id}">📅 Fijar cita</button>`
            : `<button class="btn" data-accion="mensaje" data-id="${px.id}" data-valor="${tipoPx}">${mensajeEnviado(px, tipoPx) ? '✓ ' + (esHoy ? 'Recordado' : 'Confirmado') : '💬 ' + (esHoy ? 'Recordar' : 'Confirmar')}</button>`}
          <button class="btn primario" data-accion="entregar" data-id="${px.id}">✓ ${px.pagado ? 'Entregado' : 'Entregado y cobrado'}</button>
        </div>
      </div>`;
    } else if (D.pedidos.length && !D.pedidos.some(activo)) {
      html += vacio(SVG_PERRO.replace('class="mascota"', 'class="mascota chica"'), 'No hay entregas pendientes. ¡Buen trabajo!');
    }

    html += htmlTareas(px ? px.id : '');

    // 4 cifras que se pueden tocar
    const deHoy = entregasDelDia(hoy);
    const porCobrar = D.pedidos.filter((p) => p.estado !== 'cancelado').reduce((s, p) => s + saldo(p), 0);
    const hayDeuda = D.pedidos.some((p) => p.estado === 'entregado' && saldo(p) > 0); // ya entregado y sin pagar
    const porCoordinar = D.pedidos.filter((p) => activo(p) && (!p.fecha || !p.hora || p.estado === 'coordinar' || p.estado === 'faltahora')).length;
    const stockBajo = pinesVisibles().filter((pn) => disponible(pn.id) <= 1).length;
    html += `<div class="tiles">
      <button class="tile" data-accion="ver-ruta"><span class="n">${deHoy.length}</span><span class="l">Entregas hoy</span></button>
      <button class="tile" data-accion="ir-filtro" data-id="nopagados"><span class="n ${hayDeuda ? 'rojo' : ''}">${dinero(porCobrar)}</span><span class="l">Por cobrar</span></button>
      <button class="tile" data-accion="ir-filtro" data-id="coordinar"><span class="n ${porCoordinar ? 'naranja' : ''}">${porCoordinar}</span><span class="l">Por coordinar</span></button>
      <button class="tile" data-accion="abrir-catalogo"><span class="n ${stockBajo ? 'rojo' : ''}">${stockBajo}</span><span class="l">Stock bajo</span></button>
    </div>`;

    // Accesos rápidos
    html += `<div class="rapidos">
      <button data-accion="lista-disponible"><span>🏷️</span>Lista para clientes</button>
      <button data-accion="ver-ruta"><span>🛵</span>Ruta del día</button>
      <button data-accion="abrir-recibir"><span>📦</span>Llegó mercadería</button>
      <button data-accion="abrir-clientes"><span>👥</span>Clientes</button>
    </div>`;

    html += alertasGenerales();

    // Ventas: el detalle está en «Resumen»
    const mes = hoy.slice(0, 7);
    const ventasMes = D.pedidos.filter((p) => p.estado === 'entregado' && fechaVenta(p).slice(0, 7) === mes).reduce((t, p) => t + totalPedido(p), 0);
    html += '<button class="menu-item solo" data-accion="abrir-resumen"><span class="ico">📊</span><span>Ventas de ' + MESES[aFecha(hoy).getMonth()] + '</span><b class="der">' + dinero(ventasMes) + '</b><span class="flecha pegada">›</span></button>';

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
      html += `<div class="alerta roja">⚠️ Falta stock para los pedidos: ${f.map((x) => h(-x.d + ' ' + x.pn.nombre)).join(', ')}<div class="grupo-btn"><button class="btn chico" data-accion="abrir-comprar">🛒 Ver qué comprar</button></div></div>`;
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

    let html = `<div class="semana-nav">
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
    const q = sinAcentos(ui.busqueda);
    if (q) {
      ps = ps.filter((p) => sinAcentos([p.cliente, p.telefono, p.notas, listaPines(p, ' ', ''), (lugar(p.lugarId) || {}).nombre].join(' ')).includes(q));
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
  function abrirResumen() { abrirHoja({ titulo: 'Resumen', render: htmlResumen }); }
  function htmlResumen() {
    const hoy = hoyISO();
    let html = '';
    // Ventas
    const lunes = lunesDe(hoy), domingo = sumarDias(lunes, 6), mes = hoy.slice(0, 7);
    const vendidos = D.pedidos.filter((p) => p.estado === 'entregado' && fechaVenta(p));
    const suma = (ps) => ({ bs: ps.reduce((s, p) => s + totalPedido(p), 0), n: ps.reduce((s, p) => s + calcular(p).cantidad, 0) });
    const psSemana = vendidos.filter((p) => fechaVenta(p) >= lunes && fechaVenta(p) <= domingo);
    const psMes = vendidos.filter((p) => fechaVenta(p).slice(0, 7) === mes);
    const semana = suma(psSemana), delMes = suma(psMes);
    html += `<div class="carta"><h2>💰 Ventas</h2><div class="ventas">
      <div><div class="val">${dinero(semana.bs)}</div><div class="lbl">Esta semana · ${semana.n} pines</div></div>
      <div><div class="val">${dinero(delMes.bs)}</div><div class="lbl">${cap(MESES[aFecha(hoy).getMonth()])} · ${delMes.n} pines</div></div>
    </div>`;
    if (D.categorias.some((c) => num(c.costo) > 0) || D.pines.some((pn) => num(pn.costo) > 0)) {
      const gs = ganancia(psSemana), gm = ganancia(psMes);
      const caja = (g, ps, t) => '<div><div class="val ' + (g.bs < 0 ? 'rojo' : 'verde') + '">' + dinero(g.bs) + '</div><div class="lbl">' + t + (g.n < ps.length ? ' · ' + g.n + ' de ' + ps.length + ' ventas' : '') + '</div></div>';
      html += '<h3>Ganancia</h3><div class="ventas">' + caja(gs, psSemana, 'Esta semana') + caja(gm, psMes, cap(MESES[aFecha(hoy).getMonth()])) + '</div>';
      const faltan = Array.from(new Set([...gs.sinCosto, ...gm.sinCosto])).map((id) => (pin(id) || {}).nombre || '¿?');
      if (faltan.length) html += '<div class="peq naranja">Falta el costo de: ' + h(faltan.slice(0, 4).join(', ')) + (faltan.length > 4 ? '…' : '') + '. <button class="enlace" data-accion="abrir-precios">Indicarlo</button></div>';
    } else if (vendidos.length) html += '<button class="btn chico" style="margin-top:10px" data-accion="abrir-precios">📈 Ver mi ganancia: indica cuánto te cuestan los pines</button>';
    const top = {};
    psMes.forEach((p) => Object.entries(p.items).forEach(([id, q]) => { top[id] = (top[id] || 0) + q; }));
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

    return html;
  }
  function vistaMas() {
    const item = (a, i, t) => '<button class="menu-item" data-accion="' + a + '"><span class="ico">' + i + '</span>' + t + '<span class="flecha">›</span></button>';
    const grupo = (t, items) => '<div class="seccion-titulo">' + t + '</div><div class="menu-grupo">' + items.join('') + '</div>';
    // Número en el ícono: en iPhone necesita el permiso de notificaciones
    const insignia = !('setAppBadge' in navigator && 'Notification' in window) ? ''
      : Notification.permission === 'granted' ? '<div class="menu-item suave"><span class="ico">🔴</span>Número de entregas en el ícono: activado</div>'
        : item('activar-insignia', '🔴', 'Mostrar las entregas del día en el ícono');
    return grupo('Vender', [
      item('abrir-clientes', '👥', 'Clientes'),
      item('abrir-resumen', '📊', 'Resumen de ventas'),
      item('abrir-horarios', '🗓️', 'Mis horarios disponibles'),
      item('abrir-lugares', '📍', 'Lugares de entrega')
    ]) + grupo('Stock y precios', [
      item('abrir-catalogo', '📌', 'Catálogo de pines y stock'),
      item('abrir-comprar', '🛒', 'Qué comprar'),
      item('abrir-recibir', '📦', 'Llegó mercadería'),
      item('abrir-precios', '💲', 'Precios por categoría')
    ]) + grupo('Ajustes', [
      item('abrir-respaldo', '💾', 'Copia de seguridad (Excel)'),
      item('abrir-mensajes', '💬', 'Textos de los mensajes'),
      item('abrir-repartidor', '🛵', 'Repartidor'),
      insignia,
      item('importar-excel', '📥', 'Importar pedidos desde un Excel'),
      item('abrir-instalar', '📱', 'Instalar en el iPhone')
    ]);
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
    document.querySelectorAll('.tabbar [data-tab]').forEach((b) => b.classList.toggle('activo', b.dataset.tab === ui.tab));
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
    borradorInicial = previo && previo.items ? '' : null; // un pedido pegado o repetido siempre pide confirmación al salir
    if (!original) borrador.estado = !borrador.fecha ? 'coordinar' : !borrador.hora ? 'faltahora' : 'confirmado';
    ui.buscaPin = '';
    ui.masCitas = false;
    ui.edCita = !citaCompleta(borrador); // con la cita ya fijada solo se muestra un resumen
    ui.edOpciones = !!(borrador.notas || (borrador.precioEspecial !== null && borrador.precioEspecial !== undefined && borrador.precioEspecial !== '') || borrador.pagado);
    ui.ordenPines = ordenarPines(borrador.items);
    if (borradorInicial === null) borradorInicial = JSON.stringify(borrador);
    abrirHoja({
      titulo: original ? 'Editar pedido' : 'Nuevo pedido',
      confirmarCierre: true,
      izq: '<button class="cerrar" data-accion="hoja-cerrar">Cancelar</button>',
      der: '<button class="cerrar solo-teclado" data-accion="ed-guardar">Guardar</button>', // el botón del pie se esconde con el teclado
      pie: () => '<div id="ed-total" class="crece">' + htmlTotal() + '</div><button class="btn primario" data-accion="ed-guardar">Guardar</button>',
      render: htmlEditor,
      onInput: inputEditor
    });
  }

  /* Con muchos modelos: primero los ya elegidos y luego los más vendidos. El orden no cambia mientras se edita. */
  const MUCHOS_PINES = 8;
  function ordenarPines(items) {
    const vis = D.pines.filter((pn) => !pn.archivado || items[pn.id]);
    if (vis.length <= MUCHOS_PINES) return vis.map((pn) => pn.id);
    const v = {};
    D.pedidos.forEach((p) => { if (p.estado !== 'cancelado') Object.entries(p.items).forEach(([id, q]) => { v[id] = (v[id] || 0) + q; }); });
    return vis.slice().sort((a, b) => (items[b.id] ? 1 : 0) - (items[a.id] ? 1 : 0) || (v[b.id] || 0) - (v[a.id] || 0)).map((pn) => pn.id);
  }
  function filtrarPines() {
    const palabras = sinAcentos(ui.buscaPin).split(' ').filter(Boolean);
    let n = 0;
    document.querySelectorAll('#ed-pines .grupo-pines').forEach((g) => {
      let vistos = 0;
      g.querySelectorAll('.pin-fila').forEach((f) => { const ok = palabras.every((w) => f.dataset.n.includes(w)); f.hidden = !ok; if (ok) vistos++; });
      g.hidden = !vistos;
      n += vistos;
    });
    const v = $('#ed-sin-pines');
    if (v) v.hidden = n > 0;
  }

  function dispEditor(pid) {
    const pn = pin(pid);
    const yaDescontado = original && original.stockDescontado ? original.items[pid] || 0 : 0;
    return (pn ? pn.stock || 0 : 0) + yaDescontado - reservado(pid, borrador.id);
  }

  function htmlEditor() {
    const b = borrador;
    let html = `<div class="fila datos-cliente"><div class="crece"><label>Cliente</label><input data-campo="cliente" value="${h(b.cliente)}" placeholder="Nombre" autocomplete="off" autocapitalize="words"></div>
      <div class="crece"><label>Teléfono</label><input data-campo="telefono" type="tel" inputmode="tel" value="${h(b.telefono)}" placeholder="+591 7xxxxxxx"></div></div>
      <div id="ed-sugerencias" class="sugerencias"></div>
      <label>Pines (toca para agregar)</label>`;
    const visibles = ui.ordenPines.map(pin).filter(Boolean);
    if (!visibles.length) html += '<div class="alerta">Todavía no hay pines. Agrégalos en <b>Más → Catálogo</b>.</div>';
    const muchos = visibles.length > MUCHOS_PINES;
    if (muchos) html += '<input class="buscar" id="buscar-pin" type="search" placeholder="🔎 Buscar un pin" autocomplete="off" value="' + h(ui.buscaPin) + '">';
    const fila = (pn) => {
      const q = b.items[pn.id] || 0;
      const d = dispEditor(pn.id);
      const c = cat(pn.categoriaId);
      return '<div class="pin-fila ficha' + (q ? ' con' : '') + '" id="ficha-' + pn.id + '" data-n="' + h(sinAcentos(pn.nombre + ' ' + (c ? c.nombre : ''))) + '" data-accion="ed-mas" data-id="' + pn.id + '"><div class="nombre">' + h(pn.nombre) + '<small id="disp-' + pn.id + '" class="' + (d - q < 0 ? 'rojo' : '') + '">' + textoDisp(d, q) + '</small></div><span class="mas0">+</span>' +
        '<div class="contador"><button class="menos" data-accion="ed-menos" data-id="' + pn.id + '" aria-label="Quitar uno">−</button><span class="n" id="n-' + pn.id + '">' + q + '</span><button data-accion="ed-mas" data-id="' + pn.id + '" aria-label="Agregar uno">+</button></div></div>';
    };
    html += '<div id="ed-pines">';
    for (const c of D.categorias.concat([{ id: '?', nombre: 'Sin categoría' }])) {
      const ps = visibles.filter((pn) => (cat(pn.categoriaId) ? pn.categoriaId : '?') === c.id);
      if (!ps.length) continue;
      html += '<div class="grupo-pines">' + (D.categorias.length > 1 ? '<div class="cat-titulo">' + h(c.nombre) + '</div>' : '') + '<div class="fichas">' + ps.map(fila).join('') + '</div></div>';
    }
    html += '</div><p id="ed-sin-pines" class="vacio" hidden>Ningún pin con ese nombre.</p>';
    const l = lugar(b.lugarId);
    html += `<label>Cita</label>
      <button type="button" class="plegable" data-accion="ed-cita-abrir" ${ui.edCita ? 'hidden' : ''}><span class="crece">📅 ${h([b.fecha ? fechaCorta(b.fecha) : 'Sin fecha', b.hora || 'sin hora', l ? l.nombre : 'sin lugar'].join(' · '))}</span><b>Cambiar</b></button>
      <div ${ui.edCita ? '' : 'hidden'}><div class="citas">${htmlCitas(b, b.id, 2)}</div>
        <div class="fila"><div class="crece"><label>Fecha</label><input type="date" data-campo="fecha" value="${h(b.fecha)}"></div>
        <div class="crece"><label>Hora</label><input type="time" data-campo="hora" value="${h(b.hora)}"></div></div>
        <label>Lugar de entrega</label><select data-campo="lugarId">${htmlOpcionesLugar(b.lugarId)}</select></div>
      <button type="button" class="plegable opciones-mas" data-accion="ed-opciones"><span class="crece">Más opciones<small>Notas, pago, precio especial, estado</small></span><b>${ui.edOpciones ? '▴' : '▾'}</b></button>
      <div id="ed-opciones" ${ui.edOpciones ? '' : 'hidden'}>
        <label>Notas</label><textarea data-campo="notas" placeholder="Ej.: quiere envío, pagará por QR…">${h(b.notas)}</textarea>
        ${original ? '' : '<label>Adelanto recibido</label><input type="number" inputmode="decimal" data-campo="adelanto" placeholder="Si ya pagó una parte" value="' + h(b.adelanto || '') + '">'}
        <div class="interruptor"><b>Pagado</b><input type="checkbox" data-campo="pagado" ${b.pagado ? 'checked' : ''}></div>
        <label>Precio especial</label><input type="number" inputmode="decimal" data-campo="precioEspecial" value="${b.precioEspecial === null || b.precioEspecial === undefined ? '' : h(b.precioEspecial)}" placeholder="Vacío = precio automático">
        <label>Estado</label><div class="segmentos" id="ed-estados">${htmlSegEstados()}</div></div>`;
    if (original) html += '<div class="grupo-btn"><button class="btn peligro ancho" data-accion="ed-eliminar">Eliminar pedido</button></div>';
    return html;
  }
  function textoDisp(d, q) {
    const resta = d - q;
    if (resta < 0) return `¡Faltan ${-resta}!`;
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
  /* Lee la lista de lugares; «Nuevo lugar…» lo crea en el momento. Devuelve el lugar elegido. */
  function elegirLugar(el, actual) {
    if (el.value !== '__nuevo') return el.value;
    const n = (prompt('Nombre del nuevo lugar de entrega:') || '').trim();
    if (n) {
      const l = { id: uid('lug'), nombre: n };
      D.lugares.push(l);
      guardar();
      actual = l.id;
    }
    el.innerHTML = htmlOpcionesLugar(actual);
    return actual;
  }
  function htmlTotal() {
    const c = calcular(borrador);
    const aCuenta = abonado(borrador) + num(borrador.adelanto || 0);
    let det = '', clase = 'suave';
    if (c.sinPrecio) { det = 'Falta el precio: Más → Precios'; clase = 'naranja'; }
    else if (borrador.pagado) { det = '✓ Pagado'; clase = 'verde'; }
    else if (aCuenta > 0) det = 'A cuenta ' + dinero(aCuenta) + ' · Falta ' + dinero(Math.max(0, c.total - aCuenta));
    else if (c.especial) { det = 'Precio especial (normal: ' + dinero(c.calculado) + ')'; clase = 'naranja'; }
    else det = c.lineas.map((l) => l.desglose).filter(Boolean).join(' + ');
    return '<div><span class="grande">' + dinero(c.total) + '</span> <span class="suave">· ' + c.cantidad + ' pin' + (c.cantidad === 1 ? '' : 'es') + '</span></div>' +
      '<div class="peq detalle ' + clase + '">' + h(det || 'Elige los pines') + '</div>';
  }
  function actualizarTotal() { const t = $('#ed-total'); if (t) t.innerHTML = htmlTotal(); }

  function inputEditor(e) {
    const el = e.target;
    if (el.id === 'buscar-pin') { ui.buscaPin = el.value; filtrarPines(); return; }
    const campo = el.dataset.campo;
    if (!campo || !borrador) return;
    const b = borrador;
    if (campo === 'pagado') { b.pagado = el.checked; actualizarTotal(); }
    else if (campo === 'precioEspecial') { b.precioEspecial = el.value === '' ? null : num(el.value); actualizarTotal(); }
    else if (campo === 'adelanto') { b.adelanto = el.value; actualizarTotal(); }
    else if (campo === 'lugarId') {
      b.lugarId = elegirLugar(el, b.lugarId);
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
    const cs = t.length >= 2 ? buscarClientes(t, 4).filter((c) => sinAcentos(c.nombre) !== sinAcentos(t) || !borrador.telefono) : [];
    caja.innerHTML = cs.map((c) => `<button type="button" data-accion="ed-cliente" data-id="${h(c.clave)}">
      <b>${h(c.nombre)}</b><small>${h([c.telefono, (lugar(c.lugarId) || {}).nombre, c.pedidos.length + ' pedido' + (c.pedidos.length > 1 ? 's' : '')].filter(Boolean).join(' · '))}</small></button>`).join('');
  }

  function cambiarCantidad(pid, delta) {
    const b = borrador;
    const q = Math.max(0, (b.items[pid] || 0) + delta);
    if (q) b.items[pid] = q; else delete b.items[pid];
    $('#n-' + pid).textContent = q;
    $('#ficha-' + pid).classList.toggle('con', q > 0);
    const d = dispEditor(pid);
    const s = $('#disp-' + pid);
    s.textContent = textoDisp(d, q);
    s.className = d - q < 0 ? 'rojo' : '';
    actualizarTotal();
  }

  function guardarEditor() {
    const b = borrador;
    if (!b) return; // doble toque en «Guardar»
    b.cliente = b.cliente.trim();
    if (!b.cliente) { aviso('Escribe el nombre del cliente'); return; }
    if (!calcular(b).cantidad) { aviso('Agrega al menos un pin'); return; }

    const adelanto = num(b.adelanto || 0), totalB = calcular(b).total;
    if (!b.pagado && totalB > 0 && adelanto > totalB) { aviso('El adelanto es mayor que el total (' + dinero(totalB) + ')'); return; }
    delete b.adelanto;
    if (adelanto > 0 && !(b.pagado || (totalB > 0 && adelanto >= totalB))) b.abonos = [{ f: hoyISO(), m: adelanto }];
    if (!b.pagado && totalB > 0 && Math.max(adelanto, abonado(b)) >= totalB) b.pagado = true; // ya cubrió todo

    const citaNueva = activo(b) && citaCompleta(b) && !(original && citaDe(original) === citaDe(b) && activo(original));
    const mismosItems = original && JSON.stringify(original.items) === JSON.stringify(b.items);
    // Stock: deshacer lo del pedido original y aplicar lo nuevo
    if (original && original.stockDescontado) moverStock(original, +1);
    b.stockDescontado = false;
    if (b.estado === 'entregado') {
      if (original && original.sinStock && mismosItems) b.sinStock = true;
      else { delete b.sinStock; moverStock(b, -1); b.stockDescontado = true; }
    } else delete b.sinStock;

    if (!(mismosItems && original && congelado(original) && original.totalGuardado > 0)) b.totalGuardado = calcular(b).calculado;
    if (!b.pagado) delete b.pagadoEn;
    else if (!(original && original.pagado)) b.pagadoEn = hoyISO();
    if (b.estado !== 'entregado') delete b.entregadoEn;
    else if (!(original && original.estado === 'entregado')) b.entregadoEn = hoyISO();

    fijarCostos(b);

    if (original) {
      Object.keys(original).forEach((k) => { if (!(k in b)) delete original[k]; });
      Object.assign(original, b);
    } else { b.id = uid('ped'); b.creado = new Date().toISOString(); D.pedidos.push(b); }
    guardar();
    cerrarHoja();
    if (citaNueva && !mensajeEnviado(b, 'confirmacion')) aviso('Pedido guardado ✓', () => abrirMensajePedido(b.id, 'confirmacion'), 'Avisar al cliente');
    else aviso('Pedido guardado ✓');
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

  /* Fijar o cambiar la cita. Con un horario elegido, se guarda y se abre el mensaje de confirmación. */
  function abrirCita(id) {
    const p = pedido(id);
    if (!p) return;
    const f = { fecha: p.fecha, hora: p.hora, lugarId: p.lugarId };
    ui.masCitas = false;
    abrirHoja({
      titulo: 'Cita con ' + p.cliente,
      citaDe: id,
      datos: f,
      render: () => '<p class="suave peq">Toca la hora acordada: se guarda la cita y se prepara el mensaje de confirmación.</p>' +
        '<div class="citas">' + htmlCitas(p, p.id) + '</div>' +
        '<div class="carta otra-cita"><h2>Otra fecha</h2><div class="fila"><div class="crece"><label>Fecha</label><input type="date" data-c="fecha" value="' + h(f.fecha) + '"></div>' +
        '<div class="crece"><label>Hora</label><input type="time" data-c="hora" value="' + h(f.hora) + '"></div></div>' +
        '<label>Lugar de entrega</label><select data-c="lugarId">' + htmlOpcionesLugar(f.lugarId) + '</select>' +
        '<div class="grupo-btn"><button class="btn primario ancho" data-accion="cita-guardar">Guardar la cita</button></div></div>',
      onInput: (e) => {
        const k = e.target.dataset.c;
        if (k === 'lugarId') f.lugarId = elegirLugar(e.target, f.lugarId);
        else if (k) f[k] = e.target.value;
      }
    });
  }
  function guardarCita(id, c) {
    const p = pedido(id);
    if (!p) return;
    Object.assign(p, { fecha: c.fecha, hora: c.hora, lugarId: c.lugarId });
    if (activo(p)) p.estado = !p.fecha ? 'coordinar' : !p.hora ? 'faltahora' : 'confirmado';
    guardar();
    if (!citaCompleta(p)) { cerrarHoja(); aviso('Cita guardada ✓'); return; }
    abrirMensajePedido(id, 'confirmacion', () => abrirCita(id));
    aviso('Cita guardada ✓');
  }

  /* Todo lo que se puede hacer con un pedido de la lista «Qué hacer ahora». */
  function abrirTarea(id, tipo) {
    const p = pedido(id);
    if (!p) return;
    const op = (accion, valor, texto, nota) => '<button data-accion="' + accion + '" data-id="' + p.id + '" data-valor="' + valor + '">' + texto + (nota ? '<small>' + nota + '</small>' : '') + '</button>';
    abrirHoja({
      titulo: p.cliente,
      render: () => '<p class="suave peq">' + h([p.fecha ? fechaCorta(p.fecha) : 'Sin fecha', p.hora, (lugar(p.lugarId) || {}).nombre, listaPines(p, ', ', ''), dinero(totalPedido(p))].filter(Boolean).join(' · ')) + '</p><div class="opciones">' +
        (activo(p)
          ? op('tarea-entregar', '', p.pagado ? '✓ Entregado' : '✓ Entregado y cobrado') + op('cita', '', p.fecha ? '📅 Cambiar la cita' : '📅 Fijar la cita')
          : op('tarea-pagado', '', '✓ Ya me pagó todo') + op('pago', '', '💵 Me pagó una parte')) +
        (tipo ? op('mensaje', tipo, '💬 ' + NOMBRES_MENSAJES[tipo]) + op('tarea-hecha', tipo, '👍 Ya se lo dije', 'Quita esta tarea sin enviar nada') : op('menu-wa', '', '💬 Escribirle')) +
        op('editar', '', '✏️ Ver el pedido completo') +
        (activo(p) ? op('tarea-cancelar', '', '✕ Cancelar el pedido') : '') + '</div>'
    });
  }

  /* Desde la ficha de un cliente o la ruta, la hoja siguiente vuelve ahí. */
  function volverDonde() {
    if (hojaActual && hojaActual.esRuta) { const f = ui.rutaDia; return () => abrirRuta(f); }
    if (hojaActual && hojaActual.esCliente) { const k = hojaActual.esCliente; return () => abrirCliente(k); }
    return undefined;
  }
  function salirDePago() {
    const volver = hojaActual && hojaActual.esPago && hojaActual.volver;
    if (volver) volver(); else cerrarHoja();
  }
  const avisoDevolver = (p, cancelando) => (cancelando || p.estado === 'cancelado') && !p.pagado && abonado(p) > 0 ? ' — tenía ' + dinero(abonado(p)) + ' a cuenta' : '';
  function abrirPago(id) {
    const p = pedido(id);
    if (!p) return;
    abrirHoja({
      esPago: true,
      titulo: 'Pago de ' + p.cliente,
      volver: volverDonde(),
      datos: { monto: '' },
      render: () => {
        const p = pedido(id); // «Deshacer» recrea los datos
        if (!p) return '';
        const total = totalPedido(p), ab = p.abonos || [];
        const boton = (accion, clase, texto) => '<div class="grupo-btn"><button class="btn ' + clase + ' ancho" data-accion="' + accion + '" data-id="' + id + '">' + texto + '</button></div>';
        let html = '<div class="caja-total" style="margin-top:0"><div class="fila entre"><span class="suave">Total del pedido</span><b>' + dinero(total) + '</b></div>' +
          ab.map((a, i) => '<div class="fila entre abono"><span>' + fechaCorta(a.f) + ' · a cuenta</span><span>− ' + dinero(num(a.m)) + (p.pagado ? '' : ' <button class="quitar" data-accion="pago-quitar" data-id="' + id + '" data-valor="' + i + '" aria-label="Quitar este pago">✕</button>') + '</span></div>').join('') +
          '<div class="fila entre"><span class="suave">' + (p.pagado ? 'Estado' : 'Falta pagar') + '</span><span class="grande ' + (p.pagado ? 'verde' : '') + '">' + (p.pagado ? '✓ Pagado' : dinero(saldo(p))) + '</span></div></div>';
        if (p.pagado) return html + boton('pago-no', '', 'Marcar como no pagado');
        if (!(total > 0)) html += '<div class="alerta">Este pedido todavía no tiene precio.</div>';
        return html + boton('pago-todo', 'primario', '✓ Pagó todo' + (total > 0 ? ' (' + dinero(saldo(p)) + ')' : '')) +
          '<div class="carta" style="margin-top:14px"><label style="margin-top:0">¿Pagó solo una parte? (' + h(D.ajustes.moneda) + ')</label><input type="number" inputmode="decimal" data-p="monto" placeholder="Ej.: 20" value="' + h(hojaActual.datos.monto) + '">' +
          boton('pago-abonar', '', 'Anotar pago a cuenta') + '</div>';
      },
      onInput: (e) => { if (e.target.dataset.p === 'monto') hojaActual.datos.monto = e.target.value; }
    });
  }

  function abrirMensajePedido(id, tipo, volver) {
    const p = pedido(id);
    if (!p) return;
    if (tipo === 'propuesta') { abrirPropuesta(id); return; }
    abrirMensaje({ titulo: NOMBRES_MENSAJES[tipo] || 'Mensaje', texto: rellenar(D.mensajes[tipo], p), telefono: p.telefono, volver, pedidoId: id, tipo });
  }

  function abrirMenuWa(id) {
    const p = pedido(id);
    const ya = (tipo) => { const f = mensajeEnviado(p, tipo); return f ? '✓ Ya lo preparaste ' + (f === hoyISO() ? 'hoy' : 'el ' + fechaCorta(f)) : ''; };
    const tel = p.telefono ? '📞 ' + h(p.telefono) : 'Sin teléfono: podrás copiar el texto para Messenger.';
    abrirHoja({
      titulo: 'Mensaje a ' + p.cliente,
      render: () => `<p class="suave peq">${tel}</p><div class="opciones">
        <button data-accion="wa" data-id="${p.id}" data-valor="propuesta">🗓️ Proponer horarios<small>${ya('propuesta') || 'Le envías tus próximos horarios libres'}</small></button>
        <button data-accion="wa" data-id="${p.id}" data-valor="confirmacion">✅ Confirmar la entrega<small>${ya('confirmacion') || 'Fecha, hora, lugar y total'}</small></button>
        <button data-accion="wa" data-id="${p.id}" data-valor="recordatorio">⏰ Recordatorio<small>${ya('recordatorio') || 'El mismo día o el día antes de la entrega'}</small></button>
        <button data-accion="wa" data-id="${p.id}" data-valor="cobro">💵 Recordar el pago<small>${ya('cobro') || 'Total pendiente de pago'}</small></button>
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
      t += p.pagado ? '✅ Ya pagado\n' : `💵 Cobrar: ${dinero(saldo(p))}${abonado(p) > 0 ? ' (ya pagó ' + dinero(abonado(p)) + ')' : ''}\n`;
      if (p.notas) t += `📝 ${p.notas}\n`;
    });
    const aCobrar = ps.reduce((s, p) => s + saldo(p), 0);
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
  let progresoLector = null;  // la lectura en curso (el lector se reutiliza)
  let lecturaDe = null;       // hoja en la que se está leyendo
  let descanso = 0;
  /* Tras un minuto sin usarse, el lector se apaga para liberar la memoria del teléfono. */
  function descansarLector() {
    clearTimeout(descanso);
    descanso = setTimeout(() => {
      if (lecturaDe || !lector) return;
      const w = lector;
      lector = null;
      w.terminate().catch(() => {});
    }, 60000);
  }
  function cargarScript(src) {
    return new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = () => mal(new Error('No se pudo cargar ' + src));
      document.head.appendChild(s);
    });
  }
  async function obtenerLector() {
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
        logger: (m) => { if (progresoLector) progresoLector(m); },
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
    const hoja = hojaActual;
    if (lecturaDe && lecturaDe === hoja) { aviso('Espera: todavía estoy leyendo las capturas'); return; }
    const sigue = () => hojaActual === hoja && lecturaDe === hoja; // si se cierra la hoja, se deja de leer
    const est = (t) => { const e = $('#ocr-estado'); if (e && sigue()) e.innerHTML = t; };
    const lista = Array.from(archivos).slice(0, 8);
    if (!lista.length) return;
    lecturaDe = hoja;
    clearTimeout(descanso);
    let actual = 0;
    const progreso = (m) => {
      if (m.status === 'recognizing text') est('🔎 Leyendo captura ' + (actual + 1) + ' de ' + lista.length + '… ' + Math.round(m.progress * 100) + '%');
      else if (/load|initializ/.test(m.status || '')) est('⏳ Preparando el lector… (la primera vez se descarga, necesita internet)');
    };
    progresoLector = progreso;
    est('⏳ Preparando el lector…');
    let w;
    try { w = await obtenerLector(); }
    catch (e) { lector = null; est('<span class="rojo">No se pudo preparar el lector. La primera vez necesitas internet; vuelve a intentarlo.</span>'); if (lecturaDe === hoja) lecturaDe = null; return; }
    const vistas = new Set(sinAcentos(ui.pegado).split('\n').map((x) => x.trim()).filter(Boolean));
    const nuevas = [];
    let propias = 0, sinCliente = 0;
    for (actual = 0; actual < lista.length && sigue(); actual++) {
      try {
        const img = await createImageBitmap(lista[actual]);
        const cv = document.createElement('canvas');
        cv.width = img.width; cv.height = img.height;
        cv.getContext('2d').drawImage(img, 0, 0);
        const ancho = img.width, alto = img.height;
        if (img.close) img.close();
        const { data } = await w.recognize(cv, {}, { tsv: true });
        cv.width = cv.height = 0; // libera la memoria de la imagen
        if (!sigue()) break;
        const r = clasificarCaptura(lineasTSV(data.tsv || ''), ancho, alto);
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
    if (!sigue()) {
      if (lecturaDe === hoja) lecturaDe = null;
      descansarLector();
      return;
    }
    if (nuevas.length) ui.pegado = (ui.pegado.trim() ? ui.pegado.trim() + '\n' : '') + nuevas.join('\n');
    refrescarHoja();
    est((nuevas.length ? '✓ ' + nuevas.length + ' línea' + (nuevas.length > 1 ? 's' : '') + ' del cliente leída' + (nuevas.length > 1 ? 's' : '') : 'No encontré texto nuevo') +
      (propias ? ' · ignoré ' + propias + ' línea' + (propias > 1 ? 's' : '') + ' de tus mensajes' : '') +
      (ui.nombreCaptura ? ' · cliente: <b>' + h(ui.nombreCaptura) + '</b>' : '') +
      (sinCliente ? '<br><span class="naranja">En ' + sinCliente + ' captura' + (sinCliente > 1 ? 's' : '') + ' no distinguí los mensajes del cliente: revisa el texto.</span>' : '') +
      (archivos.length > lista.length ? '<br><span class="naranja">Leí las primeras ' + lista.length + ' capturas: elige las demás aparte.</span>' : ''));
    lecturaDe = null;
    descansarLector();
  }

  // =====================================================================
  // Ruta del día y recordatorios uno por uno
  // =====================================================================
  function abrirRuta(fecha) {
    ui.rutaDia = fecha || hoyISO();
    abrirHoja({
      esRuta: true,
      titulo: ui.rutaDia === hoyISO() ? 'Ruta de hoy' : 'Ruta · ' + fechaCorta(ui.rutaDia),
      render: () => {
        const f = ui.rutaDia;
        const ps = entregasDelDia(f);
        let html = '<div class="chips">' + [-1, 0, 1, 2].map((i) => { const d = sumarDias(hoyISO(), i); return '<button class="' + (d === f ? 'on' : '') + '" data-accion="ruta-dia" data-id="' + d + '">' + (i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : fechaCorta(d)) + '</button>'; }).join('') + '</div>';
        if (!ps.length) return html + vacio(SVG_HUELLA, 'No hay entregas pendientes este día.');
        const aCobrar = ps.reduce((s, p) => s + saldo(p), 0);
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
            '<div class="peq suave">📌 ' + h(listaPines(p, ', ', '')) + '</div><div class="peq ' + (p.pagado ? 'verde' : 'cobrar') + '">' + textoPago(p) + '</div></div>' +
            '<button class="btn chico ico-btn" data-accion="mensaje" data-id="' + p.id + '" data-valor="recordatorio" aria-label="Recordatorio">' + SVG_MENSAJE + '</button>' +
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
    ui.msg = { texto: rellenar(D.mensajes.recordatorio, p), telefono: p.telefono, pedidoId: p.id, tipo: 'recordatorio' };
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
      izq: '<button class="cerrar" data-accion="hoja-cerrar">Cancelar</button>',
      der: '<button class="cerrar" data-accion="recibir-guardar">Sumar</button>',
      render: () => {
        const ps = pinesVisibles();
        if (!ps.length) return '<div class="alerta">Todavía no hay pines. Agrégalos en el catálogo.</div><button class="btn primario ancho" data-accion="abrir-catalogo">Abrir el catálogo</button>';
        let html = '<p class="suave peq">Indica cuántos llegaron de cada pin. Se suman al stock al tocar «Sumar».</p>' +
          (D.compra ? '<button class="btn ancho" style="margin-bottom:10px" data-accion="recibir-cargar">🚚 Cargar lo que pedí el ' + fechaCorta(D.compra.f) + ' (' + sumaItems(D.compra.items) + ')</button>' : '');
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
    abrirHoja({
      esCliente: clave,
      titulo: c.nombre,
      volver: () => abrirClientes(),
      render: () => {
        const c = clientes().find((x) => x.clave === clave); // siempre los datos actuales
        if (!c) return vacio(SVG_HUELLA, 'Este cliente ya no tiene pedidos.');
        const debe = c.pedidos.filter((p) => p.estado === 'entregado').reduce((s, p) => s + saldo(p), 0);
        const luego = c.pedidos.filter(activo).reduce((s, p) => s + saldo(p), 0);
        return '<div class="cifras"><div class="cifra"><div class="val">' + c.pedidos.length + '</div><div class="lbl">Pedidos</div></div>' +
        '<div class="cifra"><div class="val">' + dinero(c.total) + '</div><div class="lbl">Compró en total</div></div></div>' +
        (debe ? '<div class="alerta roja">Debe ' + dinero(debe) + '</div>' : '') +
        (luego ? '<p class="peq">💵 Por cobrar al entregar: <b>' + dinero(luego) + '</b></p>' : '') +
        '<p class="peq">' + (c.telefono ? '📞 ' + h(c.telefono) : '<span class="suave">Sin teléfono</span>') + (c.lugarId && lugar(c.lugarId) ? ' · 📍 ' + h(lugar(c.lugarId).nombre) : '') + '</p>' +
        '<div class="grupo-btn"><button class="btn primario" data-accion="cliente-repetir" data-id="' + h(c.clave) + '">🔁 Repetir el último pedido</button><button class="btn" data-accion="cliente-nuevo" data-id="' + h(c.clave) + '">＋ Pedido nuevo</button></div>' +
        '<div class="seccion-titulo">Historial</div>' +
        c.pedidos.slice().reverse().map(tarjeta).join('');
      }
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
        else html += '<button class="btn ancho" data-accion="abrir-comprar">🛒 Ver qué comprar</button>';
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
    const f = { nombre: pn ? pn.nombre : '', categoriaId: pn ? pn.categoriaId : D.categorias[0].id, stock: pn ? pn.stock || 0 : 0, costo: pn && pn.costo ? pn.costo : '' };
    abrirHoja({
      titulo: pn ? 'Editar pin' : 'Nuevo pin',
      volver: abrirCatalogo,
      render: () => `<label>Nombre del pin</label><input data-f="nombre" value="${h(f.nombre)}" placeholder="Ej.: Messi, Goku, Bandera…">
        <label>Categoría</label><select data-f="categoriaId">${htmlOpcionesCategoria(f.categoriaId)}</select>
        <label>Stock actual (cuántos tienes)</label><input data-f="stock" type="number" inputmode="numeric" value="${f.stock}">
        <label>Costo de este pin (opcional)</label><input data-f="costo" type="number" inputmode="decimal" value="${f.costo}" placeholder="Vacío = el costo de la categoría">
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
            <label>Costo: cuánto te cuesta cada pin (opcional)</label><input data-cat="${c.id}" data-campo="costo" type="number" inputmode="decimal" value="${c.costo || ''}" placeholder="Solo lo ves tú: sirve para calcular tu ganancia">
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
        else if (campo === 'costo') c.costo = num(el.value);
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
      render: () => `<p class="suave peq">La persona que hace las entregas. En «Ruta del día», el botón «Repartidor» le manda por WhatsApp la lista del día: hora, lugar, cliente, teléfono, pines y monto a cobrar.</p>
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
        <b>{cliente}</b>, <b>{pines}</b>, <b>{total}</b>, <b>{fecha}</b>, <b>{cuando}</b> (hoy, mañana…), <b>{hora}</b>, <b>{lugar}</b>, <b>{estado_pago}</b>, <b>{saldo}</b> (lo que falta pagar), <b>{horarios}</b>, <b>{lista}</b> (pines disponibles).</p>` +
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
          <input type="file" id="archivo-respaldo" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none">
          ${localStorage.getItem(CLAVE + '.antes') ? '<button class="btn ancho" style="margin-top:8px" data-accion="respaldo-volver">↩︎ Volver a los datos de antes de restaurar</button>' : ''}</div>`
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
    const cab = ['Cliente', 'Teléfono', 'Fecha', 'Hora', 'Lugar', 'Estado'].concat(usados.map((p) => p.nombre), ['Total pines', 'Total (' + D.ajustes.moneda + ')', 'Pagado', 'A cuenta', 'Falta cobrar', 'Ganancia', 'Notas']);
    const gan = (p) => { if (p.estado !== 'entregado') return ''; const g = ganancia([p]); return g.n ? g.bs : ''; };
    const filasPed = [cab].concat(D.pedidos.slice().sort((a, b) => (a.fecha || '').localeCompare(b.fecha || '')).map((p) => [
      p.cliente, p.telefono, p.fecha ? fechaCorta(p.fecha) + '/' + p.fecha.slice(0, 4) : '', p.hora, (lugar(p.lugarId) || {}).nombre || '', nombreEstado(p.estado)
    ].concat(usados.map((pn) => p.items[pn.id] || 0), [calcular(p).cantidad, totalPedido(p), p.pagado ? 'Sí' : 'No', abonado(p) || '', p.estado === 'cancelado' ? '' : saldo(p), gan(p), p.notas])));
    const filasStock = [['Pin', 'Categoría', 'Stock', 'En pedidos', 'Quedan', 'Costo']].concat(pinesVisibles().map((pn) => [
      pn.nombre, (cat(pn.categoriaId) || {}).nombre || '', pn.stock || 0, reservado(pn.id), disponible(pn.id), costoPin(pn.id) || ''
    ]));
    const respaldoAnterior = D.ajustes.ultimoRespaldo;
    D.ajustes.ultimoRespaldo = new Date().toISOString();
    const json = JSON.stringify(D);
    const trozos = [['NO MODIFICAR — copia de seguridad de la app Pin Up!']];
    for (let i = 0, fin; i < json.length; i = fin) {
      fin = Math.min(i + 30000, json.length);
      const u = json.charCodeAt(fin - 1);
      if (fin < json.length && u >= 0xd800 && u <= 0xdbff) fin--; // no cortar un emoji en dos
      trozos.push([json.slice(i, fin)]);
    }
    const blob = Excel.crearXlsx([
      { nombre: 'Pedidos', filas: filasPed, anchos: [16, 16, 12, 8, 20, 14].concat(usados.map(() => 10), [10, 10, 8, 10, 12, 10, 40]) },
      { nombre: 'Stock', filas: filasStock, anchos: [20, 16, 8, 11, 8, 8] },
      { nombre: 'Respaldo', filas: trozos, oculta: true }
    ]);
    const nombre = 'PinUp-copia-' + hoyISO() + '.xlsx';
    const ok = await compartirArchivo(blob, nombre);
    if (ok) { guardar(); aviso('Copia creada ✓'); if (hojaActual) refrescarHoja(); else render(); }
    else D.ajustes.ultimoRespaldo = respaldoAnterior;
  }

  async function restaurarDesde(archivo) {
    try {
      const filas = await Excel.leerHojaXlsx(archivo, 'Respaldo');
      if (!filas || filas.length < 2) throw new Error('Este archivo no es una copia de Pin Up!');
      const json = filas.slice(1).map((f) => f[0] || '').join('');
      const leido = JSON.parse(json);
      if (!leido || !['pedidos', 'pines', 'categorias'].every((k) => Array.isArray(leido[k]))) throw new Error('El archivo está incompleto. Tus datos no se tocaron.');
      const nuevo = normalizar(leido);
      if (!confirm(`La copia tiene ${nuevo.pedidos.length} pedidos y ${nuevo.pines.length} pines.\n\nSe reemplazarán TODOS los datos actuales. ¿Continuar?`)) return;
      try { localStorage.setItem(CLAVE + '.antes', JSON.stringify(D)); } // para poder volver atrás
      catch (e) { if (!confirm('No hay espacio para conservar los datos actuales: no podrás volver atrás. ¿Continuar?')) return; }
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
      const colPines = cab.map((c, i) => i).filter((i) => cab[i] && !conocidas.has(i) && !/^(total|a cuenta$|falta cobrar$|ganancia$)/.test(cab[i]));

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
      aviso(p.cliente + ': ' + nombreEstado(p.estado) + (p.estado === 'entregado' && !p.pagado ? ' — ¡ojo, no está pagado!' : '') + avisoDevolver(p));
    },
    'pago': (id) => abrirPago(id),
    'pago-todo': (id) => {
      const p = pedido(id);
      salirDePago();
      conDeshacer(p.cliente + ': pagado ✓', () => marcarPagado(p));
    },
    'pago-abonar': (id) => {
      const p = pedido(id);
      const m = Math.round(num(hojaActual.datos.monto) * 100) / 100;
      if (!(m > 0)) { aviso('Escribe cuánto pagó'); return; }
      const falta = saldo(p), conPrecio = totalPedido(p) > 0;
      if (conPrecio && m > falta) { aviso('Es más de lo que falta pagar (' + dinero(falta) + ')'); return; }
      if (conPrecio && m === falta) { ACC['pago-todo'](id); return; }
      salirDePago();
      conDeshacer(p.cliente + ': ' + dinero(m) + ' a cuenta ✓', () => { p.abonos = (p.abonos || []).concat({ f: hoyISO(), m }); });
    },
    'pago-quitar': (id, el) => {
      const p = pedido(id);
      conDeshacer('Pago a cuenta quitado', () => {
        p.abonos = p.abonos.filter((_, i) => i !== Number(el.dataset.valor));
        if (!p.abonos.length) delete p.abonos;
      });
    },
    'pago-no': (id) => {
      const p = pedido(id);
      salirDePago();
      conDeshacer(p.cliente + ': marcado como no pagado', () => { p.pagado = false; delete p.pagadoEn; });
    },
    'menu-wa': (id) => abrirMenuWa(id),
    'wa': (id, el) => {
      const p = pedido(id);
      const tipo = el.dataset.valor;
      if (tipo === 'propuesta') return abrirPropuesta(id);
      if (tipo === 'libre') { abrirWhatsApp(p.telefono, ''); cerrarHoja(); return; }
      abrirMensajePedido(id, tipo, () => abrirMenuWa(id));
    },
    'mensaje': (id, el) => {
      const volver = volverDonde();
      abrirMensajePedido(id, el.dataset.valor, volver);
    },
    'msg-wa': () => { abrirWhatsApp(ui.msg.telefono, ui.msg.texto); if (ui.msg.pedidoId) anotarMensaje(ui.msg.pedidoId, ui.msg.tipo); if (ui.msg.compra) anotarCompra(); },
    'msg-copiar': () => { copiarTexto(ui.msg.texto); if (ui.msg.pedidoId) anotarMensaje(ui.msg.pedidoId, ui.msg.tipo); if (ui.msg.compra) anotarCompra(); },
    'abrir-comprar': () => abrirComprar(),
    'comprar-dias': (_, el) => { ui.comprarDias = Number(el.dataset.valor); ui.comprar = {}; refrescarHoja(); },
    'comprar-mas': (id) => { ui.comprar[id] = (cantidadesCompra()[id] || 0) + 1; refrescarHoja(); },
    'comprar-menos': (id) => { ui.comprar[id] = Math.max(0, (cantidadesCompra()[id] || 0) - 1); refrescarHoja(); },
    'comprar-mensaje': () => {
      const items = cantidadesCompra(), n = sumaItems(items);
      if (!n) { aviso('Indica al menos un pin'); return; }
      const lista = Object.entries(items).map(([id, q]) => '• ' + q + ' × ' + pin(id).nombre).join('\n');
      const vars = { lista, total: n + ' pin' + (n === 1 ? '' : 'es') };
      abrirMensaje({ titulo: NOMBRES_MENSAJES.compra, texto: D.mensajes.compra.replace(/\{(lista|total)\}/g, (_, k) => vars[k]), volver: () => abrirComprar(true), compra: items });
    },
    'compra-olvidar': () => { conDeshacer('Compra pendiente quitada', () => { D.compra = null; }); },
    'recibir-cargar': () => {
      if (!D.compra) return;
      ui.recibir = {};
      Object.entries(D.compra.items).forEach(([id, q]) => { if (pin(id) && !pin(id).archivado) ui.recibir[id] = q; });
      refrescarHoja();
    },
    'lista-disponible': () => {
      const lista = textoDisponibles();
      if (!lista) { aviso('No tienes pines con stock libre. Actualiza el stock en el catálogo.'); return; }
      abrirMensaje({ titulo: NOMBRES_MENSAJES.catalogo, texto: D.mensajes.catalogo.replace(/\{lista\}/g, () => lista) });
    },
    'cita': (id) => abrirCita(id),
    'ed-cita-abrir': () => { ui.edCita = true; refrescarHoja(); filtrarPines(); },
    'ed-opciones': (_, el) => {
      ui.edOpciones = !ui.edOpciones;
      $('#ed-opciones').hidden = !ui.edOpciones;
      el.querySelector('b').textContent = ui.edOpciones ? '▴' : '▾';
    },
    'citas-mas': () => { ui.masCitas = true; refrescarHoja(); filtrarPines(); },
    'cita-elegir': (_, el) => {
      const [fecha, hora, lugarId] = el.dataset.valor.split('|');
      if (!borrador) { if (hojaActual && hojaActual.citaDe) guardarCita(hojaActual.citaDe, { fecha, hora, lugarId }); return; }
      Object.assign(borrador, { fecha, hora, lugarId });
      if (activo(borrador)) borrador.estado = 'confirmado';
      ui.edCita = false;
      refrescarHoja();
      filtrarPines();
    },
    'cita-guardar': () => {
      if (!hojaActual || !hojaActual.citaDe) return;
      if (!hojaActual.datos.fecha) { aviso('Elige una fecha'); return; }
      guardarCita(hojaActual.citaDe, hojaActual.datos);
    },
    'actualizar-app': () => location.reload(),
    'abrir-resumen': () => abrirResumen(),
    'tareas-mas': () => { ui.masTareas = true; render(); },
    'tarea-ver': (id, el) => abrirTarea(id, el.dataset.valor),
    'tarea-entregar': (id) => { cerrarHoja(); entregarRapido(id); },
    'tarea-pagado': (id) => ACC['pago-todo'](id),
    'tarea-cancelar': (id) => {
      const p = pedido(id);
      cerrarHoja();
      conDeshacer(p.cliente + ': pedido cancelado' + avisoDevolver(p, true), () => cambiarEstado(p, 'cancelado'));
    },
    'tarea-hecha': (id, el) => { anotarMensaje(id, el.dataset.valor); cerrarHoja(); aviso('Tarea hecha ✓'); },
    'wa-enviar-propuesta': (id) => {
      const p = pedido(id);
      const hs = proximosHorarios(14).filter((x) => ui.propSel.has(x.k));
      if (!hs.length) { aviso('Marca al menos un horario'); return; }
      abrirMensaje({ titulo: 'Proponer horarios', texto: rellenar(D.mensajes.propuesta, p, { horarios: hs.map(textoHorario).join('\n') }), telefono: p.telefono, volver: () => abrirPropuesta(id), pedidoId: id, tipo: 'propuesta' });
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
      if (id) Object.assign(pin(id), { nombre, categoriaId: f.categoriaId, stock: Math.max(0, f.stock), costo: num(f.costo) });
      else D.pines.push({ id: uid('pin'), nombre, categoriaId: f.categoriaId, stock: Math.max(0, f.stock), costo: num(f.costo) });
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
    'respaldo-restaurar': () => { const i = $('#archivo-respaldo'); i.value = ''; i.click(); },
    'respaldo-volver': () => {
      const t = localStorage.getItem(CLAVE + '.antes');
      if (!t) return;
      let previo;
      try { previo = normalizar(JSON.parse(t)); } catch (e) { alert('No se pudieron leer esos datos.'); return; }
      if (!confirm('Volverás a los datos que tenías antes de restaurar (' + previo.pedidos.length + ' pedidos). Se reemplazarán los datos actuales. ¿Continuar?')) return;
      D = previo;
      localStorage.removeItem(CLAVE + '.antes');
      guardar();
      cerrarHoja();
      aviso('Datos recuperados ✓');
    },
    'importar-excel': () => { const i = $('#archivo-importar'); i.value = ''; i.click(); },
    'abrir-instalar': () => abrirInstalar(),

    // Tablero y acciones rápidas
    'entregar': (id) => entregarRapido(id),
    'ir-filtro': (id) => { ui.filtro = id; ui.busqueda = ''; irA('pedidos'); },
    'ver-ruta': (fecha) => abrirRuta(fecha || hoyISO()),
    'ruta-dia': (fecha) => { ui.rutaDia = fecha; abrirRuta(fecha); },
    'ronda-iniciar': () => {
      const ps = entregasDelDia(ui.rutaDia);
      const faltan = ps.filter((p) => !mensajeEnviado(p, 'recordatorio')); // si ya se avisó a todos, se repasa la lista completa
      const ids = (faltan.length ? faltan : ps).map((p) => p.id);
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
      const conocido = r.telefono ? clientes().find((c) => c.telefono.replace(/\D/g, '').endsWith(r.telefono.replace(/\D/g, '').slice(-8))) : null;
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
      ui.recibir = {}; // un doble toque no suma dos veces
      cerrarHoja();
      conDeshacer(total + ' pines sumados al stock ✓', () => {
        entradas.forEach(([id, q]) => {
          const pn = pin(id);
          if (pn) pn.stock = (pn.stock || 0) + q;
          if (enCamino(id)) { D.compra.items[id] -= q; if (D.compra.items[id] <= 0) delete D.compra.items[id]; }
        });
        if (D.compra && !Object.keys(D.compra.items).length) D.compra = null;
      });
    },
    'abrir-clientes': () => abrirClientes(),
    'cliente-ver': (clave) => abrirCliente(clave),
    'cliente-repetir': (clave) => {
      const c = clientes().find((x) => x.clave === clave);
      if (!c) return;
      // El último pedido que no se canceló, solo con los pines que siguen en el catálogo y a los precios de hoy
      const u = c.pedidos.slice().reverse().find((p) => p.estado !== 'cancelado' && Object.values(p.items).some((q) => q > 0));
      if (!u) { aviso('No hay un pedido anterior para repetir'); return; }
      const items = {};
      Object.entries(u.items).forEach(([id, q]) => { if (pin(id) && !pin(id).archivado && q > 0) items[id] = q; });
      const faltan = Object.entries(u.items).some(([id, q]) => q > 0 && !items[id]);
      abrirEditor(null, { cliente: c.nombre, telefono: c.telefono, lugarId: c.lugarId, items });
      if (faltan) aviso('Algunos pines de ese pedido ya no están en el catálogo');
      else if (u.precioEspecial !== null && u.precioEspecial !== undefined && u.precioEspecial !== '') aviso('Ese pedido tenía un precio especial: revisa el total');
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
  document.querySelectorAll('.tabbar [data-tab]').forEach((b) => b.addEventListener('click', () => irA(b.dataset.tab)));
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
  function ponerAlDia() {
    if (document.visibilityState !== 'visible') return;
    if (hoyISO() !== ultimoDia) {
      ultimoDia = hoyISO();
      ui.diaSel = ultimoDia;
      ui.semana = lunesDe(ultimoDia);
    }
    const f = document.activeElement;
    if (!hojaActual && !(f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName))) render();
  }
  document.addEventListener('visibilitychange', ponerAlDia);
  setInterval(() => { if (ui.tab === 'hoy') ponerAlDia(); }, 60000); // las tareas dependen de la hora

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
  if (datosDanados) alert('No se pudieron leer los datos guardados en este teléfono. Se guardó una copia aparte. Restaura tu última copia de seguridad en Más → Copia de seguridad.');
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const habiaVersion = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!habiaVersion) return; // primera instalación
      ui.versionNueva = true;
      if (!hojaActual) render();
    });
    navigator.serviceWorker.register('sw.js').then((r) => {
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); });
    }).catch(() => {});
  }
  window.pinUp = { get datos() { return D; }, ui, calcular, precioCategoria, totalPedido, saldo, ganancia };
})();
