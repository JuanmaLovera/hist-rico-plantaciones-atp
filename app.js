{
  const CATS = {
    institucional: { nombre: 'Institucional (ATP)', color: '#2F5D34' },
    proyectos:     { nombre: 'Proyectos', color: '#7BAE37' },
    planta:        { nombre: 'Paraguay Planta', color: '#D08C2E' },
    corporativas:  { nombre: 'Plantaciones corporativas', color: '#3F8F8A' }
  };
  const $ = id => document.getElementById(id);
  const fmt = n => Math.round(n).toLocaleString('es-PY');
  const fmtHa = n => n.toLocaleString('es-PY', { maximumFractionDigits: 0 });
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim();

  let datos = [], deptosGeo = null, anios = [];
  const catsOn = new Set(Object.keys(CATS));
  let escala = 'log', playTimer = null;

  // ---------- Mapa ----------
  const map = L.map('map', { preferCanvas: true, zoomControl: true, minZoom: 5, maxZoom: 19 }).setView([-23.4, -58.2], 6);
  const bases = {
    claro: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16, attribution: '© Esri' }),
    sat: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Imágenes © Esri' }),
    osm: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }),
    topo: L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '© OpenTopoMap' })
  };
  let baseActual = null, fallosTeselas = 0;
  function ponerBase(k) {
    if (baseActual) map.removeLayer(baseActual);
    baseActual = bases[k] || null;
    $('map').classList.toggle('sin-fondo', !baseActual);
    if (baseActual) baseActual.addTo(map);
    pintarDeptos();
  }
  // Si las teselas no cargan (sin conexión o entorno restringido), se usa el mapa sin fondo
  Object.values(bases).forEach(b => b.on('tileerror', () => {
    if (++fallosTeselas === 6 && $('fBase').value !== 'ninguno') { $('fBase').value = 'ninguno'; ponerBase('ninguno'); }
  }));

  const capaDeptos = L.geoJSON(null, {
    style: () => ({ color: '#8B5E34', weight: 1, opacity: .7, fillColor: '#FBF7EF', fillOpacity: 0 }),
    interactive: false
  }).addTo(map);
  const capaCoropleta = L.geoJSON(null, {
    onEachFeature: (f, l) => l.bindTooltip('', { sticky: true, className: 'depto-tip' })
  });

  const cluster = L.markerClusterGroup({
    maxClusterRadius: 42, showCoverageOnHover: false, spiderfyOnMaxZoom: true, chunkedLoading: true,
    iconCreateFunction: c => {
      const n = c.getChildCount(), s = n < 10 ? 34 : n < 100 ? 42 : n < 500 ? 50 : 58;
      return L.divIcon({ html: `<div class="cl" style="width:${s}px;height:${s}px">${n}</div>`, className: '', iconSize: [s, s] });
    }
  }).addTo(map);

  function radio(arb) { return Math.max(4, Math.min(16, 3 + Math.sqrt(arb) / 9)); }

  function popupHTML(r) {
    const c = CATS[r.categoria];
    const filas = [
      ['Año', r.anio], ['Departamento', r.departamento], ['Distrito', r.distrito], ['Comunidad', r.comunidad],
      ['Árboles', r.arboles ? fmt(r.arboles) : ''], ['Superficie', r.ha ? `${r.ha.toLocaleString('es-PY')} ha` : ''],
      ['Especies', r.especies], ['Sistema', r.sistema], ['Ubicación', r.exacta ? 'Exacta (redondeada)' : 'Referencial']
    ].filter(f => f[1] !== '' && f[1] != null);
    return `<div class="pop"><h3>${esc(r.actividad)}</h3>
      <span class="tag" style="background:${c.color}">${esc(c.nombre)}</span>
      <dl>${filas.map(f => `<dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd>`).join('')}</dl>
      ${r.estimada ? '<div class="aviso">Cifra estimada a partir del total anual de plantaciones.</div>' : ''}</div>`;
  }

  // ---------- Filtros ----------
  function filtros() {
    return {
      desde: +$('fDesde').value, hasta: +$('fHasta').value, act: $('fAct').value,
      dep: $('fDep').value, dist: $('fDist').value, prec: $('fPrec').value
    };
  }
  function pasa(r, f, ignorar) {
    if (!catsOn.has(r.categoria)) return false;
    if (ignorar !== 'anio' && r.anio != null && (r.anio < f.desde || r.anio > f.hasta)) return false;
    if (f.act && r.actividad !== f.act) return false;
    if (f.dep && r.departamento !== f.dep) return false;
    if (f.dist && r.distrito !== f.dist) return false;
    if (f.prec !== '' && String(r.exacta) !== f.prec) return false;
    return true;
  }

  function llenar(sel, valores, actual) {
    const s = $(sel);
    s.innerHTML = '<option value="">Todos</option>' + valores.map(v => `<option>${esc(v)}</option>`).join('');
    s.value = valores.includes(actual) ? actual : '';
  }
  function opcionesDependientes() {
    const f = filtros();
    const base = datos.filter(r => catsOn.has(r.categoria));
    llenar('fAct', [...new Set(base.map(r => r.actividad))].sort((a, b) => a.localeCompare(b, 'es')), f.act);
    llenar('fDep', [...new Set(base.filter(r => !f.act || r.actividad === f.act).map(r => r.departamento).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es')), f.dep);
    const dep = $('fDep').value;
    llenar('fDist', [...new Set(base.filter(r => (!dep || r.departamento === dep) && (!f.act || r.actividad === f.act)).map(r => r.distrito).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es')), f.dist);
  }

  // ---------- Dibujo ----------
  let ultimoFiltrado = [];
  function actualizar(encuadrar) {
    const f = filtros();
    const todos = datos.filter(r => pasa(r, f));
    const sel = todos.filter(r => r.lat != null);
    const sinUbi = todos.filter(r => r.lat == null);
    ultimoFiltrado = sel;
    const arb = todos.reduce((a, r) => a + r.arboles, 0), ha = todos.reduce((a, r) => a + r.ha, 0);
    $('kArboles').textContent = fmt(arb);
    $('kHa').textContent = fmtHa(ha);
    $('kSitios').textContent = fmt(todos.length);
    $('kDeptos').textContent = new Set(sel.map(r => r.departamento).filter(d => d && !['Asunción', 'Minas Gerais', 'Río De Janeiro', 'Varios'].includes(d))).size;
    pintarSinUbi(sinUbi);
    $('periodo').textContent = `A Todo Pulmón Paraguay Respira · ${f.desde === f.hasta ? f.desde : f.desde + '–' + f.hasta}`;

    const vista = $('fVista').value;
    cluster.clearLayers();
    if (vista === 'puntos') {
      map.removeLayer(capaCoropleta);
      cluster.addLayers(sel.map(r => {
        const c = CATS[r.categoria].color;
        const m = L.circleMarker([r.lat, r.lon], r.exacta
          ? { radius: radio(r.arboles), color: '#fff', weight: 1.5, fillColor: c, fillOpacity: .9 }
          : { radius: radio(r.arboles), color: c, weight: 3, fillColor: '#fff', fillOpacity: .85 });
        m.bindPopup(() => popupHTML(r), { maxWidth: 320 });
        return m;
      }));
    } else {
      pintarCoropleta(sel);
    }
    graficar(datos.filter(r => pasa(r, f, 'anio')), f);
    if (encuadrar && sel.length) {
      const b = L.latLngBounds(sel.map(r => [r.lat, r.lon]));
      map.fitBounds(b.pad(0.1), { maxZoom: 11 });
    }
  }

  function pintarSinUbi(lista) {
    const arb = lista.reduce((a, r) => a + r.arboles, 0);
    $('sinUbi').hidden = !lista.length;
    $('badgeSinUbi').hidden = !lista.length;
    if (!lista.length) return;
    const txt = `${fmt(lista.length)} ${lista.length === 1 ? 'registro' : 'registros'} sin ubicación · ${fmt(arb)} árboles`;
    $('badgeSinUbi').textContent = `+ ${txt}`;
    $('sinUbiResumen').textContent = `${txt}. Se cuentan en los totales y en el gráfico, pero no se dibujan porque no se sabe dónde se plantaron (por ejemplo, plantines donados por el vivero).`;
    const orden = [...lista].sort((a, b) => b.arboles - a.arboles);
    $('sinUbiLista').innerHTML = orden.map(r =>
      `<li><span>${esc(r.actividad)} <small>${esc(r.anio ?? '')}${r.departamento ? ' · ' + esc(r.departamento) : ''}</small></span><span>${r.arboles ? fmt(r.arboles) : 's/d'}</span></li>`).join('');
  }

  function pintarDeptos() {
    const conFondo = !!baseActual;
    capaDeptos.setStyle({ fillOpacity: conFondo ? 0 : 1, color: conFondo && $('fBase').value === 'sat' ? '#F3EBDD' : '#8B5E34' });
  }

  function pintarCoropleta(sel) {
    if (!deptosGeo) return;
    const suma = {};
    sel.forEach(r => { const k = norm(r.departamento); suma[k] = (suma[k] || 0) + r.arboles; });
    const vals = Object.values(suma).filter(v => v > 0).sort((a, b) => a - b);
    const cortes = [0.2, 0.4, 0.6, 0.8].map(q => vals[Math.floor(q * (vals.length - 1))] || 0);
    const tonos = ['#E6EFDC', '#B9D89A', '#7BAE37', '#4F8A3A', '#2F5D34'];
    const tono = v => !v ? '#F6F1E6' : tonos[cortes.filter(c => v > c).length];
    capaCoropleta.clearLayers();
    capaCoropleta.addData(deptosGeo);
    capaCoropleta.eachLayer(l => {
      const v = suma[norm(l.feature.properties.nombre)] || 0;
      l.setStyle({ color: '#8B5E34', weight: 1, fillColor: tono(v), fillOpacity: .85 });
      l.setTooltipContent(`${esc(l.feature.properties.nombre)}: ${fmt(v)} árboles`);
    });
    capaCoropleta.addTo(map);
  }

  function graficar(regs, f) {
    const cont = $('chart');
    const W = cont.clientWidth || 300, H = cont.clientHeight || 150, pb = 18, pt = 6;
    const por = {}; anios.forEach(a => por[a] = 0);
    regs.forEach(r => { if (r.anio != null) por[r.anio] += r.arboles; });
    const vals = anios.map(a => por[a]), max = Math.max(1, ...vals);
    const y = v => v <= 0 ? 0 : escala === 'log' ? Math.log10(v + 1) / Math.log10(max + 1) : v / max;
    const bw = W / anios.length;
    const bars = anios.map((a, i) => {
      const h = y(por[a]) * (H - pb - pt), dentro = a >= f.desde && a <= f.hasta;
      const x = i * bw;
      return `<g class="bar" data-a="${a}"><title>${a}: ${fmt(por[a])} árboles</title>
        <rect x="${x}" y="0" width="${bw}" height="${H - pb}" fill="transparent"/>
        <rect x="${x + 1.5}" y="${H - pb - h}" width="${Math.max(1, bw - 3)}" height="${h}" rx="2" fill="${dentro ? '#4F8A3A' : '#D9CDB4'}"/></g>`;
    }).join('');
    const labs = anios.map((a, i) => (W < 260 ? a % 4 === 1 : a % 2 === 1) ? `<text x="${i * bw + bw / 2}" y="${H - 4}" font-size="10" text-anchor="middle" fill="#6E6452">${String(a).slice(2)}</text>` : '').join('');
    cont.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img">${bars}${labs}</svg>`;
    cont.querySelectorAll('.bar').forEach(g => g.addEventListener('click', () => {
      pararPlay(); $('fDesde').value = $('fHasta').value = g.dataset.a; actualizar(false);
    }));
  }

  // ---------- Controles ----------
  function armarCats() {
    const cuenta = {}; datos.forEach(r => cuenta[r.categoria] = (cuenta[r.categoria] || 0) + 1);
    $('cats').innerHTML = Object.entries(CATS).map(([k, c]) =>
      `<button type="button" class="cat" data-k="${k}" aria-pressed="true"><i style="background:${c.color}"></i>${esc(c.nombre)} <small>${fmt(cuenta[k] || 0)}</small></button>`).join('');
    $('cats').querySelectorAll('.cat').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.k;
      if (catsOn.has(k) && catsOn.size === 1) return;
      catsOn.has(k) ? catsOn.delete(k) : catsOn.add(k);
      b.classList.toggle('off', !catsOn.has(k)); b.setAttribute('aria-pressed', catsOn.has(k));
      opcionesDependientes(); actualizar(false);
    }));
  }

  function pararPlay() {
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    $('btnPlay').classList.remove('on');
    $('btnPlay').innerHTML = '<span aria-hidden="true">▶</span> Ver la historia año por año';
  }
  $('btnPlay').addEventListener('click', () => {
    if (playTimer) { pararPlay(); return; }
    const a0 = anios[0];
    $('fDesde').value = a0; $('fHasta').value = a0; actualizar(false);
    $('btnPlay').classList.add('on'); $('btnPlay').innerHTML = '<span aria-hidden="true">❚❚</span> Pausar';
    playTimer = setInterval(() => {
      const h = +$('fHasta').value, i = anios.indexOf(h);
      if (i >= anios.length - 1) { pararPlay(); return; }
      $('fHasta').value = anios[i + 1]; actualizar(false);
    }, 900);
  });

  ['fDesde', 'fHasta'].forEach(id => $(id).addEventListener('change', () => {
    pararPlay();
    if (+$('fDesde').value > +$('fHasta').value) $(id === 'fDesde' ? 'fHasta' : 'fDesde').value = $(id).value;
    actualizar(false);
  }));
  ['fAct', 'fDep', 'fDist'].forEach(id => $(id).addEventListener('change', () => { opcionesDependientes(); actualizar(true); }));
  $('fPrec').addEventListener('change', () => actualizar(false));
  $('fVista').addEventListener('change', () => actualizar(false));
  $('fBase').addEventListener('change', e => { fallosTeselas = 0; ponerBase(e.target.value); });
  document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
    escala = b.dataset.esc;
    document.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x === b));
    actualizar(false);
  }));
  $('btnLimpiar').addEventListener('click', () => {
    pararPlay();
    Object.keys(CATS).forEach(k => catsOn.add(k));
    $('cats').querySelectorAll('.cat').forEach(b => { b.classList.remove('off'); b.setAttribute('aria-pressed', 'true'); });
    ['fAct', 'fDep', 'fDist', 'fPrec'].forEach(id => $(id).value = '');
    $('fDesde').value = anios[0]; $('fHasta').value = anios[anios.length - 1];
    $('fVista').value = 'puntos';
    opcionesDependientes(); actualizar(false);
    if (deptosGeo) map.fitBounds(capaDeptos.getBounds(), { padding: [10, 10] }); else map.setView([-23.4, -58.2], 6);
  });
  $('badgeSinUbi').addEventListener('click', () => {
    if (window.matchMedia('(max-width:820px)').matches && !$('panel').classList.contains('open')) $('btnPanel').click();
    $('sinUbi').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('btnPanel').addEventListener('click', () => {
    const abierto = $('panel').classList.toggle('open');
    $('btnPanel').setAttribute('aria-expanded', abierto);
    $('btnPanel').textContent = abierto ? 'Ver mapa' : 'Filtros';
  });
  const roChart = new ResizeObserver(() => { if (datos.length) graficar(datos.filter(r => pasa(r, filtros(), 'anio')), filtros()); });
  roChart.observe($('chart'));

  // ---------- Carga ----------
  // Fuente principal: la planilla publicada (se actualiza sola al editar la planilla, con unos minutos de demora).
  // Respaldo: plantaciones.json, por si Google no responde.
  const CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vR7kHC-Y8mbAuePLyIFc9NOHtHwPrMnLp8zYtkru_wV8YUpQ2L7zTOhfT3Gv8TuDKJ8ipe6O3qqQSnC/pub?gid=555240624&single=true&output=csv';
  const AREAS = { 'proyectos': 'proyectos', 'institucional': 'institucional', 'paraguay planta': 'planta',
    'plantaciones corporativas': 'corporativas', 'plantaciones coorporativas': 'corporativas' };

  function parseCSV(txt) {
    const filas = []; let fila = [], campo = '', comillas = false;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (comillas) {
        if (c === '"') { if (txt[i + 1] === '"') { campo += '"'; i++; } else comillas = false; }
        else campo += c;
      } else if (c === '"') comillas = true;
      else if (c === ',') { fila.push(campo); campo = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && txt[i + 1] === '\n') i++;
        fila.push(campo); filas.push(fila); fila = []; campo = '';
      } else campo += c;
    }
    if (campo !== '' || fila.length) { fila.push(campo); filas.push(fila); }
    return filas;
  }
  const limpio = v => String(v || '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const dec = v => { const s = String(v || '').trim().replace(/^[,;]+|[,;]+$/g, '').replace(',', '.'); const n = parseFloat(s); return isFinite(n) ? n : null; };
  const ent = v => { let s = String(v || '').trim().replace(/,/g, ''); if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); const n = parseFloat(s); return isFinite(n) ? Math.round(n) : 0; };

  function desdePlanilla(txt) {
    const filas = parseCSV(txt);
    const cab = filas[0].map(h => h.trim());
    const col = n => cab.indexOf(n);
    const need = ['Actividad', 'Area', 'Ano_plan', 'Coord_X', 'Coord_Y', 'Arboles_plantados'];
    if (need.some(n => col(n) < 0)) throw new Error('La planilla no tiene las columnas esperadas');
    const g = (f, n) => f[col(n)] ?? '';
    return filas.slice(1).filter(f => limpio(g(f, 'Actividad'))).map(f => {
      let lon = dec(g(f, 'Coord_X')), lat = dec(g(f, 'Coord_Y'));
      if (lon == null || lat == null || !(lon > -63 && lon < -40 && lat > -35 && lat < -15)) lon = lat = null;
      const exacta = limpio(g(f, 'Precision_ubicacion')).toLowerCase().startsWith('exact') ? 1 : 0;
      const nd = exacta ? 1e3 : 1e4, ha = dec(g(f, 'Superficie_ha'));
      const anio = parseInt(g(f, 'Ano_plan'), 10);
      return {
        lat: lat == null ? null : Math.round(lat * nd) / nd, lon: lon == null ? null : Math.round(lon * nd) / nd,
        actividad: limpio(g(f, 'Actividad')), categoria: AREAS[limpio(g(f, 'Area')).toLowerCase()] || 'proyectos',
        anio: isFinite(anio) ? anio : null, departamento: limpio(g(f, 'Departamento')), distrito: limpio(g(f, 'Distrito')),
        comunidad: limpio(g(f, 'Comunidad')), especies: limpio(g(f, 'Especies_plantadas')), sistema: limpio(g(f, 'Sist_forestal_impl')),
        arboles: ent(g(f, 'Arboles_plantados')), ha: ha ? Math.round(ha * 100) / 100 : 0, exacta,
        estimada: /calculada/i.test(g(f, 'Observaciones')) ? 1 : 0
      };
    });
  }
  function desdeJSON(pl) { return pl.registros.map(a => Object.fromEntries(pl.campos.map((c, i) => [c, a[i]]))); }

  const cargarDatos = () => fetch(CSV_URL, { cache: 'no-store' })
    .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
    .then(desdePlanilla)
    .catch(err => {
      console.warn('No se pudo leer la planilla publicada; se usa plantaciones.json', err);
      return fetch('plantaciones.json', { cache: 'no-store' }).then(r => r.json()).then(desdeJSON);
    });

  ponerBase('claro');
  Promise.all([
    cargarDatos(),
    fetch('departamentos.json').then(r => r.json()).catch(() => null)
  ]).then(([regs, dg]) => {
    datos = regs;
    deptosGeo = dg;
    if (dg) { capaDeptos.addData(dg); map.fitBounds(capaDeptos.getBounds(), { padding: [10, 10] }); }
    pintarDeptos();
    anios = [...new Set(datos.map(r => r.anio).filter(a => a != null))].sort((a, b) => a - b);
    const ops = anios.map(a => `<option>${a}</option>`).join('');
    $('fDesde').innerHTML = ops; $('fHasta').innerHTML = ops;
    $('fDesde').value = anios[0]; $('fHasta').value = anios[anios.length - 1];
    armarCats(); opcionesDependientes(); actualizar(false);
    $('estado').hidden = true;
  }).catch(err => {
    $('estado').textContent = 'No se pudieron cargar los datos.';
    console.error(err);
  });
}
