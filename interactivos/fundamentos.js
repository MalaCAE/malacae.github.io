// Figuras interactivas del bloque «Fundamentos matemáticos del MEF» (fichas TM1–TM4).
// Cinco widgets en un solo archivo (JavaScript a mano + canvas 2D, sin librerías):
//   debil     (TM1) forma débil / trabajos virtuales: residuo y balance con una barra empotrada-libre
//   ritz      (TM2) Rayleigh-Ritz con polinomios, senos o «tiendas» (= elementos finitos de 1.er orden)
//   barra     (TM2) ensamblar, sujetar y resolver la barra con elementos de 1.er y 2.º orden
//   forma2d   (TM3) funciones de forma de T3, Q4, T6 y Q8 como superficie 3D que se gira con el ratón
//   gauss     (TM4) integración de Gauss-Legendre con 1…5 puntos
// Todo adimensional: EA = 1, L = 1, b₀ = 1. Autoprueba: window.mefFundamentosTest() desde la consola.
// Uso: <div class="mef-int" data-widget="debil"></div>  (idem ritz, barra, forma2d, gauss)
(function () {
  "use strict";
  const AZUL = "#1f77b4", NAR = "#e8710a", VERDE = "#2ca02c", ROJO = "#d62728", MORADO = "#9467bd";
  const PAL = [AZUL, NAR, VERDE, MORADO, ROJO, "#17becf", "#8c564b", "#bcbd22"];
  const PI = Math.PI;
  const fmt = (x, d = 2) => (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false });
  const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
  const fmtE = (x, d = 1) => {
    if (x === 0) return "0";
    const [m, e] = x.toExponential(d).split("e");
    return m.replace(".", ",") + "·10" + String(+e).split("").map(c => SUP[c]).join("");
  };
  const tinta = () => getComputedStyle(document.body).color || "#222";
  const rgbDe = c => { const m = (c || "").match(/\d+(\.\d+)?/g); return m && m.length >= 3 ? m.slice(0, 3).map(Number) : null; };
  const fondoRGB = () => { const c = getComputedStyle(document.body).backgroundColor; const v = rgbDe(c); return v && !/rgba\(0, 0, 0, 0\)/.test(c) ? v : [255, 255, 255]; };
  const hexRGB = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mezcla = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
  const rgba = (hex, a) => { const [r, g, b] = hexRGB(hex); return `rgba(${r},${g},${b},${a})`; };
  const sub = n => String(n).split("").map(c => "₀₁₂₃₄₅₆₇₈₉"[+c]).join("");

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
  .mef-int .rotulo{font-size:.85em;opacity:.7;margin:6px 0 0 2px}
  .mef-int table.tg{border-collapse:collapse;margin:6px auto 0;font-size:.85em}
  .mef-int table.tg td,.mef-int table.tg th{border:1px solid rgba(128,128,128,.35);padding:1px 8px;text-align:center}
  .mef-int table.tg .on{background:rgba(31,119,180,.18)}`;
  if (!document.getElementById("mef-int-css-fund")) {
    const s = document.createElement("style"); s.id = "mef-int-css-fund"; s.textContent = css; document.head.appendChild(s);
  }

  // ===================================================================== matemáticas comunes
  // Gauss-Legendre con 15 decimales: [abscisa ≥ 0, peso]
  const GLH = {
    1: [[0, 2]],
    2: [[0.577350269189626, 1]],
    3: [[0, 0.888888888888889], [0.774596669241483, 0.555555555555556]],
    4: [[0.339981043584856, 0.652145154862546], [0.861136311594053, 0.347854845137454]],
    5: [[0, 0.568888888888889], [0.538469310105683, 0.478628670499366], [0.906179845938664, 0.236926885056189]],
  };
  const GL = {};
  for (const n in GLH) {
    const L = [];
    GLH[n].forEach(([x, w]) => { if (x === 0) L.push([0, w]); else { L.push([-x, w]); L.push([x, w]); } });
    GL[n] = L.sort((a, b) => a[0] - b[0]);
  }
  const G5 = GL[5];
  // ∫ f en [a,b] con GL de 5 puntos en m paneles (exacta hasta grado 9 por panel)
  function integra(f, a, b, m = 1) {
    const h = (b - a) / m; let s = 0;
    for (let k = 0; k < m; k++) { const c = a + (k + 0.5) * h; for (const [x, w] of G5) s += w * f(c + x * h / 2); }
    return s * h / 2;
  }
  function integraPor(f, br) { let s = 0; for (let k = 0; k < br.length - 1; k++) s += integra(f, br[k], br[k + 1], 1); return s; }
  const lineal = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  function resuelve(A0, b0) {
    const n = b0.length, A = A0.map((r, i) => r.concat([b0[i]]));
    for (let k = 0; k < n; k++) {
      let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
      [A[k], A[p]] = [A[p], A[k]];
      for (let i = k + 1; i < n; i++) { const f = A[i][k] / A[k][k]; for (let j = k; j <= n; j++) A[i][j] -= f * A[k][j]; }
    }
    const x = Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { let s = A[i][n]; for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; }
    return x;
  }

  // ===================================================================== utilidades de interfaz
  const div = (cls, padre) => { const d = document.createElement("div"); d.className = cls; if (padre) padre.appendChild(d); return d; };
  function grupo(padre, titulo, ops, cb) {
    if (titulo) { const s = document.createElement("span"); s.innerHTML = titulo; padre.appendChild(s); }
    const bs = {};
    ops.forEach(([k, t]) => { const b = document.createElement("button"); b.innerHTML = t; b.onclick = () => cb(k); padre.appendChild(b); bs[k] = b; });
    return { bs, set(k) { for (const q in bs) bs[q].classList.toggle("on", q === String(k)); } };
  }
  function deslizador(padre, texto, min, max, step, val, cb, fm) {
    fm = fm || (v => fmt(v, 2));
    const l = document.createElement("label"), sp = document.createElement("span");
    sp.style.display = "inline-block"; sp.style.minWidth = "7em"; l.appendChild(sp);
    const i = document.createElement("input"); i.type = "range"; i.min = min; i.max = max; i.step = step; i.value = val; l.appendChild(i); padre.appendChild(l);
    const act = () => { sp.innerHTML = texto + " = " + fm(+i.value); }; act();
    i.oninput = () => { act(); cb(+i.value); };
    return { l, i, set(v) { i.value = v; act(); }, get v() { return +i.value; }, mostrar(s) { l.style.display = s ? "" : "none"; } };
  }
  function prepara(c, w, alto) {
    const r = window.devicePixelRatio || 1;
    c.width = Math.round(w * r); c.height = Math.round(alto * r); c.style.height = alto + "px";
    const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0); return g;
  }
  const anchoDe = cont => Math.max(250, cont.clientWidth - 28);
  // marco con ejes; devuelve las conversiones a píxeles
  function ejes(g, R, xr, yr, ink, tx, ty, titulo) {
    const px = x => R.x + (x - xr[0]) / (xr[1] - xr[0]) * R.w, py = y => R.y + R.h - (y - yr[0]) / (yr[1] - yr[0]) * R.h;
    g.save(); g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 1; g.font = "11px sans-serif";
    g.globalAlpha = 0.28; g.strokeRect(R.x + 0.5, R.y + 0.5, R.w, R.h);
    (tx || []).forEach(([v]) => { g.beginPath(); g.moveTo(px(v), R.y + R.h); g.lineTo(px(v), R.y + R.h + 3); g.stroke(); });
    if (yr[0] < 0 && yr[1] > 0) { g.globalAlpha = 0.55; g.beginPath(); g.moveTo(R.x, py(0)); g.lineTo(R.x + R.w, py(0)); g.stroke(); }
    g.globalAlpha = 0.75; g.textAlign = "center";
    (tx || []).forEach(([v, t]) => g.fillText(t, px(v), R.y + R.h + 14));
    g.textAlign = "right";
    (ty || []).forEach(([v, t]) => g.fillText(t, R.x - 4, py(v) + 4));
    if (titulo) { g.textAlign = "left"; g.globalAlpha = 0.9; g.fillText(titulo, R.x, R.y - 6); }
    g.restore();
    return { px, py };
  }
  function traza(g, R, P, f, a, b, n, col, lw, dash) {
    g.save(); g.beginPath(); g.rect(R.x, R.y - 1, R.w, R.h + 2); g.clip();
    g.beginPath();
    for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, y = f(x); i ? g.lineTo(P.px(x), P.py(y)) : g.moveTo(P.px(x), P.py(y)); }
    g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.stroke(); g.restore();
  }
  function relleno(g, R, P, f, a, b, n, col) {
    g.save(); g.beginPath(); g.rect(R.x, R.y - 1, R.w, R.h + 2); g.clip();
    g.beginPath(); g.moveTo(P.px(a), P.py(0));
    for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; g.lineTo(P.px(x), P.py(f(x))); }
    g.lineTo(P.px(b), P.py(0)); g.closePath(); g.fillStyle = col; g.fill(); g.restore();
  }
  const rangoY = (vals, minExt, pad = 0.12) => {
    let lo = Math.min(0, ...vals), hi = Math.max(0, ...vals);
    if (hi - lo < minExt) { const m = (hi + lo) / 2; hi = Math.max(hi, m + minExt / 2); lo = Math.min(lo, m - minExt / 2); if (lo > 0) lo = 0; }
    const e = (hi - lo) * pad; return [lo < 0 ? lo - e : 0, hi + e];
  };
  function vigila(todo) {
    window.addEventListener("resize", todo);
    new MutationObserver(() => { todo(); setTimeout(todo, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }
  const flecha = (g, x0, y0, x1, y1, s = 4) => {
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    const a = Math.atan2(y1 - y0, x1 - x0);
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - s * 1.8 * Math.cos(a - 0.4), y1 - s * 1.8 * Math.sin(a - 0.4)); g.lineTo(x1 - s * 1.8 * Math.cos(a + 0.4), y1 - s * 1.8 * Math.sin(a + 0.4)); g.closePath(); g.fill();
  };

  // ===================================================================== 1. FORMA DÉBIL
  // Barra empotrada en x=0, libre en x=1, EA=1, b(x)=x. Exacta: u=(3x−x³)/6 (EA u″+b=0, u(0)=0, u′(1)=0).
  const EXACTA = { u: x => (3 * x - x * x * x) / 6, du: x => (1 - x * x) / 2, d2: x => -x };
  function candidatoD(tipo, p) {
    if (tipo === "exacta") return EXACTA;
    if (tipo === "recta") return { u: x => p[0] * x, du: () => p[0], d2: () => 0 };
    return { u: x => p[1] * x + p[2] * x * x, du: x => p[1] + 2 * p[2] * x, d2: () => 2 * p[2] };
  }
  function pruebaD(t, x0, w) {
    if (t === "x") return { f: x => x, df: () => 1, k: [] };
    if (t === "x2") return { f: x => x * x, df: x => 2 * x, k: [] };
    if (t === "sen") return { f: x => Math.sin(PI * x / 2), df: x => PI / 2 * Math.cos(PI * x / 2), k: [] };
    const we = Math.min(w, x0);   // la tienda no puede valer algo en x=0
    return { f: x => Math.max(0, 1 - Math.abs(x - x0) / we), df: x => { const d = x - x0; return Math.abs(d) >= we ? 0 : (d < 0 ? 1 / we : -1 / we); }, k: [x0 - we, x0, x0 + we] };
  }
  function trabajosD(cd, pr) {
    const br = new Set(lineal(0, 1, 40).map(v => +v.toFixed(12)));
    pr.k.forEach(v => { if (v > 1e-9 && v < 1 - 1e-9) br.add(+v.toFixed(12)); });
    const B = [...br].sort((a, b) => a - b);
    const Wi = integraPor(x => cd.du(x) * pr.df(x), B), We = integraPor(x => x * pr.f(x), B);
    let rmax = 0; for (let i = 0; i <= 200; i++) { const x = i / 200; rmax = Math.max(rmax, Math.abs(cd.d2(x) + x)); }
    return { Wi, We, d: Wi - We, rmax };
  }
  // Galerkin: tantas δu = x, x², … como parámetros; φ = [x, x², …]
  function galerkinD(k) {
    const B = lineal(0, 1, 8), ph = [x => x, x => x * x], dph = [() => 1, x => 2 * x];
    const A = [], b = [];
    for (let i = 0; i < k; i++) { A.push([]); for (let j = 0; j < k; j++) A[i].push(integraPor(x => dph[j](x) * dph[i](x), B)); b.push(integraPor(x => x * ph[i](x), B)); }
    return resuelve(A, b);
  }

  function debil(cont) {
    let cand = "recta", c = 0.33, c1 = 0.55, c2 = -0.2, prueba = "x", x0 = 0.5, ancho = 0.25, galerkin = false;
    const ctl = div("ctl", cont), ctl2 = div("ctl", cont), ctl3 = div("ctl", cont), ctl4 = div("ctl", cont);
    const gC = grupo(ctl, "Desplazamiento candidato:", [["exacta", "la exacta"], ["recta", "<i>c</i>·<i>x</i> (recta)"], ["parabola", "<i>c</i>₁<i>x</i> + <i>c</i>₂<i>x</i>²"]], k => { cand = k; galerkin = false; todo(); });
    const sC = deslizador(ctl2, "<i>c</i>", 0, 1, 0.01, c, v => { c = v; galerkin = false; todo(); });
    const sC1 = deslizador(ctl2, "<i>c</i>₁", 0, 1, 0.01, c1, v => { c1 = v; galerkin = false; todo(); });
    const sC2 = deslizador(ctl2, "<i>c</i>₂", -0.5, 0.5, 0.01, c2, v => { c2 = v; galerkin = false; todo(); });
    const bG = document.createElement("button"); bG.textContent = "ajustar por Galerkin"; ctl2.appendChild(bG);
    bG.onclick = () => {
      if (cand === "recta") { c = galerkinD(1)[0]; sC.set(c); }
      else { [c1, c2] = galerkinD(2); sC1.set(c1); sC2.set(c2); }
      galerkin = true; todo();
    };
    const gP = grupo(ctl3, "Desplazamiento virtual δ<i>u</i>:", [["x", "<i>x</i>"], ["x2", "<i>x</i>²"], ["sen", "sen(π<i>x</i>/2)"], ["tienda", "tienda"]], k => { prueba = k; todo(); });
    const sX0 = deslizador(ctl4, "centro <i>x</i>₀", 0.1, 1, 0.01, x0, v => { x0 = v; todo(); });
    const sAn = deslizador(ctl4, "ancho", 0.05, 0.5, 0.01, ancho, v => { ancho = v; todo(); });
    const cv = document.createElement("canvas"); cont.appendChild(cv);
    const lect = div("lectura", cont), nota = div("nota", cont);

    function todo() {
      gC.set(cand); gP.set(prueba);
      sC.mostrar(cand === "recta"); sC1.mostrar(cand === "parabola"); sC2.mostrar(cand === "parabola"); bG.style.display = cand === "exacta" ? "none" : "";
      sX0.mostrar(prueba === "tienda"); sAn.mostrar(prueba === "tienda");
      const cd = candidatoD(cand, [c, c1, c2]), pr = pruebaD(prueba, x0, ancho), T = trabajosD(cd, pr);
      const w = anchoDe(cont), ancha = w >= 560, ink = tinta();
      const hP = ancha ? 100 : 92, gap = 38, top = 22;
      const plotsW = ancha ? Math.floor(w * 0.64) : w, X0 = 40, Wp = plotsW - X0 - 10;
      const alto = top + 3 * (hP + gap) - 8 + (ancha ? 0 : 170);
      const g = prepara(cv, w, alto);
      const R1 = { x: X0, y: top, w: Wp, h: hP }, R2 = { x: X0, y: top + hP + gap, w: Wp, h: hP }, R3 = { x: X0, y: top + 2 * (hP + gap), w: Wp, h: hP };
      const tx = [[0, "0"], [0.5, "0,5"], [1, "1"]];
      // 1. u
      const us = []; for (let i = 0; i <= 50; i++) us.push(cd.u(i / 50), EXACTA.u(i / 50));
      const y1 = rangoY(us, 0.4), P1 = ejes(g, R1, [0, 1], y1, ink, tx, [[0, "0"], [+(y1[1] * 0.8).toFixed(1), fmt(+(y1[1] * 0.8).toFixed(1), 1)]], "desplazamiento u: exacta (gris), candidato (azul)");
      traza(g, R1, P1, EXACTA.u, 0, 1, 80, rgba("#888888", 0.95), 3, [6, 4]);
      traza(g, R1, P1, cd.u, 0, 1, 80, AZUL, 2.4);
      // 2. residuo
      const rs = []; for (let i = 0; i <= 50; i++) rs.push(cd.d2(i / 50) + i / 50);
      const rm = Math.max(0.25, ...rs.map(Math.abs)) * 1.15, y2 = [-rm, rm];
      const P2 = ejes(g, R2, [0, 1], y2, ink, tx, [[-+(rm * 0.8).toFixed(1), fmt(-+(rm * 0.8).toFixed(1), 1)], [0, "0"], [+(rm * 0.8).toFixed(1), fmt(+(rm * 0.8).toFixed(1), 1)]], "residuo r(x) = EA·u″ + b (debe ser 0)");
      relleno(g, R2, P2, x => cd.d2(x) + x, 0, 1, 80, rgba(ROJO, 0.3));
      traza(g, R2, P2, x => cd.d2(x) + x, 0, 1, 80, ROJO, 2.2);
      if (T.rmax < 1e-9) { g.save(); g.fillStyle = VERDE; g.font = "12px sans-serif"; g.textAlign = "center"; g.fillText("r(x) = 0 en todos los puntos", R2.x + R2.w / 2, R2.y + R2.h / 2 - 8); g.restore(); }
      // 3. δu
      const P3 = ejes(g, R3, [0, 1], [-0.15, 1.2], ink, tx.concat([[1, "1  (x/L)"]]).slice(0, 3), [[0, "0"], [1, "1"]], "desplazamiento virtual δu(x)");
      relleno(g, R3, P3, pr.f, 0, 1, 200, rgba(MORADO, 0.25));
      traza(g, R3, P3, pr.f, 0, 1, 200, MORADO, 2.2);
      g.save(); g.fillStyle = ink; g.globalAlpha = 0.7; g.font = "11px sans-serif"; g.textAlign = "right"; g.fillText("x", R3.x + R3.w, R3.y + R3.h + 26); g.restore();
      // barras de trabajo
      const RB = ancha ? { x: plotsW + 14, y: top, w: w - plotsW - 14, h: 3 * (hP + gap) - 40 } : { x: 20, y: top + 3 * (hP + gap) - 8, w: w - 40, h: 150 };
      const vals = [T.Wi, T.We, T.d], lo = Math.min(0, ...vals), hi = Math.max(0, ...vals) || 1;
      const yb = v => RB.y + 36 + (hi - v) / (hi - lo) * (RB.h - 70), bw = Math.min(46, RB.w / 3 - 12);
      g.save(); g.fillStyle = ink; g.font = "11px sans-serif"; g.textAlign = "left"; g.globalAlpha = 0.9;
      g.fillText("trabajos virtuales (EA = L = b₀ = 1)", RB.x, RB.y - 6 + 8);
      g.globalAlpha = 0.5; g.strokeStyle = ink; g.beginPath(); g.moveTo(RB.x, yb(0)); g.lineTo(RB.x + RB.w, yb(0)); g.stroke(); g.globalAlpha = 1;
      const col = [AZUL, NAR, Math.abs(T.d) < 5e-4 ? VERDE : ROJO], et = ["interno", "externo", "diferencia"], et2 = ["∫EA u′δu′", "∫ b δu", "interno − externo"];
      vals.forEach((v, i) => {
        const xc = RB.x + RB.w * (i + 0.5) / 3, y0 = yb(0), y1b = yb(v);
        g.fillStyle = col[i]; g.fillRect(xc - bw / 2, Math.min(y0, y1b), bw, Math.max(1, Math.abs(y1b - y0)));
        g.fillStyle = ink; g.textAlign = "center";
        g.fillText(fmt(v, 4), xc, Math.min(y0, y1b) - 5);
        g.fillText(et[i], xc, RB.y + RB.h - 14); g.globalAlpha = 0.65; g.font = "10px sans-serif"; g.fillText(et2[i], xc, RB.y + RB.h - 2); g.globalAlpha = 1; g.font = "11px sans-serif";
      });
      g.restore();
      // lectura
      const cuadra = Math.abs(T.d) < 5e-4;
      lect.innerHTML = `residuo máx. |<i>r</i>| = <b>${fmt(T.rmax, 3)}</b> · trabajo interno <b>${fmt(T.Wi, 4)}</b> · externo <b>${fmt(T.We, 4)}</b> · diferencia <b style="color:${cuadra ? VERDE : ROJO}">${fmt(T.d, 4)}</b>`;
      const testsG = cand === "recta" ? ["x"] : ["x", "x2"];
      if (cand === "exacta") nota.innerHTML = "Con la solución exacta el residuo es cero en cada punto y el balance cuadra para <b>cualquier</b> δ<i>u</i>: cambia de desplazamiento virtual y comprueba que la diferencia sigue en cero.";
      else if (galerkin) nota.innerHTML = (cand === "recta" ? "Galerkin impone el balance solo para δ<i>u</i> = <i>x</i>" : "Galerkin impone el balance solo para δ<i>u</i> = <i>x</i> y δ<i>u</i> = <i>x</i>²") + ": " + (testsG.includes(prueba) ? "con esta cuadra (diferencia 0)." : cuadra ? "con esta δ<i>u</i> cuadra de rebote, por una cancelación casual, pero el residuo sigue sin ser cero; cambia la δ<i>u</i> o mueve la tienda y se rompe." : "con esta δ<i>u</i> ya <b>no</b> cuadra, y el residuo sigue sin ser cero.") + " Aproximar bien en media no es resolver en cada punto.";
      else if (cuadra) nota.innerHTML = "Para esta δ<i>u</i> el balance cuadra, pero el residuo no es cero: una sola δ<i>u</i> no basta. La forma débil exige que cuadre para <b>toda</b> δ<i>u</i> con δ<i>u</i>(0) = 0.";
      else nota.innerHTML = "El residuo no es cero y el balance falla: con este candidato el trabajo interno no iguala al externo para esta δ<i>u</i>. Prueba «ajustar por Galerkin» o cambia a la exacta.";
    }
    vigila(todo); todo();
  }

  // ===================================================================== 2. RAYLEIGH-RITZ
  const PIEX = -1 / 15;
  function baseRitz(fam, n) {
    if (fam === "pol") return { phi: (i, x) => Math.pow(x, i), dphi: (i, x) => i * Math.pow(x, i - 1), br: lineal(0, 1, 8) };
    if (fam === "sen") { const k = i => (2 * i - 1) * PI / 2; return { phi: (i, x) => Math.sin(k(i) * x), dphi: (i, x) => k(i) * Math.cos(k(i) * x), br: lineal(0, 1, 8) }; }
    const h = 1 / n;
    const dentro = (i, x) => { const a = (i - 1) * h, b = i * h, c = i < n ? (i + 1) * h : b; return x >= a && x <= c; };
    return {
      phi: (i, x) => { if (!dentro(i, x)) return 0; const a = (i - 1) * h, b = i * h, c = (i + 1) * h; return x <= b ? (x - a) / h : (c - x) / h; },
      dphi: (i, x) => { if (!dentro(i, x)) return 0; return x < i * h ? 1 / h : -1 / h; },
      br: lineal(0, 1, n),
    };
  }
  function ritz(fam, n) {
    const B = baseRitz(fam, n), K = [], f = [];
    for (let i = 1; i <= n; i++) {
      K.push([]); f.push(integraPor(x => x * B.phi(i, x), B.br));
      for (let j = 1; j <= n; j++) K[i - 1].push(integraPor(x => B.dphi(i, x) * B.dphi(j, x), B.br));
    }
    const c = resuelve(K, f); let Pi = 0;
    for (let i = 0; i < n; i++) { Pi -= c[i] * f[i]; for (let j = 0; j < n; j++) Pi += 0.5 * c[i] * K[i][j] * c[j]; }
    return { c, Pi, B, n, u: x => c.reduce((s, ci, i) => s + ci * B.phi(i + 1, x), 0), du: x => c.reduce((s, ci, i) => s + ci * B.dphi(i + 1, x), 0) };
  }
  function erroresRitz(S) {
    let eu = 0, ee = 0;
    for (let i = 0; i <= 400; i++) { const x = i / 400; eu = Math.max(eu, Math.abs(S.u(x) - EXACTA.u(x))); }
    for (let i = 0; i < 400; i++) { const x = (i + 0.5) / 400; ee = Math.max(ee, Math.abs(S.du(x) - EXACTA.du(x))); }   // a mitad de intervalo: fuera de los nodos
    return { eu, ee };
  }

  function ritzW(cont) {
    let fam = "pol", n = 2;
    const ctl = div("ctl", cont);
    const gF = grupo(ctl, "Funciones:", [["pol", "polinomios <i>x</i><sup>i</sup>"], ["sen", "senos sen((2<i>i</i>−1)π<i>x</i>/2)"], ["mef", "por trozos (MEF)"]], k => { fam = k; sN.i.max = k === "mef" ? 8 : 4; n = Math.min(n, +sN.i.max); sN.set(n); todo(); });
    const sN = deslizador(ctl, "términos <i>n</i>", 1, 4, 1, n, v => { n = v; todo(); }, v => String(v));
    const cv = document.createElement("canvas"); cont.appendChild(cv);
    const lect = div("lectura", cont), nota = div("nota", cont);

    function todo() {
      gF.set(fam);
      sN.l.firstChild.innerHTML = (fam === "mef" ? "elementos <i>n</i>" : "términos <i>n</i>") + " = " + n;
      const S = ritz(fam, n), er = erroresRitz(S), nmax = fam === "mef" ? 8 : 4;
      const ex = Math.max(0, S.Pi - PIEX);
      const w = anchoDe(cont), ancha = w >= 560, ink = tinta();
      const hP = ancha ? 125 : 115, gap = 38, top = 22, plotsW = ancha ? Math.floor(w * 0.64) : w, X0 = 40, Wp = plotsW - X0 - 10;
      const alto = top + 2 * (hP + gap) - 8 + (ancha ? 0 : 175);
      const g = prepara(cv, w, alto);
      const R1 = { x: X0, y: top, w: Wp, h: hP }, R2 = { x: X0, y: top + hP + gap, w: Wp, h: hP };
      const tx = [[0, "0"], [0.5, "0,5"], [1, "1"]];
      // u
      const us = [0.4]; for (let i = 0; i <= 50; i++) us.push(S.u(i / 50));
      const y1 = rangoY(us, 0.4), P1 = ejes(g, R1, [0, 1], y1, ink, tx, [[0, "0"], [0.2, "0,2"], [0.4, "0,4"]].filter(t => t[0] < y1[1]), "desplazamiento u: exacta (gris), aprox. (azul)");
      if (fam === "mef") S.c.forEach((ci, i) => traza(g, R1, P1, x => ci * S.B.phi(i + 1, x), 0, 1, 160, rgba(PAL[i % 8], 0.55), 1.2));
      traza(g, R1, P1, EXACTA.u, 0, 1, 80, rgba("#888888", 0.95), 3, [6, 4]);
      traza(g, R1, P1, S.u, 0, 1, fam === "mef" ? 400 : 120, AZUL, 2.4);
      // ε
      const es = [0.5]; for (let i = 0; i < 200; i++) es.push(S.du((i + 0.5) / 200));
      const y2 = rangoY(es, 0.5), P2 = ejes(g, R2, [0, 1], y2, ink, tx, [[0, "0"], [0.5, "0,5"]], "deformación ε = u′: exacta (gris), aprox. (naranja)");
      traza(g, R2, P2, EXACTA.du, 0, 1, 80, rgba("#888888", 0.95), 3, [6, 4]);
      if (fam === "mef") { // a trozos: no unir los saltos
        g.save(); g.beginPath(); g.rect(R2.x, R2.y - 1, R2.w, R2.h + 2); g.clip(); g.strokeStyle = NAR; g.lineWidth = 2.4;
        for (let e = 0; e < n; e++) { const a = e / n, b = (e + 1) / n, v = S.du((a + b) / 2); g.beginPath(); g.moveTo(P2.px(a), P2.py(v)); g.lineTo(P2.px(b), P2.py(v)); g.stroke(); }
        g.restore();
      } else traza(g, R2, P2, S.du, 0, 1, 200, NAR, 2.4);
      // barras de Π (exceso sobre el exacto, escala log)
      const RB = ancha ? { x: plotsW + 44, y: top, w: w - plotsW - 54, h: 2 * (hP + gap) - 40 } : { x: 56, y: top + 2 * (hP + gap) - 8, w: w - 66, h: 140 };
      g.save(); g.fillStyle = ink; g.font = "11px sans-serif"; g.textAlign = "left"; g.globalAlpha = 0.9;
      g.fillText("exceso de Π sobre el exacto (escala log)", RB.x - 36, RB.y - 6);
      const alt = RB.h - 40, yy = e => RB.y + 6 + alt * (1 - Math.min(1, Math.max(0, (Math.log10(Math.max(e, 1e-30)) + 10) / 9)));
      g.globalAlpha = 0.25; g.strokeStyle = ink;
      for (let k = 1; k <= 10; k += 3) { g.beginPath(); g.moveTo(RB.x, yy(Math.pow(10, -k))); g.lineTo(RB.x + RB.w, yy(Math.pow(10, -k))); g.stroke(); }
      g.globalAlpha = 0.75; g.textAlign = "right";
      for (let k = 1; k <= 10; k += 3) g.fillText("10" + SUP["-"] + (k === 10 ? "¹⁰" : SUP[k]), RB.x - 4, yy(Math.pow(10, -k)) + 4);
      const bw = Math.min(34, RB.w / nmax - 6);
      for (let m = 1; m <= nmax; m++) {
        const Sm = ritz(fam, m), e = Math.max(0, Sm.Pi - PIEX), xc = RB.x + RB.w * (m - 0.5) / nmax, base = RB.y + 6 + alt;
        const exacta = e < 1e-10;
        g.globalAlpha = m === n ? 1 : 0.4; g.fillStyle = exacta ? VERDE : AZUL;
        if (exacta) g.fillRect(xc - bw / 2, base - 3, bw, 3); else g.fillRect(xc - bw / 2, yy(e), bw, base - yy(e));
        g.globalAlpha = m === n ? 1 : 0.7; g.fillStyle = ink; g.textAlign = "center"; g.fillText(String(m), xc, base + 14);
        if (exacta) { g.fillStyle = VERDE; g.fillText("≈0", xc, base - 8); }
      }
      g.globalAlpha = 0.7; g.fillStyle = ink; g.textAlign = "center"; g.fillText(fam === "mef" ? "número de elementos n" : "número de términos n", RB.x + RB.w / 2, RB.y + RB.h - 2);
      g.restore();
      // lectura
      const rel = (a, b) => 100 * a / b;
      lect.innerHTML = `Π = <b>${fmt(S.Pi, 6)}</b> (exacto ${fmt(PIEX, 6)} = −1/15; exceso ${ex < 1e-12 ? "≈ 0" : fmtE(ex)}) · error máx. de <i>u</i>: <b>${er.eu < 1e-12 ? "≈ 0" : fmtE(er.eu)}</b> (${er.eu < 1e-12 ? "0" : fmt(rel(er.eu, 1 / 3), 2)} %) · de ε: <b>${er.ee < 1e-12 ? "≈ 0" : fmtE(er.ee)}</b> (${er.ee < 1e-12 ? "0" : fmt(rel(er.ee, 0.5), 1)} %)`;
      if (fam === "pol" && n >= 3) nota.innerHTML = "Con polinomios de grado ≥ 3 la solución es <b>exacta</b>: la exacta es un cúbico (3<i>x</i> − <i>x</i>³)/6 y ya está dentro del espacio de prueba. Π toca su mínimo y no baja más.";
      else if (fam === "pol") nota.innerHTML = "Con " + n + " polinomio" + (n > 1 ? "s" : "") + " no cabe la exacta (un cúbico). Π queda <b>por encima</b> del exacto: la solución de Ritz es el mínimo dentro de su espacio. Sube a <i>n</i> = 3.";
      else if (fam === "sen") nota.innerHTML = "Cada seno cumple <i>u</i>(0) = 0 y <i>u</i>′(<i>L</i>) = 0, pero la exacta no es una suma finita de senos. Π baja deprisa; la deformación ε, que es la derivada, converge <b>peor</b> que <i>u</i> (error " + (er.ee > 0 && er.eu > 0 ? fmt(rel(er.ee, 0.5) / rel(er.eu, 1 / 3), 0) + " veces mayor en relativo" : "mayor") + ").";
      else nota.innerHTML = "<i>n</i> elementos de primer orden = «tiendas» (líneas tenues) con un coeficiente cada una: es el mismo Ritz con otra base. <i>u</i> es continua y ε es <b>constante a trozos</b> (salta en cada nodo); los nodos caen sobre la exacta y Π sigue por encima del exacto.";
    }
    vigila(todo); todo();
  }

  // ===================================================================== 3. ENSAMBLAR Y RESOLVER LA BARRA
  const EXB = {
    unif: { u: x => x - x * x / 2, s: x => 1 - x, nombre: "uniforme b₀" },
    tri: { u: x => (3 * x - x * x * x) / 6, s: x => (1 - x * x) / 2, nombre: "triangular b₀·x/L" },
    punta: { u: x => x, s: () => 1, nombre: "fuerza F en la punta" },
  };
  function barraFEM(orden, n, carga) {
    const h = 1 / n, p = orden + 1, nd = orden * n + 1;
    const K = Array.from({ length: nd }, () => Array(nd).fill(0)), f = Array(nd).fill(0), elems = [];
    const Ke = orden === 1 ? [[1, -1], [-1, 1]].map(r => r.map(v => v / h)) : [[7, -8, 1], [-8, 16, -8], [1, -8, 7]].map(r => r.map(v => v / (3 * h)));
    const Nf = orden === 1 ? t => [(1 - t) / 2, (1 + t) / 2] : t => [t * (t - 1) / 2, 1 - t * t, t * (t + 1) / 2];
    const dNf = orden === 1 ? () => [-0.5, 0.5] : t => [t - 0.5, -2 * t, t + 0.5];
    for (let e = 0; e < n; e++) {
      const nodos = Array.from({ length: p }, (_, a) => e * orden + a), x0 = e * h;
      for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) K[nodos[a]][nodos[b]] += Ke[a][b];
      if (carga !== "punta") for (const [t, wq] of G5) { const x = x0 + (t + 1) * h / 2, bq = carga === "unif" ? 1 : x, N = Nf(t); for (let a = 0; a < p; a++) f[nodos[a]] += wq * N[a] * bq * h / 2; }
      elems.push({ nodos, x0, x1: x0 + h, Ke });
    }
    if (carga === "punta") f[nd - 1] += 1;
    const u = [0].concat(resuelve(K.slice(1).map(r => r.slice(1)), f.slice(1)));
    const interp = (x, que) => { // que: 0 = u, 1 = σ (E = 1)
      let e = Math.min(n - 1, Math.max(0, Math.floor(x / h - 1e-12)));
      const E = elems[e], t = 2 * (x - E.x0) / h - 1, N = que ? dNf(t) : Nf(t);
      let s = 0; for (let a = 0; a < p; a++) s += N[a] * u[E.nodos[a]]; return que ? s * 2 / h : s;
    };
    return { K, f, u, elems, h, orden, n, nd, xnodo: i => i * h / orden, uh: x => interp(x, 0), sh: x => interp(x, 1), Nf, dNf };
  }
  function erroresBarra(B, carga) {
    const X = EXB[carga]; let en = 0, eu = 0, es = 0;
    for (let i = 0; i < B.nd; i++) en = Math.max(en, Math.abs(B.u[i] - X.u(B.xnodo(i))));
    for (const E of B.elems) for (let k = 0; k <= 20; k++) {
      const x = E.x0 + (E.x1 - E.x0) * (0.001 + 0.998 * k / 20), t = Math.min(E.x1 - 1e-12, x);
      eu = Math.max(eu, Math.abs(B.uh(t) - X.u(t))); es = Math.max(es, Math.abs(B.sh(t) - X.s(t)));
    }
    return { en, eu, es };
  }

  function barraW(cont) {
    let orden = 1, n = 3, carga = "unif", hover = -1, fijo = -1;
    const ctl = div("ctl", cont), ctl2 = div("ctl", cont);
    const gO = grupo(ctl, "Elemento:", [["1", "1.er orden (2 nodos)"], ["2", "2.º orden (3 nodos)"]], k => { orden = +k; todo(); });
    const gC = grupo(ctl, "Carga:", [["unif", "uniforme"], ["tri", "triangular"], ["punta", "fuerza en la punta"]], k => { carga = k; todo(); });
    const sN = deslizador(ctl2, "elementos <i>n</i>", 1, 6, 1, n, v => { n = v; fijo = -1; hover = -1; todo(); }, v => String(v));
    const cv = document.createElement("canvas"); cont.appendChild(cv);
    const lect = div("lectura", cont), nota = div("nota", cont);
    let geo = null;

    function todo() {
      gO.set(orden); gC.set(carga);
      const B = barraFEM(orden, n, carga), er = erroresBarra(B, carga), X = EXB[carga];
      const w = anchoDe(cont), ancha = w >= 580, ink = tinta(), bg = fondoRGB();
      const sel = hover >= 0 ? hover : fijo;
      const stripH = 74, mSide = ancha ? Math.min(Math.floor(w * 0.42), 300) : Math.min(w - 20, 300);
      const plH = ancha ? 120 : 125, gap = 38;
      const alto = ancha ? stripH + 26 + Math.max(mSide + 40, 2 * (plH + gap)) : stripH + 26 + mSide + 50 + 2 * (plH + gap);
      const g = prepara(cv, w, alto);
      geo = { strip: { x0: 34, x1: w - 34, y0: 0, y1: stripH }, n };
      // ---- barra
      const bx0 = 34, bx1 = w - 34, by = 40, bwid = bx1 - bx0, px = x => bx0 + x * bwid;
      g.save();
      g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 1.5; g.globalAlpha = 0.7;
      for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(bx0, by - 14 + k * 5); g.lineTo(bx0 - 8, by - 9 + k * 5); g.stroke(); }
      g.beginPath(); g.moveTo(bx0, by - 15); g.lineTo(bx0, by + 17); g.stroke(); g.globalAlpha = 1;
      B.elems.forEach((E, e) => {
        g.globalAlpha = sel < 0 || sel === e ? 0.85 : 0.2; g.fillStyle = PAL[e % 8]; g.fillRect(px(E.x0), by - 8, px(E.x1) - px(E.x0), 16);
        g.globalAlpha = 1; g.strokeStyle = ink; g.lineWidth = sel === e ? 2.2 : 1; g.strokeRect(px(E.x0), by - 8, px(E.x1) - px(E.x0), 16);
      });
      for (let i = 0; i < B.nd; i++) {
        const mid = orden === 2 && i % 2 === 1, x = px(B.xnodo(i));
        g.fillStyle = mid ? `rgb(${bg.join(",")})` : ink; g.strokeStyle = ink; g.lineWidth = 1.2; g.beginPath(); g.arc(x, by, mid ? 3 : 3.6, 0, 7); g.fill(); g.stroke();
        g.fillStyle = ink; g.globalAlpha = 0.8; g.font = "10px sans-serif"; g.textAlign = "center";
        if (bwid / (B.nd - 1) > 15 || i % 2 === 0) g.fillText(String(i + 1), x, by + 24);
        g.globalAlpha = 1;
      }
      g.strokeStyle = NAR; g.fillStyle = NAR; g.lineWidth = 1.4;
      if (carga === "punta") flecha(g, px(1) + 2, by, px(1) + 28, by, 5);
      else { const na = 14; for (let k = 0; k <= na; k++) { const x = k / na, L = carga === "unif" ? 15 : 3 + 15 * x; if (L > 3.5 || carga === "unif") flecha(g, px(x), by - 20, px(x) + L, by - 20, 3.2); } }
      g.fillStyle = ink; g.globalAlpha = 0.7; g.font = "11px sans-serif"; g.textAlign = "left";
      g.fillText(w < 520 ? "carga " + X.nombre + " · toca un elemento" : "barra empotrada en x = 0 · carga " + X.nombre + " · pasa el ratón (o toca) un elemento", 4, 12);
      g.restore();
      // ---- matriz K
      const mx = ancha ? 24 : (w - mSide) / 2 + 12, my = stripH + 42, N = B.nd, cs = (mSide - 12) / N;
      const x0m = mx + 14, y0m = my + 12;
      g.save(); g.fillStyle = ink; g.font = "11px sans-serif"; g.textAlign = "left"; g.globalAlpha = 0.9;
      g.fillText("matriz K global (color = elemento que aporta)", mx - 14, stripH + 28);
      const contrib = Array.from({ length: N }, () => Array.from({ length: N }, () => []));
      B.elems.forEach((E, e) => E.nodos.forEach(a => E.nodos.forEach(b => contrib[a][b].push(e))));
      for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
        const L = contrib[a][b], x = x0m + b * cs, y = y0m + a * cs;
        g.strokeStyle = ink; g.globalAlpha = 0.2; g.lineWidth = 0.6; g.strokeRect(x, y, cs, cs);
        if (!L.length) continue;
        const act = e => sel < 0 || sel === e;
        if (L.length === 1) { g.globalAlpha = act(L[0]) ? 0.7 : 0.14; g.fillStyle = PAL[L[0] % 8]; g.fillRect(x, y, cs, cs); }
        else {
          g.globalAlpha = act(L[0]) ? 0.7 : 0.14; g.fillStyle = PAL[L[0] % 8]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cs, y); g.lineTo(x, y + cs); g.closePath(); g.fill();
          g.globalAlpha = act(L[1]) ? 0.7 : 0.14; g.fillStyle = PAL[L[1] % 8]; g.beginPath(); g.moveTo(x + cs, y); g.lineTo(x + cs, y + cs); g.lineTo(x, y + cs); g.closePath(); g.fill();
          g.globalAlpha = 0.5; g.strokeStyle = ink; g.lineWidth = 1; g.beginPath(); g.moveTo(x + cs, y); g.lineTo(x, y + cs); g.stroke();
        }
        if (sel >= 0 && L.includes(sel)) { g.globalAlpha = 1; g.strokeStyle = ink; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, cs - 2, cs - 2); }
        if (cs >= 32) { g.globalAlpha = 0.95; g.fillStyle = ink; g.textAlign = "center"; g.font = "10px sans-serif"; g.fillText(fmt(B.K[a][b], 1), x + cs / 2, y + cs / 2 + 3.5); }
      }
      g.globalAlpha = 0.75; g.fillStyle = ink; g.font = "10px sans-serif"; g.textAlign = "center";
      if (cs >= 13) for (let i = 0; i < N; i++) { g.fillText(String(i + 1), x0m + (i + 0.5) * cs, y0m - 3); g.textAlign = "right"; g.fillText(String(i + 1), x0m - 3, y0m + (i + 0.5) * cs + 3.5); g.textAlign = "center"; }
      // fila y columna 1 tachadas (u₁ = 0)
      g.globalAlpha = 0.16; g.fillStyle = ink; g.fillRect(x0m, y0m, N * cs, cs); g.fillRect(x0m, y0m, cs, N * cs);
      g.globalAlpha = 0.9; g.strokeStyle = ROJO; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(x0m - 2, y0m + cs / 2); g.lineTo(x0m + N * cs + 2, y0m + cs / 2); g.moveTo(x0m + cs / 2, y0m - 2); g.lineTo(x0m + cs / 2, y0m + N * cs + 2); g.stroke();
      g.fillStyle = ROJO; g.globalAlpha = 1; g.font = "11px sans-serif"; g.textAlign = "left";
      g.fillText("fila y columna 1 tachadas: se impone u₁ = 0", x0m, y0m + N * cs + 16);
      g.restore();
      // ---- gráficas
      const PX = ancha ? mx + mSide + 40 : 40, PW = ancha ? w - PX - 10 : w - 50, PY = ancha ? stripH + 42 : y0m + N * cs + 56;
      const R1 = { x: PX, y: PY, w: PW, h: plH }, R2 = { x: PX, y: PY + plH + gap, w: PW, h: plH };
      const tx = [[0, "0"], [0.5, "0,5"], [1, "1"]];
      const yU = rangoY([X.u(1), ...Array.from({ length: 30 }, (_, i) => B.uh(i / 29 * 0.999))], 0.4);
      const P1 = ejes(g, R1, [0, 1], yU, ink, tx, [[0, "0"], [+(yU[1] * 0.8).toFixed(1), fmt(+(yU[1] * 0.8).toFixed(1), 1)]], "desplazamiento u: FEM (azul), exacta (gris)");
      traza(g, R1, P1, X.u, 0, 1, 80, rgba("#888888", 0.95), 3, [6, 4]);
      g.save(); g.strokeStyle = AZUL; g.lineWidth = 2.4;
      B.elems.forEach(E => { g.beginPath(); for (let k = 0; k <= 24; k++) { const x = E.x0 + (E.x1 - E.x0) * k / 24, xe = Math.min(x, E.x1 - 1e-9); const y = B.uh(k === 0 ? E.x0 + 1e-9 : xe); k ? g.lineTo(P1.px(x), P1.py(y)) : g.moveTo(P1.px(x), P1.py(y)); } g.stroke(); });
      g.fillStyle = ink; for (let i = 0; i < B.nd; i++) { g.beginPath(); g.arc(P1.px(B.xnodo(i)), P1.py(B.u[i]), 3, 0, 7); g.fill(); }
      g.restore();
      const sS = [1]; for (let i = 0; i < 30; i++) sS.push(B.sh((i + 0.5) / 30));
      const ySg = rangoY(sS, 0.6), P2 = ejes(g, R2, [0, 1], ySg, ink, tx, [[0, "0"], [0.5, "0,5"], [1, "1"]].filter(t => t[0] < ySg[1]), "tensión σ = E·ε: FEM (naranja), exacta (gris)");
      traza(g, R2, P2, X.s, 0, 1, 80, rgba("#888888", 0.95), 3, [6, 4]);
      g.save(); g.beginPath(); g.rect(R2.x, R2.y - 1, R2.w, R2.h + 2); g.clip(); g.strokeStyle = NAR; g.lineWidth = 2.4;
      B.elems.forEach(E => { g.beginPath(); for (let k = 0; k <= 12; k++) { const x = E.x0 + (E.x1 - E.x0) * (0.0005 + 0.999 * k / 12), y = B.sh(x); k ? g.lineTo(P2.px(x), P2.py(y)) : g.moveTo(P2.px(x), P2.py(y)); } g.stroke(); });
      g.restore();
      // ---- lectura
      const cero = v => v < 1e-9 ? "≈ 0" : fmtE(v);
      lect.innerHTML = `${n} elemento${n > 1 ? "s" : ""} de ${orden}.º orden · error en los nodos: <b>${cero(er.en)}</b> · error máx. de <i>u</i>: <b>${cero(er.eu)}</b> · de σ: <b>${cero(er.es)}</b>`;
      if (er.eu < 1e-9 && er.es < 1e-9) nota.innerHTML = orden === 2 && carga === "unif" ? "El elemento cuadrático reproduce la parábola de la carga uniforme (basta uno): <i>u</i> y σ <b>exactas</b> en todo punto." : "Aquí la exacta está dentro del espacio del elemento: <i>u</i> y σ salen <b>exactas</b>.";
      else nota.innerHTML = "Los nodos caen sobre la exacta (en 1D con carga consistente es así), pero entre nodos no: <i>u</i> se desvía y la <b>tensión no</b> es continua" + (orden === 1 ? " (constante en cada elemento)." : " (se acerca a trozos).") + " Sube <i>n</i> y mira cómo se pega.";
    }
    const pto = ev => { const r = cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    const elemEn = ev => { const [x, y] = pto(ev), s = geo.strip; if (y > s.y1 || x < s.x0 || x > s.x1) return -1; return Math.min(geo.n - 1, Math.floor((x - s.x0) / (s.x1 - s.x0) * geo.n)); };
    cv.addEventListener("pointermove", ev => { const e = elemEn(ev); if (e !== hover) { hover = e; todo(); } });
    cv.addEventListener("pointerleave", () => { if (hover !== -1) { hover = -1; todo(); } });
    cv.addEventListener("pointerdown", ev => { const e = elemEn(ev); if (e >= 0) { fijo = fijo === e ? -1 : e; hover = e; todo(); } });
    vigila(todo); todo();
  }

  // ===================================================================== 4. FUNCIONES DE FORMA 2D
  const FORMA = {
    T3: {
      nombre: "T3 (triángulo, 3 nodos)", tri: true, nodos: [[1, 0], [0, 1], [0, 0]], borde: [[0, 0], [1, 0], [0, 1]], centro: [1 / 3, 1 / 3],
      N: (x, y) => [x, y, 1 - x - y],
      f: ["ξ", "η", "1 − ξ − η"],
      txt: "Funciones lineales (planos): valen 1 en su nodo y 0 en los otros; ninguna es negativa.",
    },
    Q4: {
      nombre: "Q4 (cuadrilátero, 4 nodos)", tri: false, nodos: [[-1, -1], [1, -1], [1, 1], [-1, 1]], borde: [[-1, -1], [1, -1], [1, 1], [-1, 1]], centro: [0, 0],
      N: (x, y) => [(1 - x) * (1 - y) / 4, (1 + x) * (1 - y) / 4, (1 + x) * (1 + y) / 4, (1 - x) * (1 + y) / 4],
      f: ["¼(1−ξ)(1−η)", "¼(1+ξ)(1−η)", "¼(1+ξ)(1+η)", "¼(1−ξ)(1+η)"],
      txt: "Bilineales: superficies alabeadas (rectas en cada dirección); 1 en su nodo y 0 en los otros, sin zonas negativas.",
    },
    T6: {
      nombre: "T6 (triángulo, 6 nodos)", tri: true, nodos: [[1, 0], [0, 1], [0, 0], [.5, .5], [0, .5], [.5, 0]], borde: [[0, 0], [1, 0], [0, 1]], centro: [1 / 3, 1 / 3],
      N: (x, y) => { const a = x, b = y, c = 1 - x - y; return [a * (2 * a - 1), b * (2 * b - 1), c * (2 * c - 1), 4 * a * b, 4 * b * c, 4 * c * a]; },
      f: ["ξ(2ξ−1)", "η(2η−1)", "(1−ξ−η)(1−2ξ−2η)", "4ξη", "4η(1−ξ−η)", "4ξ(1−ξ−η)"],
      txt: "Cuadráticas. Las de esquina (1–3) tienen una zona <b>negativa</b> (azul) junto a los lados; las de lado (4–6) son siempre positivas.",
    },
    Q8: {
      nombre: "Q8 (serendípito, 8 nodos)", tri: false, nodos: [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [1, 0], [0, 1], [-1, 0]], borde: [[-1, -1], [1, -1], [1, 1], [-1, 1]], centro: [0, 0],
      N: (x, y) => [-(1 - x) * (1 - y) * (1 + x + y) / 4, -(1 + x) * (1 - y) * (1 - x + y) / 4, -(1 + x) * (1 + y) * (1 - x - y) / 4, -(1 - x) * (1 + y) * (1 + x - y) / 4,
        (1 - x * x) * (1 - y) / 2, (1 + x) * (1 - y * y) / 2, (1 - x * x) * (1 + y) / 2, (1 - x) * (1 - y * y) / 2],
      f: ["−¼(1−ξ)(1−η)(1+ξ+η)", "−¼(1+ξ)(1−η)(1−ξ+η)", "−¼(1+ξ)(1+η)(1−ξ−η)", "−¼(1−ξ)(1+η)(1+ξ−η)", "½(1−ξ²)(1−η)", "½(1+ξ)(1−η²)", "½(1−ξ²)(1+η)", "½(1−ξ)(1−η²)"],
      txt: "Serendípito: las de esquina (1–4) tienen zonas <b>negativas</b> (azul); las de lado (5–8) son positivas y valen 0 en las esquinas.",
    },
  };
  function malla(tri, m) {
    const V = [], T = [];
    if (tri) {
      const idx = {}; for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { idx[i + "," + j] = V.length; V.push([i / m, j / m]); }
      const id = (i, j) => idx[i + "," + j];
      for (let i = 0; i < m; i++) for (let j = 0; j < m - i; j++) { T.push([id(i, j), id(i + 1, j), id(i, j + 1)]); if (i + j < m - 1) T.push([id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)]); }
    } else {
      for (let i = 0; i <= m; i++) for (let j = 0; j <= m; j++) V.push([-1 + 2 * i / m, -1 + 2 * j / m]);
      const id = (i, j) => i * (m + 1) + j;
      for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { T.push([id(i, j), id(i + 1, j), id(i + 1, j + 1)]); T.push([id(i, j), id(i + 1, j + 1), id(i, j + 1)]); }
    }
    return { V, T };
  }
  const MALLAS = { T3: malla(true, 16), T6: malla(true, 16), Q4: malla(false, 14), Q8: malla(false, 14) };

  function forma2dW(cont) {
    let tipo = "T6", nodo = 0, suma = false, az = 0.75, el = 0.6, pt = null;
    pt = FORMA[tipo].centro.slice();
    const ctl = div("ctl", cont), ctl2 = div("ctl", cont);
    const gE = grupo(ctl, "Elemento:", Object.keys(FORMA).map(k => [k, k]), k => { tipo = k; nodo = Math.min(nodo, FORMA[k].nodos.length - 1); pt = FORMA[k].centro.slice(); botones(); todo(); });
    const bN = []; let gN = null;
    const lsuma = document.createElement("label"), csuma = document.createElement("input"); csuma.type = "checkbox";
    lsuma.appendChild(csuma); lsuma.appendChild(document.createTextNode(" suma de todas (ΣNᵢ)")); csuma.onchange = () => { suma = csuma.checked; todo(); };
    function botones() {
      ctl2.innerHTML = "";
      gN = grupo(ctl2, "Función de forma:", FORMA[tipo].nodos.map((_, i) => [String(i), "<i>N</i>" + sub(i + 1)]), k => { nodo = +k; suma = false; csuma.checked = false; todo(); });
      ctl2.appendChild(lsuma);
    }
    const cv = document.createElement("canvas"); cont.appendChild(cv);
    const lect = div("lectura", cont), nota = div("nota", cont);
    let reg = null, nodosProy = [], modo = null, ult = null;

    function todo() {
      const F = FORMA[tipo], M = MALLAS[tipo], nn = F.nodos.length;
      gE.set(tipo); gN.set(suma ? -1 : nodo);
      const w = anchoDe(cont), ancha = w >= 560, ink = tinta(), bg = fondoRGB();
      const h3 = ancha ? 350 : 270, hPat = 175, hBar = 190;
      const R3 = ancha ? { x: 0, y: 0, w: Math.floor(w * 0.58), h: h3 } : { x: 0, y: 0, w: w, h: h3 };
      const Rp = ancha ? { x: R3.w + 10, y: 0, w: w - R3.w - 10, h: hPat } : { x: 0, y: h3 + 6, w: w, h: hPat };
      const Rb = ancha ? { x: R3.w + 10, y: hPat + 8, w: w - R3.w - 10, h: h3 - hPat - 8 } : { x: 0, y: h3 + hPat + 12, w: w, h: hBar };
      const alto = ancha ? h3 : h3 + hPat + hBar + 14;
      reg = { R3, Rp };
      const g = prepara(cv, w, alto);
      const sgn = suma ? "ΣN" : "N" + sub(nodo + 1);
      const valor = (x, y) => { const N = F.N(x, y); return suma ? N.reduce((a, b) => a + b, 0) : N[nodo]; };
      const neutro = hexRGB("#969696").map((v, i) => bg[i] + (v - bg[i]) * 0.3);
      const colorH = h => h >= 0 ? mezcla(neutro, hexRGB(NAR), Math.min(1, h) * 0.95) : mezcla(neutro, hexRGB(AZUL), Math.min(1, -h / 0.15) * 0.95);
      // ---- 3D
      const esc = F.tri ? 2 : 1, cxm = F.centro[0], cym = F.centro[1];
      const sc = 0.5 * Math.min(R3.w, R3.h) / 1.7, cx = R3.x + R3.w / 2, cy = R3.y + R3.h / 2 + 8;
      const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
      const proy = (x, y, z) => {
        const X = (x - cxm) * esc, Y = (y - cym) * esc, Z = (z - 0.35) * esc;
        const x1 = X * ca - Y * sa, y1 = X * sa + Y * ca, up = Z * ce + y1 * se, dep = y1 * ce - Z * se, f = 1 / (1 + 0.1 * dep);
        return [cx + sc * f * x1, cy - sc * f * up, dep];
      };
      const Z = M.V.map(([x, y]) => valor(x, y));
      let zmin = Infinity; Z.forEach(z => { if (z < zmin) zmin = z; });
      const P = M.V.map(([x, y], i) => proy(x, y, Z[i]));
      g.save(); g.beginPath(); g.rect(R3.x, R3.y, R3.w, R3.h); g.clip();
      // base
      g.fillStyle = rgba("#808080", 0.12); g.beginPath(); F.borde.forEach(([x, y], i) => { const q = proy(x, y, 0); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fill();
      const tris = M.T.map(t => ({ t, d: (P[t[0]][2] + P[t[1]][2] + P[t[2]][2]) / 3, z: (Z[t[0]] + Z[t[1]] + Z[t[2]]) / 3 })).sort((a, b) => b.d - a.d);
      g.lineWidth = 0.5; g.lineJoin = "round";
      tris.forEach(({ t, z }) => {
        g.beginPath(); g.moveTo(P[t[0]][0], P[t[0]][1]); g.lineTo(P[t[1]][0], P[t[1]][1]); g.lineTo(P[t[2]][0], P[t[2]][1]); g.closePath();
        g.fillStyle = colorH(z); g.fill(); g.strokeStyle = "rgba(128,128,128,.28)"; g.stroke();
      });
      // contorno de la base y nodos
      g.strokeStyle = ink; g.lineWidth = 1.4; g.globalAlpha = 0.75; g.beginPath();
      F.borde.forEach(([x, y], i) => { const q = proy(x, y, 0); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.stroke(); g.globalAlpha = 1;
      nodosProy = F.nodos.map(([x, y], i) => {
        const q = proy(x, y, 0), es = !suma && i === nodo;
        g.fillStyle = es ? NAR : `rgb(${bg.join(",")})`; g.strokeStyle = ink; g.lineWidth = 1.3; g.beginPath(); g.arc(q[0], q[1], es ? 6 : 4.5, 0, 7); g.fill(); g.stroke();
        g.fillStyle = es ? "#fff" : ink; g.font = "9px sans-serif"; g.textAlign = "center"; g.fillText(String(i + 1), q[0], q[1] + 3.2); return q;
      });
      // pico del nodo elegido y punto
      if (!suma) {
        const a = proy(F.nodos[nodo][0], F.nodos[nodo][1], 0), b = proy(F.nodos[nodo][0], F.nodos[nodo][1], 1);
        g.strokeStyle = ink; g.globalAlpha = 0.55; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        g.fillStyle = ink; g.font = "10px sans-serif"; g.textAlign = "left"; g.fillText("1", b[0] + 4, b[1] + 3);
      }
      const zp = valor(pt[0], pt[1]), p0 = proy(pt[0], pt[1], 0), p1 = proy(pt[0], pt[1], zp);
      g.strokeStyle = ROJO; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
      g.fillStyle = ROJO; g.beginPath(); g.arc(p1[0], p1[1], 4.5, 0, 7); g.fill();
      g.fillStyle = ink; g.globalAlpha = 0.75; g.font = "11px sans-serif"; g.textAlign = "left";
      g.fillText(suma ? "superficie ΣNᵢ = 1 (plano)" : "superficie " + sgn + "(ξ, η)", R3.x + 6, R3.y + 14);
      g.fillText("arrastra para girar", R3.x + 6, R3.y + R3.h - 6);
      g.restore();
      // ---- patrón 2D
      const bb = F.tri ? [0, 1, 0, 1] : [-1, 1, -1, 1], mg = 0.16, bwid = bb[1] - bb[0] + 2 * mg, bhei = bb[3] - bb[2] + 2 * mg;
      const e2 = Math.min((Rp.w - 20) / bwid, (Rp.h - 20) / bhei), ox = Rp.x + Rp.w / 2 - e2 * (bb[0] + bb[1]) / 2, oy = Rp.y + Rp.h / 2 + 4 + e2 * (bb[2] + bb[3]) / 2;
      const q2 = (x, y) => [ox + e2 * x, oy - e2 * y];
      reg.pat = { q2, inv: (sx, sy) => [(sx - ox) / e2, (oy - sy) / e2], e2 };
      g.save();
      M.T.forEach(t => { const zc = t.reduce((s, i) => s + Z[i], 0) / 3; g.beginPath(); t.forEach((i, k) => { const q = q2(M.V[i][0], M.V[i][1]); k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fillStyle = colorH(zc); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 0.7; g.stroke(); });
      g.strokeStyle = ink; g.lineWidth = 1.6; g.beginPath(); F.borde.forEach(([x, y], i) => { const q = q2(x, y); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.stroke();
      F.nodos.forEach(([x, y], i) => {
        const q = q2(x, y), es = !suma && i === nodo;
        g.fillStyle = es ? NAR : `rgb(${bg.join(",")})`; g.strokeStyle = ink; g.lineWidth = 1.3; g.beginPath(); g.arc(q[0], q[1], es ? 8 : 7, 0, 7); g.fill(); g.stroke();
        g.fillStyle = es ? "#fff" : ink; g.font = "10px sans-serif"; g.textAlign = "center"; g.fillText(String(i + 1), q[0], q[1] + 3.5);
      });
      const qp = q2(pt[0], pt[1]); g.fillStyle = ROJO; g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.beginPath(); g.arc(qp[0], qp[1], 5.5, 0, 7); g.fill(); g.stroke();
      g.fillStyle = ink; g.globalAlpha = 0.8; g.font = "11px sans-serif"; g.textAlign = "left";
      g.fillText("patrón (ξ, η): clic en un nodo · arrastra el punto", Rp.x + 4, Rp.y + 11);
      g.restore();
      // ---- valores en el punto
      const Np = F.N(pt[0], pt[1]), sum = Np.reduce((a, b) => a + b, 0);
      g.save(); g.fillStyle = ink; g.font = "11px sans-serif"; g.textAlign = "left"; g.globalAlpha = 0.9;
      g.fillText(`valores en el punto (ξ = ${fmt(pt[0], 2)}, η = ${fmt(pt[1], 2)})`, Rb.x + 4, Rb.y + 11);
      const rh = Math.min(16, (Rb.h - 40) / (nn + 1)), bx0 = Rb.x + 62, bw = Rb.w - 62 - 56, z0 = bx0 + bw * 0.28;
      const vx = v => z0 + v * (bw * 0.72);
      const filas = Np.concat([sum]);
      filas.forEach((v, i) => {
        const y = Rb.y + 20 + i * rh + (i === nn ? 6 : 0), es = !suma && i === nodo;
        g.globalAlpha = 1; g.fillStyle = ink; g.textAlign = "right"; g.font = (es ? "bold " : "") + "11px sans-serif"; g.fillText(i < nn ? "N" + sub(i + 1) : "Σ", bx0 - 6, y + rh * 0.72);
        g.fillStyle = i === nn ? VERDE : v >= 0 ? NAR : AZUL; g.globalAlpha = es || i === nn ? 1 : 0.7;
        g.fillRect(Math.min(z0, vx(v)), y + 2, Math.abs(vx(v) - z0), rh - 4);
        g.globalAlpha = 1; g.fillStyle = ink; g.textAlign = "left"; g.fillText(fmt(v, 3), bx0 + bw + 4, y + rh * 0.72);
      });
      g.globalAlpha = 0.5; g.strokeStyle = ink; g.beginPath(); g.moveTo(z0, Rb.y + 18); g.lineTo(z0, Rb.y + 24 + (nn + 1) * rh); g.stroke();
      g.restore();
      // ---- lectura
      const mn = Math.min(...Z);
      lect.innerHTML = `${F.nombre} · ${suma ? "<b>ΣNᵢ = 1</b> en todo punto (el elemento reproduce una constante)" : `<i>N</i>${sub(nodo + 1)} = <b>${F.f[nodo]}</b>`} · en el punto: Σ<i>N</i>ᵢ = <b>${fmt(sum, 3)}</b>${suma ? "" : ` · mínimo de ${sgn} en el elemento: <b style="color:${mn < -1e-3 ? AZUL : "inherit"}">${fmt(mn, 3)}</b>`}`;
      nota.innerHTML = suma ? "Las funciones de forma son una «partición de la unidad»: en cualquier punto suman 1. Por eso un desplazamiento igual en todos los nodos mueve el elemento como sólido rígido." : F.txt;
    }
    // interacción
    const pto = ev => { const r = cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    const dentro = (R, x, y) => x >= R.x && x <= R.x + R.w && y >= R.y && y <= R.y + R.h;
    const ponPunto = (sx, sy) => {
      const F = FORMA[tipo]; let [x, y] = reg.pat.inv(sx, sy);
      if (F.tri) { x = Math.max(0, x); y = Math.max(0, y); const s = x + y; if (s > 1) { x /= s; y /= s; } } else { x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y)); }
      pt = [x, y];
    };
    cv.addEventListener("pointerdown", ev => {
      const [sx, sy] = pto(ev), F = FORMA[tipo];
      if (dentro(reg.Rp, sx, sy)) {
        let mejor = -1, dm = 14; F.nodos.forEach(([x, y], i) => { const q = reg.pat.q2(x, y), d = Math.hypot(q[0] - sx, q[1] - sy); if (d < dm) { dm = d; mejor = i; } });
        if (mejor >= 0) { nodo = mejor; suma = false; csuma.checked = false; todo(); return; }
        modo = "punto"; cv.setPointerCapture(ev.pointerId); ev.preventDefault(); ponPunto(sx, sy); todo(); return;
      }
      if (dentro(reg.R3, sx, sy)) {
        let mejor = -1, dm = 11; nodosProy.forEach((q, i) => { const d = Math.hypot(q[0] - sx, q[1] - sy); if (d < dm) { dm = d; mejor = i; } });
        if (mejor >= 0) { nodo = mejor; suma = false; csuma.checked = false; todo(); return; }
        modo = "giro"; ult = [sx, sy]; cv.setPointerCapture(ev.pointerId); ev.preventDefault();
      }
    });
    cv.addEventListener("pointermove", ev => {
      const [sx, sy] = pto(ev);
      if (modo === "giro") { az += (sx - ult[0]) * 0.011; el = Math.max(0.05, Math.min(1.5, el + (sy - ult[1]) * 0.009)); ult = [sx, sy]; todo(); }
      else if (modo === "punto") { ponPunto(sx, sy); todo(); }
      else cv.style.cursor = dentro(reg.R3, sx, sy) ? "grab" : "default";
    });
    const suelta = () => { modo = null; };
    cv.addEventListener("pointerup", suelta); cv.addEventListener("pointercancel", suelta);
    botones(); vigila(todo); todo();
  }

  // ===================================================================== 5. INTEGRACIÓN DE GAUSS
  const COEF0 = [0.6, 0.9, -0.8, 0.7, 0.9, -0.6, 0.5, 0.4];
  const exactoPoli = (a, d) => { let s = 0; for (let k = 0; k <= d; k += 2) s += 2 * a[k] / (k + 1); return s; };
  function gaussQ(f, n) { let s = 0; for (const [x, w] of GL[n]) s += w * f(x); return s; }
  function gaussW(cont) {
    let fun = "pol", grado = 3, nP = 2, delta = 0.6, trap = false, coef = COEF0.slice();
    const ctl = div("ctl", cont), ctl2 = div("ctl", cont), ctl3 = div("ctl", cont);
    const gF = grupo(ctl, "Función:", [["pol", "polinomio"], ["dis", "1/(1 + δ<i>ξ</i>) (elemento distorsionado)"], ["cos", "cos(π<i>ξ</i>/2)"]], k => { fun = k; todo(); });
    const sG = deslizador(ctl2, "grado", 0, 7, 1, grado, v => { grado = v; todo(); }, v => String(v));
    const bOtro = document.createElement("button"); bOtro.textContent = "otro polinomio"; ctl2.appendChild(bOtro);
    bOtro.onclick = () => { coef = coef.map(() => { let v = 0; while (Math.abs(v) < 0.25) v = 2 * Math.random() - 1; return v; }); todo(); };
    const sD = deslizador(ctl2, "distorsión δ", 0, 0.95, 0.01, delta, v => { delta = v; todo(); });
    const sNp = deslizador(ctl3, "puntos de Gauss <i>n</i>", 1, 5, 1, nP, v => { nP = v; todo(); }, v => String(v));
    const lt = document.createElement("label"), ct = document.createElement("input"); ct.type = "checkbox"; lt.appendChild(ct); lt.appendChild(document.createTextNode(" comparar con el trapecio (mismos n puntos)")); ctl3.appendChild(lt);
    ct.onchange = () => { trap = ct.checked; todo(); };
    const cv = document.createElement("canvas"); cont.appendChild(cv);
    const lect = div("lectura", cont), nota = div("nota", cont), tabla = div("", cont);
    tabla.innerHTML = '<table class="tg"><tr><th>grado del polinomio</th><td>0–1</td><td>2–3</td><td>4–5</td><td>6–7</td></tr><tr><th>puntos mínimos <i>n</i></th><td>1</td><td>2</td><td>3</td><td>4</td></tr></table>';

    const def = () => {
      if (fun === "pol") { const a = coef.slice(0, grado + 1); return { f: x => { let s = 0; for (let k = grado; k >= 0; k--) s = s * x + a[k]; return s; }, I: exactoPoli(a, grado), nombre: "polinomio de grado " + grado }; }
      if (fun === "dis") return { f: x => 1 / (1 + delta * x), I: delta < 1e-9 ? 2 : Math.log((1 + delta) / (1 - delta)) / delta, nombre: "1/(1 + δξ)" };
      return { f: x => Math.cos(PI * x / 2), I: 4 / PI, nombre: "cos(πξ/2)" };
    };
    function trapecio(f, n) { if (n < 2) return null; const h = 2 / (n - 1); let s = 0; for (let k = 0; k < n; k++) s += f(-1 + k * h) * (k === 0 || k === n - 1 ? h / 2 : h); return s; }
    const errTxt = (Q, I) => { const e = Math.abs(Q - I), r = Math.abs(I) > 1e-12 ? e / Math.abs(I) : e; return e < 1e-13 ? "0 (precisión de máquina)" : fmtE(r) + (Math.abs(I) > 1e-12 ? "" : " (absoluto)"); };

    function todo() {
      gF.set(fun); sG.mostrar(fun === "pol"); bOtro.style.display = fun === "pol" ? "" : "none"; sD.mostrar(fun === "dis");
      const D = def(), Q = gaussQ(D.f, nP), T = trap ? trapecio(D.f, nP) : null;
      const w = anchoDe(cont), ink = tinta(), alto = w >= 560 ? 300 : 260;
      const g = prepara(cv, w, alto), R = { x: 40, y: 24, w: w - 52, h: alto - 52 };
      const xs = lineal(-1, 1, 200).map(D.f), ys = [0, ...xs];
      const rec = GL[nP].map(([x, wq]) => D.f(x)); rec.forEach(v => ys.push(v));
      const yr = rangoY(ys, 0.5, 0.15), P = ejes(g, R, [-1.2, 1.2], yr, ink, [[-1, "−1"], [0, "0"], [1, "1"]], [[0, "0"]], "f(ξ): área exacta (azul), puntos de Gauss y peso (naranja)");
      // área exacta
      g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
      g.beginPath(); g.moveTo(P.px(-1), P.py(0)); lineal(-1, 1, 200).forEach(x => g.lineTo(P.px(x), P.py(D.f(x)))); g.lineTo(P.px(1), P.py(0)); g.closePath(); g.fillStyle = rgba(AZUL, 0.2); g.fill();
      // rectángulos de Gauss: base wᵢ centrada en ξᵢ, altura f(ξᵢ)
      GL[nP].forEach(([x, wq], i) => {
        const y = rec[i], x0 = P.px(x - wq / 2), x1 = P.px(x + wq / 2);
        g.fillStyle = rgba(NAR, 0.32); g.fillRect(x0, Math.min(P.py(0), P.py(y)), x1 - x0, Math.abs(P.py(y) - P.py(0)));
        g.strokeStyle = NAR; g.lineWidth = 1.6; g.strokeRect(x0, Math.min(P.py(0), P.py(y)), x1 - x0, Math.abs(P.py(y) - P.py(0)));
        g.fillStyle = NAR; g.beginPath(); g.arc(P.px(x), P.py(y), 3.5, 0, 7); g.fill();
        g.strokeStyle = ink; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(P.px(x), P.py(0) - 4); g.lineTo(P.px(x), P.py(0) + 4); g.stroke(); g.globalAlpha = 1;
      });
      if (T !== null) {
        g.strokeStyle = VERDE; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath();
        for (let k = 0; k < nP; k++) { const x = -1 + 2 * k / (nP - 1); k ? g.lineTo(P.px(x), P.py(D.f(x))) : g.moveTo(P.px(x), P.py(D.f(x))); } g.stroke(); g.setLineDash([]);
        g.fillStyle = VERDE; for (let k = 0; k < nP; k++) { const x = -1 + 2 * k / (nP - 1); g.beginPath(); g.arc(P.px(x), P.py(D.f(x)), 3.2, 0, 7); g.fill(); }
      }
      g.strokeStyle = ink; g.lineWidth = 2.6; g.beginPath(); lineal(-1, 1, 200).forEach((x, i) => { i ? g.lineTo(P.px(x), P.py(D.f(x))) : g.moveTo(P.px(x), P.py(D.f(x))); }); g.stroke();
      g.restore();
      const exacto = fun === "pol" && grado <= 2 * nP - 1;
      lect.innerHTML = `exacto <b>${fmt(D.I, 6)}</b> · Gauss (<i>n</i> = ${nP}) <b>${fmt(Q, 6)}</b> · error relativo <b style="color:${Math.abs(Q - D.I) < 1e-13 ? VERDE : ROJO}">${errTxt(Q, D.I)}</b>`
        + (trap ? ` · trapecio (${nP} puntos): ${T === null ? "hacen falta ≥ 2 puntos" : `<b>${fmt(T, 6)}</b>, error ${errTxt(T, D.I)}`}` : "");
      if (fun === "pol") nota.innerHTML = exacto
        ? `Grado ${grado} ≤ 2<i>n</i> − 1 = ${2 * nP - 1}: con ${nP} punto${nP > 1 ? "s" : ""} Gauss integra <b>sin error</b>.`
        : `Grado ${grado} &gt; 2<i>n</i> − 1 = ${2 * nP - 1}: ya no es exacto. Hacen falta <i>n</i> ≥ ${Math.ceil((grado + 1) / 2)} puntos (mira la tabla).`;
      else if (fun === "dis") nota.innerHTML = "No es un polinomio: nunca es exacto, pero el error baja muy deprisa al añadir puntos. Cuanto <b>más distorsionado</b> el elemento (δ mayor), más lento: la integral ya no es la de una constante.";
      else nota.innerHTML = "Función suave pero no polinómica: Gauss converge muy rápido (con 3 o 4 puntos el error ya es minúsculo), mucho más que el trapecio con los mismos puntos.";
      [...tabla.querySelectorAll("td")].forEach((td, i) => td.classList.toggle("on", fun === "pol" && Math.floor(grado / 2) === i));
    }
    vigila(todo); todo();
  }

  // ===================================================================== autoprueba
  window.mefFundamentosTest = function () {
    const res = [], ok = (nombre, cond, det) => res.push({ nombre, ok: !!cond, detalle: det });
    const cerca = (a, b, t = 1e-12) => Math.abs(a - b) < t;
    // Gauss
    for (let n = 1; n <= 5; n++) {
      const sw = GL[n].reduce((s, [, w]) => s + w, 0); let mx = 0, fallo4 = null;
      for (let k = 0; k <= 2 * n - 1; k++) mx = Math.max(mx, Math.abs(gaussQ(x => Math.pow(x, k), n) - (k % 2 ? 0 : 2 / (k + 1))));
      fallo4 = Math.abs(gaussQ(x => Math.pow(x, 2 * n), n) - 2 / (2 * n + 1));
      ok(`Gauss n=${n}: Σw=2, exacto hasta grado ${2 * n - 1} y falla en ${2 * n}`, cerca(sw, 2, 1e-14) && mx < 1e-13 && fallo4 > 1e-4, `max error ${mx.toExponential(1)}; error de x^${2 * n}: ${fallo4.toExponential(2)}`);
    }
    ok("Gauss n=2: x³ y x² exactos, x⁴ no", cerca(gaussQ(x => x ** 3, 2), 0) && cerca(gaussQ(x => x * x, 2), 2 / 3, 1e-14) && Math.abs(gaussQ(x => x ** 4, 2) - 0.4) > 0.1, `x⁴: ${gaussQ(x => x ** 4, 2).toFixed(6)} (exacto 0,4)`);
    ok("Gauss: 1/(1+δξ), δ=0,6, n=5: error 5,58·10⁻⁵ (referencia numpy)", cerca(Math.abs(gaussQ(x => 1 / (1 + 0.6 * x), 5) - Math.log(1.6 / 0.4) / 0.6), 5.581925778885832e-5, 1e-12), "");
    // forma débil
    const pr = ["x", "x2", "sen", "tienda"].map(t => pruebaD(t, 0.6, 0.3));
    const dEx = pr.map(p => Math.abs(trabajosD(EXACTA, p).d));
    ok("Débil: la exacta cuadra para toda δu (x, x², sen, tienda)", Math.max(...dEx) < 1e-10 && trabajosD(EXACTA, pr[0]).rmax === 0, `max |dif| = ${Math.max(...dEx).toExponential(1)}`);
    const cG = galerkinD(2), cd2 = candidatoD("parabola", [0, cG[0], cG[1]]);
    ok("Débil: Galerkin 2 términos da c₁=7/12, c₂=−1/4", cerca(cG[0], 7 / 12) && cerca(cG[1], -0.25), `c = ${cG.map(v => v.toFixed(6))}`);
    ok("Débil: con Galerkin cuadra para x y x², no para sen ni tienda", Math.abs(trabajosD(cd2, pr[0]).d) < 1e-12 && Math.abs(trabajosD(cd2, pr[1]).d) < 1e-12 && Math.abs(trabajosD(cd2, pr[2]).d) > 1e-4 && Math.abs(trabajosD(cd2, pr[3]).d) > 1e-4, `dif sen = ${trabajosD(cd2, pr[2]).d.toExponential(2)}`);
    const cr = candidatoD("recta", [galerkinD(1)[0]]);
    ok("Débil: recta c=1/3 cuadra para δu=x (no para x²) y su residuo nunca es 0", cerca(galerkinD(1)[0], 1 / 3) && Math.abs(trabajosD(cr, pr[0]).d) < 1e-12 && Math.abs(trabajosD(cr, pr[1]).d) > 1e-3 && trabajosD(cr, pr[0]).rmax > 0.9, "");
    // Ritz
    const exceso = [], R = {};
    ["pol", "sen"].forEach(f => { R[f] = []; for (let n = 1; n <= 4; n++) R[f].push(ritz(f, n)); });
    R.mef = []; for (let n = 1; n <= 8; n++) R.mef.push(ritz("mef", n));
    const e3 = erroresRitz(R.pol[2]);
    ok("Ritz: 3 polinomios = la exacta (u y ε) y Π = −1/15", e3.eu < 1e-12 && e3.ee < 1e-12 && cerca(R.pol[2].Pi, -1 / 15, 1e-14), `err u ${e3.eu.toExponential(1)}, err ε ${e3.ee.toExponential(1)}, Π = ${R.pol[2].Pi}`);
    ok("Ritz: 1 polinomio c=1/3, Π=−1/18; 2 polinomios = Galerkin (7/12, −1/4)", cerca(R.pol[0].c[0], 1 / 3) && cerca(R.pol[0].Pi, -1 / 18) && cerca(R.pol[1].c[0], 7 / 12) && cerca(R.pol[1].c[1], -0.25), `Π(2) = ${R.pol[1].Pi.toFixed(8)}`);
    const mono = fam => R[fam].every((S, i) => S.Pi - PIEX > -1e-13 && (i === 0 || S.Pi <= R[fam][i - 1].Pi + 1e-13));
    ok("Ritz: Π siempre ≥ exacto y no crece al añadir términos (pol, sen, mef)", mono("pol") && mono("sen") && mono("mef"), "sen: " + R.sen.map(S => (S.Pi - PIEX).toExponential(1)).join(", "));
    ok("Ritz: polinomio n=4 también exacto; senos convergen (exceso n=4 < n=1/100)", erroresRitz(R.pol[3]).eu < 1e-10 && (R.sen[3].Pi - PIEX) < (R.sen[0].Pi - PIEX) / 100, "");
    const en = R.mef[3]; let enod = 0; for (let i = 1; i <= 4; i++) enod = Math.max(enod, Math.abs(en.u(i / 4) - EXACTA.u(i / 4)));
    ok("Ritz por trozos: n=4 los nodos caen sobre la exacta", enod < 1e-12, `err nodal ${enod.toExponential(1)}`);
    // barra
    let peor = 0, peorQ = 0;
    ["unif", "tri", "punta"].forEach(cg => [1, 2].forEach(o => { for (let n = 1; n <= 6; n++) peor = Math.max(peor, erroresBarra(barraFEM(o, n, cg), cg).en); }));
    ok("Barra: u nodal = exacta en todos los casos (carga, orden, n=1…6)", peor < 1e-12, `max ${peor.toExponential(1)}`);
    const q1 = erroresBarra(barraFEM(2, 1, "unif"), "unif");
    ok("Barra: 1 elemento cuadrático con carga uniforme: u y σ exactas", q1.eu < 1e-12 && q1.es < 1e-12, `eu ${q1.eu.toExponential(1)} es ${q1.es.toExponential(1)}`);
    const l1 = erroresBarra(barraFEM(1, 4, "unif"), "unif"), l2 = erroresBarra(barraFEM(1, 1, "punta"), "punta"), t2 = erroresBarra(barraFEM(2, 1, "tri"), "tri");
    ok("Barra: lineal+uniforme no exacto en σ; lineal+punta exacto; cuadrático+triangular no exacto", l1.es > 1e-2 && l2.eu < 1e-12 && l2.es < 1e-12 && t2.eu > 1e-4, `σ lineal ${l1.es.toFixed(4)}, tri-cuad u ${t2.eu.toExponential(2)}`);
    const Kc = barraFEM(2, 3, "unif").elems[0].Ke;
    ok("Barra: Ke cuadrático con filas que suman 0 (sólido rígido)", Kc.every(r => Math.abs(r.reduce((a, b) => a + b, 0)) < 1e-12), "");
    // formas 2D
    const alea = Array.from({ length: 60 }, () => [Math.random(), Math.random()]);
    for (const k in FORMA) {
      const F = FORMA[k], pts = alea.map(([a, b]) => F.tri ? (a + b > 1 ? [1 - a, 1 - b] : [a, b]) : [2 * a - 1, 2 * b - 1]);
      const ds = Math.max(...pts.map(([x, y]) => Math.abs(F.N(x, y).reduce((s, v) => s + v, 0) - 1)));
      let dk = 0; F.nodos.forEach(([x, y], j) => F.N(x, y).forEach((v, i) => { dk = Math.max(dk, Math.abs(v - (i === j ? 1 : 0))); }));
      // reproduce x,y (completitud lineal)
      const dl = Math.max(...pts.map(([x, y]) => { const N = F.N(x, y); return Math.abs(N.reduce((s, v, i) => s + v * F.nodos[i][0], 0) - x) + Math.abs(N.reduce((s, v, i) => s + v * F.nodos[i][1], 0) - y); }));
      ok(`${k}: ΣNᵢ = 1, Nᵢ(nodo j) = δij y reproduce x, y`, ds < 1e-13 && dk < 1e-13 && dl < 1e-13, `ΣN−1 ${ds.toExponential(1)}, δ ${dk.toExponential(1)}, lineal ${dl.toExponential(1)}`);
      const M = MALLAS[k], mins = F.nodos.map((_, i) => Math.min(...M.V.map(([x, y]) => F.N(x, y)[i])));
      const esq = k === "T3" || k === "Q4" ? 0 : (k === "T6" ? 3 : 4);
      if (esq) ok(`${k}: esquinas con mínimo negativo y lados ≥ 0`, mins.slice(0, esq).every(v => v < -0.05) && mins.slice(esq).every(v => v > -1e-12), `mín. esquina ${mins[0].toFixed(4)}; mín. lado ${mins[esq].toExponential(1)}`);
      else ok(`${k}: ninguna Nᵢ es negativa`, mins.every(v => v > -1e-12), "");
    }
    const bien = res.filter(r => r.ok).length;
    console.log(`mefFundamentosTest: ${bien}/${res.length} correctas`);
    res.forEach(r => { if (!r.ok) console.error("FALLA:", r.nombre, r.detalle); else console.log("ok:", r.nombre, "·", r.detalle); });
    console.assert(bien === res.length, "mefFundamentosTest: hay fallos");
    return { total: res.length, correctas: bien, resultados: res };
  };

  // ===================================================================== arranque
  const WIDGETS = { debil, ritz: ritzW, barra: barraW, forma2d: forma2dW, gauss: gaussW };
  function arranca() {
    Object.keys(WIDGETS).forEach(k => document.querySelectorAll('.mef-int[data-widget="' + k + '"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; WIDGETS[k](el); }));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
