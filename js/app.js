/* Interfaz. Cada vista devuelve HTML; las acciones se despachan por data-a. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const D = () => Estado.d, { COMIDAS, NOMBRE } = Estado, hoy = Calc.hoy;
  const vista = $('#vista'), nav = $('#nav'), hoja = $('#hoja'), dlg = $('#confirmar'), aviso = $('#aviso'), descanso = $('#descanso');

  // ---- Formato ----
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ent = n => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+$)/g, '.').replace(/^/, Math.round(n) < 0 ? '−' : '');
  const dec = (n, d = 1) => (n < 0 && Math.abs(n) >= 0.5 / 10 ** d ? '−' : '') + Math.abs(n).toFixed(d).replace('.', ',');
  const sig = (n, d = 2) => (n > 0 && n >= 0.5 / 10 ** d ? '+' : '') + dec(n, d);
  const cantidad = n => String(+n.toFixed(2)).replace('.', ',');
  /** Lee números escritos con coma o punto; en enteros, «1.850» es mil ochocientos cincuenta. */
  const leer = (s, entero) => {
    s = String(s ?? '').trim().replace(/\s/g, '');
    if (entero && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    s = s.replace(',', '.');
    return /^\d*\.?\d+$|^\d+\.$/.test(s) ? Number(s) : NaN;
  };
  const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'], DC = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const larga = f => `${DIAS[Calc.diaSemana(f)]} ${+f.slice(8)} de ${MES[+f.slice(5, 7) - 1]}`;
  const relativa = f => ({ 0: 'Hoy', 1: 'Ayer', '-1': 'Mañana' }[Calc.dif(f, hoy())] || larga(f));
  const mayus = s => s[0].toUpperCase() + s.slice(1);
  const I = (d, t = 22) => `<svg class="ico" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    hoy: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>', comidas: '<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 12.5V21M17 21v-7c-2 0-3-2-3-5s1.5-6 3-6z"/>',
    peso: '<path d="M3 17l5-5 4 3 8-9"/><path d="M15 6h5v5"/>', entreno: '<path d="M3 9v6M6.5 6v12M17.5 6v12M21 9v6M6.5 12h11"/>', mas: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    mas1: '<path d="M12 5v14M5 12h14"/>', menos: '<path d="M5 12h14"/>', izq: '<path d="M15 5l-7 7 7 7"/>', der: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', repetir: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>'
  };
  const LUGAR = { casa: 'Casa sin equipo', mancuernas: 'Casa con mancuernas', gimnasio: 'Gimnasio' };
  const ACT = { sedentario: ['Sedentario', 'Sentado casi todo el día'], ligero: ['Ligero', 'Caminas algo o estás de pie a ratos'], moderado: ['Moderado', 'En movimiento buena parte del día'], alto: ['Alto', 'Trabajo físico'] };
  const OBJ = { bajar: 'Bajar grasa', mantener: 'Mantener', ganar: 'Ganar masa muscular' };

  const ui = { periodo: 'semana', vista: 'hoy', fecha: hoy(), dia: null, version: null, rango: 90, h: null, asis: null, pesajes: 10 };
  let ultimoHoy = hoy();

  // ---- Piezas ----
  const opciones = (nombre, ops, val) => `<div class="ops">${ops.map(([v, t, s]) => `<label class="op"><input type="radio" name="${nombre}" value="${v}" ${String(val) === String(v) ? 'checked' : ''}><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></label>`).join('')}</div>`;
  const campo = (id, et, val, extra = '', suf = '') => `<label class="campo" for="${id}"><span>${et}</span><span class="caja"><input id="${id}" name="${id}" value="${esc(val ?? '')}" autocomplete="off" ${extra}>${suf ? `<i>${suf}</i>` : ''}</span></label>`;
  const DEC = 'inputmode="decimal"', INT = 'inputmode="numeric"';
  const barra = (v, m) => `<div class="barra"><i style="width:${Calc.limitar(m ? v / m * 100 : 0, 0, 100)}%"></i></div>`;
  const bmacro = (et, v, m) => `<div class="macro"><span>${et}</span><b>${ent(v)} <small>/ ${ent(m)} g</small></b>${barra(v, m)}</div>`;

  function avisar(texto, deshacer) {
    clearTimeout(avisar.t);
    (hoja.open ? hoja : document.body).append(aviso);
    aviso.innerHTML = `<span>${esc(texto)}</span>${deshacer ? '<button type="button" data-a="deshacer">Deshacer</button>' : ''}`;
    avisar.f = deshacer; aviso.classList.add('ver');
    avisar.t = setTimeout(() => aviso.classList.remove('ver'), deshacer ? 6000 : 3500);
  }
  Estado.alFallar = () => avisar('No se pudo guardar en este navegador. Guarda un respaldo desde Más.');
  const guardar = () => Estado.guardar();

  function preguntar(titulo, texto, ok = 'Confirmar') {
    dlg.innerHTML = `<form method="dialog"><h2 id="conf-titulo">${esc(titulo)}</h2><p>${esc(texto)}</p><div class="fila"><button value="no" class="b2">Cancelar</button><button value="si" class="b1">${esc(ok)}</button></div></form>`;
    dlg.returnValue = 'no'; dlg.showModal();
    return new Promise(r => dlg.addEventListener('close', () => r(dlg.returnValue === 'si'), { once: true }));
  }
  function abrirHoja(html) { if (!hoja.open) { hoja.innerHTML = html; hoja.showModal(); } else hoja.innerHTML = html; }
  const cerrarHoja = () => hoja.open && hoja.close();
  hoja.addEventListener('close', () => { ui.h = null; document.body.append(aviso); pintar(); });
  hoja.addEventListener('click', e => { if (e.target === hoja) cerrarHoja(); });
  const cab = t => `<header class="hcab"><h2 id="hoja-titulo">${esc(t)}</h2><button type="button" class="redondo" data-a="cerrar" aria-label="Cerrar">${I(IC.x)}</button></header>`;

  // ---- Configuración inicial y edición ----
  const PASOS = { inicio: ['aviso', 'datos', 'objetivo', 'entreno', 'resultado'], cuerpo: ['datos', 'objetivo', 'resultado'], entreno: ['entreno'] };
  function abrirAsistente(modo) {
    const p = D().perfil ? Estado.perfil() : null, u = Calc.ultimaFecha(D().pesos);
    ui.asis = { modo, i: modo === 'inicio' && D().aviso ? 1 : 0, error: '', b: p ? { ...p, peso: Estado.pesoActual(), zonas: [...p.zonas], dias: [...p.dias] }
      : { sexo: '', edad: '', estatura: '', peso: u ? D().pesos[u] : '', actividad: '', objetivo: '', ritmo: null, pesoMeta: null, dias: [0, 2, 4], minutos: 45, lugar: '', nivel: '', limitaciones: '', zonas: [] } };
    pintar(); scrollTo(0, 0);
  }
  const planBorrador = b => Calc.calcularPlan(b, b.peso, D().perfil && D().perfil.actividad === b.actividad && D().plan ? D().plan.correccion : 0);

  function ritmoHtml(b) {
    const r = Calc.RITMOS[b.objetivo];
    if (!r) return '<p class="nota">La meta será igual a tu gasto estimado.</p>';
    const v = Calc.limitar(b.ritmo || r.def, r.min, r.max), pl = planBorrador({ ...b, ritmo: v });
    return `<label class="campo" for="ritmo"><span>Ritmo por semana: <b>${dec(v, 2)} % del peso, unos ${dec(b.peso * v / 100, 2)} kg</b></span>
      <input type="range" id="ritmo" min="${r.min}" max="${r.max}" step="${r.paso}" value="${v}"></label>
      <div class="extremos"><span>Más gradual</span><span>Límite seguro</span></div>
      <p class="nota">Meta resultante: <b>${ent(pl.meta)} kcal al día</b>.${pl.conPiso ? ` Este ritmo pediría comer menos que tu TMB, así que la meta queda en ese piso y el ritmo esperado será de unos ${dec(pl.ritmoPct, 2)} % por semana.` : ''}</p>`;
  }
  function limitacionesHtml(b) {
    const det = Rutinas.zonasDeTexto(b.limitaciones), nom = Rutinas.nombradosEnTexto(b.limitaciones).map(i => Rutinas.porId[i].nombre);
    return `<fieldset><legend>Zonas a cuidar</legend><div class="chips">${Object.entries(Rutinas.ZONAS).map(([z, t]) => `<label class="chip"><input type="checkbox" name="zonas" value="${z}" ${det.includes(z) || b.zonas.includes(z) ? 'checked' : ''} ${det.includes(z) ? 'disabled' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
      ${nom.length ? `<p class="nota">También se excluye por nombre: ${esc(nom.join(', '))}.</p>` : ''}
      ${b.limitaciones.trim() && !det.length && !nom.length ? '<p class="nota">No reconocí una zona ni un ejercicio en el texto. Si algo te molesta, marca la zona aquí arriba.</p>' : '<p class="nota">Se dejan fuera los ejercicios que cargan esas zonas. Si tienes dolor o una lesión, consulta antes a un profesional.</p>'}`;
  }
  function numeros(pl, b) {
    const m = Calc.macros(pl.meta, b.peso, b.objetivo), aj = pl.meta - pl.tdee;
    const f = (t, v, d) => `<div class="num"><dt>${t}</dt><dd>${v}</dd><p>${d}</p></div>`;
    return `<dl class="nums">
      ${f('Metabolismo basal (TMB)', `${ent(pl.tmb)} kcal`, 'Lo que tu cuerpo usa en reposo. Fórmula Mifflin-St Jeor con tu sexo, edad, estatura y peso.')}
      ${f('Gasto total (TDEE)', `${ent(pl.tdee)} kcal`, `TMB × ${String(Calc.FACTORES[b.actividad]).replace('.', ',')}, el factor de tu nivel de actividad${pl.corr ? `, ${pl.corr > 0 ? 'más' : 'menos'} ${ent(Math.abs(pl.corr))} kcal aprendidas de tus datos` : ''}.`)}
      ${f('Meta diaria', `${ent(pl.meta)} kcal`, Math.abs(aj) < 10 ? 'Igual al gasto total, para mantener tu peso.' : `Gasto total ${aj < 0 ? 'menos' : 'más'} ${ent(Math.abs(aj))} kcal, para ${aj < 0 ? 'bajar' : 'subir'} unos ${dec(Math.abs(Calc.ritmoKg(pl.meta, pl.tdee)), 2)} kg por semana.${pl.conPiso ? ' Está en el piso de seguridad: tu TMB.' : ''}`)}
      ${f('Proteína', `${m.p} g`, `${dec(m.pKg)} g por kilo de peso, para cuidar el músculo.`)}
      ${f('Grasa', `${m.g} g`, `${dec(m.gKg)} g por kilo; el mínimo es 0,6 g.`)}
      ${f('Carbohidratos', `${m.c} g`, 'Las calorías que quedan después de proteína y grasa.')}
    </dl>`;
  }
  const cuerpoCambio = (a, b) => ['sexo', 'edad', 'estatura', 'actividad', 'objetivo', 'ritmo', 'pesoMeta'].some(k => a[k] !== b[k]);

  function vAsistente() {
    const { modo, i, b, error } = ui.asis, pasos = PASOS[modo], p = pasos[i];
    const T = { aviso: 'Antes de empezar', datos: 'Tus datos', objetivo: 'Tu objetivo', entreno: 'Tu entrenamiento', resultado: 'Tu punto de partida' };
    const C = {
      aviso: () => `<p class="grande">Esta app es una herramienta de estimación. No reemplaza la indicación de un médico o nutricionista.</p>
        <p>Consulta a un profesional antes de usarla si estás embarazada o amamantando, tienes una enfermedad crónica, tomas medicamentos que afectan tu peso, o tienes o has tenido un trastorno de la conducta alimentaria.</p>
        <p>Tus datos quedan sólo en este navegador. No se envían a ningún servidor.</p>
        <label class="acepto"><input type="checkbox" id="acepto" ${D().aviso ? 'checked' : ''}><span>Entiendo que los números son estimaciones</span></label>`,
      datos: () => `<fieldset><legend>Sexo</legend>${opciones('sexo', [['mujer', 'Mujer'], ['hombre', 'Hombre']], b.sexo)}<p class="nota">La fórmula de metabolismo usa el sexo biológico.</p></fieldset>
        <div class="tres">${campo('edad', 'Edad', b.edad, INT, 'años')}${campo('estatura', 'Estatura', b.estatura && cantidad(+b.estatura), DEC, 'cm')}${modo === 'inicio' ? campo('peso', 'Peso actual', b.peso && cantidad(+b.peso), DEC, 'kg') : ''}</div>
        <fieldset><legend>Actividad diaria, sin contar entrenamientos</legend>${opciones('actividad', Object.entries(ACT).map(([k, v]) => [k, ...v]), b.actividad)}</fieldset>`,
      objetivo: () => `<fieldset><legend>¿Qué buscas?</legend>${opciones('objetivo', Object.entries(OBJ), b.objetivo)}</fieldset>
        <div id="ritmo-caja">${b.objetivo ? ritmoHtml(b) : ''}</div>
        <div id="meta-caja" ${b.objetivo && b.objetivo !== 'mantener' ? '' : 'hidden'}>${campo('pesoMeta', 'Peso al que quieres llegar (opcional)', b.pesoMeta && cantidad(b.pesoMeta), DEC, 'kg')}</div>`,
      entreno: () => `<fieldset><legend>Días en que puedes entrenar (elige de 2 a 6)</legend><div class="chips dias">${DC.map((d, k) => `<label class="chip"><input type="checkbox" name="dias" value="${k}" ${b.dias.includes(k) ? 'checked' : ''}><span>${d}</span></label>`).join('')}</div></fieldset>
        <fieldset><legend>Minutos por sesión</legend><div class="chips">${[20, 30, 45, 60, 75, 90].map(m => `<label class="chip"><input type="radio" name="minutos" value="${m}" ${b.minutos === m ? 'checked' : ''}><span>${m}</span></label>`).join('')}</div></fieldset>
        <fieldset><legend>Lugar</legend>${opciones('lugar', Object.entries(LUGAR), b.lugar)}</fieldset>
        <fieldset><legend>Nivel</legend>${opciones('nivel', [['principiante', 'Principiante', 'Menos de 6 meses seguidos'], ['intermedio', 'Intermedio', 'De 6 meses a 2 años'], ['avanzado', 'Avanzado', 'Más de 2 años constantes']], b.nivel)}</fieldset>
        <label class="campo" for="limitaciones"><span>Lesiones o limitaciones (opcional)</span><textarea id="limitaciones" rows="2" maxlength="500" placeholder="Por ejemplo: dolor de rodilla, no puedo hacer dominadas">${esc(b.limitaciones)}</textarea></label>
        <div id="limit-caja">${limitacionesHtml(b)}</div>`,
      resultado: () => `<p>Son estimaciones para empezar. Cada 14 días la app las compara con tu peso real y te propone un ajuste si hace falta.</p>${numeros({ ...planBorrador(b), corr: D().perfil && D().perfil.actividad === b.actividad && D().plan ? D().plan.correccion : 0 }, b)}`
    }[p]();
    const fin = i === pasos.length - 1;
    return `<section class="asis"><header class="banda"><div class="ancho"><div class="pasos" role="img" aria-label="Paso ${i + 1} de ${pasos.length}">${pasos.map((_, k) => `<i class="${k <= i ? 'si' : ''}"></i>`).join('')}</div><h1>${T[p]}</h1></div></header>
      <form class="ancho cuerpo" id="asis" novalidate>${C}<p class="error" role="alert">${esc(error)}</p>
      <div class="fila">${i > 0 || modo !== 'inicio' ? `<button type="button" class="b2" data-a="atras">${i ? 'Atrás' : 'Cancelar'}</button>` : ''}<button class="b1" type="submit">${fin ? (modo === 'inicio' ? 'Empezar' : 'Guardar') : 'Continuar'}</button></div>
      ${modo === 'inicio' && i === 0 ? '<button type="button" class="enlace" data-a="importar">Ya tengo un respaldo: importarlo</button>' : ''}</form></section>`;
  }
  function leerPaso() {
    const { b, i, modo } = ui.asis, p = PASOS[modo][i], r = n => $(`#asis [name=${n}]:checked`)?.value || '';
    if (p === 'datos') {
      b.sexo = r('sexo'); b.actividad = r('actividad');
      b.edad = leer($('#edad').value, true) || ''; let e = leer($('#estatura').value) || ''; if (e && e < 3) e = Math.round(e * 100); b.estatura = e;
      if ($('#peso')) b.peso = leer($('#peso').value) || '';
    }
    if (p === 'objetivo') { b.objetivo = r('objetivo'); const rr = Calc.RITMOS[b.objetivo]; b.ritmo = rr ? Calc.limitar(+($('#ritmo')?.value || rr.def), rr.min, rr.max) : 0; const c = $('#pesoMeta').value.trim(); b.pesoMeta = b.objetivo === 'mantener' || !c ? null : leer(c); }
    if (p === 'entreno') { b.dias = $$('[name=dias]:checked').map(x => +x.value); b.minutos = +r('minutos') || b.minutos; b.lugar = r('lugar'); b.nivel = r('nivel'); b.limitaciones = $('#limitaciones').value; b.zonas = $$('[name=zonas]:checked:not(:disabled)').map(x => x.value); }
  }
  function validarPaso() {
    const { b, i, modo } = ui.asis, p = PASOS[modo][i];
    if (p === 'aviso' && !$('#acepto').checked) return 'Marca la casilla para continuar.';
    if (p === 'datos') {
      if (!b.sexo) return 'Elige el sexo para la fórmula.';
      if (b.edad && b.edad < 18) return 'Esta app está pensada para mayores de 18 años. Antes de esa edad, estas metas las define un profesional.';
      if (!(b.edad <= 100)|| !b.edad || !Number.isInteger(b.edad)) return 'Escribe tu edad en años cumplidos.';
      if (!(b.estatura >= 120 && b.estatura <= 230)) return 'Escribe tu estatura en centímetros, entre 120 y 230.';
      if (!(b.peso >= 30 && b.peso <= 350)) return 'Escribe tu peso en kilos, entre 30 y 350.';
      if (!b.actividad) return 'Elige tu nivel de actividad.';
    }
    if (p === 'objetivo') {
      const min = Calc.pesoMinimo(b.estatura);
      if (!b.objetivo) return 'Elige un objetivo.';
      if (b.objetivo === 'bajar' && b.peso <= min) return 'Para tu estatura, tu peso ya está en el límite bajo del rango de referencia. Elige mantener o ganar, y consulta a un profesional si quieres bajar.';
      if (b.pesoMeta !== null) {
        if (Number.isNaN(b.pesoMeta) || b.pesoMeta > 350) return 'Revisa el peso objetivo: debe ser un número en kilos.';
        if (b.objetivo === 'bajar' && b.pesoMeta < min) return `Para tu estatura, el peso objetivo más bajo que permite la app es ${dec(Math.ceil(min * 10) / 10)} kg.`;
        if (b.objetivo === 'bajar' && b.pesoMeta >= b.peso) return 'Para bajar, el peso objetivo debe ser menor que el actual.';
        if (b.objetivo === 'ganar' && b.pesoMeta <= b.peso) return 'Para ganar, el peso objetivo debe ser mayor que el actual.';
      }
    }
    if (p === 'entreno') { if (b.dias.length < 2 || b.dias.length > 6) return 'Elige entre 2 y 6 días.'; if (!b.lugar) return 'Elige dónde entrenas.'; if (!b.nivel) return 'Elige tu nivel.'; }
    return '';
  }
  function nuevaMeta(kcal, tdee, motivo) {
    const pl = D().plan; pl.metas = pl.metas.filter(m => m.desde !== hoy()); pl.metas.push({ desde: hoy(), kcal, tdee, motivo });
  }
  function siguientePaso() {
    leerPaso(); const a = ui.asis; a.error = validarPaso();
    if (a.error) { $('.asis .error').textContent = a.error; $('.asis .error').scrollIntoView({ block: 'center' }); return; }
    if (PASOS[a.modo][a.i] === 'aviso') { D().aviso = true; guardar(); }
    if (a.i < PASOS[a.modo].length - 1) { a.i++; pintar(); scrollTo(0, 0); return; }
    const { peso, ...per } = a.b, viejo = D().perfil ? Estado.perfil() : null, d = D();
    per.fecha = hoy();
    if (!viejo || cuerpoCambio(viejo, per)) {
      const corr = viejo && viejo.actividad === per.actividad ? d.plan.correccion : 0, pl = Calc.calcularPlan(per, peso, corr);
      if (!viejo) d.pesos[hoy()] = Math.round(peso * 10) / 10;
      d.plan ||= { metas: [], revisiones: [] };
      Object.assign(d.plan, { ancla: { fecha: hoy(), peso }, correccion: corr, ultimaRevision: hoy() });
      d.perfil = per; nuevaMeta(pl.meta, pl.tdee, viejo ? 'Cambio de datos u objetivo' : 'Estimación inicial');
    }
    d.perfil = per; ui.asis = null; ui.dia = null; ui.version = null; guardar();
    if (a.modo === 'inicio' && navigator.storage?.persist) navigator.storage.persist().catch(() => {});
    ir(a.modo === 'inicio' ? 'hoy' : a.modo === 'entreno' ? 'entreno' : 'mas'); avisar(a.modo === 'inicio' ? 'Listo. Puedes registrar tu primera comida.' : 'Cambios guardados.');
  }

  // ---- Hoy ----
  const macrosDe = f => Calc.macros(Estado.metaDe(f).kcal, Estado.pesoActual(), D().perfil.objetivo);
  function arco(k, meta) {
    const L = Math.PI * 120, x = Calc.limitar(k / meta, 0, 1), dif = meta - k;
    return `<div class="arco"><svg viewBox="0 0 280 156" aria-hidden="true"><path d="M20 146a120 120 0 0 1 240 0" class="a0"/>${x > 0 ? `<path d="M20 146a120 120 0 0 1 240 0" class="a1" stroke-dasharray="${L * x} ${L * 2}"/>` : ''}</svg>
      <div><strong>${ent(Math.abs(dif))}</strong><span>${Math.round(dif) >= 0 ? 'kcal restantes' : 'kcal sobre la meta'}</span></div></div><p class="arco-pie">${ent(k)} registradas de ${ent(meta)}</p>`;
  }
  function vHoy() {
    const h = hoy(), t = Estado.totales(Estado.delDia(h)), meta = Estado.metaDe(h).kcal, m = macrosDe(h);
    return `<header class="banda heroe"><div class="ancho"><h1>${mayus(larga(h))}</h1><div class="hgrid"><div>${arco(t.kcal, meta)}</div><div class="macros">${bmacro('Proteína', t.p, m.p)}${bmacro('Carbohidratos', t.c, m.c)}${bmacro('Grasa', t.g, m.g)}</div></div>
      <button class="b1 claro" data-a="agregar" data-c="${comidaPorHora()}">${I(IC.mas1)} Registrar comida</button></div></header>
      <div class="ancho cuerpo">${tarjetaRevision(true)}${pesajeHoy()}${tarjetaSesionHoy()}${tarjetaRespaldo()}${semana()}</div>`;
  }
  const pesajeHoy = () => (D().pesos[hoy()] ? '' : `<section><h2>Peso de hoy</h2><form class="enlinea" data-f="peso"><input name="fecha" type="hidden" value="${hoy()}">${campo('peso-hoy', 'Peso en kilos (opcional)', '', DEC, 'kg')}<button class="b2">Guardar</button></form></section>`);
  function semanaEntreno() {
    const l = Calc.lunes(hoy()); let hechas = 0;
    for (let i = 0; i < 7; i++) if (D().sesiones[Calc.sumar(l, i)]?.completa) hechas++;
    return { hechas, plan: D().perfil.dias.length };
  }
  function semana() {
    const h = hoy(), dias = Array.from({ length: 7 }, (_, i) => Calc.sumar(h, i - 6)), k = dias.map(Estado.consumo), cerr = k.slice(0, 6).filter(x => x > 0);
    const prom = cerr.length ? cerr.reduce((a, b) => a + b, 0) / cerr.length : null, meta = Estado.metaDe(h).kcal, tope = Math.max(meta * 1.15, ...k), e = semanaEntreno();
    const u = Calc.ultimaFecha(D().pesos), t = u && Calc.media7(D().pesos, u), a = u && Calc.media7(D().pesos, Calc.sumar(u, -7));
    const base = Calc.tmb(Estado.perfil(), Estado.pesoActual()), bajo = cerr.length >= 4 && prom < base;
    return `<section><h2>Últimos 7 días</h2>
      <div class="tri"><div><b>${prom ? ent(prom) : '–'}</b><span>kcal promedio en ${cerr.length} ${cerr.length === 1 ? 'día registrado' : 'días registrados'} antes de hoy</span></div>
      <div><b>${e.hechas} de ${e.plan}</b><span>sesiones hechas esta semana, desde el lunes</span></div>
      <div><b>${t ? dec(t.valor) + ' kg' : '–'}</b><span>${t && a ? `tendencia de peso, ${sig(t.valor - a.valor)} kg en 7 días` : 'tendencia de peso'}</span></div></div>
      <div class="cols" role="img" aria-label="${dias.map((f, i) => `${relativa(f)}: ${k[i] ? ent(k[i]) + ' kcal' : 'sin registro'}`).join('; ')}"><div class="cmeta" style="bottom:calc(24px + (100% - 48px) * ${meta / tope})"><span>Meta ${ent(meta)}</span></div>
      ${dias.map((f, i) => `<div class="col"><em>${k[i] ? ent(k[i]) : ''}</em><div style="height:${k[i] / tope * 100}%"></div><span>${f === h ? 'Hoy' : DC[Calc.diaSemana(f)]}</span></div>`).join('')}</div>
      ${bajo ? '<p class="nota">Tu promedio registrado está por debajo de tu metabolismo basal. Si no te faltó anotar, conviene acercarte a tu meta; si te cuesta, coméntalo con un profesional.</p>' : ''}<button class="b2" data-a="ir" data-v="seguimiento">Ver por semana y mes</button></section>`;
  }

  // ---- Seguimiento ----
  function vSeguimiento() {
    const mes = ui.periodo === 'mes', l = Estado.periodos(ui.periodo), per = D().perfil;
    const dia = f => `${+f.slice(8)} ${MES[+f.slice(5, 7) - 1].slice(0, 3)}`;
    const titulo = p => (mes ? mayus(`${MES[+p.desde.slice(5, 7) - 1]} ${p.desde.slice(0, 4)}`) : p.actual ? 'Esta semana' : `${dia(p.desde)} al ${dia(p.hasta)}`);
    const fila = (n, v, d) => `<div><dt>${n}</dt><dd>${v}<small>${d}</small></dd></div>`;
    const ficha = p => `<section><h2>${titulo(p)}</h2><dl class="seg">
      ${fila('Comida', p.kcal ? `${ent(p.kcal)} kcal al día` : 'Sin registros', p.kcal ? `Meta ${ent(p.meta)}. ${p.anotados} de ${p.dias} días anotados` : '')}
      ${p.kcal ? fila('Proteína', `${ent(p.p)} g al día`, `Meta ${ent(Calc.macros(p.meta, p.peso || Estado.pesoActual(), per.objetivo).p)} g`) : ''}
      ${fila('Entrenamiento', p.plan && p.hechas <= p.plan ? `${p.hechas} de ${p.plan} sesiones` : `${p.hechas} ${p.hechas === 1 ? 'sesión' : 'sesiones'}`, p.hechas > p.plan && p.plan ? `Tenías ${p.plan} en el plan` : '')}
      ${fila('Peso', p.peso ? `${dec(p.peso)} kg` : 'Sin pesajes', p.cambio == null ? '' : `${sig(p.cambio, 1)} kg respecto ${mes ? 'del mes' : 'de la semana'} anterior`)}</dl></section>`;
    return `<header class="banda"><div class="ancho"><h1>Seguimiento</h1><p>Cómo va tu comida, tu entrenamiento y tu peso. Los promedios usan sólo los días anotados y no cuentan hoy, que aún no termina.</p>
      </div></header><div class="ancho cuerpo"><div class="chips">${[['semana', 'Por semana'], ['mes', 'Por mes']].map(([v, t]) => `<label class="chip"><input type="radio" name="periodo" value="${v}" ${ui.periodo === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
      ${l.map(ficha).join('')}<section><p class="nota">Las sesiones planificadas se cuentan con tus días de entrenamiento actuales. Para ver el detalle completo, exporta el historial desde Más.</p></section></div>`;
  }

  // ---- Comidas ----
  const comidaPorHora = () => { const h = new Date().getHours(); return h < 11 ? 'desayuno' : h < 16 ? 'almuerzo' : h < 20 ? 'once' : 'cena'; };
  const navFecha = () => `<div class="nfecha"><button class="redondo" data-a="fecha" data-n="-1" aria-label="Día anterior">${I(IC.izq)}</button><h1>${mayus(relativa(ui.fecha))}</h1><button class="redondo" data-a="fecha" data-n="1" aria-label="Día siguiente" ${ui.fecha >= hoy() ? 'disabled' : ''}>${I(IC.der)}</button></div>`;
  function vComidas() {
    const f = ui.fecha, t = Estado.totales(Estado.delDia(f)), meta = Estado.metaDe(f).kcal, m = macrosDe(f), ayer = Calc.sumar(f, -1);
    return `<header class="banda"><div class="ancho">${navFecha()}<div class="resumen"><p><b>${ent(t.kcal)}</b> de ${ent(meta)} kcal</p>${barra(t.kcal, meta)}</div><div class="macros fila3">${bmacro('Proteína', t.p, m.p)}${bmacro('Carbohidratos', t.c, m.c)}${bmacro('Grasa', t.g, m.g)}</div></div></header>
      <div class="ancho cuerpo">${COMIDAS.map(([c, n]) => {
        const it = Estado.delDia(f, c), prev = Estado.delDia(ayer, c), s = Estado.totales(it);
        return `<section class="comida"><div class="ctit"><h2>${n}</h2><span>${it.length ? `${ent(s.kcal)} kcal` : ''}</span><button class="redondo lleno" data-a="agregar" data-c="${c}" aria-label="Agregar a ${n}">${I(IC.mas1)}</button></div>
          ${it.length ? `<ul class="lista">${it.map(r => `<li><button data-a="editar-reg" data-id="${esc(r.id)}"><span><b>${esc(r.nombre)}</b><small>${cantidad(r.cant)} × ${esc(r.porcion)}</small></span><em>${ent(r.kcal * r.cant)}</em></button></li>`).join('')}</ul><button class="enlace" data-a="guardar-frec" data-c="${c}">Guardar como comida frecuente</button>` : ''}
          ${!it.length && prev.length ? `<button class="repetir" data-a="repetir" data-c="${c}">${I(IC.repetir)}<span><b>Repetir ${f === hoy() ? 'la de ayer' : 'la del día anterior'}</b><small>${esc(prev.map(r => r.nombre).join(', '))} · ${ent(Estado.totales(prev).kcal)} kcal</small></span></button>` : ''}
          ${!it.length && !prev.length ? '<p class="vacio">Sin registros</p>' : ''}</section>`;
      }).join('')}</div>`;
  }
  const copiar = (it, f, c) => ({ aid: it.aid || null, nombre: it.nombre, porcion: it.porcion, kcal: it.kcal, p: it.p, c: it.c, g: it.g, cat: it.cat, cant: it.cant, id: Estado.nuevoId(), fecha: f, comida: c });
  function agregarRegs(regs) { D().registros.push(...regs); guardar(); }
  function quitarRegs(ids) { D().registros = D().registros.filter(r => !ids.includes(r.id)); guardar(); }

  // Hoja para agregar
  function abrirAgregar(c) { ui.h = { t: 'agregar', c, f: ui.vista === 'comidas' ? ui.fecha : hoy(), q: '', ag: [], tab: 'alimentos' }; pintarAgregar(); }
  function pintarAgregar() {
    const h = ui.h;
    abrirHoja(`${cab(`Agregar${h.f === hoy() ? '' : ` · ${relativa(h.f)}`}`)}<div class="chips una">${COMIDAS.map(([c, n]) => `<label class="chip"><input type="radio" name="comida" value="${c}" ${h.c === c ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
      <input type="search" id="buscar" placeholder="Buscar alimento" aria-label="Buscar alimento" value="${esc(h.q)}" autocomplete="off" enterkeyhint="search">
      <div id="resultados" class="rueda"></div><footer id="hpie"></footer>`);
    pintarResultados(); pintarPie();
  }
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function usados(comida) {   // alimentos recientes, primero los de esta comida
    const m = new Map(), regs = D().registros;
    for (let i = regs.length - 1, n = 0; i >= 0 && n < 400; i--, n++) { const r = regs[i], k = r.aid; if (!k) continue; const v = m.get(k) || { p: 0, cant: r.cant }; v.p += (r.comida === comida ? 5 : 1); m.set(k, v); }
    return m;
  }
  function pintarResultados() {
    const h = ui.h, q = norm(h.q.trim()), us = usados(h.c), pal = q.split(/\s+/).filter(Boolean);
    const frec = D().frecuentes.filter(f => pal.every(w => norm(f.nombre).includes(w)));
    let al = D().alimentos.filter(a => pal.every(w => norm(a.nombre).includes(w)));
    const pun = a => (us.get(a.id)?.p || 0) + (q && norm(a.nombre).split(' ').some(w => w.startsWith(pal[0])) ? 1000 : 0);
    al = al.map(a => [pun(a), a]).sort((x, y) => y[0] - x[0] || x[1].nombre.localeCompare(y[1].nombre, 'es')).map(x => x[1]);
    const fila = a => { const c = us.get(a.id)?.cant || 1; return `<li><button data-a="elegir" data-id="${esc(a.id)}"><span><b>${esc(a.nombre)}</b><small>${c !== 1 ? cantidad(c) + ' × ' : ''}${esc(a.porcion)}</small></span><em>${ent(a.kcal * c)}</em></button><button class="redondo" data-a="rapido" data-id="${esc(a.id)}" aria-label="Agregar ${esc(a.nombre)}">${I(IC.mas1)}</button></li>`; };
    const rec = q ? [] : al.filter(a => us.has(a.id)).slice(0, 12), resto = q ? al.slice(0, 60) : al.filter(a => !rec.includes(a));
    $('#resultados').innerHTML = `${frec.length ? `<h3>Comidas frecuentes</h3><ul class="lista mas">${frec.map(f => `<li><button data-a="usar-frec" data-id="${esc(f.id)}"><span><b>${esc(f.nombre)}</b><small>${esc(f.items.map(i => i.nombre).join(', '))}</small></span><em>${ent(Estado.totales(f.items).kcal)}</em></button><button class="redondo" data-a="usar-frec" data-id="${esc(f.id)}" aria-label="Agregar ${esc(f.nombre)}">${I(IC.mas1)}</button></li>`).join('')}</ul>` : ''}
      ${rec.length ? `<h3>Usados hace poco</h3><ul class="lista mas">${rec.map(fila).join('')}</ul>` : ''}
      ${resto.length ? `<h3>${q ? 'Resultados' : 'Alimentos'}</h3><ul class="lista mas">${resto.map(fila).join('')}</ul>` : ''}
      ${q && !resto.length && !frec.length ? `<p class="vacio">No está en tu base de alimentos.</p>` : ''}
      <button class="b2 full" data-a="crear-alimento">${q ? `Crear «${esc(h.q.trim())}»` : 'Crear alimento'}</button>`;
  }
  function pintarPie() {
    const h = ui.h, r = D().registros.filter(x => h.ag.includes(x.id));
    $('#hpie').innerHTML = r.length ? `<span>${r.length} ${r.length === 1 ? 'agregado' : 'agregados'} · ${ent(Estado.totales(r).kcal)} kcal</span><button class="b2" data-a="quitar-ultimo">Deshacer</button><button class="b1" data-a="cerrar">Listo</button>` : '<span>Toca + para agregar, o el nombre para cambiar la cantidad.</span>';
  }
  function sumarAHoja(items) {
    const h = ui.h, regs = items.map(i => copiar(i, h.f, h.c)); agregarRegs(regs); h.ag.push(...regs.map(r => r.id)); (h.lotes ||= []).push(regs.map(r => r.id));
    h.q = ''; pintarAgregar();
  }
  function pintarCantidad(a, cant, reg) {
    ui.h.sel = a; ui.h.reg = reg || null;
    abrirHoja(`${cab(a.nombre)}<form data-f="cantidad" class="hform"><p class="nota">Porción: ${esc(a.porcion)}</p>
      <div class="paso"><button type="button" class="redondo" data-a="cant" data-n="-0.5" aria-label="Menos">${I(IC.menos)}</button><input id="cant" ${DEC} aria-label="Cantidad de porciones" value="${cantidad(cant)}"><button type="button" class="redondo" data-a="cant" data-n="0.5" aria-label="Más">${I(IC.mas1)}</button></div>
      <div class="chips centro">${[0.5, 1, 1.5, 2, 3].map(n => `<button type="button" class="chip" data-a="cant-fija" data-n="${n}"><span>${cantidad(n)}</span></button>`).join('')}</div>
      <p id="calc" class="calc"></p>${reg ? `<label class="campo" for="mover"><span>Comida</span><select id="mover">${COMIDAS.map(([c, n]) => `<option value="${c}" ${reg.comida === c ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
      <p class="error" role="alert"></p><div class="fila">${reg ? '<button type="button" class="b2" data-a="borrar-reg">Eliminar</button>' : '<button type="button" class="b2" data-a="volver">Volver</button>'}<button class="b1">${reg ? 'Guardar' : 'Agregar'}</button></div></form>`);
    pintarCalc();
  }
  function pintarCalc() { const a = ui.h.sel, n = leer($('#cant').value) || 0; $('#calc').innerHTML = `<b>${ent(a.kcal * n)} kcal</b><span>P ${dec(a.p * n)} g · C ${dec(a.c * n)} g · G ${dec(a.g * n)} g</span>`; }
  function pintarAlimento(a, nombre = '') {
    ui.h ||= { t: 'alimento' }; ui.h.ali = a || null;
    const v = k => (a ? cantidad(a[k]) : '');
    abrirHoja(`${cab(a ? 'Editar alimento' : 'Crear alimento')}<form data-f="alimento" class="hform">${campo('al-nombre', 'Nombre', a ? a.nombre : nombre, 'maxlength="80"')}${campo('al-porcion', 'Porción', a ? a.porcion : '1 porción', 'maxlength="50"')}
      <div class="tres">${campo('al-p', 'Proteína', v('p'), DEC, 'g')}${campo('al-c', 'Carbos', v('c'), DEC, 'g')}${campo('al-g', 'Grasa', v('g'), DEC, 'g')}</div>
      ${campo('al-kcal', 'Calorías por porción', v('kcal'), DEC, 'kcal')}<p class="nota">Si dejas las calorías en blanco, se calculan con los macros. Los registros anteriores no cambian.</p>
      <p class="error" role="alert"></p><div class="fila">${a ? '<button type="button" class="b2" data-a="borrar-alimento">Eliminar</button>' : ''}<button class="b1">Guardar</button></div></form>`);
  }

  // ---- Peso y revisión ----
  function tarjetaRevision(soloSiHay) {
    const d = D(), r = Calc.revisar({ hoy: hoy(), pesos: d.pesos, consumo: Estado.consumo, plan: d.plan, perfil: Estado.perfil() });
    ui.rev = r;
    const kg = x => `${sig(x)} kg/sem`;
    const datos = r.real != null ? `<dl class="comp"><div><dt>Cambio real</dt><dd>${kg(r.real)}</dd></div><div><dt>Esperado según lo registrado</dt><dd>${kg(r.esperado)}</dd></div><div><dt>Tu objetivo</dt><dd>${kg(r.objetivo)}</dd></div></dl>` : '';
    const caja = (t, c, b = '') => `<section class="rev"><h2>${t}</h2>${c}${b}</section>`;
    const cerrar = '<button class="b2" data-a="rev-cerrar">Entendido</button>';
    if (r.estado === 'espera') return soloSiHay ? '' : caja('Próxima revisión', `<p>En ${r.faltan} ${r.faltan === 1 ? 'día' : 'días'} se compara tu tendencia de peso con lo que registraste. Para que funcione, anota la comida al menos 10 de los 14 días y pésate 3 o más veces por semana.</p>`);
    if (r.estado === 'faltan-datos') return caja('La revisión necesita más datos', `<p>${r.diasComida < r.minDias ? `Tienes ${r.diasComida} de ${r.minDias} días con registro completo en las últimas 2 semanas. ` : ''}${r.incompletos ? `${r.incompletos} ${r.incompletos === 1 ? 'día queda' : 'días quedan'} fuera por tener menos de la mitad de la meta: parece un registro incompleto. ` : ''}${r.pesoOk ? '' : 'Faltan pesajes: se necesitan al menos 3 en la última semana y 3 al inicio del período. '}Tu meta sigue igual mientras tanto.</p>`);
    if (r.estado === 'en-linea') return caja('Vas según lo planeado', `${datos}<p>Tu tendencia coincide con el objetivo. No hace falta cambiar la meta de ${ent(r.meta)} kcal.</p>`, cerrar);
    if (r.estado === 'explicado') return caja('Tu meta sigue siendo adecuada', `${datos}<p>La tendencia se aleja del objetivo, pero no por un error en tu gasto estimado: registraste ${ent(r.promedio)} kcal al día en promedio, con una meta de ${ent(r.meta)}. Cambiar la meta no ayudaría.</p>`, cerrar);
    if (r.estado === 'piso') return caja('Tu meta ya está cerca del mínimo', `${datos}<p>El cambio va más lento que lo planeado, pero la meta no debe bajar de tu TMB, ${ent(r.tmb)} kcal. Puedes seguir igual y aceptar un ritmo más gradual.</p>`, cerrar);
    if (r.estado === 'objetivo-logrado') return caja('Es momento de mantener', `<p>${d.perfil.objetivo === 'bajar' && Calc.imc(Estado.pesoActual(), d.perfil.estatura) < Calc.IMC_MIN ? 'Tu tendencia está bajo el rango de referencia para tu estatura. Conviene dejar de bajar y consultar a un profesional.' : 'Tu tendencia llegó al peso que elegiste.'} Puedes cambiar tu objetivo a mantener.</p>`, '<button class="b1" data-a="editar-cuerpo">Cambiar objetivo</button>');
    const mas = r.cambio > 0, alto = Math.round(r.tdeeReal - r.tdee);
    return caja('Propuesta de ajuste', `${datos}<p>En ${r.diasComida} días registraste ${ent(r.promedio)} kcal en promedio y tu tendencia cambió ${sig(r.cambioKg)} kg. Eso indica que tu gasto real es de unas ${ent(r.tdeeReal)} kcal, ${ent(Math.abs(alto))} ${alto > 0 ? 'más' : 'menos'} que lo estimado.${r.cambio < 0 && r.nueva - r.tmb < 20 && Math.abs(r.cambio) < Math.abs(alto) - 10 ? ` La propuesta es menor para no bajar de tu TMB, ${ent(r.tmb)} kcal.` : Math.abs(alto) > 225 ? ' Se ajusta como máximo 200 kcal por vez y se vuelve a medir en 14 días.' : ''}</p>
      <p class="prop"><span>${ent(r.meta)}</span>${I(IC.der)}<b>${ent(r.nueva)} kcal</b><em>${mas ? '+' : '−'}${ent(Math.abs(r.cambio))}</em></p>
      ${d.plan.revisiones.length ? '' : '<p class="nota">En las primeras semanas parte del cambio puede ser agua. Si prefieres, mantén la meta y espera otra revisión.</p>'}`,
      `<div class="fila"><button class="b2" data-a="rev-mantener">Mantener ${ent(r.meta)}</button><button class="b1" data-a="rev-aceptar">Cambiar a ${ent(r.nueva)}</button></div>`);
  }
  function cerrarRevision(aceptar) {
    const r = ui.rev, pl = D().plan; if (!r || r.real == null) return;
    if (aceptar) { nuevaMeta(r.nueva, r.tdee + r.cambio, `Ajuste ${r.cambio > 0 ? '+' : '−'}${Math.abs(r.cambio)} kcal según datos reales`); pl.correccion += r.cambio; }
    pl.revisiones.push({ fecha: hoy(), estado: r.estado, cambio: r.cambio || 0, aceptada: aceptar, real: r.real, promedio: r.promedio });
    pl.ultimaRevision = hoy(); guardar(); pintar(); avisar(aceptar ? `Nueva meta: ${ent(r.nueva)} kcal.` : 'Tu meta sigue igual. Próxima revisión en 14 días.');
  }
  function vPeso() {
    const d = D(), u = Calc.ultimaFecha(d.pesos), t = u && Calc.media7(d.pesos, u), a = u && Calc.media7(d.pesos, Calc.sumar(u, -7)), fs = Object.keys(d.pesos).sort().reverse();
    return `<header class="banda"><div class="ancho"><h1>Tendencia de peso</h1>${t ? `<p class="gran">${dec(t.valor)} <small>kg</small></p><p>Media de 7 días con ${t.n} ${t.n === 1 ? 'pesaje' : 'pesajes'}${a ? `. ${sig(t.valor - a.valor)} kg respecto de la semana anterior` : ''}. El dato de un día varía por agua, sal y digestión; esta es la cifra que importa.</p>` : '<p>Registra tu primer peso para ver la tendencia.</p>'}</div></header>
      <div class="ancho cuerpo"><section><form class="enlinea" data-f="peso">${campo('p-kg', 'Peso', '', DEC, 'kg')}${campo('p-fecha', 'Fecha', hoy(), `type="date" max="${hoy()}"`)}<button class="b1">Guardar</button></form></section>
      ${fs.length ? `<section><div class="ctit"><h2>Evolución</h2><div class="chips una">${[[30, '30 días'], [90, '90 días'], [0, 'Todo']].map(([n, x]) => `<label class="chip"><input type="radio" name="rango" value="${n}" ${ui.rango === n ? 'checked' : ''}><span>${x}</span></label>`).join('')}</div></div><div id="grafico"></div>
      <ul class="leyenda"><li><i class="l1"></i>Tendencia (media 7 días)</li><li><i class="l2"></i>Pesaje del día</li><li><i class="l3"></i>Trayectoria objetivo</li></ul></section>` : ''}
      ${tarjetaRevision(false)}
      ${fs.length ? `<section><h2>Pesajes</h2><table><thead><tr><th>Fecha</th><th>Peso</th><th>Media 7 días</th><th><span class="sr">Eliminar</span></th></tr></thead><tbody>${fs.slice(0, ui.pesajes).map(f => `<tr><td>${mayus(relativa(f))}</td><td>${dec(d.pesos[f])}</td><td>${dec(Calc.media7(d.pesos, f).valor)}</td><td><button class="redondo" data-a="borrar-peso" data-d="${f}" aria-label="Eliminar pesaje de ${larga(f)}">${I(IC.x, 18)}</button></td></tr>`).join('')}</tbody></table>${fs.length > ui.pesajes ? '<button class="enlace" data-a="mas-pesajes">Ver más</button>' : ''}</section>` : ''}</div>`;
  }
  function dibujar() {
    const c = $('#grafico'); if (!c) return;
    const d = D(), prim = Object.keys(d.pesos).sort()[0], h = hoy(), an = d.plan.ancla.fecha;
    let ini = prim; if (ui.rango && Calc.dif(prim, h) > ui.rango) ini = Calc.sumar(h, -ui.rango);
    const met = d.plan.metas[d.plan.metas.length - 1], pts = [], hasta = Math.max(7, Math.min(28, Math.round(Calc.dif(ini, h) / 4)));
    for (let i = 0, n = Calc.dif(ini, h) + hasta; i <= n; i++) {
      const f = Calc.sumar(ini, i), m = f <= h ? Calc.media7(d.pesos, f) : null;
      pts.push({ f, bruto: d.pesos[f] ?? null, media: m ? m.valor : null, meta: f >= an ? Calc.trayectoria(d.plan, met, d.perfil.objetivo === 'mantener' ? null : d.perfil.pesoMeta, f) : null });
    }
    Graficos.peso(c, pts);
  }

  // ---- Entrenamiento ----
  const planSemana = () => Rutinas.planSemanal(D().perfil, D().excluidos);
  function modHoy() { const a = Calc.sumar(hoy(), -1); return Calc.modular({ kcalAyer: Estado.consumo(a), metaAyer: Estado.metaDe(a).kcal, sueno: D().sueno[hoy()] }); }
  const suenoHtml = () => `<fieldset class="sueno"><legend>¿Cómo dormiste?</legend><div class="chips">${[['bien', 'Bien'], ['regular', 'Regular'], ['mal', 'Mal']].map(([v, t]) => `<label class="chip"><input type="radio" name="sueno" value="${v}" ${D().sueno[hoy()] === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
  const razon = m => `${[m.motivos.includes('ingesta') && 'Ayer registraste bastante menos que tu meta', m.motivos.includes('sueno') && 'dormiste mal'].filter(Boolean).map((x, i) => (i ? x : mayus(x))).join(' y ')}. Hoy conviene una versión más liviana: menos series y algo menos de carga.${m.motivos.includes('ingesta') ? ' Si sólo te faltó anotar, elige la normal.' : ''}`;
  function sesionPara(dia, esHoy) {
    const s = planSemana()[dia]; if (!s) return null;
    const m = esHoy ? modHoy() : { liviana: false }, liv = esHoy && (ui.version ? ui.version === 'liviana' : m.liviana);
    return { base: s, s: liv ? Rutinas.aliviar(s) : s, m, liv };
  }
  function tarjetaSesionHoy() {
    const h = hoy(), hecha = D().sesiones[h], x = sesionPara(Calc.diaSemana(h), true), ab = `data-a="ir" data-v="entreno"`;
    if (hecha) return `<section><h2>Sesión de hoy</h2><p><b>${esc(hecha.nombre)}</b>${hecha.liviana ? ', versión liviana' : ''}. ${hecha.completa ? 'Completada.' : 'En curso.'}</p><button class="b2" ${ab}>${hecha.completa ? 'Ver sesión' : 'Continuar'}</button></section>`;
    if (!x) return '<section><h2>Sesión de hoy</h2><p>Hoy toca descanso.</p></section>';
    return `<section><h2>Sesión de hoy</h2><p><b>${esc(x.s.nombre)}</b>${x.liv ? ', versión liviana' : ''}. Unos ${x.s.minutos} minutos${x.s.tipo === 'fuerza' ? `, ${x.s.ejercicios.length} ejercicios` : ''}.</p>${suenoHtml()}${x.m.liviana ? `<p class="nota">${razon(x.m)}</p>` : ''}<button class="b1" ${ab}>Ver sesión</button></section>`;
  }
  const unidad = e => (e.tipo === 'tiempo' ? 's' : 'reps');
  function previo(id, antes) {
    const s = D().sesiones;
    for (const f of Object.keys(s).filter(f => f < antes).sort().reverse()) { if (!s[f].completa || s[f].liviana) continue; const e = s[f].ejercicios.find(x => x.id === id && x.series.some(z => z.ok)); if (e) return e; }
    return null;
  }
  function sugerencia(it, liviana, fecha = hoy()) {
    const e = Rutinas.porId[it.id], g = Calc.progresion(previo(it.id, fecha), e, it.rango);
    if (liviana && g.tipo !== 'nuevo') { const kg = g.kg ? Math.max(e.paso, Math.floor(g.kg * 0.9 * 2) / 2) : null; return { ...g, kg, reps: it.rango[0], texto: kg ? `Versión liviana: usa cerca de ${dec(kg)} kg y termina con energía de sobra.` : 'Versión liviana: termina con energía de sobra.' }; }
    return g;
  }
  function ejercicioPrevia(it, liviana) {
    const e = Rutinas.porId[it.id], a = Rutinas.porId[it.alt], g = sugerencia(it, liviana);
    return `<li class="ej"><h3>${e.nombre}</h3><p class="dosis"><b>${it.series} × ${it.rango[0]}–${it.rango[1]} ${unidad(e)}</b><span>descanso ${it.descanso} s</span></p><p class="nota">${e.guia}</p>${g.tipo !== 'nuevo' ? `<p class="sug">${g.texto}</p>` : ''}<p class="alt">${a ? `Alternativa: ${a.nombre}` : 'Sin alternativa compatible con tus limitaciones'}</p><button class="enlace" data-a="excluir" data-id="${e.id}">No incluir en mi plan</button></li>`;
  }
  function ejercicioActivo(it, i, s, f) {
    const e = Rutinas.porId[it.id], a = Rutinas.porId[it.alt], g = sugerencia(it, s.liviana, f);
    return `<li class="ej"><h3>${e.nombre}</h3><p class="dosis"><b>${it.series.length} × ${it.rango[0]}–${it.rango[1]} ${unidad(e)}</b><span>descanso ${it.descanso} s</span></p><p class="nota">${e.guia}</p><p class="sug">${g.texto}</p>
      <div class="series">${it.series.map((z, k) => `<div class="serie ${z.ok ? 'ok' : ''}"><span>${k + 1}</span>${e.tipo === 'carga' ? `<label><input ${DEC} data-s="${i},${k},kg" aria-label="Kilos, serie ${k + 1}" value="${z.kg != null ? cantidad(z.kg) : ''}" placeholder="${g.kg ? cantidad(g.kg) : ''}"><i>kg</i></label>` : ''}<label><input ${INT} data-s="${i},${k},reps" aria-label="${e.tipo === 'tiempo' ? 'Segundos' : 'Repeticiones'}, serie ${k + 1}" value="${z.reps ?? ''}" placeholder="${g.reps || it.rango[0]}"><i>${unidad(e)}</i></label><button class="redondo" data-a="serie" data-i="${i}" data-k="${k}" aria-pressed="${z.ok}" aria-label="Serie ${k + 1} hecha">${I(IC.ok)}</button></div>`).join('')}</div>
      ${a ? `<button class="enlace" data-a="alternativa" data-i="${i}">Cambiar por ${a.nombre}</button>` : ''}</li>`;
  }
  function vEntreno() {
    const h = hoy(), dh = Calc.diaSemana(h), dia = ui.dia ?? dh, l = Calc.lunes(h), f = Calc.sumar(l, dia), reg = D().sesiones[f], pl = planSemana(), e = semanaEntreno(), p = D().perfil;
    const tira = `<div class="tira" role="group" aria-label="Días de la semana">${DC.map((d, i) => { const s = pl[i], ff = Calc.sumar(l, i), ok = D().sesiones[ff]?.completa; return `<button data-a="dia" data-n="${i}" aria-pressed="${i === dia}" aria-label="${DIAS[i]}: ${s ? s.nombre : 'descanso'}${ok ? ', completada' : ''}"><span>${d}</span><i class="${ok ? 'hecho' : s ? s.tipo : ''}">${ok ? I(IC.ok, 16) : ''}</i><small>${s ? (s.tipo === 'cardio' ? 'Cardio' : 'Fuerza') : 'Libre'}</small></button>`; }).join('')}</div>`;
    let c;
    if (reg) c = sesionActiva(reg, f);
    else {
      const x = sesionPara(dia, dia === dh);
      if (!x) c = `<section><h2>${dia === dh ? 'Hoy toca descanso' : `${mayus(DIAS[dia])}: descanso`}</h2><p>Descansar también es parte del plan. Si quieres, puedes adelantar la sesión de otro día.</p></section>`;
      else {
        const s = x.s, pocos = s.tipo === 'fuerza' && s.ejercicios.length < 3, puede = !D().sesiones[h];
        c = `<section><h2>${s.nombre}${x.liv ? ', versión liviana' : ''}</h2><p>Unos ${s.minutos} minutos.</p>
          ${dia === dh ? suenoHtml() : ''}${x.m.liviana ? `<p class="nota">${razon(x.m)}</p>` : ''}${x.m.liviana || ui.version ? `<div class="chips">${[['liviana', 'Versión liviana'], ['normal', 'Versión normal']].map(([v, t]) => `<label class="chip"><input type="radio" name="version" value="${v}" ${(v === 'liviana') === x.liv ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>` : ''}
          ${pocos ? '<p class="nota">Con estas limitaciones quedan pocos ejercicios seguros para proponer. Un kinesiólogo puede ayudarte a armar una rutina a tu medida.</p>' : ''}
          ${puede && (s.tipo === 'cardio' || s.ejercicios.length) ? `<button class="b1 full" data-a="empezar" data-n="${dia}">${dia === dh ? 'Empezar sesión' : 'Hacer esta sesión hoy'}</button>` : ''}</section>
          ${s.tipo === 'cardio' ? `<section><h3>${s.actividad}</h3><p>${s.minutos} minutos a un ritmo en que puedas conversar.</p><p class="alt">Alternativa: ${s.alternativa}</p></section>` : `<section><p class="nota">Entrada en calor: 5 minutos de movilidad y una serie suave de los primeros ejercicios.</p><ol class="ejs">${s.ejercicios.map(i => ejercicioPrevia(i, x.liv)).join('')}</ol></section>`}`;
      }
    }
    const nota = p.objetivo === 'bajar' ? 'Fuerza para conservar músculo y cardio moderado para la salud del corazón.' : p.objetivo === 'ganar' ? 'Fuerza como prioridad y cardio al mínimo.' : 'Fuerza y cardio en equilibrio.';
    return `<header class="banda"><div class="ancho"><h1>Tu semana de entrenamiento</h1><p>${e.hechas} de ${e.plan} sesiones hechas. ${nota}${p.objetivo === 'bajar' && p.dias.length === 2 ? ' En los días libres, suma una caminata cómoda si te acomoda.' : ''}</p>${tira}</div></header>
      <div class="ancho cuerpo">${c}<section><h2>Tu plan</h2><p>${LUGAR[p.lugar]}, ${p.minutos} minutos, nivel ${p.nivel}.</p>${D().excluidos.length ? `<p class="nota">Excluidos por ti:</p><ul class="lista">${D().excluidos.map(i => `<li><span class="solo">${Rutinas.porId[i].nombre}</span><button class="enlace" data-a="incluir" data-id="${i}">Volver a incluir</button></li>`).join('')}</ul>` : ''}<button class="b2" data-a="editar-entreno">Cambiar plan</button></section></div>`;
  }
  function sesionActiva(s, f) {
    const act = f === hoy() && !s.completa || ui.editarSes === f;
    const cab = `<h2>${esc(s.nombre)}${s.liviana ? ', versión liviana' : ''}</h2>`;
    if (!act) return `<section>${cab}<p>${s.completa ? 'Sesión completada.' : 'Quedó sin terminar.'}</p>${s.tipo === 'cardio' ? `<p>${esc(s.actividad)}: ${s.minutos} minutos.</p>` : `<table><thead><tr><th>Ejercicio</th><th>Series</th></tr></thead><tbody>${s.ejercicios.map(e => `<tr><td>${Rutinas.porId[e.id].nombre}</td><td>${e.series.filter(z => z.ok).map(z => `${z.kg ? cantidad(z.kg) + ' kg × ' : ''}${z.reps}${Rutinas.porId[e.id].tipo === 'tiempo' ? ' s' : ''}`).join('<br>') || '–'}</td></tr>`).join('')}</tbody></table>`}<div class="fila"><button class="b2" data-a="borrar-ses" data-d="${f}">Eliminar</button><button class="b2" data-a="editar-ses" data-d="${f}">Editar</button></div></section>`;
    ui.sesF = f;
    const pie = `<div class="fila"><button class="b2" data-a="borrar-ses" data-d="${f}">Descartar</button><button class="b1" data-a="terminar">Terminar sesión</button></div>`;
    if (s.tipo === 'cardio') return `<section>${cab}<p>${esc(s.actividad)}, a un ritmo en que puedas conversar.</p><p class="alt">Alternativa: ${esc(s.alternativa)}</p>${campo('min-cardio', 'Minutos hechos', s.minutos, INT, 'min')}${pie}</section>`;
    return `<section>${cab}<p>Anota cada serie y márcala al terminar. Se guarda solo.</p><ol class="ejs">${s.ejercicios.map((e, i) => ejercicioActivo(e, i, s, f)).join('')}</ol>${pie}</section>`;
  }
  let reloj;
  function iniciarDescanso(seg) {
    clearInterval(reloj); const fin = Date.now() + seg * 1000;
    const tic = () => { const q = Math.ceil((fin - Date.now()) / 1000); if (q <= 0) { clearInterval(reloj); descanso.innerHTML = `<span>Listo para la siguiente serie</span><button data-a="parar">Cerrar</button>`; try { navigator.vibrate?.(200); } catch (_) { /* no disponible */ } setTimeout(() => { if (Date.now() - fin > 3500) descanso.hidden = true; }, 4000); return; } $('b', descanso).textContent = `${Math.floor(q / 60)}:${String(q % 60).padStart(2, '0')}`; };
    descanso.innerHTML = '<span>Descanso</span><b></b><button data-a="parar">Saltar</button>'; descanso.hidden = false; reloj = setInterval(tic, 250); tic();
  }

  // ---- Más ----
  function vMas() {
    const p = Estado.perfil(), w = Estado.pesoActual(), m = D().plan.metas, met = m[m.length - 1], base = Calc.tmb(p, w);
    const pl = { tmb: base, tdee: met.tdee, meta: met.kcal, corr: D().plan.correccion, conPiso: met.kcal <= base + 10 };
    return `<header class="banda"><div class="ancho"><h1>Más</h1><p>${OBJ[p.objetivo]} · ${p.edad} años · ${cantidad(p.estatura)} cm</p></div></header><div class="ancho cuerpo">
      <section><h2>De dónde salen tus números</h2>${numeros(pl, { ...p, peso: w })}${D().plan.correccion || m.length > 1 ? `<p class="nota">El gasto total se fijó el ${larga(met.desde)}; por eso puede diferir de la multiplicación con tu peso de hoy.</p>` : ''}
        <div class="fila"><button class="b2" data-a="meta-manual">Fijar meta a mano</button><button class="b2" data-a="editar-cuerpo">Editar datos y objetivo</button></div></section>
      ${m.length > 1 ? `<section><h2>Historial de metas</h2><table><thead><tr><th>Desde</th><th>Meta</th><th>Motivo</th></tr></thead><tbody>${[...m].reverse().slice(0, 12).map(x => `<tr><td>${Graficos.corta(x.desde)}</td><td>${ent(x.kcal)}</td><td>${esc(x.motivo)}</td></tr>`).join('')}</tbody></table></section>` : ''}
      <section><h2>Alimentos y comidas frecuentes</h2><p>${D().alimentos.length} alimentos y ${D().frecuentes.length} comidas frecuentes. Los valores precargados son aproximados: ajústalos con la etiqueta de lo que compras.</p><button class="b2" data-a="base">Ver y editar</button></section>
      <section><h2>Seguimiento</h2><p>Comida, entrenamiento y peso por semana o por mes.</p><button class="b2" data-a="ir" data-v="seguimiento">Ver seguimiento</button></section>
      <section><h2>Exportar historial (CSV)</h2><p>Se abre en Excel o Google Sheets.</p><div class="fila"><button class="b2" data-a="csv" data-t="dias">Resumen por día</button><button class="b2" data-a="csv" data-t="comidas">Comidas</button><button class="b2" data-a="csv" data-t="entrenos">Entrenamientos</button></div></section>
      <section><h2>Respaldo</h2><p>Tus datos están sólo en este equipo. Si borras los datos del sitio, se pierden. En iPhone, guarda la copia en Archivos → iCloud Drive; para recuperarla, impórtala desde ahí. ${D().respaldo ? `Último respaldo: ${relativa(D().respaldo).toLowerCase()}.` : 'Aún no has hecho un respaldo.'}</p><div class="fila"><button class="b1" data-a="respaldar">Guardar respaldo</button><button class="b2" data-a="importar">Importar respaldo</button></div></section>
      <section><h2>Sobre esta app</h2><p>Es una herramienta de estimación y no reemplaza la indicación de un médico o nutricionista.</p><button class="enlace" data-a="borrar-todo">Borrar todos mis datos</button></section></div>`;
  }
  function pintarBase() {
    ui.h = { t: 'base', q: ui.h?.q || '' };
    abrirHoja(`${cab('Tus alimentos')}<input type="search" id="buscar-base" placeholder="Buscar" aria-label="Buscar en tu base" value="${esc(ui.h.q)}" autocomplete="off"><div id="base-lista" class="rueda"></div><footer><button class="b1 full" data-a="crear-alimento">Crear alimento</button></footer>`); listaBase();
  }
  function listaBase() {
    const q = norm(ui.h.q.trim()), al = D().alimentos.filter(a => norm(a.nombre).includes(q)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')), fr = D().frecuentes.filter(f => norm(f.nombre).includes(q));
    $('#base-lista').innerHTML = `${fr.length ? `<h3>Comidas frecuentes</h3><ul class="lista mas">${fr.map(f => `<li><span class="solo"><b>${esc(f.nombre)}</b><small>${esc(f.items.map(i => i.nombre).join(', '))}</small></span><button class="redondo" data-a="borrar-frec" data-id="${esc(f.id)}" aria-label="Eliminar ${esc(f.nombre)}">${I(IC.x)}</button></li>`).join('')}</ul>` : ''}<h3>Alimentos</h3><ul class="lista">${al.map(a => `<li><button data-a="editar-alimento" data-id="${esc(a.id)}"><span><b>${esc(a.nombre)}</b><small>${esc(a.porcion)} · P ${cantidad(a.p)} · C ${cantidad(a.c)} · G ${cantidad(a.g)}</small></span><em>${ent(a.kcal)}</em></button></li>`).join('')}</ul>${al.length ? '' : '<p class="vacio">Sin resultados</p>'}`;
  }
  function limitesMeta() { const m = D().plan.metas, met = m[m.length - 1], w = Estado.pesoActual(), base = Calc.tmb(Estado.perfil(), w); return { met, base, ...Calc.rangoMeta(base, met.tdee, w) }; }
  function mensajeMeta() {
    const l = limitesMeta(), v = leer($('#mm').value, true), b = $('#mm-ok'); let t = '', ok = false;
    if (!v) t = 'Escribe un número de calorías.';
    else if (v < l.base) t = `Advertencia: ${ent(v)} kcal está bajo tu metabolismo basal de ${ent(l.base)} kcal, lo que tu cuerpo usa en reposo. La app no permite metas bajo ese piso. Si un profesional te indicó comer menos, sigue su plan.`;
    else if (v < l.min) t = `Esa meta implicaría bajar más de 1 % de tu peso por semana. El mínimo para ti es ${ent(l.min)} kcal.`;
    else if (v > l.max) t = `Esa meta implicaría subir más de 0,5 % de tu peso por semana. El máximo para ti es ${ent(l.max)} kcal.`;
    else { ok = true; const r = Calc.ritmoKg(v, l.met.tdee); t = Math.abs(r) < 0.05 ? 'Con esta meta tu peso debería mantenerse.' : `Con esta meta el cambio esperado es de ${sig(r)} kg por semana.`; }
    $('#mm-msg').textContent = t; b.disabled = !ok; return ok ? Math.round(v) : null;
  }

  // ---- Archivos ----
  function descargar(nombre, texto, tipo) {
    const a = document.createElement('a'), u = URL.createObjectURL(new Blob([texto], { type: tipo }));
    a.href = u; a.download = nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000);
  }
  /** En el celular abre el menú de compartir (iPhone: Guardar en Archivos → iCloud Drive); si no se puede, descarga el archivo. */
  async function respaldar() {
    const nombre = `pulso-respaldo-${hoy()}.json`, texto = JSON.stringify({ ...D(), respaldo: hoy() }, null, 1);
    const archivo = new File([texto], nombre, { type: 'application/json' });
    let compartido = false;
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [archivo] })) {
      try { await navigator.share({ files: [archivo] }); compartido = true; }
      catch (e) { if (e.name === 'AbortError') return avisar('No se guardó el respaldo.'); }
    }
    if (!compartido) descargar(nombre, texto, 'application/json');
    D().respaldo = hoy(); guardar(); pintar(); avisar(compartido ? 'Respaldo listo.' : 'Respaldo descargado.');
  }
  /** Recordatorio semanal; cuenta desde el último respaldo o desde el primer registro. */
  function tarjetaRespaldo() {
    const d = D(), fechas = [...d.registros.map(r => r.fecha), ...Object.keys(d.pesos), ...Object.keys(d.sesiones)].sort();
    const desde = d.respaldo || fechas[0];
    if (!desde || Calc.dif(desde, hoy()) < 7) return '';
    return `<section><h2>Respaldo semanal</h2><p>${d.respaldo ? `El último fue: ${relativa(d.respaldo).toLowerCase()}.` : 'Aún no tienes una copia de tus datos.'} En iPhone, elige «Guardar en Archivos» y luego iCloud Drive.</p><button class="b2" data-a="respaldar">Guardar respaldo</button></section>`;
  }
  function importar() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = async () => {
      let j; try { j = JSON.parse(await i.files[0].text()); } catch (e) { j = null; }
      if (!j || j.version !== 1 || !Array.isArray(j.registros) || typeof j.pesos !== 'object') return avisar('Ese archivo no es un respaldo válido de esta app. Tus datos no cambiaron.');
      const n = Estado.normalizar(j);
      if (!await preguntar('Importar respaldo', `El archivo tiene ${ent(n.registros.length)} registros de comida, ${Object.keys(n.pesos).length} pesajes y ${Object.keys(n.sesiones).length} sesiones. Reemplazará todo lo que hay ahora en este navegador.`, 'Reemplazar')) return;
      Estado.reemplazar(n); ui.asis = null; ui.dia = ui.version = null; ir('hoy'); avisar('Respaldo importado.');
    };
    i.click();
  }

  // ---- Navegación y pintado ----
  const VISTAS = { hoy: ['Hoy', vHoy], comidas: ['Comidas', vComidas], peso: ['Peso', vPeso], entreno: ['Entreno', vEntreno], mas: ['Más', vMas], seguimiento: ['Seguimiento', vSeguimiento] };
  function pintar() {
    if (!D().perfil && !ui.asis) return abrirAsistente('inicio');
    if (ui.asis) { nav.hidden = true; vista.innerHTML = vAsistente(); return; }
    nav.hidden = false;
    nav.innerHTML = Object.entries(VISTAS).filter(([k]) => IC[k]).map(([k, [t]]) => `<button data-a="ir" data-v="${k}" ${k === ui.vista ? 'aria-current="page"' : ''}>${I(IC[k], 24)}<span>${t}</span></button>`).join('');
    vista.innerHTML = VISTAS[ui.vista][1](); dibujar();
  }
  function ir(v) { ui.vista = v; if (location.hash.slice(1) !== v) history.pushState(null, '', '#' + v); if (v === 'comidas') ui.fecha = hoy(); if (v === 'entreno') { ui.dia = null; ui.editarSes = null; } pintar(); scrollTo(0, 0); }

  // ---- Acciones ----
  const A = {
    ir: b => ir(b.dataset.v), cerrar: cerrarHoja, importar,
    deshacer() { const f = avisar.f; avisar.f = null; aviso.classList.remove('ver'); if (f) { f(); guardar(); hoja.open ? 0 : pintar(); } },
    atras() { leerPaso(); if (ui.asis.i) { ui.asis.i--; ui.asis.error = ''; pintar(); scrollTo(0, 0); } else { ui.asis = null; pintar(); } },
    agregar: b => abrirAgregar(b.dataset.c),
    fecha(b) { ui.fecha = Calc.sumar(ui.fecha, +b.dataset.n); pintar(); },
    rapido(b) { const a = D().alimentos.find(x => x.id === b.dataset.id); sumarAHoja([{ ...a, aid: a.id, cant: usados(ui.h.c).get(a.id)?.cant || 1 }]); },
    elegir(b) { const a = D().alimentos.find(x => x.id === b.dataset.id); pintarCantidad(a, usados(ui.h.c).get(a.id)?.cant || 1); },
    'usar-frec'(b) { sumarAHoja(D().frecuentes.find(f => f.id === b.dataset.id).items); },
    'quitar-ultimo'() { const l = ui.h.lotes.pop(); quitarRegs(l); ui.h.ag = ui.h.ag.filter(i => !l.includes(i)); pintarResultados(); pintarPie(); },
    volver: () => pintarAgregar(),
    cant(b) { const i = $('#cant'); i.value = cantidad(Calc.limitar((leer(i.value) || 0) + +b.dataset.n, 0.25, 99)); pintarCalc(); },
    'cant-fija'(b) { $('#cant').value = cantidad(+b.dataset.n); pintarCalc(); },
    'editar-reg'(b) { const r = D().registros.find(x => x.id === b.dataset.id); ui.h = { t: 'reg' }; pintarCantidad(r, r.cant, r); },
    'borrar-reg'() { const r = ui.h.reg, i = D().registros.indexOf(r); quitarRegs([r.id]); cerrarHoja(); avisar(`${r.nombre} eliminado.`, () => D().registros.splice(i, 0, r)); },
    repetir(b) { const c = b.dataset.c, n = Estado.delDia(Calc.sumar(ui.fecha, -1), c).map(r => copiar(r, ui.fecha, c)); agregarRegs(n); pintar(); avisar(`${NOMBRE[c]} repetido.`, () => quitarRegs(n.map(r => r.id))); },
    'guardar-frec'(b) { const c = b.dataset.c, it = Estado.delDia(ui.fecha, c); ui.h = { t: 'frec', items: it }; abrirHoja(`${cab('Guardar comida frecuente')}<form data-f="frec" class="hform">${campo('fr-nombre', 'Nombre', it.length === 1 ? it[0].nombre : `${NOMBRE[c]} de siempre`, 'maxlength="50"')}<p class="nota">${esc(it.map(i => `${cantidad(i.cant)} × ${i.nombre}`).join(', '))}</p><p class="error" role="alert"></p><button class="b1 full">Guardar</button></form>`); },
    'borrar-frec'(b) { const i = D().frecuentes.findIndex(f => f.id === b.dataset.id), [f] = D().frecuentes.splice(i, 1); guardar(); listaBase(); avisar(`${f.nombre} eliminada.`, () => { D().frecuentes.splice(i, 0, f); if ($('#base-lista')) listaBase(); }); },
    base: pintarBase, 'crear-alimento': () => pintarAlimento(null, ui.h?.t === 'agregar' || ui.h?.t === 'base' ? ui.h.q.trim() : ''),
    'editar-alimento': b => pintarAlimento(D().alimentos.find(a => a.id === b.dataset.id)),
    'borrar-alimento'() { const a = ui.h.ali, i = D().alimentos.indexOf(a); D().alimentos.splice(i, 1); guardar(); pintarBase(); avisar(`${a.nombre} eliminado de la base.`, () => { D().alimentos.splice(i, 0, a); if ($('#base-lista')) listaBase(); }); },
    'borrar-peso'(b) { const f = b.dataset.d, v = D().pesos[f]; delete D().pesos[f]; guardar(); pintar(); avisar('Pesaje eliminado.', () => { D().pesos[f] = v; }); },
    'mas-pesajes'() { ui.pesajes += 30; pintar(); },
    'rev-aceptar': () => cerrarRevision(true), 'rev-mantener': () => cerrarRevision(false), 'rev-cerrar': () => cerrarRevision(false),
    'editar-cuerpo': () => abrirAsistente('cuerpo'), 'editar-entreno': () => abrirAsistente('entreno'),
    dia(b) { ui.dia = +b.dataset.n; ui.editarSes = null; pintar(); },
    empezar(b) {
      const d = +b.dataset.n, s = sesionPara(d, d === Calc.diaSemana(hoy())).s;
      D().sesiones[hoy()] = s.tipo === 'cardio' ? { ...s, liviana: !!s.liviana, completa: false, ejercicios: [] } : { tipo: s.tipo, nombre: s.nombre, minutos: s.minutos, liviana: !!s.liviana, completa: false, ejercicios: s.ejercicios.map(e => ({ id: e.id, alt: e.alt, rango: e.rango, descanso: e.descanso, series: Array.from({ length: e.series }, () => ({ kg: null, reps: null, ok: false })) })) };
      ui.dia = null; guardar(); pintar(); scrollTo(0, 0);
    },
    serie(b) {
      const it = D().sesiones[ui.sesF].ejercicios[+b.dataset.i], z = it.series[+b.dataset.k], fila = b.closest('.serie');
      if (!z.ok) $$('input', fila).forEach(i => { const k = i.dataset.s.split(',')[2]; if (z[k] == null && i.placeholder) z[k] = leer(i.placeholder); });
      z.ok = !z.ok; guardar(); pintar(); if (z.ok && ui.sesF === hoy()) iniciarDescanso(it.descanso);
      $(`[data-a=serie][data-i="${b.dataset.i}"][data-k="${b.dataset.k}"]`)?.focus({ preventScroll: true });
    },
    async alternativa(b) {
      const s = D().sesiones[ui.sesF], it = s.ejercicios[+b.dataset.i];
      if (it.series.some(z => z.ok) && !await preguntar('Cambiar ejercicio', 'Se borrarán las series que anotaste en este ejercicio.', 'Cambiar')) return;
      const n = Rutinas.prescripcion(Rutinas.porId[it.alt], D().perfil); [it.id, it.alt] = [it.alt, it.id]; it.rango = n.rango; it.descanso = n.descanso; it.series = it.series.map(() => ({ kg: null, reps: null, ok: false })); guardar(); pintar();
    },
    excluir(b) { const id = b.dataset.id; D().excluidos.push(id); guardar(); pintar(); avisar(`${Rutinas.porId[id].nombre} ya no estará en tu plan.`, () => { D().excluidos = D().excluidos.filter(x => x !== id); }); },
    incluir(b) { D().excluidos = D().excluidos.filter(x => x !== b.dataset.id); guardar(); pintar(); },
    terminar() {
      const s = D().sesiones[ui.sesF];
      if (s.tipo === 'cardio') { const m = leer($('#min-cardio').value, true); if (!m) return avisar('Escribe los minutos que hiciste.'); s.minutos = Calc.limitar(Math.round(m), 1, 600); }
      else if (!s.ejercicios.some(e => e.series.some(z => z.ok))) return avisar('Marca al menos una serie, o descarta la sesión.');
      s.completa = true; ui.editarSes = null; clearInterval(reloj); descanso.hidden = true; guardar(); pintar(); scrollTo(0, 0); avisar('Sesión guardada.');
    },
    'editar-ses'(b) { ui.editarSes = b.dataset.d; pintar(); },
    async 'borrar-ses'(b) { const f = b.dataset.d, s = D().sesiones[f]; if (!await preguntar('Eliminar sesión', 'Se borrará lo anotado en esta sesión.', 'Eliminar')) return; delete D().sesiones[f]; ui.editarSes = null; clearInterval(reloj); descanso.hidden = true; guardar(); pintar(); avisar('Sesión eliminada.', () => { D().sesiones[f] = s; }); },
    parar() { clearInterval(reloj); descanso.hidden = true; },
    'meta-manual'() { const l = limitesMeta(); ui.h = { t: 'meta' }; abrirHoja(`${cab('Fijar meta a mano')}<form data-f="meta" class="hform">${campo('mm', 'Calorías por día', l.met.kcal, INT, 'kcal')}<p id="mm-msg" class="nota" role="status"></p><p class="nota">Rango permitido para ti: ${ent(l.min)} a ${ent(l.max)} kcal.</p><button class="b1 full" id="mm-ok">Guardar meta</button></form>`); mensajeMeta(); },
    csv(b) { descargar(`pulso-${b.dataset.t}-${hoy()}.csv`, Estado.CSV[b.dataset.t](), 'text/csv;charset=utf-8'); },
    respaldar,
    async 'borrar-todo'() { if (!await preguntar('Borrar todos los datos', 'Se borran perfil, comidas, pesos y entrenamientos de este navegador. No se puede deshacer. Guarda un respaldo antes si quieres conservarlos.', 'Borrar todo')) return; Estado.reiniciar(); ui.vista = 'hoy'; abrirAsistente('inicio'); }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a]) A[b.dataset.a](b); });

  const errHoja = t => { $('.error', hoja).textContent = t; };
  const F = {
    peso(f) {
      const kg = leer($(`[inputmode]`, f).value), fe = ($('[name=fecha]', f) || $('#p-fecha', f)).value;
      if (!(kg >= 30 && kg <= 350)) return avisar('Escribe un peso en kilos, entre 30 y 350.');
      if (!fe || fe > hoy()) return avisar('Elige una fecha que no sea futura.');
      const ant = D().pesos[fe]; D().pesos[fe] = Math.round(kg * 10) / 10; guardar(); pintar(); avisar(`${dec(kg)} kg guardado.`, () => { if (ant) D().pesos[fe] = ant; else delete D().pesos[fe]; });
    },
    cantidad() {
      const n = leer($('#cant').value); if (!(n >= 0.05 && n <= 99)) return errHoja('Escribe una cantidad entre 0,05 y 99.');
      const { sel, reg } = ui.h; if (reg) { reg.cant = n; reg.comida = $('#mover').value; guardar(); cerrarHoja(); } else sumarAHoja([{ ...sel, aid: sel.id, cant: n }]);
    },
    alimento() {
      const g = i => { const v = $(i).value.trim(); return v ? leer(v) : 0; }, nombre = $('#al-nombre').value.trim(), p = g('#al-p'), c = g('#al-c'), gr = g('#al-g'), kt = $('#al-kcal').value.trim();
      if (!nombre) return errHoja('Escribe un nombre.');
      const kcal = kt ? leer(kt, true) : Math.round(p * 4 + c * 4 + gr * 9);
      if ([p, c, gr].some(x => !(x <= 999)) || !(kcal <= 9999)) return errHoja('Revisa los números: usa sólo cifras y coma decimal.');
      if (!kt && !p && !c && !gr) return errHoja('Escribe las calorías o los macros.');
      const v = { nombre, porcion: $('#al-porcion').value.trim() || '1 porción', kcal, p, c, g: gr }, h = ui.h;
      if (h.ali) Object.assign(h.ali, v); else D().alimentos.push(h.nuevo = { id: Estado.nuevoId(), cat: 'Propios', ...v });
      guardar(); if (h.t === 'agregar') pintarCantidad(h.nuevo, 1); else { h.q = ''; pintarBase(); }
    },
    frec() { const n = $('#fr-nombre').value.trim(); if (!n) return errHoja('Escribe un nombre.'); D().frecuentes.push({ id: Estado.nuevoId(), nombre: n, items: ui.h.items.map(({ fecha, comida, ...i }) => ({ ...i })) }); guardar(); cerrarHoja(); avisar(`«${n}» guardada en comidas frecuentes.`); },
    meta() {
      const v = mensajeMeta(); if (!v) return; const { met } = limitesMeta(), pl = D().plan;
      nuevaMeta(v, met.tdee, 'Fijada a mano'); pl.ancla = { fecha: hoy(), peso: Estado.pesoActual() }; pl.ultimaRevision = hoy(); guardar(); cerrarHoja(); avisar(`Nueva meta: ${ent(v)} kcal.`);
    }
  };
  document.addEventListener('submit', e => { if (e.target.method === 'dialog') return; e.preventDefault(); if (e.target.id === 'asis') siguientePaso(); else F[e.target.dataset.f]?.(e.target); });

  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'buscar') { ui.h.q = t.value; pintarResultados(); }
    else if (t.id === 'buscar-base') { ui.h.q = t.value; listaBase(); }
    else if (t.id === 'cant') pintarCalc();
    else if (t.id === 'mm') mensajeMeta();
    else if (t.id === 'ritmo') { ui.asis.b.ritmo = +t.value; $('#ritmo-caja').innerHTML = ritmoHtml(ui.asis.b); $('#ritmo').focus(); }
    else if (t.id === 'limitaciones') { ui.asis.b.limitaciones = t.value; $('#limit-caja').innerHTML = limitacionesHtml(ui.asis.b); }
    else if (t.dataset.s) { const [i, k, c] = t.dataset.s.split(','), z = D().sesiones[ui.sesF].ejercicios[i].series[k], v = leer(t.value); z[c] = Number.isNaN(v) ? null : Calc.limitar(c === 'reps' ? Math.round(v) : v, 0, 999); guardar(); }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'objetivo') { const b = ui.asis.b; b.objetivo = t.value; b.ritmo = Calc.RITMOS[t.value]?.def || 0; $('#ritmo-caja').innerHTML = ritmoHtml(b); $('#meta-caja').hidden = t.value === 'mantener'; }
    else if (t.name === 'zonas') ui.asis.b.zonas = $$('[name=zonas]:checked:not(:disabled)').map(x => x.value);
    else if (t.name === 'comida' && ui.h) { ui.h.c = t.value; pintarResultados(); }
    else if (t.name === 'rango') { ui.rango = +t.value; dibujar(); }
    else if (t.name === 'periodo') { ui.periodo = t.value; pintar(); }
    else if (t.name === 'sueno') { D().sueno[hoy()] = t.value; ui.version = null; guardar(); pintar(); }
    else if (t.name === 'version') { ui.version = t.value; pintar(); }
  });
  const porHash = () => { const v = location.hash.slice(1); if (VISTAS[v] && v !== ui.vista) { ui.vista = v; if (hoja.open) hoja.close(); pintar(); scrollTo(0, 0); } };
  addEventListener('popstate', porHash);
  // Si la app queda abierta de un día para otro, «hoy» debe avanzar
  document.addEventListener('visibilitychange', () => { if (!document.hidden && hoy() !== ultimoHoy) { if (ui.fecha === ultimoHoy) ui.fecha = hoy(); ultimoHoy = hoy(); ui.version = ui.dia = null; if (!hoja.open && !ui.asis) pintar(); } });
  addEventListener('storage', e => { if (e.key === Estado.CLAVE) { Estado.cargar(); if (hoja.open) hoja.close(); else if (!ui.asis) pintar(); } });
  let ancho = innerWidth; addEventListener('resize', () => { if (innerWidth !== ancho) { ancho = innerWidth; dibujar(); } });

  Estado.cargar();
  if (VISTAS[location.hash.slice(1)]) ui.vista = location.hash.slice(1);
  pintar();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
