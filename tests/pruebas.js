/* node tests/pruebas.js */
const assert = require('assert');
Object.assign(globalThis, require('../js/datos.js'), require('../js/calculos.js'), require('../js/rutinas.js'));
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
Object.assign(globalThis, require('../js/estado.js'));
let n = 0; const prueba = (t, f) => { f(); n++; console.log('ok  ' + t); };
const P = { sexo: 'hombre', edad: 30, estatura: 175, actividad: 'moderado', objetivo: 'bajar', ritmo: 0.5, zonas: [], limitaciones: '' };

prueba('alimentos: ids únicos y kcal coherentes con macros', () => {
  assert.equal(new Set(ALIMENTOS_BASE.map(a => a.id)).size, ALIMENTOS_BASE.length);
  const mal = ALIMENTOS_BASE.filter(a => a.cat !== 'Alcohol' && Math.abs(a.kcal - (a.p * 4 + a.c * 4 + a.g * 9)) > Math.max(12, a.kcal * 0.08));
  assert.deepEqual(mal.map(a => a.nombre), []);
});
prueba('Mifflin-St Jeor y TDEE', () => { assert.equal(Calc.tmb(P, 80), 1749); assert.equal(Calc.tmb({ ...P, sexo: 'mujer' }, 80), 1583); assert.equal(Calc.tdeeFormula(P, 80), 2711); });
prueba('meta nunca bajo TMB y macros dentro de rango, en todo el espacio de perfiles', () => {
  for (const sexo of ['mujer', 'hombre']) for (const edad of [18, 40, 80]) for (const estatura of [145, 170, 200]) for (const peso of [40, 70, 110, 180]) for (const actividad in Calc.FACTORES) for (const objetivo of ['bajar', 'mantener', 'ganar']) for (const ritmo of [0.25, 0.5, 1, 9]) {
    const per = { sexo, edad, estatura, actividad, objetivo, ritmo }, r = Calc.calcularPlan(per, peso), m = Calc.macros(r.meta, peso, objetivo);
    assert(r.meta >= r.tmb); assert(r.ritmoPct <= (objetivo === 'ganar' ? 0.52 : 1.02), JSON.stringify([per, peso, r]));
    assert(m.pKg >= 1.6 - 1e-9 && m.pKg <= 2.2); assert(m.gKg >= 0.6 - 1e-9); assert(m.c >= 0);
    assert(Math.abs(m.p * 4 + m.c * 4 + m.g * 9 - r.meta) < 15, JSON.stringify([per, peso, r, m]));
    assert(Calc.rangoMeta(r.tmb, r.tdee, peso).min >= r.tmb);
  }
});
prueba('media móvil con días faltantes', () => {
  assert.equal(Calc.media7({ '2026-03-01': 80, '2026-03-05': 82 }, '2026-03-07').valor, 81);
  assert.equal(Calc.media7({ '2026-03-01': 80, '2026-03-05': 82 }, '2026-03-08').valor, 82);
  assert.equal(Calc.media7({ '2026-03-01': 80 }, '2026-03-20'), null);
});
prueba('fechas: cambio de hora y año', () => { assert.equal(Calc.sumar('2026-12-31', 1), '2027-01-01'); assert.equal(Calc.dif('2026-04-01', '2026-04-10'), 9); assert.equal(Calc.diaSemana('2026-12-21'), 0); });

/* Simula una persona con gasto real conocido */
function simular({ tdeeReal, come, dias = 14, objetivo = 'bajar', peso0 = 80, sinPeso = 0, sinComida = 0, per = {} }) {
  const perfil = { ...P, objetivo, ...per }, r = Calc.calcularPlan(perfil, peso0), ini = '2026-03-02', h = Calc.sumar(ini, dias), pesos = {}, k = {};
  const kcal = come ?? r.meta; let w = peso0;
  for (let i = 0; i <= dias; i++) { const f = Calc.sumar(ini, i); if (!(sinPeso && i % sinPeso)) pesos[f] = w; if (i >= sinComida) k[f] = kcal; w += (kcal - tdeeReal) / 7700; }
  return { r, rev: Calc.revisar({ hoy: h, pesos, consumo: f => k[f] || 0, perfil, plan: { ancla: { fecha: ini, peso: peso0 }, metas: [{ desde: ini, kcal: r.meta, tdee: r.tdee }], ultimaRevision: ini } }) };
}
prueba('revisión: no aparece antes de 14 días', () => assert.equal(simular({ tdeeReal: 2700, dias: 13 }).rev.estado, 'espera'));
prueba('revisión: estimación correcta → en línea', () => assert.equal(simular({ tdeeReal: 2711 }).rev.estado, 'en-linea'));
prueba('revisión: gasto real menor → baja la meta; recupera el TDEE real', () => { const { rev } = simular({ tdeeReal: 2550 }); assert.equal(rev.estado, 'propuesta'); assert.equal(rev.cambio, -150); assert(Math.abs(rev.tdeeReal - 2550) < 2); });
prueba('revisión: gasto real mayor → sube la meta, máximo 200', () => { const { rev } = simular({ tdeeReal: 3200 }); assert.equal(rev.cambio, 200); });
prueba('revisión: comer sobre la meta no se confunde con error del TDEE', () => assert.equal(simular({ tdeeReal: 2711, come: 2700 }).rev.estado, 'explicado'));
prueba('revisión: ganar masa, gasto real mayor → sube', () => assert(simular({ tdeeReal: 2900, objetivo: 'ganar' }).rev.cambio > 0));
prueba('revisión: cerca del piso no propone bajar de la TMB', () => { const { rev } = simular({ tdeeReal: 1900, per: { actividad: 'sedentario' } }); assert.equal(rev.estado, 'piso'); });
prueba('revisión: pocos pesajes o comidas → pide datos', () => { assert.equal(simular({ tdeeReal: 2500, sinPeso: 6 }).rev.estado, 'faltan-datos'); assert.equal(simular({ tdeeReal: 2500, sinComida: 6 }).rev.estado, 'faltan-datos'); });
prueba('revisión: objetivo alcanzado', () => assert.equal(simular({ tdeeReal: 2711, per: { pesoMeta: 79.9 } }).rev.estado, 'objetivo-logrado'));

prueba('rutinas: todas las combinaciones respetan lugar, nivel, zonas, tiempo y reparto', () => {
  const DS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] }; let c = 0, sinAlt = 0, max = 0;
  for (const objetivo of ['bajar', 'mantener', 'ganar']) for (const nd in DS) for (const minutos of [15, 20, 30, 45, 60, 90]) for (const lugar of ['casa', 'mancuernas', 'gimnasio']) for (const nivel of ['principiante', 'intermedio', 'avanzado']) for (const zonas of [[], ['rodilla'], ['lumbar'], ['hombro'], ['codo'], ['cadera'], ['rodilla', 'lumbar', 'hombro'], Object.keys(Rutinas.ZONAS)]) {
    const per = { objetivo, dias: DS[nd], minutos, lugar, nivel, zonas, limitaciones: '' }, s = Rutinas.planSemanal(per), l = { casa: 'c', mancuernas: 'm', gimnasio: 'g' }[lugar];
    const f = s.filter(x => x?.tipo === 'fuerza').length, k = s.filter(x => x?.tipo === 'cardio').length;
    assert.deepEqual([f, k], Rutinas.REPARTO[objetivo][nd]); if (objetivo === 'bajar') assert(f >= 2 && f <= 4);
    for (const x of s) if (x?.tipo === 'fuerza') {
      const ids = x.ejercicios.map(e => e.id); assert.equal(new Set(ids).size, ids.length); assert(ids.length > 0);
      assert(x.minutos <= minutos * 1.15 + 1, JSON.stringify([per, x])); max = Math.max(max, ids.length);
      if (zonas.length < 2) assert(ids.length >= 2 && x.ejercicios.every(e => e.alt), JSON.stringify([per, x]));
      for (const e of x.ejercicios) { if (!e.alt) sinAlt++; for (const id of [e.id, e.alt].filter(Boolean)) { const j = Rutinas.porId[id]; assert(j.lugares.includes(l)); assert(!j.zonas.some(z => zonas.includes(z))); } assert.notEqual(e.id, e.alt); }
      const a = Rutinas.aliviar(x); assert(a.minutos <= x.minutos && a.ejercicios.every((e, i) => e.series <= x.ejercicios[i].series));
    }
    c++;
  }
  console.log(`    ${c} planes; ejercicios sin alternativa: ${sinAlt} (sólo con varias zonas); máximo por sesión: ${max}`);
});
prueba('limitaciones en texto libre', () => {
  assert.deepEqual(Rutinas.zonasDeTexto('Operado de meniscos y LUMBAGO'), ['rodilla', 'lumbar']); assert.deepEqual(Rutinas.zonasDeTexto('ninguna'), []);
  assert(Rutinas.nombradosEnTexto('no puedo hacer dominadas').includes('dominadas')); assert(Rutinas.nombradosEnTexto('odio las zancadas').includes('zancada-atras'));
  assert(Rutinas.nombradosEnTexto('sin peso muerto').includes('peso-muerto-rumano')); assert.deepEqual(Rutinas.nombradosEnTexto('dolor de rodilla al bajar'), []);
});
prueba('progresión', () => {
  const e = Rutinas.porId['press-banca'], s = (...r) => ({ series: r.map(([kg, reps, ok = true]) => ({ kg, reps, ok })) }), R = [6, 10];
  assert.equal(Calc.progresion(s([60, 10], [60, 10], [60, 10]), e, R).kg, 62.5); assert.equal(Calc.progresion(s([60, 10], [60, 9]), e, R).kg, 60);
  assert.notEqual(Calc.progresion(s([60, 10], [60, 10, false]), e, R).tipo, 'subir'); assert.notEqual(Calc.progresion(s([60, 10], [40, 10]), e, R).tipo, 'subir');
  assert.equal(Calc.progresion(s([60, 4], [60, 3]), e, R).kg, 57.5);
});
prueba('modulación: sin registro ayer no se asume que comió poco', () => {
  assert.equal(Calc.modular({ kcalAyer: 0, metaAyer: 2000 }).liviana, false); assert.equal(Calc.modular({ kcalAyer: 1200, metaAyer: 2000 }).liviana, true); assert.equal(Calc.modular({ kcalAyer: 2000, metaAyer: 2000, sueno: 'mal' }).liviana, true);
});
prueba('estado: importación dañada no rompe; CSV seguro; ida y vuelta', () => {
  const s = Estado.normalizar({ version: 1, registros: [{ fecha: '2026-02-31', nombre: 'x' }, { fecha: '2026-02-20', nombre: '=1+1', kcal: 'abc', cant: 1, comida: 'zzz' }, null], pesos: { '2026-02-20': 'hola', '2026-02-21': 80, mal: 3 }, perfil: 5, sesiones: { '2026-02-20': { ejercicios: 'x' } } });
  assert.equal(s.registros.length, 1); assert.equal(s.registros[0].kcal, 0); assert.deepEqual(s.pesos, { '2026-02-21': 80 }); assert.equal(s.perfil, null);
  Estado.reemplazar(s); assert(Estado.CSV.comidas().includes("'=1+1")); assert(Estado.CSV.dias().includes('2026-02-20'));
  assert.deepEqual(Estado.normalizar(JSON.parse(JSON.stringify(s))), s);
});
prueba('guardado compacto: lee el formato antiguo, conserva todo y cabe por años', () => {
  const h = '2026-12-01', ex = Object.keys(Rutinas.porId).slice(0, 6), registros = [], pesos = {}, sesiones = {}, N = 3650;
  for (let i = 0; i < N; i++) {
    const f = Calc.sumar(h, -i);
    for (let k = 0; k < 12; k++) { const a = ALIMENTOS_BASE[(i * 7 + k * 13) % ALIMENTOS_BASE.length]; registros.push({ ...a, id: Estado.nuevoId(), aid: k % 4 ? a.id : null, cant: 1 + k / 4, fecha: f, comida: Estado.COMIDAS[k % 5][0] }); }
    pesos[f] = 80.5;
    if (i % 2) sesiones[f] = { tipo: i % 4 === 1 ? 'fuerza' : 'cardio', nombre: 'A', completa: true, minutos: 45, ejercicios: i % 4 === 1 ? ex.map(id => ({ id, alt: ex[0], descanso: 90, rango: [8, 12], series: [{ kg: 20, reps: 10, ok: true }, { kg: null, reps: null, ok: false }] })) : [] };
  }
  const s = Estado.normalizar({ version: 1, registros, pesos, sesiones, sueno: { [h]: 'bien' }, excluidos: [ex[1]] });
  localStorage.d[Estado.CLAVE] = JSON.stringify(s); Estado.cargar(); assert.deepEqual(Estado.d, s);
  Estado.guardar(); const t = localStorage.d[Estado.CLAVE]; assert(t !== JSON.stringify(s)); Estado.cargar(); assert.deepEqual(Estado.d, s);
  assert(t.length < 0.35 * JSON.stringify(s).length, `${t.length}`);
  localStorage.d[Estado.CLAVE] = '{"formato":2,"registros":{}}'; Estado.cargar(); assert.equal(localStorage.d[Estado.CLAVE + '-danado'], '{"formato":2,"registros":{}}');
});
prueba('seguimiento: semanas y meses, sin contar hoy ni los días sin anotar', () => {
  const real = Calc.hoy, h = '2026-12-23'; Calc.hoy = () => h;   // miércoles
  try {
    const R = (fecha, kcal) => ({ ...ALIMENTOS_BASE[0], id: fecha, aid: null, kcal, p: 100, cant: 1, comida: 'almuerzo', fecha });
    const ses = { tipo: 'cardio', nombre: 'A', completa: true, ejercicios: [] };
    Estado.reemplazar({ perfil: { ...P, dias: [0, 2, 4] }, plan: { ancla: { fecha: '2026-12-07', peso: 80 }, metas: [{ desde: '2026-12-07', kcal: 2000, tdee: 2300 }, { desde: '2026-12-16', kcal: 1900, tdee: 2300 }] },
      registros: [R('2026-12-14', 2000), R('2026-12-16', 1800), R('2026-12-21', 1500), R(h, 300)], pesos: { '2026-12-10': 80, '2026-12-20': 79 }, sesiones: { '2026-12-14': ses, '2026-12-16': { ...ses, completa: false }, '2026-12-21': ses } });
    const [a, b, c, ...x] = Estado.periodos('semana'); assert.equal(x.length, 0);
    assert.deepEqual([a.desde, a.dias, a.anotados, a.kcal, a.hechas, a.plan, a.peso], ['2026-12-21', 2, 1, 1500, 1, 1, null]);
    assert.deepEqual([b.desde, b.hasta, b.dias, b.anotados, b.kcal, b.meta, b.hechas, b.plan, b.peso, b.cambio], ['2026-12-14', '2026-12-20', 7, 2, 1900, 1950, 1, 3, 79, -1]);
    assert.deepEqual([c.anotados, c.kcal, c.hechas, c.plan, c.peso], [0, null, 0, 3, 80]);
    const m = Estado.periodos('mes'); assert.equal(m.length, 1); assert.deepEqual([m[0].desde, m[0].dias, m[0].anotados, m[0].hechas, m[0].plan], ['2026-12-01', 16, 3, 2, 7]);
  } finally { Calc.hoy = real; }
});
prueba('regla: ningún texto presenta el ejercicio como compensación', () => {
  const fs = require('fs'), t = ['app', 'rutinas', 'calculos', 'datos'].map(f => fs.readFileSync(__dirname + `/../js/${f}.js`, 'utf8')).join('');
  assert(!/quem(ar|a|as)\b|compens/i.test(t));
});
console.log(`\n${n} pruebas correctas`);
