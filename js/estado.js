/* Estado de la app, persistencia en localStorage, respaldo JSON y exportación CSV. */
const Estado = (() => {
  const CLAVE = 'pulso-diario-v1';
  const COMIDAS = [['desayuno', 'Desayuno'], ['almuerzo', 'Almuerzo'], ['once', 'Once'], ['cena', 'Cena'], ['snacks', 'Snacks']];
  const FECHA = /^\d{4}-\d{2}-\d{2}$/;

  const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const inicial = () => ({
    version: 1, aviso: false, perfil: null, plan: null, alimentos: ALIMENTOS_BASE.map(a => ({ ...a })),
    registros: [], frecuentes: [], pesos: {}, sesiones: {}, sueno: {}, excluidos: [], respaldo: null
  });

  // ---- Validación: se usa al cargar y al importar, así un archivo dañado no rompe la app ----
  const num = (x, min = 0, max = 1e5) => { const n = Number(x); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min; };
  const txt = (x, n = 120) => String(x ?? '').slice(0, n);
  const lista = x => (Array.isArray(x) ? x.filter(e => e && typeof e === 'object') : []);
  const uno = (x, ops, def) => (ops.includes(x) ? x : def);
  const id = x => (/^[\w-]{1,60}$/.test(x) ? String(x) : nuevoId());
  const fechaReal = f => typeof f === 'string' && FECHA.test(f) && Calc.sumar(f, 0) === f;
  const mapa = (o, fn) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([f]) => fechaReal(f)).map(([f, v]) => [f, fn(v)]).filter(([, v]) => v != null));

  const alimento = a => ({ id: id(a.id), nombre: txt(a.nombre), porcion: txt(a.porcion, 60), kcal: num(a.kcal, 0, 9999), p: num(a.p, 0, 999), c: num(a.c, 0, 999), g: num(a.g, 0, 999), cat: txt(a.cat || 'Propios', 40) });
  const item = r => ({ ...alimento(r), aid: r.aid ? txt(r.aid, 60) : null, cant: num(r.cant, 0.05, 99) });

  function normalizar(d) {
    const s = inicial();
    if (!d || typeof d !== 'object') return s;
    s.aviso = !!d.aviso;
    const p = d.perfil;
    if (p && typeof p === 'object') {
      const dias = [...new Set((Array.isArray(p.dias) ? p.dias : []).map(Number).filter(x => Number.isInteger(x) && x >= 0 && x < 7))].sort().slice(0, 6);
      s.perfil = {
        sexo: uno(p.sexo, ['mujer', 'hombre'], 'mujer'), edad: num(p.edad, 18, 100), estatura: num(p.estatura, 120, 230),
        actividad: uno(p.actividad, Object.keys(Calc.FACTORES), 'sedentario'), objetivo: uno(p.objetivo, ['bajar', 'mantener', 'ganar'], 'mantener'),
        ritmo: num(p.ritmo, 0, 1), pesoMeta: p.pesoMeta ? num(p.pesoMeta, 30, 350) : null, dias: dias.length >= 2 ? dias : [0, 2, 4],
        minutos: num(p.minutos, 15, 120), lugar: uno(p.lugar, ['casa', 'mancuernas', 'gimnasio'], 'casa'),
        nivel: uno(p.nivel, ['principiante', 'intermedio', 'avanzado'], 'principiante'), limitaciones: txt(p.limitaciones, 500),
        zonas: (Array.isArray(p.zonas) ? p.zonas : []).filter(z => Rutinas.ZONAS[z]), fecha: fechaReal(p.fecha) ? p.fecha : Calc.hoy()
      };
    }
    s.pesos = mapa(d.pesos, v => (Number(v) >= 30 && Number(v) <= 350 ? Number(v) : null));
    const pl = d.plan;
    const metas = lista(pl && pl.metas).filter(m => fechaReal(m.desde) && Number(m.kcal) > 0 && Number(m.tdee) > 0)
      .map(m => ({ desde: m.desde, kcal: num(m.kcal, 500, 9999), tdee: num(m.tdee, 500, 9999), motivo: txt(m.motivo, 200) }))
      .sort((a, b) => (a.desde < b.desde ? -1 : 1));
    if (s.perfil && metas.length && pl.ancla && fechaReal(pl.ancla.fecha)) {
      s.plan = {
        ancla: { fecha: pl.ancla.fecha, peso: num(pl.ancla.peso, 30, 350) }, correccion: num(pl.correccion, -2000, 2000), metas,
        ultimaRevision: fechaReal(pl.ultimaRevision) ? pl.ultimaRevision : pl.ancla.fecha,
        revisiones: lista(pl.revisiones).filter(r => fechaReal(r.fecha)).map(r => ({ fecha: r.fecha, estado: txt(r.estado, 30), cambio: num(r.cambio, -500, 500), aceptada: !!r.aceptada, real: num(r.real, -20, 20), promedio: num(r.promedio) }))
      };
    } else s.perfil = null;   // sin plan válido se repite la configuración, pero se conservan los registros
    if (Array.isArray(d.alimentos)) s.alimentos = lista(d.alimentos).map(alimento).filter(a => a.nombre);
    s.registros = lista(d.registros).filter(r => fechaReal(r.fecha)).map(r => ({ ...item(r), fecha: r.fecha, comida: uno(r.comida, COMIDAS.map(c => c[0]), 'snacks') }));
    s.frecuentes = lista(d.frecuentes).map(f => ({ id: id(f.id), nombre: txt(f.nombre, 60), items: lista(f.items).map(item) })).filter(f => f.items.length);
    s.sueno = mapa(d.sueno, v => uno(v, ['bien', 'regular', 'mal'], null));
    s.excluidos = (Array.isArray(d.excluidos) ? d.excluidos : []).filter(e => Rutinas.porId[e]);
    s.sesiones = mapa(d.sesiones, x => (x && typeof x === 'object' ? {
      tipo: uno(x.tipo, ['fuerza', 'cardio'], 'fuerza'), nombre: txt(x.nombre), liviana: !!x.liviana, completa: !!x.completa,
      minutos: num(x.minutos, 0, 600), actividad: txt(x.actividad), alternativa: txt(x.alternativa),
      ejercicios: lista(x.ejercicios).filter(e => Rutinas.porId[e.id]).map(e => ({
        id: e.id, alt: Rutinas.porId[e.alt] ? e.alt : null, descanso: num(e.descanso, 0, 600),
        rango: Array.isArray(e.rango) ? [num(e.rango[0], 1, 600), num(e.rango[1], 1, 600)] : [8, 12],
        series: lista(e.series).slice(0, 12).map(z => ({ kg: z.kg == null ? null : num(z.kg, 0, 999), reps: z.reps == null ? null : num(z.reps, 0, 999), ok: !!z.ok }))
      }))
    } : null));
    s.respaldo = fechaReal(d.respaldo) ? d.respaldo : null;
    return s;
  }

  // ---- Formato compacto en el navegador (el respaldo JSON no cambia): cada alimento se guarda una sola vez
  // y los registros lo citan por número. Así caben muchos más años en el espacio disponible. ----
  const CAMPOS = ['nombre', 'porcion', 'kcal', 'p', 'c', 'g', 'cat', 'aid'], CLAVES = COMIDAS.map(c => c[0]);
  function empacar(d) {
    const fichas = [], num = new Map(), tramos = [];
    for (const r of d.registros) {
      const f = CAMPOS.map(k => r[k] ?? null), k = JSON.stringify(f);
      if (!num.has(k)) { num.set(k, fichas.length); fichas.push(f); }
      let t = tramos[tramos.length - 1];
      if (!t || t[0] !== r.fecha) tramos.push(t = [r.fecha, []]);
      t[1].push([r.id, num.get(k), r.cant, CLAVES.indexOf(r.comida)]);
    }
    const sesiones = Object.fromEntries(Object.entries(d.sesiones).map(([f, s]) => [f, {
      ...s, ejercicios: (s.ejercicios || []).map(e => [e.id, e.alt, e.descanso, e.rango, e.series.map(z => [z.kg, z.reps, z.ok ? 1 : 0])])
    }]));
    return { ...d, formato: 2, registros: { fichas, tramos }, sesiones };
  }
  function desempacar(g) {
    if (!g || g.formato !== 2) return g;
    const { formato, ...d } = g, { fichas, tramos } = g.registros;
    d.registros = tramos.flatMap(([fecha, filas]) => filas.map(([id, n, cant, c]) => ({ ...Object.fromEntries(CAMPOS.map((k, i) => [k, fichas[n][i]])), id, cant, fecha, comida: CLAVES[c] })));
    d.sesiones = Object.fromEntries(Object.entries(g.sesiones).map(([f, s]) => [f, {
      ...s, ejercicios: s.ejercicios.map(([id, alt, descanso, rango, series]) => ({ id, alt, descanso, rango, series: series.map(([kg, reps, ok]) => ({ kg, reps, ok: !!ok })) }))
    }]));
    return d;
  }

  let datos = inicial(), alFallar = () => {};
  function cargar() {
    let crudo = null;
    try { crudo = localStorage.getItem(CLAVE); datos = crudo ? normalizar(desempacar(JSON.parse(crudo))) : inicial(); }
    catch (e) {
      datos = inicial();
      // Si los datos no se pueden leer, se guarda una copia antes de seguir
      try { if (crudo) localStorage.setItem(CLAVE + '-danado', crudo); } catch (_) { /* sin espacio */ }
    }
    return datos;
  }
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(empacar(datos))); return true; }
    catch (e) { alFallar(e); return false; }
  }

  // ---- Consultas ----
  const totales = items => items.reduce((t, r) => { for (const k of ['kcal', 'p', 'c', 'g']) t[k] += r[k] * r.cant; return t; }, { kcal: 0, p: 0, c: 0, g: 0 });
  const delDia = (f, comida) => datos.registros.filter(r => r.fecha === f && (!comida || r.comida === comida));
  const consumo = f => totales(delDia(f)).kcal;
  /** Meta vigente en una fecha (el historial conserva las metas antiguas). */
  const metaDe = f => { const m = datos.plan.metas; for (let i = m.length - 1; i >= 0; i--) if (m[i].desde <= f) return m[i]; return m[0]; };
  const edad = () => datos.perfil.edad + Math.floor(Calc.dif(datos.perfil.fecha, Calc.hoy()) / 365.25);
  const perfil = () => ({ ...datos.perfil, edad: edad() });
  const pesoActual = () => Calc.tendencia(datos.pesos) || datos.plan.ancla.peso;

  /**
   * Seguimiento por semana (lunes a domingo) o por mes, del más reciente al más antiguo.
   * El día de hoy no entra en los promedios ni en lo planificado hasta que termina. Lo planificado usa los días de entrenamiento actuales.
   */
  function periodos(tipo, max = 12) {
    const h = Calc.hoy(), porDia = {}, inicio = datos.plan.metas[0].desde;
    datos.registros.forEach(r => (porDia[r.fecha] ||= []).push(r));
    const primera = [inicio, ...Object.keys(porDia), ...Object.keys(datos.pesos), ...Object.keys(datos.sesiones)].sort()[0];
    const ini = f => (tipo === 'mes' ? f.slice(0, 8) + '01' : Calc.lunes(f)), res = [];
    for (let desde = ini(h), hasta = h; res.length < max && hasta >= primera; hasta = Calc.sumar(desde, -1), desde = ini(hasta)) {
      const p = { desde, hasta: tipo === 'mes' ? hasta : Calc.sumar(desde, 6), actual: hasta === h, dias: 0, anotados: 0, kcal: null, p: null, meta: null, hechas: 0, plan: 0, peso: null, cambio: null };
      let k = 0, pr = 0, me = 0, ultimo = null;
      for (let f = desde; f <= hasta; f = Calc.sumar(f, 1)) {
        if (datos.pesos[f]) ultimo = f;
        const hecha = datos.sesiones[f]?.completa; if (hecha) p.hechas++;
        if (f >= inicio && datos.perfil.dias.includes(Calc.diaSemana(f)) && (f < h || hecha)) p.plan++;
        if (f === h || f < primera) continue;
        p.dias++;
        const t = porDia[f] && totales(porDia[f]);
        if (t && t.kcal > 0) { p.anotados++; k += t.kcal; pr += t.p; me += metaDe(f).kcal; }
      }
      if (p.anotados) { p.kcal = k / p.anotados; p.p = pr / p.anotados; p.meta = me / p.anotados; }
      if (ultimo) p.peso = Calc.media7(datos.pesos, ultimo).valor;
      res.push(p);
    }
    res.forEach((p, i) => { const a = res[i + 1]; if (p.peso && a?.peso) p.cambio = p.peso - a.peso; });
    return res;
  }

  // ---- CSV: separador «;» y coma decimal, como lo espera Excel en Chile ----
  const celda = v => {
    if (typeof v === 'number') return String(Math.round(v * 100) / 100).replace('.', ',');
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;       // evita que una planilla lo ejecute como fórmula
    return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const csv = filas => '\ufeff' + filas.map(f => f.map(celda).join(';')).join('\r\n');
  const NOMBRE = Object.fromEntries(COMIDAS);
  const CSV = {
    dias() {
      const porDia = {};
      datos.registros.forEach(r => (porDia[r.fecha] ||= []).push(r));
      const fechas = [...new Set([...Object.keys(porDia), ...Object.keys(datos.pesos), ...Object.keys(datos.sesiones), ...Object.keys(datos.sueno)])].sort();
      return csv([['Fecha', 'Kcal registradas', 'Meta kcal', 'Proteína (g)', 'Carbohidratos (g)', 'Grasa (g)', 'Peso (kg)', 'Media 7 días (kg)', 'Entrenamiento', 'Completado', 'Sueño'],
        ...fechas.map(f => {
          const t = porDia[f] ? totales(porDia[f]) : null, m = Calc.media7(datos.pesos, f), s = datos.sesiones[f];
          return [f, t ? t.kcal : '', datos.plan ? metaDe(f).kcal : '', t ? t.p : '', t ? t.c : '', t ? t.g : '', datos.pesos[f] ?? '', m ? m.valor : '', s ? s.nombre : '', s ? (s.completa ? 'Sí' : 'No') : '', datos.sueno[f] || ''];
        })]);
    },
    comidas: () => csv([['Fecha', 'Comida', 'Alimento', 'Porción', 'Cantidad', 'Kcal', 'Proteína (g)', 'Carbohidratos (g)', 'Grasa (g)'],
      ...[...datos.registros].sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0)).map(r => [r.fecha, NOMBRE[r.comida], r.nombre, r.porcion, r.cant, r.kcal * r.cant, r.p * r.cant, r.c * r.cant, r.g * r.cant])]),
    entrenos: () => csv([['Fecha', 'Sesión', 'Versión', 'Completada', 'Ejercicio', 'Serie', 'Carga (kg)', 'Reps, segundos o minutos', 'Hecha'],
      ...Object.keys(datos.sesiones).sort().flatMap(f => {
        const s = datos.sesiones[f], b = [f, s.nombre, s.liviana ? 'Liviana' : 'Normal', s.completa ? 'Sí' : 'No'];
        return s.tipo === 'cardio' ? [[...b, s.actividad, '', '', s.minutos, s.completa ? 'Sí' : 'No']]
          : s.ejercicios.flatMap(e => e.series.map((z, i) => [...b, Rutinas.porId[e.id].nombre, i + 1, z.kg ?? '', z.reps ?? '', z.ok ? 'Sí' : 'No']));
      })])
  };

  return {
    CLAVE, COMIDAS, NOMBRE, nuevoId, cargar, guardar, normalizar, totales, delDia, consumo, metaDe, perfil, pesoActual, periodos, CSV,
    get d() { return datos; }, reemplazar(n) { datos = normalizar(n); return guardar(); }, reiniciar() { datos = inicial(); return guardar(); },
    set alFallar(f) { alFallar = f; }
  };
})();

if (typeof module !== 'undefined') module.exports = { Estado };
