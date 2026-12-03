/**
 * Base de datos de las nominaciones de la posada CIESTAAM.
 * Vive en una hoja de Google Sheets. Ver README.md para publicarla.
 *
 * Hojas que crea sola:
 *   Candidatos: id, premio, nombre, programa, por, porProg, ts
 *   Votos:      clave, candidatoId, premio, votante, progVotante, ts
 *
 * La clave para ver resultados va en: Configuración del proyecto > Propiedades
 * de la secuencia de comandos > RESULTS_KEY. Nunca la escribas en el código ni en GitHub.
 */
var SHEET_C = 'Candidatos';
var SHEET_V = 'Votos';
var HEADERS_C = ['id', 'premio', 'nombre', 'programa', 'por', 'porProg', 'ts'];
var HEADERS_V = ['clave', 'candidatoId', 'premio', 'votante', 'progVotante', 'ts'];
var PROGS = ['Profesor', 'MCEA', 'MEA', 'DSPA'];          // programas que se pueden nominar
var PROGS_VOTANTE = ['MCEA', 'MEA', 'DSPA'];               // los profesores no votan
var PREMIOS = ['outlier', 'inversion', 'costo', 'marco', 'pista', 'rey', 'reina'];

function sheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.appendRow(headers); s.setFrozenRows(1); }
  return s;
}
function readAll_(s) {
  var v = s.getDataRange().getValues();
  var h = v.shift();
  return v.map(function (r) {
    var o = {};
    h.forEach(function (k, i) { o[k] = r[i]; });
    return o;
  });
}
function norm_(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
}
function slug_(s) {
  var x = norm_(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return x || 'x';
}
/* Limpia espacios, recorta y evita que Sheets lo lea como fórmula. */
function clean_(s, n) {
  return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().replace(/^[=+\-@]+/, '').slice(0, n);
}
/* Nombre y al menos un apellido. */
function dosPalabras_(s) {
  return String(s).split(' ').filter(function (w) { return w; }).length >= 2;
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function candidates_() {
  return readAll_(sheet_(SHEET_C, HEADERS_C));
}

/* Un voto por persona y por premio. Si ya había votado en ese premio, se cambia. */
function setVote_(premio, candId, votante, prog) {
  var sv = sheet_(SHEET_V, HEADERS_V);
  var clave = slug_(votante) + '__' + premio;
  var data = sv.getDataRange().getValues();
  var fila = [clave, candId, premio, votante, prog, new Date()];
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === clave) {
      sv.getRange(i + 1, 1, 1, fila.length).setValues([fila]);
      return;
    }
  }
  sv.appendRow(fila);
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'candidatos') {
    var lista = candidates_().map(function (c) {
      return { id: c.id, premio: c.premio, nombre: c.nombre, programa: c.programa };
    }).sort(function (a, b) { return String(a.nombre).localeCompare(String(b.nombre), 'es'); });
    var mios = {};
    var quien = clean_(p.votante, 60);
    if (quien) {
      var k = slug_(quien) + '__';
      readAll_(sheet_(SHEET_V, HEADERS_V)).forEach(function (v) {
        if (String(v.clave).indexOf(k) === 0) mios[v.premio] = v.candidatoId;
      });
    }
    return json_({ ok: true, candidatos: lista, misVotos: mios });
  }
  if (p.action === 'resultados') {
    var key = PropertiesService.getScriptProperties().getProperty('RESULTS_KEY');
    if (!key || p.key !== key) return json_({ ok: false, error: 'clave' });
    var cands = candidates_();
    var votos = readAll_(sheet_(SHEET_V, HEADERS_V));
    var por = {}, personas = {};
    votos.forEach(function (v) {
      (por[v.candidatoId] = por[v.candidatoId] || []).push({ nombre: v.votante, prog: v.progVotante });
      personas[slug_(v.votante)] = 1;
    });
    var res = cands.map(function (c) {
      var vs = por[c.id] || [];
      return { id: c.id, premio: c.premio, nombre: c.nombre, programa: c.programa, por: c.por, votos: vs.length, votantes: vs };
    }).sort(function (a, b) { return b.votos - a.votos || String(a.nombre).localeCompare(String(b.nombre), 'es'); });
    return json_({ ok: true, candidatos: res, participantes: Object.keys(personas).length, totalVotos: votos.length });
  }
  return json_({ ok: true });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var votante = clean_(d.votante, 60);
    var pv = d.progVotante;
    if (!votante || !dosPalabras_(votante) || PROGS_VOTANTE.indexOf(pv) < 0) return json_({ ok: false, error: 'identidad' });

    if (d.action === 'nominar') {
      var premio = d.premio;
      var nombre = clean_(d.nombre, 80), prog = d.programa;
      if (PREMIOS.indexOf(premio) < 0 || !nombre || !dosPalabras_(nombre) || PROGS.indexOf(prog) < 0) return json_({ ok: false, error: 'datos' });
      var id = premio + '--' + slug_(nombre);
      var sc = sheet_(SHEET_C, HEADERS_C);
      var found = readAll_(sc).filter(function (c) { return c.id === id; })[0];
      if (!found) sc.appendRow([id, premio, nombre, prog, votante, pv, new Date()]);
      setVote_(premio, id, votante, pv);
      return json_({ ok: true, id: id, premio: premio, existia: !!found, nombre: found ? found.nombre : nombre });
    }
    if (d.action === 'votar') {
      var cid = String(d.candidatoId || '');
      var cand = candidates_().filter(function (c) { return c.id === cid; })[0];
      if (!cand) return json_({ ok: false, error: 'candidato' });
      setVote_(cand.premio, cid, votante, pv);
      return json_({ ok: true, id: cid, premio: cand.premio });
    }
    return json_({ ok: false, error: 'accion' });
  } catch (err) {
    return json_({ ok: false, error: 'servidor' });
  } finally {
    lock.releaseLock();
  }
}
