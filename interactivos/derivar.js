// Figura interactiva: de los desplazamientos a las deformaciones unitarias (derivar).
// Barra en 0 ≤ x ≤ 4 con el desplazamiento «exacto» de la figura T3-derivar de los apuntes
// (calc\fichas_T2T3.py, t3_derivar): u = 0,2 x + 0,025 x² + 0,11 x³/3, ε = du/dx.
// Se interpola u con n elementos lineales o cuadráticos (valores exactos en los nodos, como en la
// figura) y se deriva. A la derecha, el error máximo de u y de ε frente al número de elementos.
// Uso: <div class="mef-int" data-widget="derivar"></div>
(function () {
  "use strict";
  const AZUL = "#1f77b4", NAR = "#e8710a", VERDE = "#2ca02c", MOR = "#9467bd", ROJO = "#d62728";
  const fmt = (x, d = 2) => (Math.abs(x) < 5e-5 ? 0 : x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const tinta = () => getComputedStyle(document.body).color || "#222";
  const L = 4, NMAX = 32;
  const uEx = x => 0.2 * x + 0.025 * x * x + 0.11 * x * x * x / 3;
  const eEx = x => 0.2 + 0.05 * x + 0.11 * x * x;
  const UMAX = uEx(L), EMAX = eEx(L);

  const css = `
  .mef-int{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-int canvas{width:100%;display:block;touch-action:none}
  .mef-int .ctl{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin:6px 0}
  .mef-int .ctl label{display:flex;align-items:center;gap:6px;white-space:nowrap}
  .mef-int input[type=range]{width:160px}
  .mef-int button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-int button.on{background:rgba(31,119,180,.18);border-color:#1f77b4}
  .mef-int .dos-der{display:grid;grid-template-columns:3fr 2fr;gap:12px;align-items:start}
  @media (max-width:700px){.mef-int .dos-der{grid-template-columns:1fr}}
  .mef-int .lectura{font-variant-numeric:tabular-nums;text-align:center;margin:4px 0}
  .mef-int .nota{opacity:.85;font-size:.92em;text-align:center;min-height:2.6em;margin-top:4px}
  .mef-int .rotulo{font-size:.85em;opacity:.7;margin:6px 0 0 2px}`;
  if (!document.getElementById("mef-int-css-der")) {
    const s = document.createElement("style"); s.id = "mef-int-css-der"; s.textContent = css; document.head.appendChild(s);
  }

  // aproximación con n elementos: devuelve u_h(x), ε_h(x) (por la izquierda y por la derecha de cada nodo)
  function aprox(tipo, n) {
    const h = L / n;
    const el = x => Math.min(n - 1, Math.max(0, Math.floor(x / h)));
    if (tipo === "lineal") {
      const uh = x => { const e = el(x), a = e * h; return uEx(a) + (uEx(a + h) - uEx(a)) * (x - a) / h; };
      const ehE = (e, x) => (uEx((e + 1) * h) - uEx(e * h)) / h;
      return { h, uh, ehE, el, gauss: [0] };
    }
    const coef = e => { const a = e * h, m = a + h / 2; return [uEx(a), uEx(m), uEx(a + h), m]; };
    const uh = x => { const e = el(x), [ua, um, ub, m] = coef(e), xi = (x - m) / (h / 2); return ua * xi * (xi - 1) / 2 + um * (1 - xi * xi) + ub * xi * (xi + 1) / 2; };
    const ehE = (e, x) => { const [ua, um, ub, m] = coef(e), xi = (x - m) / (h / 2); return (ua * (2 * xi - 1) / 2 - 2 * um * xi + ub * (2 * xi + 1) / 2) / (h / 2); };
    return { h, uh, ehE, el, gauss: [-1 / Math.sqrt(3), 1 / Math.sqrt(3)] };
  }
  // errores máximos relativos (%) en u, en ε y en ε solo en los puntos de Gauss; y el mayor salto
  const cache = {};
  function errores(tipo, n) {
    const k = tipo + n; if (cache[k]) return cache[k];
    const A = aprox(tipo, n); let eu = 0, ee = 0, eg = 0, salto = 0;
    for (let e = 0; e < n; e++) {
      for (let i = 0; i <= 40; i++) {
        const x = (e + i / 40) * A.h;
        eu = Math.max(eu, Math.abs(A.uh(Math.min(x, L - 1e-12)) - uEx(x)));
        ee = Math.max(ee, Math.abs(A.ehE(e, x) - eEx(x)));
      }
      A.gauss.forEach(g => { const x = (e + 0.5 + g / 2) * A.h; eg = Math.max(eg, Math.abs(A.ehE(e, x) - eEx(x))); });
      if (e > 0) salto = Math.max(salto, Math.abs(A.ehE(e, e * A.h) - A.ehE(e - 1, e * A.h)));
    }
    return (cache[k] = { eu: 100 * eu / UMAX, ee: 100 * ee / EMAX, eg: 100 * eg / EMAX, salto });
  }

  function derivar(cont) {
    let tipo = "lineal", n = 4, xc = null;
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const bt = [["lineal", "Lineales"], ["cuadratico", "Cuadráticos"]].map(([k, t]) => { const b = document.createElement("button"); b.textContent = t; b.onclick = () => { tipo = k; todo(); }; ctl.appendChild(b); return [k, b]; });
    const l = document.createElement("label");
    l.innerHTML = 'Elementos: <input type="range" min="1" max="' + NMAX + '" step="1" value="4"> <b class="nv">4</b>';
    ctl.appendChild(l);
    const sl = l.querySelector("input"), nv = l.querySelector(".nv");
    sl.oninput = () => { n = +sl.value; todo(); };
    const dos = document.createElement("div"); dos.className = "dos-der"; cont.appendChild(dos);
    const izq = document.createElement("div"), der = document.createElement("div"); dos.appendChild(izq); dos.appendChild(der);
    const r1 = document.createElement("div"); r1.className = "rotulo"; r1.innerHTML = "Desplazamiento <i>u</i>(<i>x</i>)"; izq.appendChild(r1);
    const cU = document.createElement("canvas"); izq.appendChild(cU);
    const r2 = document.createElement("div"); r2.className = "rotulo"; r2.innerHTML = "Su derivada: deformación unitaria ε = d<i>u</i>/d<i>x</i>"; izq.appendChild(r2);
    const cE = document.createElement("canvas"); izq.appendChild(cE);
    const r3 = document.createElement("div"); r3.className = "rotulo"; r3.innerHTML = "Error máximo frente al número de elementos (escalas logarítmicas)"; der.appendChild(r3);
    const cC = document.createElement("canvas"); der.appendChild(cC);
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);
    const M = { l: 38, r: 10 };

    function ejes(c, padre, alto, ymax, marcas, eje) {
      const w = padre.clientWidth, r = window.devicePixelRatio || 1;
      c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
      const W = w - M.l - M.r, H = alto - (eje ? 24 : 10);
      const X = x => M.l + (x / L) * W, Y = y => 6 + (1 - y / ymax) * (H - 6), ink = tinta();
      g.strokeStyle = ink; g.fillStyle = ink; g.font = "11px sans-serif"; g.lineWidth = 1;
      g.globalAlpha = 0.12; marcas.forEach(v => { g.beginPath(); g.moveTo(M.l, Y(v)); g.lineTo(M.l + W, Y(v)); g.stroke(); });
      g.globalAlpha = 0.6; g.beginPath(); g.moveTo(M.l, 6); g.lineTo(M.l, H); g.lineTo(M.l + W, H); g.stroke();
      g.textAlign = "right"; marcas.forEach(v => g.fillText(fmt(v, v % 1 ? 1 : 0), M.l - 5, Y(v) + 4));
      if (eje) { g.textAlign = "center"; for (let x = 0; x <= L; x++) g.fillText(x, X(x), H + 14); }
      g.globalAlpha = 1;
      return { g, X, Y, W, H, ink };
    }
    function exacta(a, f) {
      a.g.save(); a.g.strokeStyle = a.ink; a.g.globalAlpha = 0.55; a.g.lineWidth = 1.8; a.g.setLineDash([6, 5]);
      a.g.beginPath(); for (let i = 0; i <= 160; i++) { const x = i / 160 * L; i ? a.g.lineTo(a.X(x), a.Y(f(x))) : a.g.moveTo(a.X(x), a.Y(f(x))); } a.g.stroke(); a.g.restore();
    }
    function cursor(a) {
      if (xc === null) return;
      a.g.save(); a.g.strokeStyle = a.ink; a.g.globalAlpha = 0.35; a.g.setLineDash([3, 3]);
      a.g.beginPath(); a.g.moveTo(a.X(xc), 4); a.g.lineTo(a.X(xc), a.H); a.g.stroke(); a.g.restore();
    }

    function dibuja() {
      const A = aprox(tipo, n), nod = tipo === "lineal" ? n + 1 : 2 * n + 1;
      // u
      let a = ejes(cU, izq, 150, 3.9, [1, 2, 3]);
      cursor(a); exacta(a, uEx);
      a.g.strokeStyle = NAR; a.g.lineWidth = 2.6;
      a.g.beginPath(); for (let i = 0; i <= 400; i++) { const x = i / 400 * L; const y = A.uh(Math.min(x, L - 1e-12)); i ? a.g.lineTo(a.X(x), a.Y(y)) : a.g.moveTo(a.X(x), a.Y(y)); } a.g.stroke();
      for (let k = 0; k < nod; k++) { const x = k * L / (nod - 1); a.g.fillStyle = AZUL; a.g.beginPath(); a.g.arc(a.X(x), a.Y(uEx(x)), nod > 30 ? 2 : 3.5, 0, 7); a.g.fill(); }
      // ε
      a = ejes(cE, izq, 170, 2.5, [0.5, 1, 1.5, 2], true);
      cursor(a);
      // franja de error
      a.g.fillStyle = ROJO; a.g.globalAlpha = 0.18;
      for (let e = 0; e < n; e++) {
        a.g.beginPath();
        for (let i = 0; i <= 30; i++) { const x = (e + i / 30) * A.h; i ? a.g.lineTo(a.X(x), a.Y(A.ehE(e, x))) : a.g.moveTo(a.X(x), a.Y(A.ehE(e, x))); }
        for (let i = 30; i >= 0; i--) { const x = (e + i / 30) * A.h; a.g.lineTo(a.X(x), a.Y(eEx(x))); }
        a.g.closePath(); a.g.fill();
      }
      a.g.globalAlpha = 1;
      exacta(a, eEx);
      a.g.strokeStyle = NAR; a.g.lineWidth = 2.6;
      for (let e = 0; e < n; e++) { a.g.beginPath(); a.g.moveTo(a.X(e * A.h), a.Y(A.ehE(e, e * A.h))); a.g.lineTo(a.X((e + 1) * A.h), a.Y(A.ehE(e, (e + 1) * A.h))); a.g.stroke(); }
      a.g.strokeStyle = ROJO; a.g.lineWidth = 1.4;
      for (let e = 1; e < n; e++) { a.g.beginPath(); a.g.moveTo(a.X(e * A.h), a.Y(A.ehE(e - 1, e * A.h))); a.g.lineTo(a.X(e * A.h), a.Y(A.ehE(e, e * A.h))); a.g.stroke(); }
      if (n <= 16) for (let e = 0; e < n; e++) A.gauss.forEach(gq => { const x = (e + 0.5 + gq / 2) * A.h; a.g.fillStyle = "#f2c200"; a.g.strokeStyle = a.ink; a.g.lineWidth = 1; a.g.beginPath(); a.g.arc(a.X(x), a.Y(A.ehE(e, x)), 3.5, 0, 7); a.g.fill(); a.g.stroke(); });
      a.g.fillStyle = a.ink; a.g.textAlign = "center"; a.g.font = "11px sans-serif"; a.g.fillText("x", M.l + a.W / 2, a.H + 22);
      // convergencia
      const w = der.clientWidth, alto = 300, r = window.devicePixelRatio || 1;
      cC.width = w * r; cC.height = alto * r; cC.style.height = alto + "px";
      const g = cC.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
      const m = { l: 46, r: 10, t: 10, b: 62 }, W = w - m.l - m.r, H = alto - m.t - m.b, ink = tinta();
      const lx0 = 0, lx1 = Math.log10(NMAX), ly0 = -4, ly1 = 2;
      const X = v => m.l + (Math.log10(v) - lx0) / (lx1 - lx0) * W, Y = v => m.t + H - (Math.log10(Math.max(v, 1e-4)) - ly0) / (ly1 - ly0) * H;
      g.strokeStyle = ink; g.fillStyle = ink; g.font = "11px sans-serif"; g.lineWidth = 1;
      g.globalAlpha = 0.6; g.beginPath(); g.moveTo(m.l, m.t); g.lineTo(m.l, m.t + H); g.lineTo(m.l + W, m.t + H); g.stroke();
      g.textAlign = "right";
      [0.001, 0.01, 0.1, 1, 10, 100].forEach(v => { g.fillText(v >= 1 ? v + " %" : fmt(v, -Math.log10(v)) + " %", m.l - 4, Y(v) + 4); g.globalAlpha = 0.12; g.beginPath(); g.moveTo(m.l, Y(v)); g.lineTo(m.l + W, Y(v)); g.stroke(); g.globalAlpha = 0.6; });
      g.textAlign = "center"; [1, 2, 4, 8, 16, 32].forEach(v => g.fillText(v, X(v), m.t + H + 14));
      g.fillText("elementos", m.l + W / 2, m.t + H + 28);
      g.globalAlpha = 1;
      const serie = (tp, campo, col, act) => {
        g.strokeStyle = col; g.fillStyle = col; g.globalAlpha = act ? 1 : 0.22; g.lineWidth = act ? 2.2 : 1.4;
        g.beginPath(); for (let k = 1; k <= NMAX; k++) { const v = errores(tp, k)[campo]; k > 1 ? g.lineTo(X(k), Y(v)) : g.moveTo(X(k), Y(v)); } g.stroke();
        if (act) { g.beginPath(); g.arc(X(n), Y(errores(tp, n)[campo]), 5, 0, 7); g.fill(); }
        g.globalAlpha = 1;
      };
      const otro = tipo === "lineal" ? "cuadratico" : "lineal";
      serie(otro, "eu", AZUL, false); serie(otro, "ee", ROJO, false);
      serie(tipo, "eu", AZUL, true); serie(tipo, "ee", ROJO, true);
      // leyenda
      g.font = "12px sans-serif"; g.textAlign = "left";
      [[ROJO, "error de ε (tensiones)"], [AZUL, "error de u"]].forEach(([col, t], i) => {
        const yy = m.t + H + 42 + 14 * i, xx = m.l;
        g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.moveTo(xx, yy - 4); g.lineTo(xx + 16, yy - 4); g.stroke();
        g.fillStyle = ink; g.fillText(t, xx + 20, yy);
      });
      g.globalAlpha = 0.6; g.font = "11px sans-serif"; g.fillStyle = ink; g.textAlign = "right";
      g.fillText("claras: " + (otro === "lineal" ? "lineales" : "cuadráticos"), m.l + W, m.t + 12); g.globalAlpha = 1;
    }

    function todo() {
      dibuja();
      const E = errores(tipo, n), nod = tipo === "lineal" ? n + 1 : 2 * n + 1;
      nv.textContent = n;
      bt.forEach(([k, b]) => b.classList.toggle("on", k === tipo));
      let t = `${n} ${n > 1 ? "elementos" : "elemento"} ${tipo === "lineal" ? (n > 1 ? "lineales" : "lineal") : (n > 1 ? "cuadráticos" : "cuadrático")}, ${nod} nodos · error máximo de <i>u</i>: <b style="color:${AZUL}">${fmt(E.eu, E.eu < 0.1 ? 3 : 2)} %</b>`
        + ` · de ε: <b style="color:${ROJO}">${fmt(E.ee, E.ee < 0.1 ? 3 : 2)} %</b> (<b>${fmt(E.ee / E.eu, 0)}</b> veces más)`
        + ` · de ε en los puntos de integración: <b>${E.eg < 1e-6 ? "0 %</b> (exacta en este ejemplo, porque <i>u</i> es un polinomio de grado 3)" : fmt(E.eg, E.eg < 0.1 ? 3 : 2) + " %</b>"}`;
      if (xc !== null) {
        const A = aprox(tipo, n), e = A.el(xc);
        t += `<br>En x = ${fmt(xc)}: u exacta ${fmt(uEx(xc), 3)}, aproximada ${fmt(A.uh(Math.min(xc, L - 1e-12)), 3)} · ε exacta ${fmt(eEx(xc), 3)}, aproximada ${fmt(A.ehE(e, xc), 3)}`;
      } else t += `<br><span style="opacity:.6">Pasa el ratón (o el dedo) por las gráficas para leer los valores en un punto.</span>`;
      lect.innerHTML = t;
      const E2 = errores(tipo, Math.min(NMAX, 2 * n));
      if (tipo === "lineal" && n <= 4) nota.innerHTML = "El desplazamiento a tramos rectos casi coincide con la curva; su derivada, en cambio, sale a <b>escalones</b>, con un salto en cada nodo. Derivar pierde precisión.";
      else if (tipo === "lineal") nota.innerHTML = `Al duplicar los elementos, el error de <i>u</i> se divide por unas ${fmt(E.eu / E2.eu, 0)} y el de ε solo por unas ${fmt(E.ee / E2.ee, 0)}: los dos bajan, pero las tensiones siempre van por detrás y piden más malla.`;
      else if (n <= 2) nota.innerHTML = "Con cuadráticos la derivada va a tramos inclinados y los saltos son pequeños; aun así, el error de ε sigue siendo mayor que el de <i>u</i>.";
      else nota.innerHTML = `Con cuadráticos todo converge más deprisa (al duplicar los elementos, el error de ε se divide por unas ${fmt(E.ee / E2.ee, 0)}), pero el orden se mantiene: primero converge el desplazamiento y después la tensión.`;
    }
    [cU, cE].forEach(c => {
      c.addEventListener("pointermove", ev => { const r = c.getBoundingClientRect(), x = (ev.clientX - r.left - M.l) / (r.width - M.l - M.r) * L; xc = x >= 0 && x <= L ? x : null; todo(); });
      c.addEventListener("pointerleave", () => { xc = null; todo(); });
    });
    window.addEventListener("resize", todo);
    new MutationObserver(() => { todo(); setTimeout(todo, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    todo();
  }

  function arranca() {
    document.querySelectorAll('.mef-int[data-widget="derivar"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; derivar(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
