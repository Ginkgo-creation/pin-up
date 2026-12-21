/* Pin up — gestión de pedidos y entregas de pines.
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

  function aviso(msg) {
    const a = $('#aviso');
    a.textContent = msg;
    a.classList.add('visible');
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => a.classList.remove('visible'), 2600);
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
  const ui = { tab: 'agenda', semana: lunesDe(hoyISO()), diaSel: hoyISO(), filtro: 'activos', busqueda: '', propSel: new Set(), horDias: new Set() };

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
        <button class="btn wa chico" data-accion="menu-wa" data-id="${p.id}">WhatsApp</button>
      </div>
    </div>`;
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
    if (!D.pedidos.length && !D.ajustes.importadoExcel) {
      html += `<div class="carta bienvenida">${SVG_PERRO}<h2>¡Bienvenida a Pin up!</h2>
        <p>Puedes recuperar tus pedidos de tu Excel: elige el archivo (desde Archivos, iCloud o WhatsApp). Se lee aquí mismo, en tu teléfono.</p>
        <button class="btn primario ancho" data-accion="importar-excel">📥 Importar mi Excel de pedidos</button></div>`;
    }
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
      html += `<button class="btn wa ancho" style="margin-bottom:10px" data-accion="repartidor-dia" data-id="${ui.diaSel}">🛵 Enviar entregas al repartidor (${pendientesDia.length})</button>`;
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
    { id: 'nopagados', nombre: 'Sin pagar' },
    { id: 'entregados', nombre: 'Entregados' },
    { id: 'todos', nombre: 'Todos' }
  ];
  function listaFiltrada() {
    let ps = D.pedidos.slice();
    if (ui.filtro === 'activos') ps = ps.filter(activo);
    if (ui.filtro === 'nopagados') ps = ps.filter((p) => !p.pagado && p.estado !== 'cancelado');
    if (ui.filtro === 'entregados') ps = ps.filter((p) => p.estado === 'entregado');
    const q = ui.busqueda.trim().toLowerCase();
    if (q) {
      ps = ps.filter((p) => [p.cliente, p.telefono, p.notas, listaPines(p, ' ', ''), (lugar(p.lugarId) || {}).nombre].join(' ').toLowerCase().includes(q));
    }
    const clave = (p) => (p.fecha || '9999-99-99') + (p.hora || '99');
    if (ui.filtro === 'activos' || ui.filtro === 'nopagados') ps.sort((a, b) => clave(a).localeCompare(clave(b)));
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
  // Vista: Resumen
  // =====================================================================
  function vistaResumen() {
    const hoy = hoyISO();
    const mes = hoy.slice(0, 7);
    const validos = D.pedidos.filter((p) => p.estado !== 'cancelado');
    const cobrado = validos.filter((p) => p.pagado).reduce((s, p) => s + totalPedido(p), 0);
    const cobradoMes = validos.filter((p) => p.pagado && (p.pagadoEn || p.fecha || '').slice(0, 7) === mes).reduce((s, p) => s + totalPedido(p), 0);
    const porCobrar = validos.filter((p) => !p.pagado).reduce((s, p) => s + totalPedido(p), 0);
    const pinesPend = D.pedidos.filter(activo).reduce((s, p) => s + calcular(p).cantidad, 0);

    let html = alertasGenerales();
    html += `<div class="cifras">
      <div class="cifra"><div class="val verde">${dinero(cobrado)}</div><div class="lbl">Cobrado (total)</div></div>
      <div class="cifra"><div class="val rojo">${dinero(porCobrar)}</div><div class="lbl">Por cobrar</div></div>
      <div class="cifra"><div class="val">${dinero(cobradoMes)}</div><div class="lbl">Cobrado en ${MESES[aFecha(hoy).getMonth()]}</div></div>
      <div class="cifra"><div class="val">${pinesPend}</div><div class="lbl">Pines por entregar</div></div>
    </div>`;

    // Pines a preparar
    const filas = pinesVisibles().map((pn) => ({ pn, r: reservado(pn.id), s: pn.stock || 0 })).filter((x) => x.r > 0 || x.s > 0);
    html += '<div class="carta"><h2>📌 Pines a preparar</h2>';
    if (filas.length) {
      html += '<table class="tabla"><tr><th>Pin</th><th class="num">Pedidos</th><th class="num">Stock</th><th class="num">Quedan</th></tr>' +
        filas.map((x) => {
          const d = x.s - x.r;
          return `<tr><td>${h(x.pn.nombre)}</td><td class="num negrita">${x.r}</td><td class="num">${x.s}</td><td class="num ${d < 0 ? 'rojo negrita' : d <= 2 ? 'naranja' : ''}">${d}</td></tr>`;
        }).join('') + '</table>';
    } else html += vacio(SVG_BALON, 'Nada que preparar.');
    html += '</div>';

    // Entregas de hoy y mañana
    for (const [f, titulo] of [[hoy, 'Entregas de hoy'], [sumarDias(hoy, 1), 'Entregas de mañana']]) {
      const ps = D.pedidos.filter((p) => p.fecha === f && activo(p)).sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99'));
      html += `<div class="carta"><h2>🛵 ${titulo} (${ps.length})</h2>`;
      html += ps.length ? '<ul class="lista-simple">' + ps.map((p) => `<li data-accion="editar" data-id="${p.id}">
          <div class="fila entre"><b>${h(p.hora || 'sin hora')} · ${h(p.cliente)}</b><span class="${p.pagado ? 'verde' : 'rojo'} peq">${p.pagado ? 'Pagado' : 'Cobrar ' + dinero(totalPedido(p))}</span></div>
          <div class="suave peq">${h((lugar(p.lugarId) || {}).nombre || 'sin lugar')} · ${h(listaPines(p, ', ', ''))}</div></li>`).join('') + '</ul>'
        : '<div class="vacio">Ninguna.</div>';
      html += '</div>';
    }

    // Recordatorio de copia de seguridad
    const ult = D.ajustes.ultimoRespaldo;
    const diasSin = ult ? Math.floor((Date.now() - new Date(ult).getTime()) / 86400000) : null;
    if (D.pedidos.length && (diasSin === null || diasSin >= 7)) {
      html += `<div class="alerta">💾 ${diasSin === null ? 'Todavía no guardaste una copia' : 'Tu última copia es de hace ' + diasSin + ' días'}.
        <div class="grupo-btn"><button class="btn primario" data-accion="respaldo-excel">Guardar copia en Excel</button></div></div>`;
    }
    return html;
  }

  // =====================================================================
  // Vista: Más
  // =====================================================================
  function vistaMas() {
    const items = [
      ['abrir-catalogo', '📌', 'Catálogo de pines y stock'],
      ['abrir-precios', '💲', 'Precios por categoría'],
      ['abrir-horarios', '🗓️', 'Mis horarios disponibles'],
      ['abrir-lugares', '📍', 'Lugares de entrega'],
      ['abrir-repartidor', '🛵', 'Repartidor'],
      ['abrir-mensajes', '💬', 'Mensajes de WhatsApp'],
      ['abrir-respaldo', '💾', 'Copia de seguridad (Excel)'],
      ['abrir-instalar', '📱', 'Instalar en el iPhone']
    ];
    let html = items.map(([a, i, t]) => `<button class="menu-item" data-accion="${a}"><span class="ico">${i}</span>${t}<span class="flecha">›</span></button>`).join('');
    html += '<button class="menu-item" data-accion="importar-excel"><span class="ico">📥</span>Importar pedidos desde un Excel<span class="flecha">›</span></button>';
    return html;
  }

  // =====================================================================
  // Render principal
  // =====================================================================
  const TITULOS = { agenda: 'Agenda', pedidos: 'Pedidos', resumen: 'Resumen', mas: 'Más' };
  function render() {
    $('#titulo').textContent = TITULOS[ui.tab];
    $('#topbar-acciones').innerHTML = ui.tab === 'agenda' ? '<button data-accion="hoy">Hoy</button>' : '';
    const v = $('#vista');
    if (ui.tab === 'agenda') v.innerHTML = vistaAgenda();
    if (ui.tab === 'pedidos') v.innerHTML = vistaPedidos();
    if (ui.tab === 'resumen') v.innerHTML = vistaResumen();
    if (ui.tab === 'mas') v.innerHTML = vistaMas();
    document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('activo', b.dataset.tab === ui.tab));
    $('#fab').style.display = ui.tab === 'mas' ? 'none' : '';
  }

  // =====================================================================
  // Formulario de pedido
  // =====================================================================
  function abrirEditor(id) {
    original = id ? pedido(id) : null;
    borrador = original ? JSON.parse(JSON.stringify(original)) : {
      id: null, cliente: '', telefono: '', fecha: '', hora: '', lugarId: '', estado: 'coordinar',
      pagado: false, notas: '', items: {}, precioEspecial: null
    };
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
    let html = `<label>Cliente</label><input data-campo="cliente" value="${h(b.cliente)}" placeholder="Nombre" autocomplete="off">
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

    if ((campo === 'fecha' || campo === 'hora') && activo(b)) {
      if (!b.fecha) b.estado = 'coordinar';
      else if (!b.hora) b.estado = 'faltahora';
      else if (b.estado === 'coordinar' || b.estado === 'faltahora') b.estado = 'confirmado';
      $('#ed-estados').innerHTML = htmlSegEstados();
    }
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
    const tel = p.telefono ? h(p.telefono) : '<span class="naranja">Sin teléfono: WhatsApp te pedirá elegir el contacto.</span>';
    abrirHoja({
      titulo: 'WhatsApp a ' + p.cliente,
      render: () => `<p class="suave peq">${tel}</p><div class="opciones">
        <button data-accion="wa" data-id="${p.id}" data-valor="propuesta">🗓️ Proponer horarios<small>Le envías tus próximos horarios libres</small></button>
        <button data-accion="wa" data-id="${p.id}" data-valor="confirmacion">✅ Confirmar la entrega<small>Fecha, hora, lugar y total</small></button>
        <button data-accion="wa" data-id="${p.id}" data-valor="recordatorio">⏰ Recordatorio del día<small>Para enviar el mismo día de la entrega</small></button>
        <button data-accion="wa" data-id="${p.id}" data-valor="cobro">💵 Recordar el pago<small>Total pendiente de pago</small></button>
        <button data-accion="wa" data-id="${p.id}" data-valor="libre">💬 Abrir el chat<small>Sin mensaje preparado</small></button>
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
          `<div class="grupo-btn"><button class="btn wa ancho" data-accion="wa-enviar-propuesta" data-id="${p.id}">Abrir WhatsApp</button></div>`;
      },
      onInput: (e) => {
        const k = e.target.dataset.k;
        if (!k) return;
        if (e.target.checked) ui.propSel.add(k); else ui.propSel.delete(k);
      }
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
        <li>Toca <b>Agregar</b>. ¡Listo! El ícono «Pin up» aparece junto a tus apps.</li></ol>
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
    const trozos = [['NO MODIFICAR — copia de seguridad de la app Pin up']];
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
      if (!filas || filas.length < 2) throw new Error('Este archivo no es una copia de Pin up.');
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
      const texto = tipo === 'libre' ? '' : rellenar(D.mensajes[tipo], p);
      abrirWhatsApp(p.telefono, texto);
      cerrarHoja();
    },
    'wa-enviar-propuesta': (id) => {
      const p = pedido(id);
      const hs = proximosHorarios(14).filter((x) => ui.propSel.has(x.k));
      if (!hs.length) { aviso('Marca al menos un horario'); return; }
      abrirWhatsApp(p.telefono, rellenar(D.mensajes.propuesta, p, { horarios: hs.map(textoHorario).join('\n') }));
      cerrarHoja();
    },
    'repartidor-dia': (fecha) => {
      if (!D.ajustes.repartidorTelefono) {
        if (confirm('Todavía no guardaste el teléfono del repartidor. ¿Configurarlo ahora?')) abrirRepartidor();
        return;
      }
      abrirWhatsApp(D.ajustes.repartidorTelefono, mensajeRepartidor(fecha));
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
    'abrir-instalar': () => abrirInstalar()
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
  document.querySelectorAll('.tabbar button').forEach((b) => b.addEventListener('click', () => {
    ui.tab = b.dataset.tab;
    render();
    $('#vista').scrollTop = 0;
  }));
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
    if (!instalada || !ios) return;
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
