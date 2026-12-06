/* comunidad.cubeunbound.com (13-nov). Lo de la comunidad sale del Worker de contadores (GET /mods y /skins), más las
   plantillas oficiales del catálogo de la wiki. Si el Worker no responde, usa la copia que hizo el build (CU.snap).
   Cada página dice cuál es en <body data-p="...">. Sin dependencias. */
(function () {
  'use strict';
  var CU = window.CU || {}, api = CU.api || '';
  var $ = function (id) { return document.getElementById(id); };
  var KIND = { mod: 'Mod', resourcepack: 'Pack de recursos', skin: 'Skin' };
  var KINDS = { mod: 'Mods', resourcepack: 'Packs de recursos', skin: 'Skins' };
  var VER = { gratis: 'Gratis (0.2.x)', pago: 'De pago (0.6)', ambas: 'Gratis y de pago' };

  function esc(t) { var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function num(n) { return Number(n || 0).toLocaleString('es-MX'); }
  function date(ts) { return ts ? new Date(ts).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; }
  function plural(n, a, b) { return num(n) + ' ' + (n == 1 ? a : b); }
  function race(id) { var r = (CU.rigs || {})[id]; return r ? r.name : id; }
  function link(it) { return 'ver.html?id=' + encodeURIComponent(it.key); }
  function authorLink(name) { return 'autor.html?n=' + encodeURIComponent(name); }

  // ---- Datos: todo en una lista con la misma forma
  function fromMod(m) {
    var v = m.versiones || [];
    return { key: 'm' + m.id, id: m.id, kind: m.tipo === 'resourcepack' ? 'resourcepack' : 'mod', nombre: m.nombre, autor: m.autor,
      desc: m.descripcion || '', img: m.imagen || '', descargas: m.descargas || 0, ts: m.ts, ver: m.version, probado: !!m.probado,
      dl: api + '/m/' + m.id, externo: !m.alojado, versiones: v, actual: v[0] || null, upd: v[0] ? v[0].ts : m.ts,
      size: v[0] ? kb(v[0].bytes) : '' };
  }
  function kb(n) { return n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function fromSkin(s) {
    return { key: 's' + s.id, id: s.id, kind: 'skin', nombre: s.nombre, autor: s.autor, desc: '', img: api + '/s/' + s.id + '.png', sq: true,
      descargas: s.descargas || 0, ts: s.ts, raza: s.raza, piezas: s.piezas || [], ver: 'ambas',
      fem: (s.piezas || []).some(function (p) { return /_f$/.test(p); }), dl: api + '/s/' + s.id + '.zip' };
  }
  function fromOfficial(o) {
    return { key: 'o-' + o.id, kind: o.tipo, nombre: o.nombre, autor: 'Cube Unbound', desc: (o.descripcion || [o.resumen]).join('\n\n'),
      resumen: o.resumen, contenido: o.contenido || [], img: o.imagen || '', px: true, descargas: null, ts: o.fecha ? Date.parse(o.fecha + 'T12:00:00') : 0,
      ver: o.tipo === 'resourcepack' ? 'pago' : 'ambas', oficial: true, dl: o.descarga, size: o.size, licencia: o.licencia,
      etiquetas: o.etiquetas || [], notas: o.notas };
  }
  function get(path, fallback) {
    if (!api) return Promise.resolve(fallback);
    return fetch(api + path, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .catch(function () { return fallback; });
  }
  var loaded = null;
  function load() {
    if (!loaded) {
      var snap = CU.snap || {};
      loaded = Promise.all([get('/mods', { mods: snap.mods || [] }), get('/skins', { skins: snap.skins || [] })]).then(function (r) {
        return (CU.oficiales || []).map(fromOfficial)
          .concat((r[0].mods || []).map(fromMod), (r[1].skins || []).map(fromSkin));
      });
    }
    return loaded;
  }

  // ---- Piezas de la interfaz
  function thumb(it) {
    if (!it.img) return '<span class="dim small">' + esc(KIND[it.kind]) + '</span>';
    return '<img src="' + esc(it.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer"' +
      (it.px ? ' class="px"' : it.sq ? ' class="sq"' : '') + ' onerror="this.remove()">';
  }
  function tags(it, full) {
    var h = '<span class="tag ' + it.kind + '">' + KIND[it.kind] + '</span>';
    if (it.oficial) h += '<span class="tag oficial">Oficial</span>';
    if (it.probado) h += '<span class="tag probado">✔ Probado por Santiago</span>';
    if (it.kind === 'skin') h += '<span class="tag">' + esc(race(it.raza)) + '</span>' + (it.fem ? '<span class="tag">Con versión femenina</span>' : '');
    else if (full !== false && VER[it.ver]) h += '<span class="tag">' + VER[it.ver] + '</span>';
    return h;
  }
  function dlText(it) { return it.descargas == null ? (it.size ? esc(it.size) : '') : '↓ ' + num(it.descargas); }
  function card(it) {
    return '<a class="card" href="' + link(it) + '"><div class="th">' + thumb(it) + '</div><div class="bd"><b>' + esc(it.nombre) + '</b>' +
      '<span class="by">por ' + esc(it.autor) + '</span><div>' + tags(it, false) + '</div>' +
      '<div class="ft"><span>' + dlText(it) + '</span><span>' + date(it.ts) + '</span></div></div></a>';
  }
  function row(it) {
    var d = it.kind === 'skin' ? 'Skin para ' + race(it.raza) + (it.fem ? ', con versión femenina' : '') + '.' : (it.resumen || it.desc);
    return '<a class="row" href="' + link(it) + '"><div class="th">' + thumb(it) + '</div><div class="mid"><div class="t"><b>' + esc(it.nombre) +
      '</b><span>por ' + esc(it.autor) + '</span></div><p>' + esc(d) + '</p><div>' + tags(it) + '</div></div>' +
      '<div class="nums">' + (it.descargas == null ? '<b>' + esc(it.size || '') + '</b>' : '<b>' + num(it.descargas) + '</b>descargas') +
      '<br>' + date(it.ts) + '</div></a>';
  }
  function byDownloads(a, b) { return (b.descargas || 0) - (a.descargas || 0) || b.ts - a.ts; }
  function byNew(a, b) { return b.ts - a.ts; }

  // ---- Menú en el móvil y buscador de arriba
  var menu = document.querySelector('.menu');
  if (menu) menu.addEventListener('click', function () { document.querySelector('.top nav').classList.toggle('open'); });

  var P = document.body.dataset.p;

  // ---- Portada
  if (P === 'inicio') {
    load().then(function (all) {
      var community = all.filter(function (i) { return !i.oficial; });
      $('n-total').textContent = num(community.length);
      $('n-dl').textContent = num(community.reduce(function (s, i) { return s + (i.descargas || 0); }, 0));
      var authors = {}; community.forEach(function (i) { authors[norm(i.autor)] = 1; });
      $('n-autores').textContent = num(Object.keys(authors).length);
      Object.keys(KINDS).forEach(function (k) {
        var el = $('c-' + k); if (el) el.textContent = plural(all.filter(function (i) { return i.kind === k; }).length, 'publicado', 'publicados');
      });
      function fill(id, list) { var el = $(id); if (!el) return; el.innerHTML = list.slice(0, 8).map(card).join(''); el.parentNode.hidden = !list.length; }
      fill('r-probados', community.filter(function (i) { return i.probado; }).sort(byNew));
      fill('r-nuevos', community.slice().sort(byNew));
      fill('r-top', community.filter(function (i) { return i.descargas > 0; }).sort(byDownloads));
      fill('r-oficial', all.filter(function (i) { return i.oficial; }));
    });
  }

  // ---- Explorar
  if (P === 'explorar') {
    var qs = new URLSearchParams(location.search), all = [];
    var st = { tipo: qs.get('tipo') || '', ver: qs.get('ver') || '', raza: qs.get('raza') || '', probado: qs.get('probado') === '1',
      orden: qs.get('orden') || 'descargas', q: qs.get('q') || '' };
    var sel = $('f-raza');
    Object.keys(CU.rigs || {}).sort(function (a, b) { return race(a).localeCompare(race(b)); }).forEach(function (id) {
      var o = document.createElement('option'); o.value = id; o.textContent = race(id); sel.appendChild(o);
    });
    function sync() {
      [].forEach.call(document.querySelectorAll('[name=tipo]'), function (r) { r.checked = r.value === st.tipo; });
      [].forEach.call(document.querySelectorAll('[name=ver]'), function (r) { r.checked = r.value === st.ver; });
      sel.value = st.raza; $('f-probado').checked = st.probado; $('f-orden').value = st.orden; $('f-q').value = st.q;
      $('g-raza').hidden = st.tipo !== 'skin';
    }
    function show() {
      var s = norm(st.q.trim());
      var list = all.filter(function (i) {
        if (st.tipo && i.kind !== st.tipo) return false;
        if (st.ver && i.ver !== st.ver && i.ver !== 'ambas') return false;
        if (st.tipo === 'skin' && st.raza && i.raza !== st.raza) return false;
        if (st.probado && !i.probado) return false;
        if (s && norm([i.nombre, i.autor, i.desc, KIND[i.kind], i.raza ? race(i.raza) : '', (i.etiquetas || []).join(' ')].join(' ')).indexOf(s) < 0) return false;
        return true;
      });
      list.sort(st.orden === 'nuevos' ? byNew : st.orden === 'nombre' ? function (a, b) { return a.nombre.localeCompare(b.nombre, 'es'); } : byDownloads);
      $('count').textContent = plural(list.length, 'resultado', 'resultados');
      $('list').innerHTML = list.length ? list.map(row).join('') :
        '<div class="empty">Nada coincide con lo que buscas.<br><a href="subir.html">¿Lo hiciste tú? Súbelo.</a></div>';
      // Cuántos hay de cada tipo, con los demás filtros
      Object.keys(KINDS).concat('').forEach(function (k) {
        var el = document.querySelector('[data-n="' + k + '"]');
        if (el) el.textContent = all.filter(function (i) { return !k || i.kind === k; }).length;
      });
      var p = new URLSearchParams();
      Object.keys(st).forEach(function (k) { if (st[k] && !(k === 'orden' && st[k] === 'descargas')) p.set(k, st[k] === true ? '1' : st[k]); });
      history.replaceState(null, '', p.toString() ? '?' + p : location.pathname);
      document.title = (st.tipo ? KINDS[st.tipo] : 'Explorar') + ' · Comunidad de Cube Unbound';
    }
    document.querySelector('.side').addEventListener('change', function (ev) {
      var t = ev.target;
      if (t.name === 'tipo') { st.tipo = t.value; if (st.tipo !== 'skin') st.raza = ''; }
      else if (t.name === 'ver') st.ver = t.value;
      else if (t.id === 'f-raza') st.raza = t.value;
      else if (t.id === 'f-probado') st.probado = t.checked;
      sync(); show();
    });
    $('f-orden').onchange = function () { st.orden = this.value; show(); };
    $('f-q').oninput = function () { st.q = this.value; show(); };
    $('f-clear').onclick = function () { st = { tipo: '', ver: '', raza: '', probado: false, orden: 'descargas', q: '' }; sync(); show(); };
    sync();
    load().then(function (l) { all = l; show(); });
  }

  // ---- Ficha
  if (P === 'ver') {
    var key = new URLSearchParams(location.search).get('id') || '';
    load().then(function (all) {
      var it = all.filter(function (i) { return i.key === key; })[0];
      if (!it) { $('ficha').innerHTML = '<div class="empty">No encontramos esto. Puede que lo hayan retirado.<br><a href="explorar.html">Volver a explorar</a></div>'; return; }
      document.title = it.nombre + ' · ' + KIND[it.kind] + ' · Comunidad de Cube Unbound';
      var note = it.externo ? 'Se descarga de la página del autor.' : it.kind === 'skin' ? 'Un .zip con sus piezas .vox.' :
        it.actual ? 'Versión ' + esc(it.actual.version) + ' · ' + esc(it.size) : it.size ? 'Un .zip de ' + esc(it.size) + '.' : '';
      var h = '<p class="crumb"><a href="explorar.html">Explorar</a> › <a href="explorar.html?tipo=' + it.kind + '">' + KINDS[it.kind] + '</a></p>';
      h += '<div class="head"><div class="th">' + thumb(it) + '</div><div><h1>' + esc(it.nombre) + '</h1>' +
        '<p class="by">por <a href="' + authorLink(it.autor) + '">' + esc(it.autor) + '</a></p><div>' + tags(it) + '</div></div>' +
        '<div class="act"><a class="btn big" href="' + esc(it.dl) + '"' + (it.externo ? ' target="_blank" rel="noopener nofollow"' : it.kind === 'skin' ? ' rel="nofollow"' : ' download') + '>Descargar</a>' +
        '<span class="dim small">' + note + '</span></div></div>';
      h += '<div class="detail"><div><div class="tabs"><button class="on" data-t="t-desc">Descripción</button>' +
        (it.actual ? '<button data-t="t-ver">Versiones <small>' + it.versiones.length + '</small></button><button data-t="t-files">Archivos</button>' : '') +
        '<button data-t="t-inst">Instalación</button></div>';
      h += '<div id="t-desc" class="desc">';
      if (it.kind === 'skin') {
        h += '<div class="viewer"><canvas id="v-cv" width="360" height="360" aria-label="Vista 3D de la skin"></canvas><br>' +
          '<input type="range" id="v-yaw" min="0" max="360" value="32" aria-label="Girar">' +
          (it.fem && (CU.rigs[it.raza] || {}).female ? '<br><span class="seg" id="v-sex"><button class="on" data-f="0">Masculina</button><button data-f="1">Femenina</button></span>' : '') +
          '<p class="dim small" id="v-msg">Arrastra la barra para girarla.</p></div>';
        h += '<p>Skin para la raza <b>' + esc(race(it.raza)) + '</b>. Cambia ' + plural(it.piezas.length, 'pieza', 'piezas') + ': ' +
          it.piezas.map(function (p) { return '<code>' + esc(p) + '</code>'; }).join(' ') + '. Las demás se quedan como en el juego.</p>';
      } else {
        if (it.img && !it.px) h += '<div class="gallery"><img src="' + esc(it.img) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()"></div>';
        h += it.desc.split(/\n{2,}/).map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
        if (it.contenido && it.contenido.length) h += '<h2>Qué incluye</h2><ul>' + it.contenido.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>';
        if (it.notas) h += '<div class="note ok">' + esc(it.notas) + '</div>';
      }
      h += '</div>';
      if (it.actual) {
        h += '<div id="t-ver" hidden><div class="vers">' + it.versiones.map(function (v, n) {
          return '<div class="ver"><div><b>' + esc(v.version) + '</b>' + (n ? '' : ' <span class="tag probado">La más nueva</span>') +
            '<span class="dim small"> · ' + date(v.ts) + ' · ' + kb(v.bytes) + '</span>' +
            (v.cambios ? '<p>' + esc(v.cambios).replace(/\n/g, '<br>') + '</p>' : '') + '</div>' +
            '<a class="btn ghost" href="' + esc(api + '/m/' + it.id + '/' + v.id) + '" rel="nofollow">Descargar</a></div>';
        }).join('') + '</div><p class="small dim">¿Eres el autor? <a href="subir.html?mod=' + it.id + '#version">Sube una versión nueva</a> con tu clave de autor.</p></div>';
        h += '<div id="t-files" hidden><p class="small dim">Lo que trae el .zip de la versión ' + esc(it.actual.version) + '. Santiago lo revisó antes de publicarlo: ' +
          'sólo datos, nada que se ejecute.</p><ul class="files">' + (it.actual.lista || []).map(function (f) {
            return '<li><code>' + esc(f[0]) + '</code> <span class="dim small">' + kb(f[1]) + '</span></li>'; }).join('') + '</ul>' +
          ((it.actual.lista || []).length >= 400 ? '<p class="small dim">… y más.</p>' : '') + '</div>';
      }
      h += '<div id="t-inst" hidden>' + (it.externo || it.actual ? '<div class="note">Si el autor da sus propios pasos en la descripción, sigue los suyos.</div>' : '') +
        ((CU.inst || {})[it.kind] || '') + '</div></div>';
      h += '<aside><div class="box"><h3>Datos</h3><table class="kv">' +
        '<tr><th>Tipo</th><td>' + KIND[it.kind] + '</td></tr>' +
        (it.kind === 'skin' ? '<tr><th>Raza</th><td>' + esc(race(it.raza)) + '</td></tr>' : '<tr><th>Funciona en</th><td>' + (VER[it.ver] || '—') + '</td></tr>') +
        (it.descargas != null ? '<tr><th>Descargas</th><td>' + num(it.descargas) + '</td></tr>' : '') +
        (it.ts ? '<tr><th>Publicado</th><td>' + date(it.ts) + '</td></tr>' : '') +
        (it.actual && it.versiones.length > 1 ? '<tr><th>Actualizado</th><td>' + date(it.actual.ts) + '</td></tr>' : '') +
        (it.actual ? '<tr><th>Versión</th><td>' + esc(it.actual.version) + '</td></tr>' : '') +
        (it.licencia ? '<tr><th>Licencia</th><td>' + esc(it.licencia) + '</td></tr>' : '') +
        '</table></div>';
      if (it.probado) h += '<div class="box"><h3>Probado por Santiago</h3><p class="small" style="margin:0">Santiago, el creador del juego, lo instaló y lo probó en su partida.</p></div>';
      var more = all.filter(function (i) { return i.autor === it.autor && i.key !== it.key; });
      if (more.length) h += '<div class="box more"><h3>Más de ' + esc(it.autor) + '</h3>' + more.slice(0, 6).map(function (i) {
        return '<a href="' + link(i) + '">' + esc(i.nombre) + ' <span class="dim small">· ' + KIND[i.kind] + '</span></a>'; }).join('') + '</div>';
      h += '<div class="box"><h3>¿Algo va mal?</h3><p class="small" style="margin:0">' + (it.oficial ? 'Avísanos' : 'Si no funciona o no es de quien dice, avísanos') +
        ' en el canal de reportes del <a href="' + esc(CU.discord) + '" rel="noopener">Discord</a>.</p></div></aside></div>';
      $('ficha').innerHTML = h;
      $('ficha').querySelector('.tabs').addEventListener('click', function (ev) {
        var b = ev.target.closest('button'); if (!b) return;
        [].forEach.call(this.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); $(x.dataset.t).hidden = x !== b; });
      });
      if (it.kind === 'skin') viewer(it);
    });
  }

  // Visor 3D de la ficha: las piezas de la skin (GET /s/<id>.json, que no cuenta descarga) sobre las del juego
  function viewer(it) {
    var cv = $('v-cv'), yaw = 32, female = false, models = {};
    function draw() { CUSkins.draw(cv, '', CU.rigs, it.raza, models, female, { yaw: yaw }).catch(function () {}); }
    fetch(api + '/s/' + it.id + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      Object.keys(d.archivos || {}).forEach(function (p) { try { models[p] = CUSkins.parseVox(CUSkins.b64ToBuffer(d.archivos[p])); } catch (x) {} });
      female = !it.piezas.some(function (p) { return p === 'head' || p === 'body'; }) && it.fem;
      var seg = $('v-sex'); if (seg && female) [].forEach.call(seg.querySelectorAll('button'), function (x) { x.classList.toggle('on', x.dataset.f === '1'); });
      draw();
    }).catch(function () {
      cv.parentNode.innerHTML = '<img src="' + esc(it.img) + '" alt="' + esc(it.nombre) + '" width="360" height="360">';
    });
    var y = $('v-yaw'); if (y) y.oninput = function () { yaw = +this.value; draw(); };
    var s = $('v-sex'); if (s) s.onclick = function (ev) {
      var b = ev.target.closest('button'); if (!b) return; female = b.dataset.f === '1';
      [].forEach.call(this.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); }); draw();
    };
  }

  // ---- Autor
  if (P === 'autor') {
    var who = new URLSearchParams(location.search).get('n') || '';
    load().then(function (all) {
      var list = all.filter(function (i) { return norm(i.autor) === norm(who); }).sort(byNew);
      if (!list.length) { $('autor').innerHTML = '<div class="empty">No hay nada publicado con ese nombre.<br><a href="explorar.html">Volver a explorar</a></div>'; return; }
      var name = list[0].autor, dl = list.reduce(function (s, i) { return s + (i.descargas || 0); }, 0);
      document.title = name + ' · Comunidad de Cube Unbound';
      $('autor').innerHTML = '<p class="crumb"><a href="explorar.html">Explorar</a> › Autores</p><h1>' + esc(name) + '</h1>' +
        '<p class="dim">' + plural(list.length, 'publicación', 'publicaciones') + (list[0].oficial ? '' : ' · ' + plural(dl, 'descarga', 'descargas')) + '</p>' +
        '<div class="rows">' + list.map(row).join('') + '</div>';
    });
  }

  // ---- Subir
  if (P === 'subir') {
    var choose = document.querySelector('.choose');
    function pick(t) {
      [].forEach.call(choose.querySelectorAll('button'), function (b) { b.classList.toggle('on', b.dataset.f === t); });
      $('f-mod').hidden = t !== 'mod'; $('f-skin').hidden = t !== 'skin'; $('f-version').hidden = t !== 'version';
      if (t) history.replaceState(null, '', location.search + '#' + t);
    }
    choose.addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (b) pick(b.dataset.f); });
    var h0 = location.hash.slice(1);
    pick(['mod', 'skin', 'version'].indexOf(h0) >= 0 ? h0 : '');
    function token(form) { var t = form.querySelector('[name="cf-turnstile-response"]'); return t ? t.value : ''; }

    // Mod o pack: el .zip se sube aquí. Antes de enviarlo se mira por dentro con las mismas reglas que el Worker.
    function err(d) {
      var a = d.archivo ? '«' + d.archivo + '»' : '';
      return ({ nombre: 'Ponle un nombre de al menos 3 letras.', autor: 'Falta tu nombre de autor.', tipo: 'Elige el tipo y la versión del juego.',
        descripcion: 'Cuenta un poco más qué hace (al menos 20 letras).', version: 'La versión, con números y letras: 1.0, 2.1-beta…',
        propio: 'Marca la casilla: es tuyo o tienes permiso.', archivo: 'Elige el .zip.', imagen: 'La imagen tiene que ser PNG, JPG, WebP o GIF, de hasta 2 MB.',
        imagen_grande: 'Tu imagen pesa ' + (d.mide || 'más de 2 MB') + ' y no se pudo reducir. Prueba con otra en PNG o JPG, o quítala: es opcional.',
        zip: 'No es un .zip que se pueda leer.', cifrado: a + ' tiene contraseña: quítasela.', ruta: a + ' tiene una ruta rara (con .., \\ o empieza por /).',
        prohibido: a + ' no se acepta: sólo .json, .vox, imágenes, .wav, .ogg, .obj y textos. Nada que se ejecute.',
        vacio: 'El .zip está vacío.', sin_pack: 'Un pack de recursos lleva su pack.json dentro.', sin_json: 'Un mod lleva al menos un archivo .json.',
        grande: 'Pasa de 40 MB (o de 300 MB descomprimido).', muchos: 'Trae más de 5 000 archivos.', repetido: 'Ese mismo .zip ya se envió.',
        clave: 'Esa clave no es la de este mod.', almacen: 'El almacén todavía no está listo. Prueba más tarde.',
        demasiados: 'Ya enviaste varios hoy. Prueba mañana.', robot: 'No se pudo comprobar que no eres un robot: recarga la página y prueba otra vez.' })[d.error] ||
        'No se pudo enviar. Prueba otra vez en un rato.';
    }
    var OK_EXT = /\.(json|vox|png|jpe?g|bmp|webp|gif|wav|ogg|txt|md|obj|mtl)$/i, IGNORE = /(^|\/)(__MACOSX\/|\.DS_Store$|Thumbs\.db$|desktop\.ini$)/i;
    function inspect(buf, tipo) {
      var b = new Uint8Array(buf), dv = new DataView(buf), end = -1, p, i;
      if (b.length > 40 * 1024 * 1024) return { error: 'grande' };
      for (p = b.length - 22; p >= Math.max(0, b.length - 65557); p--) if (dv.getUint32(p, true) === 0x06054b50) { end = p; break; }
      if (end < 0 || dv.getUint32(0, true) !== 0x04034b50) return { error: 'zip' };
      var count = dv.getUint16(end + 10, true), start = dv.getUint32(end + 16, true), lista = [], total = 0, json = false, pack = false;
      if (count === 0xffff || start === 0xffffffff) return { error: 'zip' };
      if (count > 5000) return { error: 'muchos' };
      for (p = start, i = 0; i < count; i++) {
        if (p + 46 > end || dv.getUint32(p, true) !== 0x02014b50) return { error: 'zip' };
        var flags = dv.getUint16(p + 8, true), us = dv.getUint32(p + 24, true), nl = dv.getUint16(p + 28, true);
        var name = new TextDecoder(flags & 0x800 ? 'utf-8' : 'latin1').decode(b.subarray(p + 46, p + 46 + nl));
        p += 46 + nl + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
        if (IGNORE.test(name) || /\/$/.test(name)) continue;
        if (flags & 1) return { error: 'cifrado', archivo: name };
        if (/^[\\/]|^[a-z]:|\\|(^|\/)\.\.(\/|$)/i.test(name)) return { error: 'ruta', archivo: name };
        if (!OK_EXT.test(name)) return { error: 'prohibido', archivo: name };
        total += us; if (total > 300 * 1024 * 1024) return { error: 'grande' };
        if (/\.json$/i.test(name)) json = true;
        if (/(^|\/)pack\.json$/i.test(name)) pack = true;
        lista.push([name, us]);
      }
      if (!lista.length) return { error: 'vacio' };
      if (tipo === 'resourcepack' && !pack) return { error: 'sin_pack' };
      if (tipo === 'mod' && !json) return { error: 'sin_json' };
      return { lista: lista, total: total };
    }
    // Revisa el .zip elegido y enseña lo que trae; zipOk guarda si vale
    function watchZip(input, tipoOf, box) {
      var state = { ok: false };
      function run() {
        var f = input.files[0]; state.ok = false;
        if (!f) { box.innerHTML = ''; return; }
        if (!/\.zip$/i.test(f.name)) { box.innerHTML = '<li class="sk-err">Tiene que ser un .zip.</li>'; return; }
        if (f.size > 40 * 1024 * 1024) { box.innerHTML = '<li class="sk-err">' + err({ error: 'grande' }) + '</li>'; return; }
        box.innerHTML = '<li class="dim">Mirando lo que trae…</li>';
        f.arrayBuffer().then(function (buf) {
          var r = inspect(buf, tipoOf());
          if (r.error) { box.innerHTML = '<li class="sk-err">✗ ' + esc(err(r)) + '</li>'; return; }
          state.ok = true;
          box.innerHTML = '<li>✓ ' + plural(r.lista.length, 'archivo', 'archivos') + ' · ' + kb(f.size) + ' (' + kb(r.total) + ' descomprimido)</li>' +
            r.lista.slice(0, 12).map(function (x) { return '<li class="dim small"><code>' + esc(x[0]) + '</code></li>'; }).join('') +
            (r.lista.length > 12 ? '<li class="dim small">… y ' + (r.lista.length - 12) + ' más</li>' : '');
        });
      }
      input.addEventListener('change', run);
      state.run = run;
      return state;
    }
    // Sube un archivo tal cual (el Worker lo pasa directo al almacén y lo revisa) -> promesa con el ticket
    function upload(file, tipo, out, label) {
      return new Promise(function (ok, fail) {
        var x = new XMLHttpRequest();
        x.open('POST', api + '/mods/archivo?tipo=' + tipo);
        x.setRequestHeader('content-type', tipo === 'zip' ? 'application/zip' : 'application/octet-stream');
        x.upload.onprogress = function (e) { if (e.lengthComputable) out.textContent = label + ' ' + Math.round(e.loaded * 100 / e.total) + ' %'; };
        x.onload = function () { var d; try { d = JSON.parse(x.responseText); } catch (e) { d = {}; } if (d.ok) ok(d.ticket); else fail(d); };
        x.onerror = function () { fail({ error: 'red' }); };
        out.className = 'msg'; out.textContent = label + ' 0 %'; x.send(file);
      });
    }
    // La imagen del mod: hasta 2 MB (como el Worker) y PNG, JPG, WebP o GIF. Si pasa (una foto del móvil, una captura
    // grande, un HEIC del iPhone), se redibuja a 1600 px como mucho y se guarda en WebP (o JPG si el navegador no sabe),
    // bajando la calidad hasta que quepa. Los GIF no se tocan: perderían la animación.
    var IMG_MAX = 2 * 1024 * 1024, IMG_OK = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    function mb(n) { return (n / 1048576).toFixed(1).replace('.', ',') + ' MB'; }
    function fitImage(file, out) {
      if (!file || (file.size <= IMG_MAX && IMG_OK.indexOf(file.type) >= 0)) return Promise.resolve(file);
      var malo = { error: 'imagen_grande', mide: mb(file.size) };
      if (file.type === 'image/gif') return Promise.reject(malo);
      out.className = 'msg'; out.textContent = 'Tu imagen pesa ' + mb(file.size) + ': la reducimos para que quepa…';
      var decode = window.createImageBitmap ? createImageBitmap(file) : new Promise(function (ok, fail) {
        var im = new Image(), u = URL.createObjectURL(file);
        im.onload = function () { ok(im); }; im.onerror = fail; im.src = u;
      });
      return decode.then(function (bm) {
        function intento(lado, q, tipo) {
          var s = Math.min(1, lado / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(bm.width * s)); c.height = Math.max(1, Math.round(bm.height * s));
          c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
          return new Promise(function (ok) { c.toBlob(ok, tipo, q); });
        }
        var pasos = [[1600, 0.85], [1600, 0.7], [1280, 0.7], [1024, 0.6]], i = 0;
        function sig(tipo) {
          if (i >= pasos.length) return Promise.reject(malo);
          var p = pasos[i++];
          return intento(p[0], p[1], tipo).then(function (b) {
            if (!b) return Promise.reject(malo);
            if (tipo === 'image/webp' && b.type !== 'image/webp') { i = 0; return sig('image/jpeg'); }  // Safari viejo: PNG en vez de WebP
            return b.size <= IMG_MAX ? b : sig(tipo);
          });
        }
        return sig('image/webp');
      }, function () { return Promise.reject(malo); });
    }
    function send(path, data, out, done, btn) {
      btn.disabled = true; out.className = 'msg'; out.textContent = 'Enviando…';
      return fetch(api + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); }).then(function (d) {
          if (d.ok) done(d); else { out.textContent = err(d); btn.disabled = false; if (window.turnstile) turnstile.reset(); }
        });
    }
    function failed(out, btn) {
      return function (d) { out.className = 'msg'; out.textContent = d && d.error === 'red' ? 'No se pudo enviar. Revisa tu conexión.' : err(d || {}); btn.disabled = false; };
    }
    var mf = $('modform'), mz = watchZip($('md-zip'), function () { return mf.tipo.value; }, $('md-files'));
    mf.tipo.addEventListener('change', mz.run);
    mf.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var out = $('modmsg');
      if (!mz.ok) { out.className = 'msg'; out.textContent = $('md-zip').files[0] ? 'Arregla lo que dice el .zip.' : 'Elige el .zip.'; return; }
      var btn = mf.querySelector('button[type=submit]'), zip = $('md-zip').files[0], img = mf.imagen.files[0];
      var data = { nombre: mf.nombre.value, autor: mf.autor.value, tipo: mf.tipo.value, version: mf.version.value, version_mod: mf.version_mod.value,
        descripcion: mf.descripcion.value, contacto: mf.contacto.value, propio: mf.propio.checked, web: mf.web.value, turnstile: token(mf) };
      if (data.web) return;
      if (!data.propio) { out.className = 'msg'; out.textContent = err({ error: 'propio' }); return; }
      btn.disabled = true;
      // 6-dic: la imagen de más de 2 MB (o en otro formato) se reduce aquí antes de subirla, en vez de rechazarla
      fitImage(img, out).then(function (im) {
        img = im;
        return upload(zip, 'zip', out, 'Subiendo el .zip…');
      }).then(function (t) {
        data.archivo = t;
        return img ? upload(img, 'imagen', out, 'Subiendo la imagen…').then(function (ti) { data.imagen = ti; }) : null;
      }).then(function () { return send('/mods', data, out, shown, btn); }).catch(failed(out, btn));
      function shown(d) {
        $('f-mod').innerHTML = '<h2>¡Recibido!</h2><p>Santiago lo revisa y, si todo está bien, sale en la comunidad. Suele tardar unos días.</p>' +
          '<div class="note"><b>Tu clave de autor:</b> <code class="clave" id="clave">' + esc(d.clave) + '</code> ' +
          '<button type="button" class="btn ghost" id="copiar">Copiar</button><br><span class="small">Guárdala: con ella subes las versiones nuevas de este mod. ' +
          'No se vuelve a enseñar. Si la pierdes, pídele a Santiago una nueva por el Discord.</span></div>';
        $('copiar').onclick = function () { try { navigator.clipboard.writeText(d.clave); this.textContent = 'Copiada'; } catch (x) {} };
      }
    });

    // Versión nueva de un mod alojado
    var vf = $('verform'), vsel = $('vr-mod'), byId = {};
    var vz = watchZip($('vr-zip'), function () { var m = byId[vsel.value]; return m ? m.kind : 'mod'; }, $('vr-files'));
    load().then(function (all) {
      var want = new URLSearchParams(location.search).get('mod');
      all.filter(function (i) { return i.actual; }).sort(function (a, b) { return a.nombre.localeCompare(b.nombre, 'es'); }).forEach(function (i) {
        byId[i.id] = i; var o = document.createElement('option'); o.value = i.id; o.textContent = i.nombre + ' (' + i.autor + ', ahora ' + i.actual.version + ')';
        if (String(i.id) === want) o.selected = true; vsel.appendChild(o);
      });
      if (!vsel.options.length) vf.innerHTML = '<p class="dim">Todavía no hay mods alojados aquí. Cuando subas el tuyo, desde aquí le pones versiones nuevas.</p>';
    });
    vsel.addEventListener('change', vz.run);
    vf.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var out = $('vrmsg');
      if (!vz.ok) { out.className = 'msg'; out.textContent = $('vr-zip').files[0] ? 'Arregla lo que dice el .zip.' : 'Elige el .zip.'; return; }
      var btn = vf.querySelector('button[type=submit]');
      var data = { id: +vsel.value, clave: vf.clave.value, version_mod: vf.version_mod.value, cambios: vf.cambios.value, web: vf.web.value, turnstile: token(vf) };
      if (data.web) return;
      btn.disabled = true;
      upload($('vr-zip').files[0], 'zip', out, 'Subiendo el .zip…').then(function (t) {
        data.archivo = t;
        return send('/mods/version', data, out, function () {
          vf.innerHTML = '<p class="msg ok">¡Recibida! Santiago revisa la versión nueva y, si está bien, sale en la ficha del mod.</p>';
        }, btn);
      }).catch(failed(out, btn));
    });

    // Skin: los .vox se suben aquí mismo, con vista previa
    var rigs = CU.rigs || {}, files = {}, female = false, yaw = 32;
    function pieceOf(n) { var s = n.toLowerCase().replace(/\.vox$/, ''); return (CU.alias || {})[s] || s; }
    function skinRace() { return $('sk-raza').value; }
    function redraw() {
      var skin = {}; Object.keys(files).forEach(function (p) { if (files[p].model && !files[p].bad) skin[p] = files[p].model; });
      var fe = !!rigs[skinRace()].female; $('sk-fem').hidden = !fe;
      CUSkins.draw($('sk-prev'), '', rigs, skinRace(), skin, female && fe, { yaw: yaw }).catch(function () {});
    }
    function check() {
      var ok = rigs[skinRace()].pieces, total = 0, h = '';
      Object.keys(files).forEach(function (p) {
        var f = files[p]; total += f.size;
        var err = f.err || (ok.indexOf(p) < 0 ? 'esta raza no tiene ninguna pieza «' + p + '»' : f.size > 49152 ? 'pasa de 48 KB' : ''); f.bad = !!err;
        h += '<li>' + (err ? '✗ ' : '✓ ') + esc(f.name) + (err ? '' : ' → <b>' + esc(p) + '</b>') + ' · ' + Math.ceil(f.size / 1024) + ' KB' +
          (err ? ' <span class="sk-err">' + esc(err) + '</span>' : '') + ' <button type="button" class="sk-x" data-p="' + esc(p) + '" aria-label="Quitar">×</button></li>';
      });
      if (total > 98304) h += '<li class="sk-err">Entre todas pasan de 96 KB.</li>';
      $('sk-files').innerHTML = h; $('sk-pieces').textContent = ok.join(', '); return total;
    }
    Object.keys(rigs).sort(function (a, b) { return race(a).localeCompare(race(b)); }).forEach(function (id) {
      var o = document.createElement('option'); o.value = id; o.textContent = race(id); if (id === 'human') o.selected = true; $('sk-raza').appendChild(o);
    });
    check(); redraw();
    $('sk-raza').onchange = function () { check(); redraw(); };
    $('sk-yaw').oninput = function () { yaw = +this.value; redraw(); };
    $('sk-fem').onclick = function (ev) {
      var b = ev.target.closest('button'); if (!b) return; female = b.dataset.f === '1';
      [].forEach.call(this.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); }); redraw();
    };
    $('sk-files').onclick = function (ev) { var p = ev.target.dataset && ev.target.dataset.p; if (p) { delete files[p]; check(); redraw(); } };
    $('sk-file').onchange = function () {
      [].forEach.call(this.files, function (f) {
        var p = pieceOf(f.name), it = { name: f.name, size: f.size }; files[p] = it;
        f.arrayBuffer().then(function (b) {
          it.buf = b;
          try { it.model = CUSkins.parseVox(b); } catch (x) { it.err = 'no es un .vox válido (' + x.message + ')'; }
          check(); redraw();
        });
      });
      this.value = ''; check();
    };
    function b64(buf) { var u = new Uint8Array(buf), s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }
    $('sk-form').onsubmit = function (ev) {
      ev.preventDefault();
      var msg = $('sk-msg'), keys = Object.keys(files), total = check(); msg.className = 'msg';
      if (!keys.length) { msg.textContent = 'Elige las piezas .vox.'; return; }
      if (keys.some(function (p) { return files[p].bad || !files[p].buf; }) || total > 98304) { msg.textContent = 'Arregla o quita las piezas marcadas con ✗.'; return; }
      if ($('sk-nombre').value.trim().length < 3) { msg.textContent = 'Ponle un nombre a tu skin (3 letras o más).'; return; }
      if ($('sk-autor').value.trim().length < 2) { msg.textContent = 'Escribe tu nombre o apodo.'; return; }
      if (!$('sk-propia').checked) { msg.textContent = 'Marca la casilla: es tuya o tienes permiso.'; return; }
      var arch = {}; keys.forEach(function (p) { arch[p] = b64(files[p].buf); });
      $('sk-send').disabled = true; msg.textContent = 'Enviando…';
      fetch(api + '/skins', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nombre: $('sk-nombre').value,
        autor: $('sk-autor').value, raza: skinRace(), archivos: arch, propia: true, contacto: $('sk-contacto').value, web: $('sk-web').value,
        turnstile: token($('sk-form')) }) })
        .then(function (r) { return r.json(); }).then(function (d) {
          if (d.ok) { $('sk-form').innerHTML = '<p class="msg ok">¡Gracias! La revisamos y, si está bien, sale en la comunidad.</p>'; return; }
          msg.textContent = d.error === 'pieza' ? 'Esta raza no tiene ninguna pieza «' + d.pieza + '».'
            : d.error === 'vox' ? '«' + d.pieza + '» no es un .vox que el juego pueda leer (hasta 32 por lado y 48 KB).'
            : d.error === 'grande' ? 'Demasiado grande: hasta 96 KB en total.'
            : d.error === 'demasiadas' ? 'Ya enviaste varias hoy. ¡Gracias!'
            : d.error === 'robot' ? 'No pudimos comprobar que no eres un robot: recarga la página y vuelve a probar.'
            : 'No se pudo enviar. Inténtalo otra vez.';
          $('sk-send').disabled = false; if (window.turnstile) turnstile.reset();
        }).catch(function () { msg.textContent = 'No se pudo enviar. Revisa tu conexión.'; $('sk-send').disabled = false; });
    };
  }
})();
