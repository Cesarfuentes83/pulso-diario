/* Ejercicios y generador del plan semanal (determinista: mismo perfil, mismo plan). */
const Rutinas = (() => {
  // lugares: c = casa sin equipo, m = casa con mancuernas, g = gimnasio
  // tipo: carga (kg), corporal (reps), tiempo (segundos)
  const E = (id, nombre, patron, lugares, nivel, zonas, tipo, guia, paso = 2.5) =>
    ({ id, nombre, patron, lugares, nivel, zonas: zonas ? zonas.split(' ') : [], tipo, guia, paso });

  const EJERCICIOS = [
    E('sentadilla-barra', 'Sentadilla con barra', 'sentadilla', 'g', 2, 'rodilla lumbar cadera hombro', 'carga', 'Baja controlado, pies firmes y tronco estable.', 5),
    E('prensa', 'Prensa de piernas', 'sentadilla', 'g', 1, 'rodilla cadera', 'carga', 'Baja sin despegar la zona lumbar del respaldo.', 5),
    E('sentadilla-goblet', 'Sentadilla goblet', 'sentadilla', 'mg', 1, 'rodilla cadera muneca', 'carga', 'Mancuerna pegada al pecho, codos hacia abajo.', 2),
    E('sentadilla-silla', 'Sentadilla a silla', 'sentadilla', 'cmg', 1, 'rodilla cadera', 'corporal', 'Toca la silla y sube sin impulso.'),
    E('sentadilla-pausa', 'Sentadilla con pausa', 'sentadilla', 'cm', 2, 'rodilla cadera tobillo', 'corporal', 'Quédate 2 segundos abajo antes de subir.'),
    E('sentadilla-pared', 'Sentadilla isométrica en pared', 'sentadilla', 'cmg', 1, 'rodilla', 'tiempo', 'Espalda apoyada; elige una altura cómoda.'),

    E('peso-muerto-rumano', 'Peso muerto rumano con barra', 'bisagra', 'g', 2, 'lumbar cadera', 'carga', 'Lleva la cadera atrás con la espalda neutra.', 5),
    E('peso-muerto-mancuernas', 'Peso muerto rumano con mancuernas', 'bisagra', 'mg', 1, 'lumbar cadera', 'carga', 'Mancuernas cerca de las piernas, rodillas semiflexionadas.', 2),
    E('curl-femoral', 'Curl femoral en máquina', 'bisagra', 'g', 1, 'rodilla', 'carga', 'Vuelve lento, sin levantar la cadera.', 2.5),
    E('puente-deslizante', 'Curl femoral deslizante con toalla', 'bisagra', 'cm', 2, 'rodilla lumbar', 'corporal', 'Cadera arriba mientras deslizas los talones.'),
    E('buenos-dias', 'Bisagra de cadera sin peso', 'bisagra', 'cm', 1, 'lumbar cadera', 'corporal', 'Manos en la cadera, espalda larga.'),
    E('puente-talones', 'Puente con talones lejos', 'bisagra', 'cmg', 1, 'cadera', 'corporal', 'Talones un poco más lejos para sentir la parte posterior del muslo.'),

    E('zancada-atras-mancuernas', 'Zancada atrás con mancuernas', 'unilateral', 'mg', 2, 'rodilla cadera tobillo', 'carga', 'Paso largo hacia atrás; empuja con el pie de adelante.', 2),
    E('zancada-atras', 'Zancada atrás', 'unilateral', 'cmg', 1, 'rodilla cadera tobillo', 'corporal', 'Repeticiones por lado. Apóyate en la pared si lo necesitas.'),
    E('bulgara', 'Sentadilla búlgara', 'unilateral', 'mg', 3, 'rodilla cadera tobillo', 'carga', 'Pie de atrás elevado, baja vertical. Por lado.', 2),
    E('step-up', 'Subida a escalón', 'unilateral', 'cmg', 1, 'rodilla cadera', 'corporal', 'Escalón estable y bajo. Por lado.'),
    E('extension-cuadriceps', 'Extensión de rodilla en máquina', 'unilateral', 'g', 1, 'rodilla', 'carga', 'Sube sin impulso y baja en 3 segundos.'),

    E('hip-thrust', 'Hip thrust con barra', 'gluteo', 'g', 2, 'lumbar cadera', 'carga', 'Mentón recogido, aprieta glúteos arriba.', 5),
    E('puente-mancuerna', 'Puente de glúteos con mancuerna', 'gluteo', 'mg', 1, 'cadera', 'carga', 'Mancuerna sobre la cadera, sube sin arquear.', 2),
    E('puente-gluteo', 'Puente de glúteos', 'gluteo', 'cmg', 1, '', 'corporal', 'Pausa de 1 segundo arriba.'),
    E('almeja', 'Almeja de lado', 'gluteo', 'cmg', 1, '', 'corporal', 'Pies juntos, abre la rodilla sin girar la pelvis. Por lado.'),

    E('press-banca', 'Press de banca', 'empujeH', 'g', 2, 'hombro muneca codo', 'carga', 'Escápulas juntas, baja al pecho con control.'),
    E('press-maquina', 'Press de pecho en máquina', 'empujeH', 'g', 1, 'hombro codo', 'carga', 'Asiento a la altura del pecho.'),
    E('press-mancuernas', 'Press de pecho con mancuernas', 'empujeH', 'mg', 1, 'hombro codo', 'carga', 'En banca o en el suelo; codos a 45°.', 2),
    E('flexiones', 'Flexiones de brazos', 'empujeH', 'cmg', 2, 'hombro muneca codo', 'corporal', 'Cuerpo en línea. Baja en 2 segundos.'),
    E('flexiones-inclinadas', 'Flexiones inclinadas en mesa', 'empujeH', 'cmg', 1, 'hombro muneca codo', 'corporal', 'Mientras más alta la superficie, más fácil.'),
    E('flexiones-pared', 'Flexiones en pared', 'empujeH', 'cmg', 1, 'muneca', 'corporal', 'Paso atrás para aumentar la dificultad.'),
    E('flexiones-declinadas', 'Flexiones con pies elevados', 'empujeH', 'cm', 3, 'hombro muneca codo', 'corporal', 'Pies en una silla estable.'),

    E('press-militar', 'Press militar con barra', 'empujeV', 'g', 2, 'hombro lumbar codo muneca cuello', 'carga', 'Abdomen firme, no arquees la espalda.'),
    E('press-hombro-mancuernas', 'Press de hombro sentado', 'empujeV', 'mg', 1, 'hombro codo cuello', 'carga', 'Espalda apoyada, sube sin chocar las mancuernas.', 2),
    E('press-hombro-maquina', 'Press de hombro en máquina', 'empujeV', 'g', 1, 'hombro codo cuello', 'carga', 'Recorrido cómodo, sin dolor.'),
    E('flexion-pica', 'Flexiones en pica', 'empujeV', 'cm', 2, 'hombro muneca codo cuello', 'corporal', 'Cadera alta, cabeza hacia adelante de las manos.'),
    E('toques-hombro', 'Toques de hombro en plancha', 'empujeV', 'cmg', 1, 'hombro muneca', 'corporal', 'Evita balancear la cadera.'),

    E('remo-polea', 'Remo en polea sentado', 'traccionH', 'g', 1, 'codo', 'carga', 'Pecho alto, lleva los codos atrás.'),
    E('remo-barra', 'Remo con barra', 'traccionH', 'g', 2, 'lumbar codo', 'carga', 'Tronco inclinado y quieto.'),
    E('remo-mancuerna', 'Remo con mancuerna a una mano', 'traccionH', 'mg', 1, 'codo', 'carga', 'Mano libre apoyada. Por lado.', 2),
    E('remo-mesa', 'Remo invertido bajo mesa firme', 'traccionH', 'cm', 2, 'hombro codo muneca', 'corporal', 'Comprueba primero que la mesa sea pesada y estable.'),
    E('remo-toalla', 'Remo con toalla en puerta', 'traccionH', 'cm', 1, 'codo muneca', 'corporal', 'Toalla anudada tras una puerta cerrada; inclínate atrás.'),
    E('retraccion-pared', 'Retracción de escápulas en pared', 'traccionH', 'cmg', 1, '', 'corporal', 'Junta las escápulas y mantén 2 segundos.'),

    E('jalon', 'Jalón al pecho', 'traccionV', 'g', 1, 'hombro codo', 'carga', 'Lleva la barra al pecho, sin balanceo.'),
    E('dominadas', 'Dominadas', 'traccionV', 'g', 3, 'hombro codo', 'corporal', 'Recorrido completo, baja lento.'),
    E('pullover', 'Pullover con mancuerna', 'traccionV', 'mg', 1, 'hombro', 'carga', 'Brazos casi rectos, baja sin arquear la espalda.', 2),
    E('jalon-suelo', 'Tracción boca abajo con toalla', 'traccionV', 'cm', 1, 'hombro lumbar cuello', 'corporal', 'Tensa la toalla y lleva los codos a las costillas.'),
    E('angeles-pared', 'Ángeles en la pared', 'traccionV', 'cmg', 1, 'hombro', 'corporal', 'Desliza los brazos sin despegar la espalda.'),

    E('elevacion-lateral', 'Elevaciones laterales', 'hombro', 'mg', 1, 'hombro', 'carga', 'Sube hasta la altura del hombro.', 1),
    E('face-pull', 'Face pull en polea', 'hombro', 'g', 1, '', 'carga', 'Lleva la cuerda hacia la cara, codos altos.'),
    E('pajaros', 'Elevaciones posteriores', 'hombro', 'mg', 1, 'lumbar', 'carga', 'Tronco inclinado, brazos abiertos.', 1),
    E('y-suelo', 'Elevaciones en Y boca abajo', 'hombro', 'cm', 1, 'hombro cuello', 'corporal', 'Frente apoyada, pulgares hacia arriba.'),

    E('curl-biceps', 'Curl de bíceps con mancuernas', 'biceps', 'mg', 1, 'codo muneca', 'carga', 'Codos quietos junto al cuerpo.', 1),
    E('curl-polea', 'Curl de bíceps en polea', 'biceps', 'g', 1, 'codo', 'carga', 'Baja completo y controlado.'),
    E('curl-toalla', 'Curl isométrico con toalla', 'biceps', 'cm', 1, 'codo muneca', 'tiempo', 'Pisa la toalla y tira hacia arriba. Por lado.'),

    E('triceps-polea', 'Extensión de tríceps en polea', 'triceps', 'g', 1, 'codo', 'carga', 'Codos fijos, extiende por completo.'),
    E('triceps-mancuerna', 'Extensión de tríceps con mancuerna', 'triceps', 'mg', 1, 'codo hombro', 'carga', 'Sobre la cabeza o tendido, sin dolor.', 1),
    E('flexion-cerrada', 'Flexiones cerradas inclinadas', 'triceps', 'cm', 1, 'codo muneca hombro', 'corporal', 'Manos al ancho de los hombros, codos cerca.'),

    E('pantorrilla-maquina', 'Pantorrillas en máquina', 'pantorrilla', 'g', 1, 'tobillo', 'carga', 'Pausa arriba y estira abajo.', 5),
    E('pantorrilla-pie', 'Elevación de talones', 'pantorrilla', 'cmg', 1, 'tobillo', 'corporal', 'En un escalón para mayor recorrido.'),
    E('tibial', 'Elevación de puntas en pared', 'pantorrilla', 'cmg', 1, '', 'corporal', 'Espalda en la pared, levanta las puntas.'),

    E('plancha', 'Plancha frontal', 'core', 'cmg', 1, 'hombro lumbar', 'tiempo', 'Costillas abajo, glúteos firmes.'),
    E('plancha-lateral', 'Plancha lateral', 'core', 'cmg', 2, 'hombro', 'tiempo', 'Rodillas apoyadas para una versión más fácil. Por lado.'),
    E('dead-bug', 'Dead bug', 'core', 'cmg', 1, '', 'corporal', 'Zona lumbar pegada al suelo. Por lado.'),
    E('bird-dog', 'Bird dog', 'core', 'cmg', 1, 'muneca', 'corporal', 'Extiende brazo y pierna contrarios. Por lado.'),
    E('pallof', 'Press Pallof en polea', 'core', 'g', 1, '', 'carga', 'Resiste el giro del tronco. Por lado.')
  ];
  const porId = Object.fromEntries(EJERCICIOS.map(e => [e.id, e]));

  // Si un patrón queda sin opciones, se usan estos en orden
  const RELACIONADOS = {
    sentadilla: ['unilateral', 'gluteo', 'bisagra'], bisagra: ['gluteo', 'core'], unilateral: ['sentadilla', 'gluteo', 'pantorrilla'],
    gluteo: ['bisagra', 'core'], empujeH: ['triceps', 'hombro', 'core'], empujeV: ['hombro', 'empujeH', 'core'],
    traccionH: ['traccionV', 'hombro', 'biceps'], traccionV: ['traccionH', 'hombro'], hombro: ['traccionH', 'core'],
    biceps: ['traccionH', 'core'], triceps: ['empujeH', 'core'], pantorrilla: ['gluteo', 'core'], core: ['gluteo', 'pantorrilla']
  };
  const COMPUESTOS = ['sentadilla', 'bisagra', 'empujeH', 'empujeV', 'traccionH', 'traccionV', 'unilateral'];

  const PLANTILLAS = {
    fullA: ['Cuerpo completo A', ['sentadilla', 'empujeH', 'traccionH', 'bisagra', 'core', 'hombro', 'biceps', 'pantorrilla'], 0],
    fullB: ['Cuerpo completo B', ['bisagra', 'traccionV', 'empujeV', 'unilateral', 'core', 'triceps', 'gluteo', 'hombro'], 1],
    fullC: ['Cuerpo completo C', ['unilateral', 'empujeH', 'traccionH', 'gluteo', 'core', 'pantorrilla', 'biceps', 'triceps'], 1],
    torsoA: ['Tren superior A', ['empujeH', 'traccionH', 'empujeV', 'traccionV', 'biceps', 'triceps', 'core'], 0],
    torsoB: ['Tren superior B', ['traccionV', 'empujeV', 'traccionH', 'empujeH', 'hombro', 'triceps', 'biceps'], 1],
    piernaA: ['Tren inferior A', ['sentadilla', 'bisagra', 'unilateral', 'core', 'pantorrilla', 'gluteo'], 0],
    piernaB: ['Tren inferior B', ['bisagra', 'unilateral', 'sentadilla', 'gluteo', 'core', 'pantorrilla'], 1],
    empuje: ['Empuje', ['empujeH', 'empujeV', 'hombro', 'triceps', 'empujeH', 'core'], 1],
    traccion: ['Tracción', ['traccionV', 'traccionH', 'hombro', 'biceps', 'traccionH', 'core'], 1]
  };
  const DIVISION = {
    1: ['fullA'], 2: ['fullA', 'fullB'], 3: ['fullA', 'fullB', 'fullC'],
    4: ['torsoA', 'piernaA', 'torsoB', 'piernaB'], 5: ['torsoA', 'piernaA', 'empuje', 'piernaB', 'traccion']
  };
  // [fuerza, cardio] según días disponibles
  const REPARTO = {
    bajar: { 2: [2, 0], 3: [2, 1], 4: [3, 1], 5: [3, 2], 6: [4, 2] },
    mantener: { 2: [1, 1], 3: [2, 1], 4: [2, 2], 5: [3, 2], 6: [3, 3] },
    ganar: { 2: [2, 0], 3: [3, 0], 4: [4, 0], 5: [5, 0], 6: [5, 1] }
  };

  // ---- Limitaciones ----
  const ZONAS = { rodilla: 'Rodilla', lumbar: 'Espalda baja', hombro: 'Hombro', muneca: 'Muñeca', codo: 'Codo', cadera: 'Cadera', tobillo: 'Tobillo o pie', cuello: 'Cuello' };
  const PALABRAS = {
    rodilla: /rodilla|menisc|rotul|ligamento|\blca\b|condromalacia|patel/, lumbar: /espalda|lumba|hernia|ciatic|disco|columna|escoliosis/,
    hombro: /hombro|manguito|supraespinoso|clavicula/, muneca: /muneca|carpian|\bmanos?\b/, codo: /codo|epicondil|epitrocl/,
    cadera: /cadera|pubalgia|ingle|\bfemoroacetabular/, tobillo: /tobillo|\bpies?\b|plantar|fascitis|aquiles|esguince/, cuello: /cuello|cervical|torticolis/
  };
  const GENERICAS = new Set('con sin para una uno los las del por peso pecho mano manos barra mesa pared dolor cuando hacer puedo tengo lesion operado maquina sentado mancuerna mancuernas suelo toalla polea espalda rodilla hombro cadera cuello codo firme piernas atras cable lado silla pies pausa'.split(' '));
  const normal = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const zonasDeTexto = t => { const n = normal(t); return Object.keys(PALABRAS).filter(z => PALABRAS[z].test(n)); };
  /** Ejercicios nombrados directamente en el texto, p. ej. «no puedo hacer zancadas ni peso muerto». */
  function nombradosEnTexto(t) {
    const n = normal(t);
    const palabras = n.split(/[^a-z]+/).filter(w => w.length > 4 && !GENERICAS.has(w)).map(w => w.replace(/(es|s)$/, ''));
    return EJERCICIOS.filter(e => {
      const nom = normal(e.nombre);
      if (/peso muerto/.test(n) && /peso muerto/.test(nom)) return true;
      const raices = nom.split(/[^a-z]+/).filter(w => w.length > 4 && !GENERICAS.has(w)).map(w => w.replace(/(es|s)$/, ''));
      return raices.some(r => palabras.includes(r));
    }).map(e => e.id);
  }

  function disponibles(perfil, excluidos = []) {
    const l = { casa: 'c', mancuernas: 'm', gimnasio: 'g' }[perfil.lugar];
    const nivel = { principiante: 1, intermedio: 2, avanzado: 3 }[perfil.nivel];
    const zonas = new Set([...(perfil.zonas || []), ...zonasDeTexto(perfil.limitaciones)]);
    const fuera = new Set([...excluidos, ...nombradosEnTexto(perfil.limitaciones)]);
    const puntaje = e => (e.tipo === 'carga' ? 0 : 10) + (e.lugares === l ? 0 : 1) + (nivel - e.nivel) * 2;
    return EJERCICIOS
      .filter(e => e.lugares.includes(l) && e.nivel <= nivel && !fuera.has(e.id) && !e.zonas.some(z => zonas.has(z)))
      .map((e, i) => [puntaje(e), i, e]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  }

  function prescripcion(ej, perfil) {
    const compuesto = COMPUESTOS.includes(ej.patron);
    const series = { principiante: compuesto ? 3 : 2, intermedio: 3, avanzado: compuesto ? 4 : 3 }[perfil.nivel];
    let rango, descanso;
    if (ej.tipo === 'tiempo') { rango = perfil.nivel === 'principiante' ? [15, 30] : [30, 45]; descanso = 60; }
    else if (ej.tipo === 'corporal') { rango = compuesto ? [8, 15] : [10, 15]; descanso = compuesto ? 90 : 60; }
    else if (compuesto) { rango = perfil.nivel === 'principiante' ? [8, 12] : perfil.nivel === 'avanzado' ? [5, 8] : [6, 10]; descanso = perfil.nivel === 'principiante' ? 90 : 120; }
    else { rango = [10, 15]; descanso = 60; }
    if (perfil.minutos <= 30) descanso = Math.min(descanso, 75);
    return { series, rango, descanso };
  }
  const segundos = x => x.series * (45 + x.descanso);

  function sesionFuerza(clave, perfil, lista) {
    const [nombre, patrones, variante] = PLANTILLAS[clave];
    const usados = new Set(), items = [];
    const buscar = (patron, v, saltar) => {
      for (const p of [patron, ...RELACIONADOS[patron]]) {
        const pool = lista.filter(e => e.patron === p && !saltar.has(e.id));
        // La variante rota sólo entre ejercicios del mismo tipo, para no cambiar carga por algo mucho más fácil
        const mejores = pool.filter(e => e.tipo === pool[0].tipo);
        if (pool.length) return mejores[v % mejores.length];
      }
      return null;
    };
    const presupuesto = (perfil.minutos - 5) * 60;   // 5 min de entrada en calor
    let total = 0;
    for (const patron of patrones) {
      const ej = buscar(patron, variante, usados);
      if (!ej) continue;
      const pres = prescripcion(ej, perfil);
      if (items.length >= 3 && total + segundos(pres) > presupuesto * 1.05) break;
      usados.add(ej.id); total += segundos(pres);
      items.push({ id: ej.id, ...pres });
    }
    // Sesiones cortas: menos series antes que eliminar los básicos
    while (total > presupuesto * 1.1 && items.some(i => i.series > 2)) {
      const it = items.reduce((a, b) => (b.series >= a.series ? b : a));
      it.series--; total = items.reduce((s, i) => s + segundos(i), 0);
    }
    while (total > presupuesto * 1.1 && items.length > 2) { usados.delete(items.pop().id); total = items.reduce((s, i) => s + segundos(i), 0); }
    // Una alternativa distinta por ejercicio; ojalá de menor exigencia de equipo
    const tomados = new Set(usados);
    for (const it of items) {
      const ej = porId[it.id];
      const opciones = [ej.patron, ...RELACIONADOS[ej.patron]].flatMap((p, i) => lista.filter(e => e.patron === p && !tomados.has(e.id)).map(e => [i * 10 + (e.lugares.includes('c') ? 0 : 3), e]));
      const resto = lista.filter(e => !tomados.has(e.id)).map(e => [99, e]);
      const alt = [...opciones, ...resto].sort((a, b) => a[0] - b[0])[0];
      if (alt) { it.alt = alt[1].id; tomados.add(it.alt); } else it.alt = null;
    }
    return { tipo: 'fuerza', nombre, minutos: Math.round(total / 60) + 5, ejercicios: items };
  }

  function sesionCardio(perfil) {
    const zonas = new Set([...(perfil.zonas || []), ...zonasDeTexto(perfil.limitaciones)]);
    const articular = ['rodilla', 'tobillo', 'cadera', 'lumbar'].some(z => zonas.has(z));
    const gym = perfil.lugar === 'gimnasio';
    let minutos = entre(perfil.minutos, 15, perfil.objetivo === 'ganar' ? 25 : perfil.nivel === 'principiante' ? 40 : 50);
    const principal = articular ? (gym ? 'Bicicleta estática suave' : 'Caminata en plano') : gym ? 'Caminata en trotadora con inclinación' : 'Caminata a paso ligero';
    const alt = articular ? (gym ? 'Caminata en plano' : 'Bicicleta suave') : perfil.nivel === 'principiante' ? 'Bicicleta suave' : 'Trote suave o bicicleta';
    return { tipo: 'cardio', nombre: 'Cardio moderado', minutos, actividad: principal, alternativa: alt };
  }
  const entre = (x, a, b) => Math.min(b, Math.max(a, x));

  /** Devuelve 7 posiciones (0 = lunes); null = descanso. */
  function planSemanal(perfil, excluidos = []) {
    const dias = [...new Set(perfil.dias)].sort((a, b) => a - b), n = dias.length;
    const [f, c] = REPARTO[perfil.objetivo][n];
    const lista = disponibles(perfil, excluidos);
    const cardio = new Set();
    for (let i = 0; i < c; i++) cardio.add(Math.min(n - 1, Math.round((i + 1) * n / c) - 1));
    const semana = Array(7).fill(null), claves = DIVISION[f];
    let k = 0;
    dias.forEach((d, i) => { semana[d] = cardio.has(i) ? sesionCardio(perfil) : sesionFuerza(claves[k++], perfil, lista); });
    return semana;
  }

  /** Versión liviana: menos series y menos carga; nunca más ejercicio. */
  function aliviar(s) {
    if (s.tipo === 'cardio') return { ...s, liviana: true, minutos: Math.max(10, Math.round(s.minutos * 0.6 / 5) * 5) };
    return { ...s, liviana: true, minutos: Math.round((s.minutos - 5) * 0.65) + 5, ejercicios: s.ejercicios.map(e => ({ ...e, series: Math.max(1, e.series - 1) })) };
  }

  return { EJERCICIOS, porId, ZONAS, REPARTO, zonasDeTexto, nombradosEnTexto, disponibles, prescripcion, planSemanal, aliviar };
})();

if (typeof module !== 'undefined') module.exports = { Rutinas };
