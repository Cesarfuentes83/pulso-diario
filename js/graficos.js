/* Gráficos SVG sin dependencias. */
const Graficos = (() => {
  const n1 = v => v.toFixed(1).replace('.', ',');
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const corta = f => `${+f.slice(8)} ${MES[+f.slice(5, 7) - 1]}`;

  /** puntos: [{f, bruto, media, meta}] — un elemento por día. */
  function peso(caja, puntos) {
    const W = Math.max(280, caja.clientWidth), H = 250, L = 38, R = 14, T = 14, B = 28;
    const vals = puntos.flatMap(p => [p.bruto, p.media, p.meta]).filter(v => v != null);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    const paso = [0.5, 1, 2, 5, 10, 20].find(s => (hi - lo + s) / s <= 5) || 50;
    lo = Math.floor((lo - paso * 0.2) / paso) * paso; hi = Math.ceil((hi + paso * 0.2) / paso) * paso;
    const N = puntos.length;
    const x = i => (N === 1 ? (L + W - R) / 2 : L + i / (N - 1) * (W - L - R));
    const y = v => T + (hi - v) / (hi - lo) * (H - T - B);
    const linea = k => { let d = '', sube = true; puntos.forEach((p, i) => { if (p[k] == null) return; d += `${sube ? 'M' : 'L'}${x(i).toFixed(1)} ${y(p[k]).toFixed(1)}`; sube = false; }); return d; };
    let s = '';
    for (let v = lo; v <= hi + 1e-6; v += paso) s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="g-grilla"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${paso < 1 ? n1(v) : v}</text>`;
    const cuantas = Math.min(4, N), usadas = new Set();
    for (let k = 0; k < cuantas; k++) {
      const i = cuantas === 1 ? 0 : Math.round(k * (N - 1) / (cuantas - 1));
      if (usadas.has(i)) continue; usadas.add(i);
      s += `<text x="${x(i)}" y="${H - 6}" text-anchor="${N === 1 ? 'middle' : k === 0 ? 'start' : k === cuantas - 1 ? 'end' : 'middle'}">${corta(puntos[i].f)}</text>`;
    }
    s += `<path d="${linea('meta')}" class="g-meta"/>`;
    puntos.forEach((p, i) => { if (p.bruto != null) s += `<circle cx="${x(i)}" cy="${y(p.bruto)}" r="${N > 120 ? 1.8 : 3}" class="g-bruto"/>`; });
    s += `<path d="${linea('media')}" class="g-media"/>`;
    let ult = N - 1; while (ult > 0 && puntos[ult].media == null) ult--;
    if (puntos[ult].media != null) s += `<circle cx="${x(ult)}" cy="${y(puntos[ult].media)}" r="5" class="g-fin"/>`;
    caja.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Tendencia de peso y trayectoria objetivo. Los valores están en la lista de pesajes.">${s}<line id="g-cruz" y1="${T}" y2="${H - B}" class="g-cruz" visibility="hidden"/></svg><div class="g-tip" hidden></div>`;
    const svg = caja.firstChild, cruz = svg.querySelector('#g-cruz'), tip = caja.lastChild;
    const mover = e => {
      const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width;
      const i = N === 1 ? 0 : Math.min(N - 1, Math.max(0, Math.round((px - L) / (W - L - R) * (N - 1)))), p = puntos[i];
      cruz.setAttribute('x1', x(i)); cruz.setAttribute('x2', x(i)); cruz.setAttribute('visibility', 'visible');
      tip.innerHTML = `<b>${corta(p.f)}</b>` + [['Tendencia', p.media], ['Pesaje', p.bruto], ['Trayectoria', p.meta]].filter(a => a[1] != null).map(a => `<span>${a[0]} <b>${n1(a[1])} kg</b></span>`).join('');
      tip.hidden = false;
      tip.style.left = Math.min(r.width - tip.offsetWidth - 4, Math.max(4, x(i) * r.width / W + (x(i) > W / 2 ? -tip.offsetWidth - 10 : 10))) + 'px';
    };
    const salir = () => { tip.hidden = true; cruz.setAttribute('visibility', 'hidden'); };
    svg.addEventListener('pointermove', mover); svg.addEventListener('pointerdown', mover); svg.addEventListener('pointerleave', salir);
  }
  return { peso, corta };
})();
