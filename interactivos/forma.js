// Figura interactiva: funciones de forma de un elemento de barra (lineal y cuadrático).
// Arriba, las N_i(ξ); en medio, el desplazamiento u(ξ) = Σ N_i u_i, con los nodos arrastrables;
// abajo, su derivada (la deformación unitaria). JavaScript a mano + canvas 2D.
// Uso: <div class="mef-int" data-widget="forma"></div>
(function () {
  "use strict";
  const COL = ["#1f77b4", "#e8710a", "#2ca02c"];
  const fmt = (x, d = 2) => (Math.abs(x) < 5e-4 ? 0 : x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const tinta = () => getComputedStyle(document.body).color || "#222";

  const css = `
  .mef-int{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-int canvas{width:100%;display:block;touch-action:none}
  .mef-int .ctl{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:6px 0}
  .mef-int .ctl label{display:flex;align-items:center;gap:6px;white-space:nowrap}
  .mef-int input[type=range]{width:150px}
  .mef-int button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-int button.on{background:rgba(31,119,180,.18);border-color:#1f77b4}
  .mef-int .lectura{font-variant-numeric:tabular-nums;text-align:center;margin:4px 0}
  .mef-int .nota{opacity:.85;font-size:.92em;text-align:center;min-height:2.6em;margin-top:4px}
  .mef-int .rotulo{font-size:.85em;opacity:.7;margin:6px 0 0 2px}`;
  if (!document.getElementById("mef-int-css-forma")) {
    const s = document.createElement("style"); s.id = "mef-int-css-forma"; s.textContent = css; document.head.appendChild(s);
  }

  // nodos en ξ y funciones de forma (y sus derivadas) de cada elemento
  const ELEM = {
    lineal: {
      xi: [-1, 1], nombre: ["1", "2"],
      N: x => [(1 - x) / 2, (1 + x) / 2],
      dN: x => [-0.5, 0.5],
    },
    cuadratico: {
      xi: [-1, 0, 1], nombre: ["1", "2", "3"],
      N: x => [x * (x - 1) / 2, 1 - x * x, x * (x + 1) / 2],
      dN: x => [x - 0.5, -2 * x, x + 0.5],
    },
  };

  function forma(cont) {
    let tipo = "lineal", xi = 0.3, u = { lineal: [0.2, 0.9], cuadratico: [0.2, 1.2, 0.9] }, exacta = null, arrastra = -1;
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const bt = [["lineal", "Lineal (2 nodos)"], ["cuadratico", "Cuadrático (3 nodos)"]].map(([k, t]) => {
      const b = document.createElement("button"); b.textContent = t; b.onclick = () => { tipo = k; todo(); }; ctl.appendChild(b); return [k, b];
    });
    const l = document.createElement("label");
    l.innerHTML = 'Punto ξ: <input type="range" min="-1" max="1" step="0.01" value="0.3">';
    ctl.appendChild(l);
    const sx = l.querySelector("input"); sx.oninput = () => { xi = +sx.value; todo(); };

    const ctl2 = document.createElement("div"); ctl2.className = "ctl"; cont.appendChild(ctl2);
    const sp = document.createElement("span"); sp.textContent = "Mover los nodos:"; ctl2.appendChild(sp);
    const PRE = [
      ["Todos igual", "rigido"], ["Tracción", "traccion"], ["Una parábola", "parabola"], ["Solo un nodo", "uno"],
    ];
    PRE.forEach(([t, k]) => { const b = document.createElement("button"); b.textContent = t; b.onclick = () => preset(k); ctl2.appendChild(b); });

    const r1 = document.createElement("div"); r1.className = "rotulo"; r1.innerHTML = "Funciones de forma <i>N</i><sub>i</sub>(ξ)"; cont.appendChild(r1);
    const cN = document.createElement("canvas"); cont.appendChild(cN);
    const r2 = document.createElement("div"); r2.className = "rotulo"; r2.innerHTML = "Desplazamiento <i>u</i>(ξ) = Σ <i>N</i><sub>i</sub> <i>u</i><sub>i</sub> — <b>arrastra los nodos</b> arriba o abajo"; cont.appendChild(r2);
    const cU = document.createElement("canvas"); cont.appendChild(cU);
    const r3 = document.createElement("div"); r3.className = "rotulo"; r3.innerHTML = "Su derivada, d<i>u</i>/dξ: la deformación unitaria (salvo una escala)"; cont.appendChild(r3);
    const cE = document.createElement("canvas"); cont.appendChild(cE);
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);

    function preset(k) {
      const E = ELEM[tipo];
      exacta = null;
      if (k === "rigido") u[tipo] = E.xi.map(() => 0.8);
      if (k === "traccion") u[tipo] = E.xi.map(x => 0.3 + 0.6 * x);
      if (k === "uno") u[tipo] = E.xi.map((x, i) => (i === E.xi.length - 1 ? 1 : 0));
      if (k === "parabola") { exacta = x => 1.2 * x * x - 0.2; u[tipo] = E.xi.map(exacta); }
      todo();
    }

    const M = { l: 40, r: 14 };
    function ejes(c, alto, ymin, ymax, marcas) {
      const w = cont.clientWidth - 28, r = window.devicePixelRatio || 1;
      c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
      const W = w - M.l - M.r, H = alto - 22;
      const X = x => M.l + ((x + 1) / 2) * W, Y = y => 6 + (1 - (y - ymin) / (ymax - ymin)) * (H - 6);
      const ink = tinta();
      g.strokeStyle = ink; g.fillStyle = ink; g.font = "11px sans-serif"; g.lineWidth = 1;
      g.globalAlpha = 0.15; marcas.forEach(v => { g.beginPath(); g.moveTo(M.l, Y(v)); g.lineTo(M.l + W, Y(v)); g.stroke(); });
      g.globalAlpha = 0.55; g.beginPath(); g.moveTo(M.l, Y(0)); g.lineTo(M.l + W, Y(0)); g.stroke();
      g.textAlign = "right"; marcas.forEach(v => g.fillText(fmt(v, v % 1 ? 1 : 0), M.l - 5, Y(v) + 4));
      g.textAlign = "center"; [-1, -0.5, 0, 0.5, 1].forEach(v => g.fillText(fmt(v, v % 1 ? 1 : 0), X(v), H + 14));
      g.globalAlpha = 1;
      return { g, X, Y, W, H, ink };
    }
    function curva(g, X, Y, f, color, ancho, alfa = 1, guiones = null) {
      g.save(); g.strokeStyle = color; g.lineWidth = ancho; g.globalAlpha = alfa; if (guiones) g.setLineDash(guiones);
      g.beginPath(); for (let i = 0; i <= 120; i++) { const x = -1 + i / 60; const p = [X(x), Y(f(x))]; i ? g.lineTo(...p) : g.moveTo(...p); }
      g.stroke(); g.restore();
    }
    function cursor(g, X, H, ink) {
      g.save(); g.strokeStyle = ink; g.globalAlpha = 0.35; g.setLineDash([3, 3]);
      g.beginPath(); g.moveTo(X(xi), 4); g.lineTo(X(xi), H); g.stroke(); g.restore();
    }

    let geoU = null;
    function dibuja() {
      const E = ELEM[tipo], n = E.xi.length, U = u[tipo];
      const uf = x => E.N(x).reduce((s, Ni, i) => s + Ni * U[i], 0);
      const duf = x => E.dN(x).reduce((s, d, i) => s + d * U[i], 0);
      // 1) funciones de forma
      let a = ejes(cN, 150, -0.25, 1.1, [0, 0.5, 1]);
      cursor(a.g, a.X, a.H, a.ink);
      for (let i = 0; i < n; i++) curva(a.g, a.X, a.Y, x => E.N(x)[i], COL[i], 2.5);
      const Nx = E.N(xi);
      Nx.forEach((v, i) => { a.g.fillStyle = COL[i]; a.g.beginPath(); a.g.arc(a.X(xi), a.Y(v), 4.5, 0, 7); a.g.fill(); });
      a.g.font = "bold 13px sans-serif"; a.g.textAlign = "center";
      E.xi.forEach((x, i) => { a.g.fillStyle = COL[i]; a.g.fillText("N" + E.nombre[i], a.X(x) + (x < 0 ? 18 : x > 0 ? -18 : 0), a.Y(1) - 2); });
      // 2) desplazamiento
      a = ejes(cU, 210, -1.6, 1.6, [-1.5, -1, -0.5, 0.5, 1, 1.5]);
      geoU = a;
      cursor(a.g, a.X, a.H, a.ink);
      if (exacta) curva(a.g, a.X, a.Y, exacta, a.ink, 2, 0.5, [6, 5]);
      for (let i = 0; i < n; i++) curva(a.g, a.X, a.Y, x => E.N(x)[i] * U[i], COL[i], 1.4, 0.55, [2, 3]);
      curva(a.g, a.X, a.Y, uf, a.ink, 3);
      // barra deformada, en la base (escala de los desplazamientos exagerada)
      E.xi.forEach((x, i) => {
        a.g.fillStyle = COL[i]; a.g.strokeStyle = a.ink; a.g.lineWidth = 1.5;
        a.g.beginPath(); a.g.arc(a.X(x), a.Y(U[i]), arrastra === i ? 9 : 7, 0, 7); a.g.fill(); a.g.stroke();
        a.g.fillStyle = "#fff"; a.g.font = "bold 10px sans-serif"; a.g.textAlign = "center"; a.g.fillText(E.nombre[i], a.X(x), a.Y(U[i]) + 3.5);
      });
      a.g.fillStyle = a.ink; a.g.beginPath(); a.g.arc(a.X(xi), a.Y(uf(xi)), 4, 0, 7); a.g.fill();
      // 3) derivada
      a = ejes(cE, 120, -3.2, 3.2, [-3, -2, -1, 1, 2, 3]);
      cursor(a.g, a.X, a.H, a.ink);
      if (exacta) curva(a.g, a.X, a.Y, x => 2.4 * x, a.ink, 2, 0.5, [6, 5]);
      curva(a.g, a.X, a.Y, duf, "#c0392b", 3);
      // lecturas
      const suma = Nx.reduce((s, v) => s + v, 0);
      lect.innerHTML = `En ξ = ${fmt(xi)}: ` + Nx.map((v, i) => `<span style="color:${COL[i]}">N<sub>${E.nombre[i]}</sub> = ${fmt(v)}</span>`).join(" · ")
        + ` · <b>suma = ${fmt(suma)}</b><br><i>u</i> = ${Nx.map((v, i) => `${fmt(v)}·${fmt(U[i])}`).join(" + ")} = <b>${fmt(uf(xi))}</b> · d<i>u</i>/dξ = <b>${fmt(duf(xi))}</b>`;
      // nota
      const iguales = U.every(v => Math.abs(v - U[0]) < 1e-6);
      if (exacta && tipo === "lineal") nota.innerHTML = "El lineal no puede copiar la parábola (a trazos): entre nodos solo sabe hacer rectas, y su derivada es <b>constante</b>. Prueba el cuadrático.";
      else if (exacta) nota.innerHTML = "El cuadrático copia la parábola sin error, y su derivada varía <b>linealmente</b>, como la tensión de flexión.";
      else if (iguales) nota.innerHTML = "Todos los nodos se mueven lo mismo: el elemento entero se traslada sin deformarse (derivada cero). Es porque las funciones de forma <b>suman 1</b> en todos los puntos.";
      else if (tipo === "lineal") nota.innerHTML = "En el lineal, <i>u</i> es una recta entre los dos nodos y su derivada es <b>constante</b> en todo el elemento: deformación y tensión constantes.";
      else nota.innerHTML = "En el cuadrático, <i>u</i> es una parábola que pasa por los tres nodos y su derivada <b>varía linealmente</b> dentro del elemento.";
      bt.forEach(([k, b]) => b.classList.toggle("on", k === tipo));
    }
    function todo() { dibuja(); }

    // interacción: el ratón fija ξ en cualquier gráfica; en la del medio arrastra los nodos
    function xiDe(ev, c) { const r = c.getBoundingClientRect(); const W = r.width - M.l - M.r; return Math.max(-1, Math.min(1, ((ev.clientX - r.left - M.l) / W) * 2 - 1)); }
    [cN, cE].forEach(c => c.addEventListener("pointermove", ev => { xi = xiDe(ev, c); sx.value = xi; todo(); }));
    cU.addEventListener("pointerdown", ev => {
      const E = ELEM[tipo], x = xiDe(ev, cU);
      let mejor = -1, d = 1e9;
      E.xi.forEach((xn, i) => { const dd = Math.abs(xn - x); if (dd < d) { d = dd; mejor = i; } });
      if (d < 0.25) { arrastra = mejor; cU.setPointerCapture(ev.pointerId); exacta = null; }
    });
    cU.addEventListener("pointermove", ev => {
      if (arrastra < 0) { xi = xiDe(ev, cU); sx.value = xi; todo(); return; }
      const r = cU.getBoundingClientRect(), y = ev.clientY - r.top;
      const H = geoU.H, ymin = -1.6, ymax = 1.6;
      const v = ymin + (1 - (y - 6) / (H - 6)) * (ymax - ymin);
      u[tipo][arrastra] = Math.max(-1.5, Math.min(1.5, Math.round(v * 20) / 20));
      todo();
    });
    const suelta = () => { arrastra = -1; todo(); };
    cU.addEventListener("pointerup", suelta); cU.addEventListener("pointercancel", suelta);
    window.addEventListener("resize", todo);
    new MutationObserver(todo).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    todo();
  }

  function arranca() {
    document.querySelectorAll('.mef-int[data-widget="forma"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; forma(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
