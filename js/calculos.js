/* Cálculos puros: sin DOM ni almacenamiento, para poder probarlos con Node. */
const Calc = (() => {
  const KCAL_POR_KG = 7700;
  const FACTORES = { sedentario: 1.2, ligero: 1.375, moderado: 1.55, alto: 1.725 };
  // % del peso corporal por semana
  const RITMOS = { bajar: { min: 0.25, max: 1, def: 0.5, paso: 0.05 }, ganar: { min: 0.25, max: 0.5, def: 0.25, paso: 0.05 } };
  const PROTEINA = { bajar: 2.0, mantener: 1.6, ganar: 1.8 };
  const IMC_MIN = 18.5;

  // ---- Fechas (siempre locales, formato AAAA-MM-DD) ----
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const hoy = () => iso(new Date());
  const dia = f => { const [a, m, d] = f.split('-').map(Number); return Math.round(Date.UTC(a, m - 1, d) / 864e5); };
  const desdeDia = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const sumar = (f, n) => desdeDia(dia(f) + n);
  const dif = (a, b) => dia(b) - dia(a);            // días desde a hasta b
  const diaSemana = f => (dia(f) + 3) % 7;          // 0 = lunes
  const lunes = f => sumar(f, -diaSemana(f));

  const limitar = (x, a, b) => Math.min(b, Math.max(a, x));
  const imc = (peso, cm) => peso / (cm / 100) ** 2;
  const pesoMinimo = cm => IMC_MIN * (cm / 100) ** 2;

  const tmb = ({ sexo, edad, estatura }, peso) =>
    Math.round(10 * peso + 6.25 * estatura - 5 * edad + (sexo === 'hombre' ? 5 : -161));
  const tdeeFormula = (perfil, peso) => Math.round(tmb(perfil, peso) * FACTORES[perfil.actividad]);
  const kcalDeRitmo = (peso, pct) => peso * pct / 100 * KCAL_POR_KG / 7;
  const ritmoKg = (meta, tdee) => (meta - tdee) * 7 / KCAL_POR_KG;   // kg por semana

  /** Meta inicial. `correccion` es lo aprendido en revisiones anteriores. */
  function calcularPlan(perfil, peso, correccion = 0) {
    const base = tmb(perfil, peso);
    const tdee = tdeeFormula(perfil, peso) + correccion;
    const r = RITMOS[perfil.objetivo];
    const pct = r ? limitar(perfil.ritmo || r.def, r.min, r.max) : 0;
    const ajuste = perfil.objetivo === 'bajar' ? -kcalDeRitmo(peso, pct) : perfil.objetivo === 'ganar' ? kcalDeRitmo(peso, pct) : 0;
    const ideal = Math.round((tdee + ajuste) / 10) * 10;
    const piso = Math.ceil(base / 10) * 10;
    const meta = Math.max(piso, ideal);
    return { tmb: base, tdee, ideal, meta, conPiso: ideal < piso, ritmoKg: ritmoKg(meta, tdee), ritmoPct: Math.abs(ritmoKg(meta, tdee)) / peso * 100 };
  }

  /** Rango permitido para una meta manual: nunca bajo la TMB ni fuera de los ritmos seguros. */
  function rangoMeta(base, tdee, peso) {
    const min = Math.max(base, Math.round(tdee - kcalDeRitmo(peso, RITMOS.bajar.max)));
    return { min, max: Math.max(min, Math.round(tdee + kcalDeRitmo(peso, RITMOS.ganar.max))) };
  }

  function macros(meta, peso, objetivo) {
    let p = PROTEINA[objetivo] * peso;
    const gMin = 0.6 * peso;
    let g = Math.max(gMin, meta * 0.25 / 9);
    // Si no alcanza, se ajusta dentro de los rangos permitidos
    if (p * 4 + g * 9 > meta * 0.8) { g = gMin; }
    if (p * 4 + g * 9 > meta * 0.8) { p = Math.max(1.6 * peso, (meta * 0.8 - g * 9) / 4); }
    const c = Math.max(0, (meta - p * 4 - g * 9) / 4);
    return { p: Math.round(p), g: Math.ceil(g), c: Math.round(c), pKg: p / peso, gKg: g / peso };
  }

  // ---- Peso ----
  /** Media de los pesajes de los 7 días que terminan en `fecha`. `centro` = día promedio de esos pesajes. */
  function media7(pesos, fecha) {
    let s = 0, n = 0, c = 0;
    for (let i = 0; i < 7; i++) {
      const f = sumar(fecha, -i), v = pesos[f];
      if (v) { s += v; n++; c += dia(f); }
    }
    return n ? { valor: s / n, n, centro: c / n } : null;
  }
  const ultimaFecha = pesos => Object.keys(pesos).sort().pop() || null;
  function tendencia(pesos) { const u = ultimaFecha(pesos); return u ? media7(pesos, u).valor : null; }

  function trayectoria(plan, metaActual, pesoMeta, fecha) {
    const kgSem = ritmoKg(metaActual.kcal, metaActual.tdee);
    const v = plan.ancla.peso + kgSem * dif(plan.ancla.fecha, fecha) / 7;
    if (!pesoMeta) return v;
    return kgSem < 0 ? Math.max(Math.min(pesoMeta, plan.ancla.peso), v) : kgSem > 0 ? Math.min(Math.max(pesoMeta, plan.ancla.peso), v) : v;
  }

  // ---- Revisión de 14 días ----
  const DIAS_REVISION = 14, MIN_DIAS_COMIDA = 10, MIN_PESAJES = 3, TOLERANCIA = 0.1;

  /**
   * Compara el cambio real de la media móvil con el esperado según lo registrado.
   * `consumo(fecha)` devuelve kcal registradas (0 si no hay registro).
   * Nunca aplica cambios: sólo devuelve una propuesta.
   */
  function revisar({ hoy: h, pesos, consumo, plan, perfil }) {
    const meta = plan.metas[plan.metas.length - 1];
    const faltan = DIAS_REVISION - dif(plan.ultimaRevision, h);
    if (faltan > 0) return { estado: 'espera', faltan };

    // Días cerrados: los 14 anteriores a hoy. Un día muy bajo se toma como registro incompleto.
    const kcal = [];
    let incompletos = 0;
    for (let i = 1; i <= DIAS_REVISION; i++) {
      const k = consumo(sumar(h, -i));
      if (k >= meta.kcal * 0.5) kcal.push(k); else if (k > 0) incompletos++;
    }
    const fin = media7(pesos, h);
    // Inicio: hace 14 días o, si aún no había pesajes suficientes, el primer día que los tenga.
    let ini = null;
    for (let i = DIAS_REVISION; i >= 5; i--) {
      const m = media7(pesos, sumar(h, -i));
      if (m && m.n >= MIN_PESAJES) { ini = m; break; }
    }
    const dias = ini && fin ? fin.centro - ini.centro : 0;
    const pesoOk = fin && fin.n >= MIN_PESAJES && ini && dias >= 6;
    if (kcal.length < MIN_DIAS_COMIDA || !pesoOk)
      return { estado: 'faltan-datos', diasComida: kcal.length, minDias: MIN_DIAS_COMIDA, incompletos, pesoOk: !!pesoOk, pesajes: fin ? fin.n : 0 };

    const promedio = kcal.reduce((a, b) => a + b, 0) / kcal.length;
    const real = (fin.valor - ini.valor) / dias * 7;                 // kg/semana
    const esperado = ritmoKg(promedio, meta.tdee);
    const objetivo = ritmoKg(meta.kcal, meta.tdee);
    const tdeeReal = promedio - real * KCAL_POR_KG / 7;
    const base = tmb(perfil, fin.valor);
    const r = { promedio, real, esperado, objetivo, tdeeReal, tdee: meta.tdee, meta: meta.kcal, tmb: base, diasComida: kcal.length, cambioKg: fin.valor - ini.valor };

    if (perfil.objetivo === 'bajar' && ((perfil.pesoMeta && fin.valor <= perfil.pesoMeta) || imc(fin.valor, perfil.estatura) < IMC_MIN))
      return { ...r, estado: 'objetivo-logrado' };
    if (perfil.objetivo === 'ganar' && perfil.pesoMeta && fin.valor >= perfil.pesoMeta) return { ...r, estado: 'objetivo-logrado' };

    if (Math.abs(real - objetivo) < TOLERANCIA) return { ...r, estado: 'en-linea' };

    const crudo = tdeeReal + (meta.kcal - meta.tdee) - meta.kcal;    // = tdeeReal - tdee
    // Lo registrado ya explica la desviación, o el ajuste iría en sentido contrario: la meta no es el problema.
    if (Math.abs(crudo) < 75 || Math.sign(crudo) !== Math.sign(objetivo - real)) return { ...r, estado: 'explicado' };

    let cambio = Math.sign(crudo) * limitar(Math.round(Math.abs(crudo) / 50) * 50, 100, 200);
    if (cambio < 0 && meta.kcal + cambio < base) {
      cambio = -Math.floor((meta.kcal - base) / 10) * 10;
      if (cambio > -100) return { ...r, estado: 'piso' };
    }
    return { ...r, estado: 'propuesta', cambio, nueva: meta.kcal + cambio };
  }

  // ---- Entrenamiento ----
  /** Sugerencia para la próxima vez según las últimas series completas de ese ejercicio. */
  function progresion(prev, ej, rango) {
    if (!prev) return { tipo: 'nuevo', kg: null, texto: ej.tipo === 'carga' ? 'Primera vez: elige una carga con la que te queden 2 o 3 repeticiones de reserva.' : 'Primera vez: hazlo con técnica cómoda y anota lo que logres.' };
    const [min, max] = rango, u = ej.tipo === 'tiempo' ? 's' : 'reps';
    const hechas = prev.series.filter(s => s.ok && s.reps > 0);
    if (!hechas.length) return progresion(null, ej, rango);
    const completa = hechas.length >= prev.series.length;
    const kg = Math.max(...hechas.map(s => s.kg || 0));
    // La carga debe ser pareja: una serie más liviana no cuenta como completada a la carga máxima
    const pareja = hechas.every(s => (s.kg || 0) >= kg);
    if (completa && pareja && hechas.every(s => s.reps >= max)) {
      if (ej.tipo === 'carga' && kg > 0) return { tipo: 'subir', kg: kg + ej.paso, reps: min, texto: `Completaste todas las series en el rango alto. Prueba ${coma(kg + ej.paso)} kg y vuelve a ${min} ${u}.` };
      return { tipo: 'subir', kg: kg || null, reps: max + (u === 's' ? 5 : 2), texto: `Completaste todas las series en el rango alto. Prueba ${max + (u === 's' ? 5 : 2)} ${u} o baja más lento.` };
    }
    if (hechas.every(s => s.reps < min)) {
      if (ej.tipo === 'carga' && kg > ej.paso) return { tipo: 'bajar', kg: kg - ej.paso, reps: min, texto: `Quedaste bajo el rango. Prueba ${coma(kg - ej.paso)} kg para trabajar cómodo.` };
      return { tipo: 'mantener', kg: kg || null, reps: min, texto: `Repite igual y busca llegar a ${min} ${u}, o usa la alternativa.` };
    }
    return { tipo: 'mantener', kg: kg || null, reps: Math.min(max, Math.min(...hechas.map(s => s.reps)) + 1), texto: `Mantén ${kg ? coma(kg) + ' kg' : 'la variante'} y busca 1 ${u === 's' ? 'tramo de 5 s' : 'repetición'} más por serie.` };
  }
  const coma = n => String(Math.round(n * 10) / 10).replace('.', ',');

  /** ¿Conviene una sesión más liviana hoy? Sólo reduce, nunca agrega ejercicio. */
  function modular({ kcalAyer, metaAyer, sueno }) {
    const motivos = [];
    if (kcalAyer > 0 && kcalAyer < metaAyer * 0.7) motivos.push('ingesta');
    if (sueno === 'mal') motivos.push('sueno');
    return { liviana: motivos.length > 0, motivos };
  }

  return { KCAL_POR_KG, FACTORES, RITMOS, IMC_MIN, iso, hoy, dia, sumar, dif, diaSemana, lunes, limitar, imc, pesoMinimo, tmb, tdeeFormula, kcalDeRitmo, ritmoKg, calcularPlan, rangoMeta, macros, media7, ultimaFecha, tendencia, trayectoria, revisar, progresion, modular, coma, DIAS_REVISION };
})();

if (typeof module !== 'undefined') module.exports = { Calc };
