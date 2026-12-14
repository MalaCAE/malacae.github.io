// Figura interactiva: formulación isoparamétrica y jacobiano.
// Un elemento ideal (de referencia) se «deforma» hasta el elemento real; dentro del real se pinta
// det J (cuánto se estira o encoge cada punto). Nodos arrastrables. Triángulo cuadrático (T6, como
// los de SolidWorks y el vídeo «jacobiano-y-aspecto») o cuadrilátero lineal (Q4).
// Cifras de partida = las del vídeo (videos\P7-distorsion\datos_p7.py, clave S1): mismo T6,
// regla de Gauss de 7 puntos; con la arista curva el cociente vale 1,29 y plegado det J mín. = −4,43.
// Uso: <div class="mef-int" data-widget="jacobiano"></div>
(function () {
  "use strict";
  const AZUL = "#1f77b4", NAR = "#e8710a", VERDE = "#2ca02c", ROJO = "#d62728";
  const fmt = (x, d = 2) => (Math.abs(x) < 5e-4 ? 0 : x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const tinta = () => getComputedStyle(document.body).color || "#222";
  const rgbDe = c => { const m = (c || "").match(/\d+(\.\d+)?/g); return m && m.length >= 3 ? m.slice(0, 3).map(Number) : null; };
  const fondoRGB = () => { const c = getComputedStyle(document.body).backgroundColor; const v = rgbDe(c); return v && !/rgba\(0, 0, 0, 0\)/.test(c) ? v : [255, 255, 255]; };
  const hexRGB = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mezcla = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;

  const css = `
  .mef-int{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-int canvas{width:100%;display:block;touch-action:none}
  .mef-int .ctl{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:6px 0}
  .mef-int .ctl label{display:flex;align-items:center;gap:6px;white-space:nowrap}
  .mef-int button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-int button.on{background:rgba(31,119,180,.18);border-color:#1f77b4}
  .mef-int .lectura{font-variant-numeric:tabular-nums;text-align:center;margin:4px 0}
  .mef-int .nota{opacity:.85;font-size:.92em;text-align:center;min-height:2.6em;margin-top:4px}`;
  if (!document.getElementById("mef-int-css-jac")) {
    const s = document.createElement("style"); s.id = "mef-int-css-jac"; s.textContent = css; document.head.appendChild(s);
  }

  // ---------------------------------------------------------------- elementos
  // Gauss de 7 puntos en el triángulo (la misma regla que datos_p7.py)
  const a1 = 0.0597158717, b1 = 0.4701420641, a2 = 0.7974269853, b2 = 0.1012865073;
  const G7 = [[1 / 3, 1 / 3, 0.225], [a1, b1, 0.1323941527], [b1, a1, 0.1323941527], [b1, b1, 0.1323941527],
    [a2, b2, 0.1259391805], [b2, a2, 0.1259391805], [b2, b2, 0.1259391805]];
  const g2 = 1 / Math.sqrt(3);
  const ELEM = {
    T6: {
      nombre: "Triángulo cuadrático (6 nodos)",
      esquinas: 3,
      lados: [[0, 1, 3], [1, 2, 4], [2, 0, 5]],            // esquina, esquina, nodo intermedio
      ref: [[0, 0], [1, 0], [0, 1], [0.5, 0], [0.5, 0.5], [0, 0.5]],
      dN(r, s) {
        const t = 1 - r - s;
        return [[-(4 * t - 1), 4 * r - 1, 0, 4 * (t - r), 4 * s, -4 * s],
                [-(4 * t - 1), 0, 4 * s - 1, -4 * r, 4 * r, 4 * (t - s)]];
      },
      N(r, s) { const t = 1 - r - s; return [t * (2 * t - 1), r * (2 * r - 1), s * (2 * s - 1), 4 * r * t, 4 * r * s, 4 * s * t]; },
      gauss: G7.map(([r, s, w]) => [r, s, w / 2]),
      pEsq: [[0, 0], [1, 0], [0, 1]],
      sub(n) { // subtriángulos del elemento de referencia
        const T = [], P = (i, j) => [i / n, j / n];
        for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
          T.push([P(i, j), P(i + 1, j), P(i, j + 1)]);
          if (i + j < n - 1) T.push([P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]);
        }
        return T;
      },
      rejilla(k, m) { // líneas r, s y t constantes
        const L = [];
        for (let q = 1; q < k; q++) {
          const a = q / k, A = [], B = [], C = [];
          for (let i = 0; i <= m; i++) { const u = (1 - a) * i / m; A.push([u, a]); B.push([a, u]); C.push([u, 1 - a - u]); }
          L.push(A, B, C);
        }
        return L;
      },
      borde(m) { const B = []; for (let i = 0; i <= m; i++) B.push([i / m, 0]); for (let i = 1; i <= m; i++) B.push([1 - i / m, i / m]); for (let i = 1; i <= m; i++) B.push([0, 1 - i / m]); return B; },
      refVent: [-0.08, 1.08, -0.08, 1.08],
      areaRef: 0.5,
    },
    Q4: {
      nombre: "Cuadrilátero lineal (4 nodos)",
      esquinas: 4,
      lados: [[0, 1], [1, 2], [2, 3], [3, 0]],
      ref: [[-1, -1], [1, -1], [1, 1], [-1, 1]],
      dN(r, s) { return [[-(1 - s) / 4, (1 - s) / 4, (1 + s) / 4, -(1 + s) / 4], [-(1 - r) / 4, -(1 + r) / 4, (1 + r) / 4, (1 - r) / 4]]; },
      N(r, s) { return [(1 - r) * (1 - s) / 4, (1 + r) * (1 - s) / 4, (1 + r) * (1 + s) / 4, (1 - r) * (1 + s) / 4]; },
      gauss: [[-g2, -g2, 1], [g2, -g2, 1], [g2, g2, 1], [-g2, g2, 1]],
      pEsq: [[-1, -1], [1, -1], [1, 1], [-1, 1]],
      sub(n) {
        const T = [], P = (i, j) => [-1 + 2 * i / n, -1 + 2 * j / n];
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { T.push([P(i, j), P(i + 1, j), P(i + 1, j + 1)]); T.push([P(i, j), P(i + 1, j + 1), P(i, j + 1)]); }
        return T;
      },
      rejilla(k, m) {
        const L = [];
        for (let q = 1; q < k; q++) {
          const a = -1 + 2 * q / k, A = [], B = [];
          for (let i = 0; i <= m; i++) { const u = -1 + 2 * i / m; A.push([u, a]); B.push([a, u]); }
          L.push(A, B);
        }
        return L;
      },
      borde(m) { const B = [], c = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]; for (let l = 0; l < 4; l++) for (let i = 0; i < m; i++) { const t = i / m; B.push([c[l][0] + (c[l + 1][0] - c[l][0]) * t, c[l][1] + (c[l + 1][1] - c[l][1]) * t]); } B.push([-1, -1]); return B; },
      refVent: [-1.15, 1.15, -1.15, 1.15],
      areaRef: 4,
    },
  };
  for (const E of Object.values(ELEM)) { E.SUB = E.sub(E.esquinas === 3 ? 22 : 18); E.REJ = E.rejilla(6, 30); E.BORDE = E.borde(40); }

  // casos de partida: esquinas + desplazamiento de los nodos intermedios respecto al centro de su lado
  const C0 = [[0, 0], [2, 0], [0.9, 1.7]];
  const PRE = {
    T6: [
      ["Aristas rectas", C0, [[0, 0], [0, 0], [0, 0]]],
      ["Una arista curva", C0, [[0, -0.35], [0, 0], [0, 0]]],          // vídeo: cociente 1,29
      ["Plegado", C0, [[0.75, 0.62], [0, 0], [0, 0]]],                 // vídeo: det J mín. −4,43
      ["Aguja", [[-0.4, 0.3], [2.6, 0.3], [1.05, 0.82]], [[0, 0], [0, 0], [0, 0]]],
    ],
    Q4: [
      ["Cuadrado", [[0, 0], [2, 0], [2, 2], [0, 2]], null],
      ["Trapecio", [[-0.2, 0], [2.2, 0], [1.5, 1.7], [0.5, 1.7]], null],
      ["Cóncavo", [[0, 0], [2, 0], [1.0, 0.7], [0, 2]], null],
      ["Plegado", [[0, 0], [2, 0], [0.75, 0.55], [0, 2]], null],
      ["Aguja", [[-0.5, 0.7], [2.6, 0.7], [2.6, 1.25], [-0.5, 1.25]], null],
    ],
  };
  const VENT = [-0.75, 2.75, -0.75, 2.45]; // ventana del elemento real (unidades del modelo)

  function jacobiano(cont) {
    let tipo = "T6", esq = [], off = [], arrastra = -1, caso = 1;
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const bt = Object.keys(ELEM).map(k => { const b = document.createElement("button"); b.textContent = ELEM[k].nombre; b.onclick = () => { tipo = k; pon(k === "T6" ? 1 : 0); }; ctl.appendChild(b); return [k, b]; });
    const ctl2 = document.createElement("div"); ctl2.className = "ctl"; cont.appendChild(ctl2);
    const c = document.createElement("canvas"); cont.appendChild(c);
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);

    function pon(i) {
      caso = i;
      const p = PRE[tipo][i];
      esq = p[1].map(v => v.slice());
      off = p[2] ? p[2].map(v => v.slice()) : [];
      ctl2.innerHTML = "";
      const sp = document.createElement("span"); sp.textContent = "Casos:"; ctl2.appendChild(sp);
      PRE[tipo].forEach((q, j) => { const b = document.createElement("button"); b.textContent = q[0]; if (j === caso) b.classList.add("on"); b.onclick = () => pon(j); ctl2.appendChild(b); });
      todo();
    }
    // nodos del elemento real (las esquinas y, en el T6, los intermedios)
    function nodos() {
      const E = ELEM[tipo], X = esq.map(v => v.slice());
      if (tipo === "T6") E.lados.forEach(([a, b], k) => X.push([(esq[a][0] + esq[b][0]) / 2 + off[k][0], (esq[a][1] + esq[b][1]) / 2 + off[k][1]]));
      return X;
    }
    const mapa = (E, X, r, s) => { const N = E.N(r, s); let x = 0, y = 0; N.forEach((n, i) => { x += n * X[i][0]; y += n * X[i][1]; }); return [x, y]; };
    const detJ = (E, X, r, s) => {
      const [dr, ds] = E.dN(r, s); let xr = 0, yr = 0, xs = 0, ys = 0;
      for (let i = 0; i < X.length; i++) { xr += dr[i] * X[i][0]; yr += dr[i] * X[i][1]; xs += ds[i] * X[i][0]; ys += ds[i] * X[i][1]; }
      return xr * ys - xs * yr;
    };
    // cociente de aspecto, con las esquinas
    function aspecto() {
      const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (tipo === "T6") { // arista más larga / altura más corta, normalizado para que el equilátero dé 1
        const [A, B, C] = esq, l = [d(A, B), d(B, C), d(C, A)];
        const area = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2;
        if (area < 1e-9) return Infinity;
        const hmin = Math.min(...l.map(x => 2 * area / x));
        return Math.max(...l) / hmin * Math.sqrt(3) / 2;
      }
      const l = esq.map((p, i) => d(p, esq[(i + 1) % 4]));
      return Math.max(...l) / Math.max(1e-9, Math.min(...l));
    }

    let geo = null;
    function dibuja() {
      const E = ELEM[tipo], X = nodos(), ink = tinta(), bg = fondoRGB();
      const w = cont.clientWidth - 28, movil = w < 520;
      const alto = movil ? 470 : 350, r = window.devicePixelRatio || 1;
      c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
      // zonas: referencia y real
      const leyH = 50;
      const zRef = movil ? { x: 0, y: 0, w: w, h: 120 } : { x: 0, y: 30, w: Math.min(190, w * 0.27), h: 190 };
      const zReal = movil ? { x: 0, y: 130, w: w, h: alto - 130 - leyH } : { x: zRef.w + 50, y: 0, w: w - zRef.w - 50, h: alto - leyH };
      const vista = (z, v) => {
        const [x0, x1, y0, y1] = v, esc = Math.min(z.w / (x1 - x0), z.h / (y1 - y0));
        const ox = z.x + (z.w - esc * (x1 - x0)) / 2, oy = z.y + (z.h - esc * (y1 - y0)) / 2;
        return { esc, px: x => ox + (x - x0) * esc, py: y => oy + (y1 - y) * esc, inv: (sx, sy) => [x0 + (sx - ox) / esc, y1 - (sy - oy) / esc] };
      };
      const vR = vista(zRef, E.refVent), vX = vista(zReal, VENT);
      geo = vX;

      // valores de det J
      const jG = E.gauss.map(([a, b]) => detJ(E, X, a, b));
      const jE = E.pEsq.map(([a, b]) => detJ(E, X, a, b));
      let area = 0; E.gauss.forEach(([, , wq], i) => { area += wq * jG[i]; });
      const ideal = (() => { // det J medio: área real / área de referencia
        if (area > 1e-6) return area / E.areaRef;
        const Xi = tipo === "T6" ? nodos().map((p, i) => i < 3 ? p : [(esq[E.lados[i - 3][0]][0] + esq[E.lados[i - 3][1]][0]) / 2, (esq[E.lados[i - 3][0]][1] + esq[E.lados[i - 3][1]][1]) / 2]) : X;
        return Math.abs(detJ(E, Xi, ...(tipo === "T6" ? [1 / 3, 1 / 3] : [0, 0]))) || 1;
      })();
      const colorDe = j => {
        if (j <= 0) return `rgb(${hexRGB(ROJO).join(",")})`;
        const t = Math.max(-1, Math.min(1, Math.log2(j / ideal)));
        const base = hexRGB(VERDE), cen = bg.map((v, i) => v + (base[i] - v) * 0.25);
        return t >= 0 ? mezcla(cen, hexRGB(NAR), 0.9 * t) : mezcla(cen, hexRGB(AZUL), -0.9 * t);
      };
      let jmin = Infinity, jmax = -Infinity;

      // elemento de referencia
      g.save();
      E.SUB.forEach(T => {
        g.fillStyle = mezcla(bg, hexRGB(VERDE), 0.25); g.beginPath();
        T.forEach(([a, b], i) => i ? g.lineTo(vR.px(a), vR.py(b)) : g.moveTo(vR.px(a), vR.py(b))); g.closePath(); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 0.6; g.stroke();
      });
      g.strokeStyle = ink; g.globalAlpha = 0.3; g.lineWidth = 0.8;
      E.REJ.forEach(L => { g.beginPath(); L.forEach(([a, b], i) => i ? g.lineTo(vR.px(a), vR.py(b)) : g.moveTo(vR.px(a), vR.py(b))); g.stroke(); });
      g.globalAlpha = 1; g.lineWidth = 2; g.beginPath(); E.BORDE.forEach(([a, b], i) => i ? g.lineTo(vR.px(a), vR.py(b)) : g.moveTo(vR.px(a), vR.py(b))); g.closePath(); g.stroke();
      E.ref.forEach(([a, b], i) => { g.fillStyle = i < E.esquinas ? ink : `rgb(${bg.join(",")})`; g.strokeStyle = ink; g.lineWidth = 1.5; g.beginPath(); g.arc(vR.px(a), vR.py(b), 4, 0, 7); g.fill(); g.stroke(); });
      E.gauss.forEach(([a, b]) => { g.fillStyle = ink; g.globalAlpha = 0.7; g.beginPath(); g.arc(vR.px(a), vR.py(b), 2, 0, 7); g.fill(); });
      g.globalAlpha = 1; g.fillStyle = ink; g.font = "13px sans-serif"; g.textAlign = "center";
      if (movil) { g.textAlign = "left"; g.fillText("elemento ideal", 4, 14); } else g.fillText("elemento ideal", zRef.x + zRef.w / 2, zRef.y - 10);
      g.restore();
      // flecha de la aplicación
      g.save(); g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 1.5; g.globalAlpha = 0.7;
      if (!movil) {
        const ya = zRef.y + zRef.h / 2, xa = zRef.x + zRef.w + 6, xb = zReal.x + 4;
        g.beginPath(); g.moveTo(xa, ya); g.lineTo(xb - 8, ya); g.stroke();
        g.beginPath(); g.moveTo(xb, ya); g.lineTo(xb - 9, ya - 5); g.lineTo(xb - 9, ya + 5); g.fill();
        g.font = "italic 13px serif"; g.textAlign = "center"; g.fillText("x(ξ, η)", (xa + xb) / 2, ya - 8);
      }
      g.restore();

      // elemento real: mapa de det J (primero lo positivo, encima lo plegado)
      const tris = E.SUB.map(T => {
        const cx = (T[0][0] + T[1][0] + T[2][0]) / 3, cy = (T[0][1] + T[1][1] + T[2][1]) / 3, j = detJ(E, X, cx, cy);
        T.forEach(([a, b]) => { const v = detJ(E, X, a, b); if (v < jmin) jmin = v; if (v > jmax) jmax = v; });
        return { P: T.map(([a, b]) => mapa(E, X, a, b)), j };
      });
      tris.sort((p, q) => (p.j <= 0) - (q.j <= 0));
      tris.forEach(({ P, j }) => {
        g.fillStyle = colorDe(j); g.beginPath();
        P.forEach(([x, y], i) => i ? g.lineTo(vX.px(x), vX.py(y)) : g.moveTo(vX.px(x), vX.py(y))); g.closePath(); g.fill();
        g.strokeStyle = g.fillStyle; g.lineWidth = 0.6; g.stroke();
      });
      g.save(); g.strokeStyle = ink; g.globalAlpha = 0.35; g.lineWidth = 0.8;
      E.REJ.forEach(L => { g.beginPath(); L.forEach(([a, b], i) => { const [x, y] = mapa(E, X, a, b); i ? g.lineTo(vX.px(x), vX.py(y)) : g.moveTo(vX.px(x), vX.py(y)); }); g.stroke(); });
      g.globalAlpha = 1; g.lineWidth = 2.2; g.beginPath();
      E.BORDE.forEach(([a, b], i) => { const [x, y] = mapa(E, X, a, b); i ? g.lineTo(vX.px(x), vX.py(y)) : g.moveTo(vX.px(x), vX.py(y)); }); g.closePath(); g.stroke();
      // puntos de Gauss (negro si det J > 0; con aro rojo si no)
      E.gauss.forEach(([a, b], i) => {
        const [x, y] = mapa(E, X, a, b);
        g.fillStyle = jG[i] > 0 ? ink : ROJO; g.strokeStyle = `rgb(${bg.join(",")})`; g.lineWidth = 1.2;
        g.beginPath(); g.arc(vX.px(x), vX.py(y), 3, 0, 7); g.fill(); g.stroke();
      });
      // nodos
      X.forEach(([x, y], i) => {
        const esqN = i < E.esquinas, rad = arrastra === i ? 10 : 8;
        g.fillStyle = esqN ? AZUL : NAR; g.strokeStyle = ink; g.lineWidth = 1.5;
        g.beginPath(); if (esqN) g.arc(vX.px(x), vX.py(y), rad, 0, 7); else g.rect(vX.px(x) - rad * 0.8, vX.py(y) - rad * 0.8, rad * 1.6, rad * 1.6);
        g.fill(); g.stroke();
      });
      g.fillStyle = ink; g.font = "13px sans-serif"; g.textAlign = "center";
      if (movil) { g.textAlign = "left"; g.fillText("elemento real · arrastra los nodos", 4, zReal.y + 4); } else g.fillText("elemento real · arrastra los nodos", zReal.x + zReal.w / 2, zReal.y + 14);
      g.restore();

      // leyenda
      const lw = Math.min(240, w - 120), lx = (w - lw) / 2 + 17, ly = alto - 30;
      for (let i = 0; i < lw; i++) { const t = (i / lw) * 2 - 1; g.fillStyle = colorDe(ideal * Math.pow(2, 1.1 * t)); g.fillRect(lx + i, ly, 1.3, 9); }
      g.fillStyle = ROJO; g.fillRect(lx - 34, ly, 22, 9);
      g.fillStyle = ink; g.font = "11px sans-serif"; g.textAlign = "center";
      g.fillText("< 0", lx - 23, ly + 21); g.fillText("½", lx + lw * 0.045, ly + 21); g.fillText("1", lx + lw / 2, ly + 21); g.fillText("2", lx + lw * 0.955, ly + 21);
      g.fillText("det J respecto a su valor medio", lx + lw / 2 - 17, ly - 5);
      g.globalAlpha = 0.75; g.textAlign = "left"; g.textAlign = "center"; g.fillText("encoge", lx + lw * 0.26, ly + 21); g.fillText("estira", lx + lw * 0.74, ly + 21); g.globalAlpha = 1;

      return { jG, jE, jmin, jmax, ideal };
    }

    function todo() {
      const R = dibuja(), as = aspecto();
      const pos = v => v.every(x => x > 0);
      const cG = pos(R.jG) ? Math.max(...R.jG) / Math.min(...R.jG) : null;
      const cE = pos(R.jE) ? Math.max(...R.jE) / Math.min(...R.jE) : null;
      const col = (v, lim) => v === null ? ROJO : v > lim ? NAR : "inherit";
      const txt = v => v === null ? "<b>no vale (det J ≤ 0)</b>" : `<b>${fmt(v)}</b>`;
      lect.innerHTML = `det J en el elemento: de <b>${fmt(R.jmin / R.ideal)}</b> a <b>${fmt(R.jmax / R.ideal)}</b> veces el medio · `
        + `cociente jacobiano en los puntos de Gauss: <span style="color:${col(cG, 10)}">${txt(cG)}</span>`
        + ` · en las esquinas: <span style="color:${col(cE, 10)}">${txt(cE)}</span><br>`
        + `cociente de aspecto (${tipo === "T6" ? "arista más larga / altura más corta, 1 en el equilátero" : "lado mayor / lado menor"}): `
        + `<b style="color:${as > 5 ? NAR : "inherit"}">${isFinite(as) ? fmt(as) : "∞"}</b>`
        + ` <span style="opacity:.65">· nuestro criterio: aspecto &lt; 5 y jacobiano &lt; 10</span>`;
      const recto = cG !== null && cG < 1.005;
      if (cG === null) nota.innerHTML = "El elemento se ha <b>plegado</b>: en la zona roja det J &lt; 0 y los puntos de Gauss rojos caen en ella. El programa no puede usarlo: un solo elemento así invalida la malla.";
      else if (cE === null) nota.innerHTML = "Trampa: en los puntos de Gauss det J aún es positivo y el cociente parece aceptable, pero en una <b>esquina</b> ya es negativo. Dónde se evalúa cambia el veredicto; el elemento está a punto de plegarse.";
      else if (cG > 10) nota.innerHTML = "Muy distorsionado: det J cambia mucho de un punto a otro y el cociente pasa de 10. Sus tensiones serán poco fiables.";
      else if (recto && as > 5) nota.innerHTML = "Una <b>aguja</b>: mal aspecto y cociente jacobiano perfecto. No dicen lo mismo; por eso se miran las dos medidas.";
      else if (recto) nota.innerHTML = tipo === "T6"
        ? "Con las aristas rectas, det J vale lo mismo en todo el elemento: cociente jacobiano 1. Arrastra un nodo intermedio (cuadrado naranja) para curvar una arista."
        : "Si los lados opuestos son paralelos, det J es constante: cociente 1. Arrastra una esquina hacia la diagonal opuesta.";
      else nota.innerHTML = tipo === "T6"
        ? "La arista curva estira el elemento más en unas zonas que en otras (naranja) y lo encoge en otras (azul): det J deja de ser uniforme y el cociente sube. Sigue tirando del nodo hasta que el elemento se pliegue."
        : "Sin lados paralelos, det J varía de un punto a otro y el cociente sube. Sigue llevando una esquina hacia dentro: ¿cuándo se hace negativo?";
      bt.forEach(([k, b]) => b.classList.toggle("on", k === tipo));
    }

    // arrastre de los nodos
    const pto = ev => { const r = c.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    c.addEventListener("pointerdown", ev => {
      const [sx, sy] = pto(ev), X = nodos();
      let mejor = -1, dm = 18;
      X.forEach(([x, y], i) => { const d = Math.hypot(geo.px(x) - sx, geo.py(y) - sy); if (d < dm) { dm = d; mejor = i; } });
      if (mejor >= 0) { arrastra = mejor; c.setPointerCapture(ev.pointerId); ev.preventDefault(); todo(); }
    });
    c.addEventListener("pointermove", ev => {
      if (arrastra < 0) { const [sx, sy] = pto(ev), X = nodos(); c.style.cursor = X.some(([x, y]) => Math.hypot(geo.px(x) - sx, geo.py(y) - sy) < 18) ? "grab" : "default"; return; }
      let [x, y] = geo.inv(...pto(ev));
      x = Math.max(VENT[0] + 0.05, Math.min(VENT[1] - 0.05, x)); y = Math.max(VENT[2] + 0.05, Math.min(VENT[3] - 0.05, y));
      const E = ELEM[tipo];
      if (arrastra < E.esquinas) esq[arrastra] = [x, y];   // en el T6 los intermedios acompañan a sus esquinas
      else { const k = arrastra - E.esquinas, [a, b] = E.lados[k]; off[k] = [x - (esq[a][0] + esq[b][0]) / 2, y - (esq[a][1] + esq[b][1]) / 2]; }
      ctl2.querySelectorAll("button").forEach(b => b.classList.remove("on"));
      todo();
    });
    const suelta = () => { if (arrastra >= 0) { arrastra = -1; todo(); } };
    c.addEventListener("pointerup", suelta); c.addEventListener("pointercancel", suelta);
    window.addEventListener("resize", todo);
    new MutationObserver(() => { todo(); setTimeout(todo, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    pon(1);
  }

  function arranca() {
    document.querySelectorAll('.mef-int[data-widget="jacobiano"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; jacobiano(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
