// Ranking de personajes (comunidad.cubeunbound.com): ranking.html, personaje.html y sube-personaje.html.
// Los datos los da el Worker (GET /ranking, GET /r/<id>, POST /ranking, POST /ranking/borrar); los nombres de razas, formas, objetos,
// logros y biomas, datos/ranking.json (los hace build_comunidad.py con los mods de la versión publicada).
(function () {
  'use strict';
  var CU = window.CU || {}, api = CU.api || '';
  var $ = function (id) { return document.getElementById(id); };
  var P = document.body.dataset.p;
  function esc(t) { var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  function num(n) { return Number(n || 0).toLocaleString('es-MX'); }
  function hours(s) {
    if (s == null || s < 0) return '—';
    if (s < 30) return '0 h';
    var h = s / 3600;
    return h >= 10 ? num(Math.round(h)) + ' h' : h >= 1 ? h.toFixed(1).replace('.', ',') + ' h' : Math.max(1, Math.round(s / 60)) + ' min';
  }
  function date(ts) { return ts ? new Date(ts).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; }
  var NAMES = null;
  function names() {
    if (!NAMES) NAMES = fetch('datos/ranking.json').then(function (r) { return r.json(); }).catch(function () { return {}; });
    return NAMES;
  }
  function race(id) { var r = (CU.rigs || {})[id]; return r ? r.name : id; }
  // La forma de evolución que lleva: la rama del último escalón elegido
  function form(N, p) {
    var t = p.evo || [];
    if (!t.length) return '';
    var sets = ((N.evo || {})[p.raza] || {})[p.mujer ? 'f' : 'm'] || ((N.evo || {})[p.raza] || {}).m || {};
    var b = sets[t[t.length - 1]];
    return b && b.f[t.length - 1] ? b.f[t.length - 1] : '';
  }
  var BADGE = {
    verificado: ['ok', '✔ Verificado', 'El archivo lo firmó el juego y nadie lo ha tocado desde entonces.'],
    de_antes: ['old', 'De antes de la 0.7.1', 'Personaje de antes de que el juego empezara a contar: lo que hizo antes no se puede comprobar.'],
    sin_verificar: ['no', 'Sin verificar', 'El archivo se cambió fuera del juego, o es de una versión que no lo firmaba.'],
  };
  function badge(f) { var b = BADGE[f] || BADGE.sin_verificar; return '<span class="rk-badge ' + b[0] + '" title="' + esc(b[2]) + '">' + esc(b[1]) + '</span>'; }
  var AVISO = {
    trucos: 'Ha usado trucos o el modo creativo.',
    rapido: 'Llegó a algún nivel más rápido de lo que se ve creíble.',
    hito_imposible: 'Un hito dice una hora posterior a todo lo jugado.',
    hito_desorden: 'Los hitos de nivel no van en orden.',
    sin_hitos: 'Tiene el nivel, pero no los hitos que lo acompañan.',
    bestiario: 'Nivel alto con muy pocas especies en la J.',
    biomas: 'Nivel alto con muy pocos biomas visitados.',
    darkcube: 'El nivel con el que se enlazó a Dark Cube es mayor que el suyo.',
  };
  var menu = document.querySelector('.top .menu');

  // ------------------------------------------------------------------ ranking.html
  var TABS = {
    nivel: { t: 'Nivel', col: 'Horas', v: function (p) { return hours(p.segundos); },
      sort: function (a, b) { return b.nivel - a.nivel || (a.segundos || 1e12) - (b.segundos || 1e12); } },
    darkcube: { t: 'Dark Cube', col: 'Enlazado en', v: function (p) { return 'nivel ' + p.dc_nivel; },
      only: function (p) { return p.dc_nivel >= 0; }, sort: function (a, b) { return b.nivel - a.nivel || a.segundos - b.segundos; } },
    carrera: { t: 'Carrera al 500', col: 'Tiempo hasta el 500', v: function (p) { return hours(p.hito500); }, big: true,
      only: function (p) { return p.hito500 >= 0; }, sort: function (a, b) { return a.hito500 - b.hito500; } },
    bestiario: { t: 'Bestiario', col: 'Especies en la J', v: function (p) { return num(p.bestiario); }, big: true,
      sort: function (a, b) { return b.bestiario - a.bestiario || b.nivel - a.nivel; } },
    explorador: { t: 'Explorador', col: 'Biomas', v: function (p) { return num(p.biomas); }, big: true,
      sort: function (a, b) { return b.biomas - a.biomas || b.nivel - a.nivel; } },
    horas: { t: 'Horas', col: 'Horas jugadas', v: function (p) { return hours(p.segundos); }, big: true,
      sort: function (a, b) { return b.segundos - a.segundos; } },
  };
  if (P === 'ranking') {
    var all = [], N = {}, tab = 'nivel';
    var params = new URLSearchParams(location.search);
    if (TABS[params.get('t')]) tab = params.get('t');
    var tabsEl = $('rk-tabs');
    tabsEl.innerHTML = Object.keys(TABS).map(function (k) { return '<button type="button" data-t="' + k + '">' + esc(TABS[k].t) + '</button>'; }).join('');
    var sel = $('rk-raza');
    Object.keys(CU.rigs || {}).sort(function (a, b) { return race(a).localeCompare(race(b)); }).forEach(function (id) {
      var o = document.createElement('option'); o.value = id; o.textContent = race(id); sel.appendChild(o);
    });
    function draw() {
      tabsEl.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === tab); });
      var T = TABS[tab], r = sel.value, q = $('rk-q').value.trim().toLowerCase(), ver = $('rk-ver').checked;
      var list = all.filter(function (p) {
        return (!T.only || T.only(p)) && (!r || p.raza === r) && (!ver || (p.firma === 'verificado' && !p.trucos));
      }).sort(T.sort);
      var pos = {};
      list.forEach(function (p, i) { pos[p.id] = i + 1; });
      if (q) list = list.filter(function (p) { return p.nombre.toLowerCase().indexOf(q) >= 0; });
      $('rk-count').textContent = list.length ? '' : (all.length ? 'Nadie todavía con estos filtros.' : 'Todavía no hay nadie: ¡sé el primero en subir tu personaje!');
      $('rk-list').innerHTML = list.length ? '<table class="rk"><thead><tr><th>#</th><th>Personaje</th><th>' + (T.big ? esc(T.col) : 'Nivel') + '</th><th class="hide-s">' +
        (T.big ? 'Nivel' : esc(T.col)) + '</th></tr></thead><tbody>' + list.slice(0, 300).map(function (p) {
          var f = form(N, p), n = pos[p.id];
          return '<tr class="' + (n <= 3 ? 'top' + n : '') + '"><td class="pos">' + n + '</td><td><a href="personaje.html?id=' + p.id + '"><b>' + esc(p.nombre) + '</b></a> ' +
            (p.firma !== 'verificado' ? badge(p.firma) : p.trucos ? '' : '<span class="rk-ok" title="Verificado">✔</span>') + (p.trucos ? ' <span class="rk-badge no">Trucos</span>' : '') +
            '<br><span class="small dim">' + esc(race(p.raza)) + (f ? ' · ' + esc(f) : '') + '</span></td>' +
            '<td class="v">' + (T.big ? esc(T.v(p)) : esc(p.nivel)) + '</td><td class="hide-s">' + (T.big ? esc(p.nivel) : esc(T.v(p))) + '</td></tr>';
        }).join('') + '</tbody></table>' : '';
      history.replaceState(null, '', tab === 'nivel' ? 'ranking.html' : 'ranking.html?t=' + tab);
    }
    tabsEl.addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (b) { tab = b.dataset.t; draw(); } });
    sel.onchange = draw; $('rk-ver').onchange = draw; $('rk-q').oninput = draw;
    Promise.all([fetch(api + '/ranking', { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return { personajes: [] }; }), names()])
      .then(function (res) { all = res[0].personajes || []; N = res[1]; draw(); });
  }

  // ------------------------------------------------------------------ la armadura puesta, como en el juego
  // El casco va sobre la cabeza, la pechera y los pantalones sobre el cuerpo y una bota en cada pie (CharacterAnimator.cpp)
  var armorCache = {};
  function armorModel(name) {
    if (!armorCache[name]) {
      armorCache[name] = fetch('skins/armor/' + name + '.vox').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
        .then(CUSkins.parseVox).catch(function () { return null; });
    }
    return armorCache[name];
  }
  // -> { rigs, models }: la raza con las piezas que lleva añadidas
  function dress(N, p) {
    var base = (CU.rigs || {})[p.raza];
    if (!base) return Promise.reject(0);
    var fem = p.mujer && base.female, parts = fem ? base.female : base.parts;
    var bones = ((N.huesos || {})[p.raza] || {})[fem ? 'f' : 'm'] || ((N.huesos || {})[p.raza] || {}).m || {};
    var eq = (p.ficha || {}).equipo || {}, slots = ['helmet', 'chest', 'legs', 'boots'];
    return Promise.all(slots.map(function (s) {
      var name = eq[s] && (N.arm || {})[eq[s].item];
      return name ? armorModel(name) : null;
    })).then(function (ms) {
      var out = parts.slice(), models = {};
      function add(slot, m, bone, pivot, mirror) {
        if (!m || !bone) return;
        models['arm_' + slot] = m;
        out.push({ piece: 'arm_' + slot, at: bone.at, pivot: pivot, mirror: !!mirror });
      }
      var foot = bones.foot_r, fy = foot && foot.pivot ? foot.pivot[1] : 3;
      if (ms[0]) add('helmet', ms[0], bones.head, [ms[0].sizeX / 2, 0.5, ms[0].sizeZ / 2]);
      add('chest', ms[1], bones.body, [6.5, 0, 4]);
      add('legs', ms[2], bones.body, [6.5, 3, 4]);
      add('boots', ms[3], bones.foot_r, [3, fy, 3.5]);
      add('boots', ms[3], bones.foot_l, [3, fy, 3.5], true);
      var rigs = {};
      rigs[p.raza] = { parts: out };
      return { rigs: rigs, models: models, puesta: Object.keys(models).length > 0 };
    });
  }

  // ------------------------------------------------------------------ personaje.html
  if (P === 'personaje') {
    var id = Number(new URLSearchParams(location.search).get('id'));
    var box = $('pj');
    Promise.all([id ? fetch(api + '/r/' + id).then(function (r) { if (!r.ok) throw 0; return r.json(); }) : Promise.reject(0), names()]).then(function (res) {
      var p = res[0], N = res[1], f = p.ficha || {}, fo = form(N, p);
      document.title = p.nombre + ' · Ranking de Cube Unbound';
      var it = N.items || {}, lg = N.logros || {}, bm = N.biomas || {};
      var hitos = Object.keys(f.hitos || {}).filter(function (k) { return /^level/.test(k); }).sort(function (a, b) { return Number(a.slice(5)) - Number(b.slice(5)); });
      var evoH = Object.keys(f.hitos || {}).filter(function (k) { return /^evo/.test(k); }).sort();
      var SLOTS = { helmet: 'Casco', chest: 'Pechera', legs: 'Pantalones', boots: 'Botas', back: 'Espalda', wings: 'Alas o capa', weapon: 'Arma', offhand: 'Mano izquierda',
        ring: 'Anillo', amulet: 'Amuleto', gloves: 'Guantes', belt: 'Cinturón' };
      var html = '<p class="crumb"><a href="ranking.html">Ranking</a> › ' + esc(p.nombre) + '</p>' +
        '<div class="pj"><div class="viewer"><canvas id="pj-3d" width="300" height="300" aria-label="' + esc(race(p.raza)) + '"></canvas>' +
        '<input type="range" id="pj-yaw" min="0" max="360" value="32" aria-label="Girar"><p class="small dim" id="pj-pie">Su raza, con el aspecto base.</p></div><div>' +
        '<h1>' + esc(p.nombre) + '</h1>' + (f.titulo ? '<p class="dim">«' + esc(f.titulo) + '»</p>' : '') +
        '<p>' + badge(p.firma) + (p.trucos ? ' <span class="rk-badge no">Ha usado trucos</span>' : '') + '</p>' +
        '<p class="lead">' + esc(race(p.raza)) + (p.mujer ? ' (cuerpo femenino)' : '') + (fo ? ' · <b>' + esc(fo) + '</b>' : '') + '</p>' +
        '<div class="rk-stats"><div><b>' + esc(p.nivel) + '</b><span>nivel</span></div><div><b>' + esc(hours(p.segundos)) + '</b><span>jugadas' +
        (p.firma === 'de_antes' ? ' desde la 0.7.1' : '') + '</span></div><div><b>' + num(p.bestiario) + '</b><span>especies en la J</span></div>' +
        '<div><b>' + num(p.biomas) + '</b><span>biomas</span></div><div><b>' + num(p.logros) + '</b><span>logros</span></div></div>';
      if (f.darkcube) html += '<div class="note dc"><b>Enlazado a Dark Cube</b> en el nivel ' + esc(f.darkcube.nivel) + (f.darkcube.fecha ? ', el ' + esc(f.darkcube.fecha) : '') +
        '. Desde entonces sólo puede jugar en mundos Dark Cube.</div>';
      if (f.antes) html += '<div class="note">Llegó a la 0.7.1 con nivel ' + esc(f.antes.nivel) + (f.antes.fecha ? ' (' + esc(f.antes.fecha) + ')' : '') +
        '. Lo de antes no se puede comprobar.</div>';
      if (p.avisos && p.avisos.length) html += '<div class="note warn"><b>Lo revisó Santiago a mano.</b><ul>' +
        p.avisos.map(function (a) { return '<li>' + esc(AVISO[a] || a) + '</li>'; }).join('') + '</ul></div>';
      html += '</div></div>';
      if (f.por) html += '<h2>Dónde ha jugado</h2><div class="rk-stats"><div><b>' + esc(hours(f.por.novato)) + '</b><span>Novato</span></div><div><b>' +
        esc(hours(f.por.aventurero)) + '</b><span>Aventurero</span></div><div><b>' + esc(hours(f.por.darkcube)) + '</b><span>Dark Cube</span></div><div><b>' +
        num(f.mundos) + '</b><span>mundos' + (f.mundos_red ? ' (' + num(f.mundos_red) + ' en red)' : '') + '</span></div></div>';
      if (hitos.length || evoH.length) {
        html += '<h2>Hitos</h2><ol class="rk-hitos">' + hitos.map(function (k) {
          var v = f.hitos[k];
          return '<li><b>Nivel ' + esc(k.slice(5)) + '</b><span>' + (v < 0 ? 'ya lo tenía' : 'a las ' + esc(hours(v))) + '</span></li>';
        }).join('') + evoH.map(function (k) {
          var v = f.hitos[k];
          return '<li><b>Evolución ' + esc(k.slice(3)) + '</b><span>' + (v < 0 ? 'ya la tenía' : 'a las ' + esc(hours(v))) + '</span></li>';
        }).join('') + '</ol>';
      }
      var eq = Object.keys(f.equipo || {});
      if (eq.length) html += '<h2>Equipo</h2><ul class="rk-eq">' + eq.map(function (s) {
        var e = f.equipo[s], n = it[e.item] || e.item;
        return '<li><span class="small dim">' + esc(SLOTS[s] || s) + '</span> <a href="' + esc((CU.wiki || '') + 'objeto/' + e.item + '.html') + '" rel="noopener" class="r-' +
          esc(e.rareza || '') + '">' + esc(n) + (e.mejora ? ' +' + esc(e.mejora) : '') + '</a></li>';
      }).join('') + '</ul>';
      if ((f.logros || []).length) html += '<h2>Logros (' + num(f.logros.length) + ')</h2><p class="rk-tags">' +
        f.logros.map(function (a) { return '<span>' + esc(lg[a] || a) + '</span>'; }).join('') + '</p>';
      if ((f.biomas || []).length) html += '<h2>Biomas (' + num(f.biomas.length) + ')</h2><p class="rk-tags">' +
        f.biomas.map(function (b) { return '<span>' + esc(bm[b] || b) + '</span>'; }).join('') + '</p>';
      var cm = Object.keys(f.comandos || {});
      if (cm.length) html += '<h2>Comandos que ha usado</h2><p class="small dim">Sólo el nombre del comando: nunca lo que se escribe detrás ni el chat.</p><p class="rk-tags">' +
        cm.map(function (c) { return '<span>/' + esc(c) + (f.comandos[c] > 1 ? ' ×' + num(f.comandos[c]) : '') + '</span>'; }).join('') + '</p>';
      html += '<p class="small dim" style="margin-top:24px">Subido el ' + esc(date(p.creado)) + (p.ts !== p.creado ? ', actualizado el ' + esc(date(p.ts)) : '') +
        '. ¿Es tuyo? <a href="sube-personaje.html">Actualízalo o bórralo</a> con tu clave.</p>';
      box.innerHTML = html;
      var cv = $('pj-3d'), yaw = $('pj-yaw');
      var vestido = null;
      function d3() {
        if (!window.CUSkins) return;
        if (!vestido) vestido = dress(N, p);
        vestido.then(function (v) {
          if (v.puesta) $('pj-pie').textContent = 'Con la armadura que lleva puesta.';
          return CUSkins.draw(cv, '', v.rigs, p.raza, v.models, false, { yaw: Number(yaw.value) });
        }).catch(function () {});
      }
      yaw.oninput = d3; d3();
    }).catch(function () { box.innerHTML = '<p class="crumb"><a href="ranking.html">Ranking</a></p><h1>No encontramos ese personaje</h1><p>Puede que lo haya borrado su dueño o que aún esté en revisión.</p>'; });
  }

  // ------------------------------------------------------------------ sube-personaje.html
  // El .json del personaje, suelto o dentro del .zip que hace «Exportar» en el teléfono (characters/<nombre>.json).
  // El texto sale tal cual, así la firma del juego sigue valiendo.
  function readCharacter(f) {
    if (!/\.zip$/i.test(f.name)) return f.text();
    return f.arrayBuffer().then(function (buf) {
      var v = new DataView(buf), bytes = new Uint8Array(buf), end = buf.byteLength - 22;
      while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
      if (end < 0) throw new Error('zip');
      var n = v.getUint16(end + 10, true), at = v.getUint32(end + 16, true);
      for (var i = 0; i < n; i++) {
        var method = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), len = v.getUint16(at + 28, true);
        var lho = v.getUint32(at + 42, true), name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + len));
        at += 46 + len + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
        if (!/(^|[\/\\])characters[\/\\][^\/\\]+\.json$/i.test(name)) continue;
        var from = lho + 30 + v.getUint16(lho + 26, true) + v.getUint16(lho + 28, true);
        var data = bytes.slice(from, from + size);
        if (method === 0) return new TextDecoder().decode(data);
        if (method !== 8 || !window.DecompressionStream) throw new Error('zip');
        return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      }
      throw new Error('sin personaje');
    });
  }

  if (P === 'sube') {
    var file = $('su-file'), info = $('su-info'), msg = $('su-msg'), text = '';
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem('cu_personajes') || '{}'); } catch (e) { saved = {}; }
    function showSaved() {
      var ids = Object.keys(saved);
      $('su-mios').innerHTML = ids.length ? '<h2>Los que subiste desde este navegador</h2><ul>' + ids.map(function (k) {
        return '<li><a href="personaje.html?id=' + esc(k) + '">' + esc(saved[k].nombre) + '</a> · clave <code>' + esc(saved[k].clave) + '</code></li>';
      }).join('') + '</ul>' : '';
    }
    showSaved();
    file.onchange = function () {
      text = ''; info.innerHTML = ''; msg.textContent = '';
      var f = file.files[0];
      if (!f) return;
      if (f.size > 512 * 1024) { info.innerHTML = '<p class="msg bad">Ese archivo pesa demasiado para ser un personaje.</p>'; return; }
      readCharacter(f).then(function (t) {
        if (file.files[0] !== f) return;
        var d;
        try { d = JSON.parse(t.replace(/^﻿/, '')); } catch (e) { info.innerHTML = '<p class="msg bad">No es un personaje del juego (no se puede leer).</p>'; return; }
        if (!d || typeof d.name !== 'string' || !d.race) { info.innerHTML = '<p class="msg bad">No parece un personaje: elige el .json de la carpeta characters o el .zip de «Exportar».</p>'; return; }
        text = t;
        var signed = /,\n {2}"signature": "[0-9a-f]{64}"\s*}\s*$/.test(t.replace(/\r/g, ''));
        info.innerHTML = '<p><b>' + esc(d.name) + '</b> · ' + esc(race(d.race)) + ' · nivel ' + esc(d.level) + '</p>' +
          (signed ? '<p class="small dim">Lleva la firma del juego: al subirlo se comprueba.</p>' :
            '<p class="msg bad">No lleva la firma del juego (es de antes de la 0.7.1 o se cambió a mano): saldrá «sin verificar» y lo revisará Santiago.</p>');
      }).catch(function () { info.innerHTML = '<p class="msg bad">Ese .zip no trae un personaje. En el teléfono usa «Exportar» en la pantalla de personajes.</p>'; });
    };
    $('su-form').onsubmit = function (ev) {
      ev.preventDefault();
      if (!text) { msg.textContent = 'Primero elige el archivo de tu personaje.'; return; }
      var body = { texto: text, web: $('su-web').value };
      var cid = $('su-id').value.trim(), cl = $('su-clave').value.trim();
      if (cid || cl) { body.id = Number(cid); body.clave = cl; }
      var ts = document.querySelector('#su-form [name="cf-turnstile-response"]');
      if (ts) body.turnstile = ts.value;
      msg.textContent = 'Subiendo…';
      fetch(api + '/ranking', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json(); }).then(function (r) {
          if (window.turnstile) try { turnstile.reset(); } catch (e) {}
          if (!r.ok) {
            msg.textContent = ({ repetido: 'Ese archivo ya está subido tal cual. Juega un poco y vuelve a subirlo.', clave: 'El número o la clave no coinciden.',
              personaje: 'Eso no es un personaje del juego.', grande: 'El archivo es demasiado grande.', demasiadas: 'Ya subiste muchos hoy: vuelve mañana.',
              robot: 'Marca la casilla de que no eres un robot.', sin_clave: 'El ranking aún no está abierto.' })[r.error] || 'No se pudo subir. Inténtalo otra vez.';
            if (r.error === 'repetido' && r.id) msg.innerHTML = esc(msg.textContent) + ' <a href="personaje.html?id=' + esc(r.id) + '">Verlo</a>';
            return;
          }
          var k = String(r.id);
          if (r.clave) { saved[k] = { nombre: r.nombre, clave: r.clave }; try { localStorage.setItem('cu_personajes', JSON.stringify(saved)); } catch (e) {} }
          showSaved();
          var out = '<div class="note"><b>' + esc(r.nombre) + '</b> ' + badge(r.firma) + '<br>' + (r.estado === 'publico' ? '¡Ya está en el ranking! <a href="personaje.html?id=' + esc(k) + '">Ver su ficha</a>.' :
            'Está pendiente: lo revisará Santiago antes de que salga en el ranking.') +
            (r.avisos && r.avisos.length ? '<ul>' + r.avisos.map(function (a) { return '<li>' + esc(AVISO[a] || a) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
          if (r.clave) out += '<div class="keycard"><span class="small dim">Tu número</span> <code>' + esc(k) + '</code> <span class="small dim">y tu clave</span> <code>' + esc(r.clave) +
            '</code><p class="small">Guárdalos: con ellos lo actualizas o lo borras. Este navegador los recuerda, pero si borras sus datos se pierden.</p></div>';
          msg.innerHTML = out;
        }).catch(function () { msg.textContent = 'No se pudo conectar. Inténtalo otra vez.'; });
    };
    $('su-borrar').onclick = function () {
      var cid = Number($('su-id').value.trim()), cl = $('su-clave').value.trim();
      if (!cid || !cl) { msg.textContent = 'Pon el número y la clave del personaje que quieres borrar.'; return; }
      if (!confirm('¿Borrar este personaje del ranking? No se puede deshacer.')) return;
      fetch(api + '/ranking/borrar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: cid, clave: cl }) })
        .then(function (r) { return r.json(); }).then(function (r) {
          if (!r.ok) { msg.textContent = 'El número o la clave no coinciden.'; return; }
          delete saved[String(cid)]; try { localStorage.setItem('cu_personajes', JSON.stringify(saved)); } catch (e) {}
          showSaved(); msg.textContent = 'Borrado del ranking.';
        });
    };
  }
  void menu;
})();
