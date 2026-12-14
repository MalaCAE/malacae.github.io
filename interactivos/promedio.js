// Figura interactiva: valores en los elementos frente a valores nodales (promediados), y el ERR.
// Barra 1D con n elementos lineales; la tensión exacta crece hacia la derecha. Es el ejemplo de la
// figura T3-promedio / T3-err de los apuntes (calc\fichas_T2T3.py, t3_promedio y t3_err):
// σ(x) = 0,2 + 0,05 x + 0,11 x² en 0 ≤ x ≤ 4 (E = 1, ilustrativo). En 1D los desplazamientos
// nodales son exactos, así que la tensión de cada elemento es el salto de u entre sus nodos / h.
// Promedio nodal = suma / N (nodo del contorno: un solo elemento). ERR como en t3_err.
// Uso: <div class="mef-int" data-widget="promedio"></div>
(function () {
  "use strict";
  const AZUL = "#1f77b4", NAR = "#e8710a", VERDE = "#2ca02c", ROJO = "#d62728";
  const fmt = (x, d = 2) => (Math.abs(x) < 5e-4 ? 0 : x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  const tinta = () => getComputedStyle(document.body).color || "#222";
  const L = 4, SMAX = 2.2, LIM_ERR = 3;
  const sEx = x => 0.2 + 0.05 * x + 0.11 * x * x;
  const uEx = x => 0.2 * x + 0.025 * x * x + 0.11 * x * x * x / 3;

  const css = `
  .mef-int{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-int canvas{width:100%;display:block;touch-action:none}
  .mef-int .ctl{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin:6px 0}
  .mef-int .ctl label{display:flex;align-items:center;gap:6px;white-space:nowrap}
  .mef-int input[type=range]{width:160px}
  .mef-int button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-int button.on{background:rgba(31,119,180,.18);border-color:#1f77b4}
  .mef-int .lectura{font-variant-numeric:tabular-nums;text-align:center;margin:4px 0}
  .mef-int .nota{opacity:.85;font-size:.92em;text-align:center;min-height:2.6em;margin-top:4px}`;
  if (!document.getElementById("mef-int-css-prom")) {
    const s = document.createElement("style"); s.id = "mef-int-css-prom"; s.textContent = css; document.head.appendChild(s);
  }
  // escala de colores de los programas de EF (azul -> rojo), como en convergencia.js
  function color(v) {
    const t = Math.max(0, Math.min(1, v / SMAX));
    const p = [[0, 0, 0, 255], [0.25, 0, 200, 255], [0.5, 0, 220, 0], [0.75, 255, 230, 0], [1, 230, 0, 0]];
    let i = 0; while (i < p.length - 2 && t > p[i + 1][0]) i++;
    const a = p[i], b = p[i + 1], f = (t - a[0]) / (b[0] - a[0]);
    return `rgb(${a[1] + f * (b[1] - a[1]) | 0},${a[2] + f * (b[2] - a[2]) | 0},${a[3] + f * (b[3] - a[3]) | 0})`;
  }

  function calcula(n) {
    const h = L / n, xs = Array.from({ length: n + 1 }, (_, i) => i * h);
    const el = Array.from({ length: n }, (_, e) => (uEx(xs[e + 1]) - uEx(xs[e])) / h);
    const nod = xs.map((_, i) => i === 0 ? el[0] : i === n ? el[n - 1] : (el[i - 1] + el[i]) / 2);
    const e2 = el.map((s, e) => { const a = nod[e] - s, b = nod[e + 1] - s; return (a * a + a * b + b * b) / 3 * h; });
    const u2 = el.reduce((t, s) => t + s * s * h, 0), sumE2 = e2.reduce((t, v) => t + v, 0);
    const err = e2.map(v => 100 * Math.sqrt(v / ((u2 + sumE2) / n)));
    let salto = 0; for (let e = 1; e < n; e++) salto = Math.max(salto, Math.abs(el[e] - el[e - 1]));
    return { h, xs, el, nod, err, salto };
  }

  function promedio(cont) {
    let n = 4, verErr = false, xc = null;
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const l = document.createElement("label");
    l.innerHTML = 'Elementos: <input type="range" min="2" max="40" step="1" value="4"> <b class="nv">4</b>';
    ctl.appendChild(l);
    const sl = l.querySelector("input"), nv = l.querySelector(".nv");
    sl.oninput = () => { n = +sl.value; todo(); };
    const bE = document.createElement("button"); ctl.appendChild(bE);
    bE.onclick = () => { verErr = !verErr; todo(); };
    const c = document.createElement("canvas"); cont.appendChild(c);
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);
    let geo = null;

    function dibuja(R) {
      const w = cont.clientWidth - 28, ink = tinta();
      const m = { l: 44, r: 12 }, W = w - m.l - m.r;
      const yT = 4, tiraH = 16, yG = yT + 2 * (tiraH + 18) + 6, gH = 210, yB = yG + gH + 48, bH = verErr ? 92 : 0;
      const alto = yB + bH + (verErr ? 22 : 0), r = window.devicePixelRatio || 1;
      c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
      const X = x => m.l + (x / L) * W, Y = s => yG + gH - (s / SMAX) * gH;
      geo = { X, W, m };
      g.font = "12px sans-serif"; g.fillStyle = ink; g.textAlign = "left";

      // 1) las dos tiras de color de la barra
      const tira = (y, txt, f) => {
        g.fillStyle = ink; g.globalAlpha = 0.8; g.fillText(txt, m.l, y + 11); g.globalAlpha = 1;
        const y0 = y + 15;
        for (let p = 0; p < W; p++) { g.fillStyle = color(f((p + 0.5) / W * L)); g.fillRect(m.l + p, y0, 1.2, tiraH); }
        g.strokeStyle = ink; g.lineWidth = 1; g.globalAlpha = 0.5;
        if (n <= 40) R.xs.forEach(x => { g.beginPath(); g.moveTo(X(x), y0); g.lineTo(X(x), y0 + tiraH); g.stroke(); });
        g.globalAlpha = 1; g.strokeRect(m.l, y0, W, tiraH);
      };
      const eDe = x => Math.min(n - 1, Math.floor(x / R.h));
      const sh = x => R.el[eDe(x)];
      const sStar = x => { const e = eDe(x), t = (x - R.xs[e]) / R.h; return R.nod[e] * (1 - t) + R.nod[e + 1] * t; };
      tira(yT, "Valores en los elementos: a cuadros", sh);
      tira(yT + tiraH + 18, "Valores nodales, promediados: suave", sStar);

      // 2) gráfica
      g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 1; g.font = "11px sans-serif";
      g.globalAlpha = 0.12; for (let s = 0.5; s <= 2; s += 0.5) { g.beginPath(); g.moveTo(m.l, Y(s)); g.lineTo(m.l + W, Y(s)); g.stroke(); }
      g.globalAlpha = 0.6; g.beginPath(); g.moveTo(m.l, yG); g.lineTo(m.l, yG + gH); g.lineTo(m.l + W, yG + gH); g.stroke();
      g.textAlign = "right"; for (let s = 0; s <= 2; s += 0.5) g.fillText(fmt(s, 1), m.l - 5, Y(s) + 4);
      g.textAlign = "center"; for (let x = 0; x <= L; x++) g.fillText(x, X(x), yG + gH + 14);
      g.fillText("x", m.l + W / 2, yG + gH + 28);
      g.save(); g.translate(12, yG + gH / 2); g.rotate(-Math.PI / 2); g.fillText("σ", 0, 0); g.restore();
      g.globalAlpha = 1;
      // diferencia sombreada σ* − σh
      if (verErr) {
        g.fillStyle = ROJO; g.globalAlpha = 0.22;
        for (let e = 0; e < n; e++) {
          g.beginPath(); g.moveTo(X(R.xs[e]), Y(R.el[e])); g.lineTo(X(R.xs[e]), Y(R.nod[e])); g.lineTo(X(R.xs[e + 1]), Y(R.nod[e + 1])); g.lineTo(X(R.xs[e + 1]), Y(R.el[e])); g.closePath(); g.fill();
        }
        g.globalAlpha = 1;
      }
      // exacta
      g.strokeStyle = ink; g.globalAlpha = 0.55; g.lineWidth = 1.8; g.setLineDash([6, 5]);
      g.beginPath(); for (let i = 0; i <= 160; i++) { const x = (i / 160) * L; i ? g.lineTo(X(x), Y(sEx(x))) : g.moveTo(X(x), Y(sEx(x))); } g.stroke();
      g.setLineDash([]); g.globalAlpha = 1;
      // elementos: escalones
      g.strokeStyle = NAR; g.lineWidth = 3;
      for (let e = 0; e < n; e++) { g.beginPath(); g.moveTo(X(R.xs[e]), Y(R.el[e])); g.lineTo(X(R.xs[e + 1]), Y(R.el[e])); g.stroke(); }
      // saltos (los mayores, marcados)
      g.strokeStyle = ROJO; g.lineWidth = 1.5;
      for (let e = 1; e < n; e++) { g.beginPath(); g.moveTo(X(R.xs[e]), Y(R.el[e - 1])); g.lineTo(X(R.xs[e]), Y(R.el[e])); g.stroke(); }
      // nodales: poligonal
      g.strokeStyle = AZUL; g.lineWidth = 2;
      g.beginPath(); R.xs.forEach((x, i) => i ? g.lineTo(X(x), Y(R.nod[i])) : g.moveTo(X(x), Y(R.nod[i]))); g.stroke();
      R.xs.forEach((x, i) => { g.fillStyle = "#fff"; g.strokeStyle = AZUL; g.lineWidth = 1.8; g.beginPath(); g.arc(X(x), Y(R.nod[i]), n > 16 ? 2.5 : 4, 0, 7); g.fill(); g.stroke(); });
      // pico en el contorno
      const xF = X(L);
      g.strokeStyle = ROJO; g.fillStyle = ROJO; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(xF - 6, Y(sEx(L))); g.lineTo(xF - 6, Y(R.nod[n])); g.stroke();
      g.beginPath(); g.arc(xF, Y(sEx(L)), 3, 0, 7); g.fill();
      // leyenda
      g.font = "12px sans-serif"; g.textAlign = "left";
      const ley = [[ink, "exacta", [6, 5]], [NAR, "en los elementos, σₕ", null], [AZUL, verErr ? "promediado, σ*" : "promediado (nodal)", null]];
      let lx = m.l + 8, ly = yG + 8;
      ley.forEach(([col, txt, d]) => {
        if (lx + 30 + g.measureText(txt).width > m.l + W) { lx = m.l + 8; ly += 16; }
        g.strokeStyle = col; g.lineWidth = 2.5; g.globalAlpha = col === ink ? 0.55 : 1; if (d) g.setLineDash(d);
        g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + 20, ly); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        g.fillStyle = ink; g.fillText(txt, lx + 25, ly + 4); lx += 34 + g.measureText(txt).width;
      });
      // cursor
      if (xc !== null) {
        g.strokeStyle = ink; g.globalAlpha = 0.35; g.setLineDash([3, 3]); g.lineWidth = 1;
        g.beginPath(); g.moveTo(X(xc), yT + 14); g.lineTo(X(xc), yG + gH); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      }
      // 3) ERR por elemento
      if (verErr) {
        const emax = 1.15 * Math.max(6, ...R.err), YB = v => yB + bH - (v / emax) * bH;
        g.fillStyle = ink; g.font = "12px sans-serif"; g.textAlign = "left"; g.globalAlpha = 0.8;
        g.fillText("ERR de cada elemento (%)", m.l, yB - 6); g.globalAlpha = 1;
        R.err.forEach((v, e) => {
          g.fillStyle = v > LIM_ERR ? ROJO : VERDE; g.globalAlpha = 0.75;
          const x0 = X(R.xs[e]) + 1, x1 = X(R.xs[e + 1]) - 1;
          g.fillRect(x0, YB(v), Math.max(1, x1 - x0), yB + bH - YB(v));
        });
        g.globalAlpha = 1; g.strokeStyle = ink; g.lineWidth = 1;
        g.beginPath(); g.moveTo(m.l, yB + bH); g.lineTo(m.l + W, yB + bH); g.stroke();
        g.setLineDash([4, 4]); g.strokeStyle = ROJO; g.beginPath(); g.moveTo(m.l, YB(LIM_ERR)); g.lineTo(m.l + W, YB(LIM_ERR)); g.stroke(); g.setLineDash([]);
        g.fillStyle = ROJO; g.font = "11px sans-serif"; g.textAlign = "right"; g.fillText("3 %", m.l - 4, YB(LIM_ERR) + 4);
        g.fillStyle = ink; g.fillText(fmt(emax, 0), m.l - 4, yB + 8);
        if (n <= 16) { g.textAlign = "center"; R.err.forEach((v, e) => { g.fillStyle = ink; g.fillText(fmt(v, 1), (X(R.xs[e]) + X(R.xs[e + 1])) / 2, YB(v) - 3); }); }
      }
    }

    function todo() {
      const R = calcula(n);
      dibuja(R);
      nv.textContent = n;
      bE.textContent = verErr ? "Ocultar la estimación del error" : "Estimación del error (ZZ, ERR)";
      bE.classList.toggle("on", verErr);
      const pico = sEx(L), queda = R.nod[n];
      let t = `Mayor salto entre elementos vecinos: <b>${fmt(R.salto)}</b> · en el extremo derecho (x = 4): exacta <b>${fmt(pico)}</b>, promediado <b>${fmt(queda)}</b> (${fmt((queda / pico - 1) * 100, 0)} %)`;
      if (verErr) t += ` · ERR máximo: <b>${fmt(Math.max(...R.err), 1)} %</b>`;
      if (xc !== null) {
        const e = Math.min(n - 1, Math.floor(xc / R.h)), tt = (xc - R.xs[e]) / R.h;
        t += `<br>En x = ${fmt(xc)}: exacta ${fmt(sEx(xc))} · elemento ${e + 1}: <span style="color:${NAR}">${fmt(R.el[e])}</span> · promediado <span style="color:${AZUL}">${fmt(R.nod[e] * (1 - tt) + R.nod[e + 1] * tt)}</span>`;
      } else t += `<br><span style="opacity:.6">Pasa el ratón (o el dedo) por la gráfica para leer los valores en un punto.</span>`;
      lect.innerHTML = t;
      const malos = R.err.filter(v => v > LIM_ERR).length;
      if (verErr) nota.innerHTML = malos === n
        ? `σ* (el promedio nodal) y σ<sub>h</sub> (el valor de cada elemento) se separan en todos los elementos, y más a la derecha, donde la tensión cambia más deprisa: ERR por encima del 3 % en los ${n}. Hay que refinar.`
        : malos > 0
          ? `Con ${n} elementos, ${malos} siguen por encima del 3 %: los de la derecha, donde la tensión cambia más deprisa. Ahí es donde hay que refinar.`
          : `Con ${n} elementos, σ* y σ<sub>h</sub> casi coinciden y el ERR baja del 3 % en todos: la malla ya resuelve bien la tensión.`;
      else if (n <= 6) nota.innerHTML = "Malla gruesa: la tensión salta de un elemento al vecino, y los saltos son el síntoma del error. El trazado promediado los borra, sale suave… y en el extremo derecho, donde está el máximo, se queda por debajo del pico: allí el nodo solo tiene un elemento.";
      else if (n <= 14) nota.innerHTML = "Al refinar, los saltos se reducen: cada vez que se duplican los elementos, más o menos a la mitad. Los dos trazados se van pareciendo.";
      else nota.innerHTML = "Con muchos elementos, los saltos casi desaparecen y los dos trazados dicen lo mismo: es la señal de que la malla recoge bien la tensión ahí. El hueco en el contorno también se cierra.";
    }
    c.addEventListener("pointermove", ev => {
      const r = c.getBoundingClientRect(), x = ((ev.clientX - r.left - geo.m.l) / geo.W) * L;
      xc = x >= 0 && x <= L ? x : null; todo();
    });
    c.addEventListener("pointerleave", () => { xc = null; todo(); });
    window.addEventListener("resize", todo);
    new MutationObserver(() => { todo(); setTimeout(todo, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    if (cont.dataset.modelo === "err") verErr = true;
    todo();
  }

  function arranca() {
    document.querySelectorAll('.mef-int[data-widget="promedio"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; promedio(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
