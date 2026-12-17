// Figura interactiva: la misma ménsula con nudos rígidos (vigas) o articulados (armadura) (vídeo «viga-o-armadura»).
// Ménsula del polipasto de la práctica de vigas del máster (M5-vigas.tex l. 152-157; figuras\M4-mensula.tex):
//   nudos A(0, 0) y B(0, −600) en la pared, C(1000, 0) en la punta del brazo; tubo 40 × 40 × 4 mm con radios
//   (A = 534,8 mm², I = 110 747 mm⁴, W = I/20), acero A36 (E = 200 000 MPa, S_y = 250 MPa), P = 4000 N hacia abajo.
// Cuatro idealizaciones, de más rígida a más flexible (los casos del CSV de Ansys, ansys-pruebas\M5-vigas\mensula_m5.csv):
//   1 todo soldado (E1 / E2) · 2 tornapunta articulada (a) · 3 tornapunta y anclaje del brazo articulados (b)
//   · 4 armadura: todo articulado (E1-arm / c, mecanismo si la carga no está en un nudo).
// B siempre empotrado (solo importa si la tornapunta es viga). Cálculo en el navegador: pórtico plano por rigidez directa,
// Euler-Bernoulli (como comun\piezas\mensula.py: portico); Ansys (BEAM188) es Timoshenko: flechas 1-2 % mayores.
// σ = |N|/A + |M|/W en los extremos de cada elemento (como el README de Ansys); n = S_y/σ máx.
// Mecanismo: como el solver de MAPDL, la ecuación sin rigidez se elimina y la carga aplicada ahí se pierde: todo sale cero
// y las reacciones verticales suman 0 N en lugar de 4000 N (README de M5-vigas).
// Autoprueba: window.mefVigaArmaduraTest() (contra mensula_m5.csv y datos_viga-o-armadura.json del vídeo).
// Uso: <div class="mef-int" data-widget="vigarmadura"></div>
(function () {
  "use strict";
  const AZUL = "#1f77b4", NAR = "#e8710a", VERDE = "#2ca02c", MAG = "#c2185b", ROJO = "#d62728", AMBAR = "#d9a400";
  const TRAC = "#e8710a", COMP = "#1f77b4";
  const fmt = (x, d = 1) => (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  const tinta = () => getComputedStyle(document.body).color || "#222";
  const fondo = () => { const c = getComputedStyle(document.body).backgroundColor; return c && c !== "rgba(0, 0, 0, 0)" ? c : "#fff"; };

  // ------------------------------------------------------------ datos de la pieza
  function rectRedondeado(B, r) {
    const A = B * B - (4 - Math.PI) * r * r, d = B / 2 - r;
    const Isq = r ** 4 / 12 + r * r * (d + r / 2) ** 2, Aq = Math.PI * r * r / 4, yq = d + 4 * r / (3 * Math.PI);
    const Iq = (Math.PI / 16 - 4 / (9 * Math.PI)) * r ** 4 + Aq * yq * yq;
    return [A, B ** 4 / 12 - 4 * (Isq - Iq)];
  }
  const [Ao, Io] = rectRedondeado(40, 8), [Ai, Ii] = rectRedondeado(32, 4);
  const SEC = { A: Ao - Ai, I: Io - Ii }; SEC.W = SEC.I / 20;
  const E = 200e3, SY = 250, P = 4000, NREQ = 2;
  const MODELOS = [
    { nom: "Todo soldado", corto: "soldado", brazo: "viga", torna: "viga", A: "fijo" },
    { nom: "Tornapunta articulada", corto: "torn. art.", brazo: "viga", torna: "barra", A: "fijo" },
    { nom: "Tornapunta y anclaje articulados", corto: "torn.+anclaje", brazo: "viga", torna: "barra", A: "art" },
    { nom: "Armadura (todo articulado)", corto: "armadura", brazo: "barra", torna: "barra", A: "art" },
  ];

  // ------------------------------------------------------------ cálculo: pórtico plano
  // x = posición de la carga en el brazo (mm, 0 < x ≤ 1000). Devuelve nudos, elementos con N, M0, M1 (N·mm), u, R, etc.
  function calcula(mod, x) {
    const nodos = { A: [0, 0], B: [0, -600], C: [1000, 0] };
    const hayL = x < 999.5; if (hayL) nodos.L = [x, 0];
    const nom = Object.keys(nodos), idx = {}; nom.forEach((n, i) => { idx[n] = i; });
    const els = hayL ? [["AL", "A", "L", mod.brazo], ["LC", "L", "C", mod.brazo], ["BC", "B", "C", mod.torna]]
      : [["AC", "A", "C", mod.brazo], ["BC", "B", "C", mod.torna]];
    const nd = 3 * nom.length, K = Array.from({ length: nd }, () => new Float64Array(nd)), datos = [];
    const soloBarras = new Set(nom);   // nudos cuyo giro no tiene rigidez
    for (const [en, a, b, tp] of els) {
      const [xa, ya] = nodos[a], [xb, yb] = nodos[b], L = Math.hypot(xb - xa, yb - ya), c = (xb - xa) / L, s = (yb - ya) / L;
      const k = Array.from({ length: 6 }, () => Array(6).fill(0)), EA = E * SEC.A / L;
      k[0][0] = k[3][3] = EA; k[0][3] = k[3][0] = -EA;
      if (tp === "viga") {
        soloBarras.delete(a); soloBarras.delete(b);
        const EI = E * SEC.I, a1 = 12 * EI / L ** 3, a2 = 6 * EI / L ** 2, a3 = 4 * EI / L, a4 = 2 * EI / L;
        const q = [1, 2, 4, 5], m = [[a1, a2, -a1, a2], [a2, a3, -a2, a4], [-a1, -a2, a1, -a2], [a2, a4, -a2, a3]];
        q.forEach((i, ii) => q.forEach((j, jj) => { k[i][j] = m[ii][jj]; }));
      }
      const T = Array.from({ length: 6 }, () => Array(6).fill(0));
      [0, 3].forEach(o => { T[o][o] = c; T[o][o + 1] = s; T[o + 1][o] = -s; T[o + 1][o + 1] = c; T[o + 2][o + 2] = 1; });
      const kg = Array.from({ length: 6 }, () => Array(6).fill(0));       // Tᵀ k T
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { let v = 0; for (let p = 0; p < 6; p++) for (let q2 = 0; q2 < 6; q2++) v += T[p][i] * k[p][q2] * T[q2][j]; kg[i][j] = v; }
      const dofs = [0, 1, 2].map(i => 3 * idx[a] + i).concat([0, 1, 2].map(i => 3 * idx[b] + i));
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) K[dofs[i]][dofs[j]] += kg[i][j];
      datos.push({ en, a, b, L, k, T, dofs, tp });
    }
    const F = new Float64Array(nd); F[3 * idx[hayL ? "L" : "C"] + 1] = -P;
    const fijos = new Set([0, 1, 2].map(i => 3 * idx.B + i).concat([3 * idx.A, 3 * idx.A + 1]));
    if (mod.A === "fijo") fijos.add(3 * idx.A + 2);
    soloBarras.forEach(n => fijos.add(3 * idx[n] + 2));                  // giro sin rigidez: no es un mecanismo
    const lib = []; for (let i = 0; i < nd; i++) if (!fijos.has(i)) lib.push(i);
    // Gauss sin pivotar (K simétrica); un pivote nulo = ecuación sin rigidez: se elimina, como MAPDL
    const n = lib.length, M = lib.map(i => lib.map(j => K[i][j])), b = lib.map(i => F[i]);
    const escala = Math.max(...lib.map(i => Math.abs(K[i][i]))), anuladas = [];
    for (let c = 0; c < n; c++) {
      if (Math.abs(M[c][c]) < 1e-9 * escala) { anuladas.push(lib[c]); for (let j = 0; j < n; j++) { M[c][j] = 0; M[j][c] = 0; } M[c][c] = 1; b[c] = 0; continue; }
      for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; if (!f) continue; for (let j = c; j < n; j++) M[r][j] -= f * M[c][j]; b[r] -= f * b[c]; }
    }
    const xs = Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) { let s = b[r]; for (let j = r + 1; j < n; j++) s -= M[r][j] * xs[j]; xs[r] = s / M[r][r]; }
    const u = new Float64Array(nd); lib.forEach((i, ii) => { u[i] = xs[ii]; });
    const R = new Float64Array(nd); for (let i = 0; i < nd; i++) { let s = -F[i]; for (let j = 0; j < nd; j++) s += K[i][j] * u[j]; R[i] = s; }
    const elem = datos.map(d => {
      const ue = d.dofs.map(i => u[i]), ul = d.T.map(row => row.reduce((s, t, j) => s + t * ue[j], 0)), f = d.k.map(row => row.reduce((s, t, j) => s + t * ul[j], 0));
      return { nom: d.en, n0: d.a, n1: d.b, L: d.L, tp: d.tp, N: f[3], M0: -f[2], M1: f[5] };
    });
    const sig = Math.max(...elem.map(e => Math.abs(e.N) / SEC.A + Math.max(Math.abs(e.M0), Math.abs(e.M1)) / SEC.W));
    const Mmax = Math.max(...elem.map(e => Math.max(Math.abs(e.M0), Math.abs(e.M1)))) / 1000;
    const sumFY = R[3 * idx.A + 1] + R[3 * idx.B + 1];
    const iq = 3 * idx[hayL ? "L" : "C"] + 1;
    const res = { nodos, idx, elem, u, R, sumFY, mecanismo: anuladas.length > 0, sigma: sig, n: sig > 0 ? SY / sig : NaN, Mmax,
      flecha: u[iq], Nbrazo: elem[0].N, Ntorna: elem[elem.length - 1].N, hayL };
    return res;
  }

  const css = `
  .mef-int{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-int canvas{width:100%;display:block}
  .mef-int .ctl{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:6px 0}
  .mef-int .ctl label{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .mef-int input[type=range]{width:170px}
  .mef-int button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-int button.on{background:rgba(31,119,180,.18);border-color:#1f77b4}
  .mef-int table.va{border-collapse:collapse;margin:6px auto;font-variant-numeric:tabular-nums;font-size:.9em}
  .mef-int table.va td,.mef-int table.va th{padding:2px 7px;white-space:nowrap;text-align:right;border-bottom:1px solid rgba(128,128,128,.25)}
  .mef-int table.va td:first-child,.mef-int table.va th:first-child{text-align:left}
  .mef-int .nota{opacity:.85;font-size:.92em;text-align:center;min-height:2.6em;margin-top:4px}
  .mef-int .tabla-va{overflow-x:auto}`;
  if (!document.getElementById("mef-int-css-va")) { const s = document.createElement("style"); s.id = "mef-int-css-va"; s.textContent = css; document.head.appendChild(s); }

  function vigarmadura(cont) {
    const st = { x: 1000, diag: "M" };
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const l = document.createElement("label"); l.innerHTML = `Carga en el brazo, a <input type="range" min="100" max="1000" step="50" value="${st.x}"> <b style="min-width:4.5em;display:inline-block"></b> de la pared`; ctl.appendChild(l);
    const sl = l.querySelector("input"), ov = l.querySelector("b"); sl.oninput = () => { st.x = +sl.value; todo(); };
    const pre = [["En la punta (en un nudo)", 1000], ["A mitad del brazo", 500]].map(([t, v]) => { const b = document.createElement("button"); b.textContent = t; b.onclick = () => { st.x = v; sl.value = v; todo(); }; ctl.appendChild(b); return [v, b]; });
    const ctl2 = document.createElement("div"); ctl2.className = "ctl"; cont.appendChild(ctl2);
    const bD = [["def", "Deformada"], ["N", "Axiles"], ["M", "Flectores"]].map(([k, t]) => { const b = document.createElement("button"); b.textContent = t; b.onclick = () => { st.diag = k; todo(); }; ctl2.appendChild(b); return [k, b]; });
    const c = document.createElement("canvas"); cont.appendChild(c);
    const tdiv = document.createElement("div"); tdiv.className = "tabla-va"; cont.appendChild(tdiv);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);
    let RES = [], anim = null;

    function dibuja(t = 0) {
      const ink = tinta(), bg = fondo(), w = cont.clientWidth - 28, cols = w < 440 ? 1 : 2, r = window.devicePixelRatio || 1;
      const pw = (w - (cols - 1) * 10) / cols, s = Math.min((pw - 80) / 1000, 0.3), ph = 600 * s + 92, filas = 4 / cols, hReg = 70;
      const alto = filas * ph + (filas - 1) * 8 + hReg;
      c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, alto);
      // escalas comunes a los cuatro paneles (sin el mecanismo)
      const val = RES.filter(R => !R.mecanismo);
      const maxM = Math.max(1, ...val.map(R => Math.max(...R.elem.map(e => Math.max(Math.abs(e.M0), Math.abs(e.M1)))))), kM = 38 / maxM;
      const maxN = Math.max(1, ...val.map(R => Math.max(...R.elem.map(e => Math.abs(e.N))))), kN = 9 / maxN;
      const maxU = Math.max(1e-9, ...val.map(R => Math.max(...Object.keys(R.nodos).map(n => Math.hypot(R.u[3 * R.idx[n]], R.u[3 * R.idx[n] + 1]))))), kU = 40 / s / maxU;
      RES.forEach((R, im) => {
        const col = im % cols, fil = Math.floor(im / cols), ox = col * (pw + 10), oy = fil * (ph + 8);
        const Ax = ox + 44, Ay = oy + 46, S = (xm, ym) => [Ax + xm * s, Ay - ym * s];
        g.strokeStyle = "rgba(128,128,128,.35)"; g.lineWidth = 1; g.strokeRect(ox + 0.5, oy + 0.5, pw - 1, ph - 1);
        // pared
        g.strokeStyle = VERDE; g.lineWidth = 3; g.beginPath(); g.moveTo(Ax - 4, Ay - 14); g.lineTo(Ax - 4, Ay + 600 * s + 14); g.stroke();
        g.lineWidth = 1.2; for (let yy = Ay - 10; yy < Ay + 600 * s + 14; yy += 9) { g.beginPath(); g.moveTo(Ax - 4, yy); g.lineTo(Ax - 12, yy + 8); g.stroke(); }
        // título y cifras
        const M = MODELOS[im];
        g.fillStyle = ink; g.font = "bold 12px sans-serif"; g.textAlign = "left"; g.fillText(`${im + 1} · ${M.nom}`, ox + 8, oy + 15);
        g.font = "12px sans-serif"; g.textAlign = "right";
        if (R.mecanismo) { g.fillStyle = ROJO; g.font = "bold 12px sans-serif"; g.fillText("mecanismo: ΣR = 0 N", ox + pw - 8, oy + ph - 10); }
        else { const cn = R.n < 1 ? ROJO : R.n < NREQ ? AMBAR : VERDE; g.fillStyle = cn; g.font = "bold 12px sans-serif"; g.fillText(`n = ${fmt(R.n, 2)}`, ox + pw - 8, oy + ph - 10); g.fillStyle = ink; g.font = "12px sans-serif"; g.fillText(`flecha ${fmt(-R.flecha, 2)} mm · σ ${fmt(R.sigma, 1)} MPa`, ox + pw - 8, oy + ph - 26); }
        // diagramas
        const lineas = R.elem.map(e => [R.nodos[e.n0], R.nodos[e.n1], e]);
        if (!R.mecanismo && st.diag !== "def") {
          lineas.forEach(([p0, p1, e]) => {
            const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), dx = (p1[0] - p0[0]) / L, dy = (p1[1] - p0[1]) / L, nx = -dy, ny = dx;
            const a = S(...p0), b = S(...p1), nsx = nx, nsy = -ny;  // normal izquierda en pantalla
            let pts;
            if (st.diag === "N") { if (Math.abs(e.N) < 1) return; const h = kN * Math.abs(e.N); pts = [[a[0] + nsx * h, a[1] + nsy * h], [b[0] + nsx * h, b[1] + nsy * h], [b[0] - nsx * h, b[1] - nsy * h], [a[0] - nsx * h, a[1] - nsy * h]]; g.fillStyle = e.N > 0 ? TRAC : COMP; }
            else { if (Math.max(Math.abs(e.M0), Math.abs(e.M1)) < 1) return; pts = [a, [a[0] - nsx * kM * e.M0, a[1] - nsy * kM * e.M0], [b[0] - nsx * kM * e.M1, b[1] - nsy * kM * e.M1], b]; g.fillStyle = "rgba(128,128,128,.55)"; }
            g.globalAlpha = st.diag === "N" ? 0.55 : 0.8; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); g.globalAlpha = 1;
          });
          if (st.diag === "M") {   // rótulo del máximo
            let best = null; lineas.forEach(([p0, p1, e]) => [[p0, e.M0], [p1, e.M1]].forEach(([p, m]) => { if (!best || Math.abs(m) > Math.abs(best[1])) best = [p, m]; }));
            if (best && Math.abs(best[1]) > 1000) { const q = S(...best[0]); g.fillStyle = ink; g.font = "11px sans-serif"; g.textAlign = "left"; g.fillText(`${fmt(Math.abs(best[1]) / 1000, 0)} N·m`, q[0] + 8, q[1] + (best[1] > 0 ? -8 : 16)); }
          } else {
            g.fillStyle = ink; g.font = "11px sans-serif"; g.textAlign = "center";
            const eb = R.elem[0], et = R.elem[R.elem.length - 1], qb = S(R.hayL ? R.nodos.L[0] / 2 : 500, 0), qt = S(500, -300);
            g.fillText(`${fmt(eb.N, 0)} N`, qb[0], qb[1] - 14); g.textAlign = "left"; g.fillText(`${fmt(et.N, 0)} N`, qt[0] + 12, qt[1] + 4);
          }
        }
        // líneas (deformadas si toca) y nudos
        const desp = (n, f) => { const i = 3 * R.idx[n]; return [R.nodos[n][0] + f * R.u[i], R.nodos[n][1] + f * R.u[i + 1]]; };
        if (st.diag === "def" && !R.mecanismo) {
          g.strokeStyle = ink; g.globalAlpha = 0.35; g.lineWidth = 1.5; g.setLineDash([4, 4]);
          lineas.forEach(([p0, p1]) => { g.beginPath(); g.moveTo(...S(...p0)); g.lineTo(...S(...p1)); g.stroke(); });
          g.setLineDash([]); g.globalAlpha = 1;
        }
        let Lmec = null;
        if (R.mecanismo && R.hayL) Lmec = [R.nodos.L[0], -(Math.sin(t / 380) ** 2) * 90];
        g.strokeStyle = R.mecanismo ? ROJO : "#555"; if (!R.mecanismo) g.strokeStyle = getComputedStyle(document.body).color; g.lineWidth = 3;
        lineas.forEach(([p0, p1, e]) => {
          g.beginPath();
          if (st.diag === "def" && !R.mecanismo && e.tp === "viga") {
            const i0 = 3 * R.idx[e.n0], i1 = 3 * R.idx[e.n1], L = e.L, dx = (p1[0] - p0[0]) / L, dy = (p1[1] - p0[1]) / L, nx = -dy, ny = dx;
            const w0 = R.u[i0] * nx + R.u[i0 + 1] * ny, w1 = R.u[i1] * nx + R.u[i1 + 1] * ny, s0 = R.u[i0] * dx + R.u[i0 + 1] * dy, s1 = R.u[i1] * dx + R.u[i1 + 1] * dy;
            for (let k = 0; k <= 24; k++) {
              const tt = k / 24, h1 = 1 - 3 * tt * tt + 2 * tt ** 3, h2 = L * (tt - 2 * tt * tt + tt ** 3), h3 = 3 * tt * tt - 2 * tt ** 3, h4 = L * (-tt * tt + tt ** 3);
              const wv = h1 * w0 + h2 * R.u[i0 + 2] + h3 * w1 + h4 * R.u[i1 + 2], sv = (1 - tt) * s0 + tt * s1;
              const q = S(p0[0] + tt * (p1[0] - p0[0]) + kU * (wv * nx + sv * dx), p0[1] + tt * (p1[1] - p0[1]) + kU * (wv * ny + sv * dy));
              k ? g.lineTo(...q) : g.moveTo(...q);
            }
          } else if (st.diag === "def" && !R.mecanismo) { g.moveTo(...S(...desp(e.n0, kU))); g.lineTo(...S(...desp(e.n1, kU))); }
          else { const a = Lmec && e.n0 === "L" ? Lmec : p0, b = Lmec && e.n1 === "L" ? Lmec : p1; g.moveTo(...S(...a)); g.lineTo(...S(...b)); }
          g.stroke();
        });
        // nudos: macizo = rígido, hueco = articulado
        const pos = n => { if (Lmec && n === "L") return S(...Lmec); return st.diag === "def" && !R.mecanismo ? S(...desp(n, kU)) : S(...R.nodos[n]); };
        const nudo = (n, art, dxy = [0, 0]) => { const [px, py] = pos(n); g.beginPath(); g.arc(px + dxy[0], py + dxy[1], art ? 5 : 4, 0, 7); g.fillStyle = art ? bg : ink; g.fill(); g.strokeStyle = ink; g.lineWidth = 2; g.stroke(); };
        nudo("A", M.A === "art"); nudo("B", M.torna === "barra");
        if (M.torna === "barra" && M.brazo === "viga") { nudo("C", false); const dC = [-0.857 * 11, 0.514 * 11]; nudo("C", true, [dC[0] * 0.9, dC[1] * 0.9]); } else nudo("C", M.brazo === "barra");
        if (R.hayL) nudo("L", M.brazo === "barra");
        // carga
        const [qx, qy] = pos(R.hayL ? "L" : "C");
        g.strokeStyle = MAG; g.fillStyle = MAG; g.lineWidth = 3; g.beginPath(); g.moveTo(qx, qy + 7); g.lineTo(qx, qy + 34); g.stroke();
        g.beginPath(); g.moveTo(qx, qy + 42); g.lineTo(qx - 5, qy + 31); g.lineTo(qx + 5, qy + 31); g.closePath(); g.fill();
        g.font = "11px sans-serif"; g.textAlign = "left"; g.fillText("4 kN", qx + 6, qy + 36);
        if (st.diag === "def" && !R.mecanismo) { g.fillStyle = ink; g.globalAlpha = 0.6; g.font = "10px sans-serif"; g.textAlign = "left"; g.fillText(`×${fmt(kU, 0)}`, ox + 8, oy + ph - 10); g.globalAlpha = 1; }
      });
      // regla de n
      const yR = filas * ph + (filas - 1) * 8 + 8, x0 = 40, x1 = w - 20, nmin = 0.5, nmax = 30;
      const X = n => x0 + (x1 - x0) * (Math.log10(Math.min(nmax, Math.max(nmin, n))) - Math.log10(nmin)) / (Math.log10(nmax) - Math.log10(nmin));
      g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, yR + 30); g.lineTo(x1, yR + 30); g.stroke();
      g.font = "11px sans-serif"; g.textAlign = "center";
      [0.5, 1, 2, 5, 10, 20].forEach(n => { g.beginPath(); g.moveTo(X(n), yR + 27); g.lineTo(X(n), yR + 33); g.stroke(); g.globalAlpha = 0.7; g.fillText(fmt(n, n < 1 ? 1 : 0), X(n), yR + 45); g.globalAlpha = 1; });
      g.textAlign = "left"; g.fillText("coeficiente de seguridad n (escala log.)", x0, yR + 60);
      const ns = val.map(R => R.n).filter(isFinite);
      if (ns.length) { const a = Math.min(...ns), b = Math.max(...ns), dentro = a < NREQ && NREQ < b; g.fillStyle = dentro ? AMBAR : VERDE; if (b < NREQ) g.fillStyle = ROJO; g.globalAlpha = 0.25; g.fillRect(X(a), yR + 18, Math.max(2, X(b) - X(a)), 24); g.globalAlpha = 1; }
      g.strokeStyle = ROJO; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(X(NREQ), yR + 8); g.lineTo(X(NREQ), yR + 46); g.stroke(); g.setLineDash([]);
      g.fillStyle = ROJO; g.textAlign = "center"; g.fillText("requisito n ≥ 2", X(NREQ), yR + 4 + 2);
      const usados = [];
      RES.forEach((R, im) => { if (R.mecanismo) return; let xx = X(R.n); g.fillStyle = ink; g.beginPath(); g.arc(xx, yR + 30, 4, 0, 7); g.fill(); let yt = yR + 22; while (usados.some(u => Math.abs(u - xx) < 12)) xx += 12; usados.push(xx); g.font = "bold 11px sans-serif"; g.fillText(String(im + 1), xx, yt); });
    }

    function tabla() {
      const fila = (R, i) => R.mecanismo
        ? `<tr><td>${i + 1} · ${MODELOS[i].corto}</td><td colspan="5" style="text-align:center;color:${ROJO}">mecanismo: todo sale 0 (sin aviso)</td><td style="color:${ROJO}">${fmt(R.sumFY, 0)}</td></tr>`
        : `<tr><td>${i + 1} · ${MODELOS[i].corto}</td><td>${fmt(R.Nbrazo, 0)}</td><td>${fmt(R.Ntorna, 0)}</td><td>${fmt(R.Mmax, 0)}</td><td>${fmt(-R.flecha, 3)}</td><td>${fmt(R.sigma, 1)}</td><td>${fmt(R.sumFY, 0)}</td></tr>`;
      tdiv.innerHTML = `<table class="va"><tr><th>Modelo</th><th>N brazo</th><th>N tornap.</th><th>|M| máx.</th><th>flecha</th><th>σ máx.</th><th>ΣR<sub>y</sub></th></tr><tr><th></th><th>[N]</th><th>[N]</th><th>[N·m]</th><th>[mm]</th><th>[MPa]</th><th>[N]</th></tr>${RES.map(fila).join("")}</table>`;
    }

    function todo() {
      ov.textContent = fmt(st.x, 0) + " mm";
      pre.forEach(([v, b]) => b.classList.toggle("on", v === st.x));
      bD.forEach(([k, b]) => b.classList.toggle("on", k === st.diag));
      RES = MODELOS.map(m => calcula(m, st.x));
      dibuja(performance.now()); tabla();
      const val = RES.filter(R => !R.mecanismo), ns = val.map(R => R.n), a = Math.min(...ns), b = Math.max(...ns);
      let t;
      if (!RES[3].mecanismo) {
        const dN = Math.abs(RES[0].Nbrazo / RES[3].Nbrazo - 1) * 100, dT = Math.abs(RES[0].Ntorna / RES[3].Ntorna - 1) * 100;
        t = `Carga en un nudo: la armadura y las vigas soldadas dan casi los mismos axiles (difieren un ${fmt(dN, 1)} % en el brazo y un ${fmt(dT, 1)} % en la tornapunta). Los nudos soldados solo añaden momentos secundarios pequeños (${fmt(RES[0].Mmax, 0)} N·m). Aquí la armadura basta.`;
      } else {
        t = `Carga entre nudos: el brazo trabaja a flexión y la armadura no puede llevarla. Es un <b>mecanismo</b>, y el programa no avisa: todo sale cero y las reacciones suman 0 N en lugar de 4000 N. `
          + `El nudo real está entre el soldado y el articulado: n va de ${fmt(a, 2)} a ${fmt(b, 2)}. `
          + (a < NREQ && NREQ < b ? "El requisito n ≥ 2 cae dentro: o modelas mejor los anclajes, o diseñas con el caso desfavorable (aquí, el más flexible: el soldado es el optimista)." : b <= NREQ ? "Ninguna idealización llega a n = 2." : "Todas las idealizaciones cumplen n ≥ 2: la duda sobre los nudos no cambia la decisión.");
      }
      nota.innerHTML = t;
      const hayMec = RES.some(R => R.mecanismo && R.hayL);
      if (hayMec && !anim) { const paso = tt => { if (!cont.isConnected || !RES.some(R => R.mecanismo)) { anim = null; return; } dibuja(tt); anim = requestAnimationFrame(paso); }; anim = requestAnimationFrame(paso); }
    }
    window.addEventListener("resize", () => { if (cont.isConnected) todo(); });
    new MutationObserver(() => { todo(); setTimeout(todo, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    todo();
  }

  // ------------------------------------------------------------ autoprueba
  // Referencias: ansys-pruebas\M5-vigas\mensula_m5.csv (Ansys, BEAM188/LINK180, sección con radios) y el pórtico propio del
  // vídeo (datos_viga-o-armadura.json, «portico»: Euler-Bernoulli, el mismo modelo que este).
  window.mefVigaArmaduraTest = function () {
    const r = [], ok = (n, c, d) => r.push({ prueba: n, ok: !!c, detalle: d });
    const rel = (a, b) => Math.abs(a / b - 1);
    ok("sección con radios: A = 534,8 mm², I = 110 747 mm⁴", Math.abs(SEC.A - 534.796) < 0.01 && Math.abs(SEC.I - 110746.6) < 0.5, [SEC.A, SEC.I]);
    const E1 = calcula(MODELOS[0], 1000), E1a = calcula(MODELOS[3], 1000), E2 = calcula(MODELOS[0], 500), a = calcula(MODELOS[1], 500), b = calcula(MODELOS[2], 500), c = calcula(MODELOS[3], 500);
    ok("E1: N brazo 6615,92 y tornapunta −7719,92 N (pórtico del vídeo)", rel(E1.Nbrazo, 6615.918) < 1e-5 && rel(E1.Ntorna, -7719.918) < 1e-5, [E1.Nbrazo, E1.Ntorna]);
    ok("E1: N a < 0,5 % de Ansys (6616 / −7720)", rel(E1.Nbrazo, 6615.99) < 0.005 && rel(E1.Ntorna, -7720.01) < 0.005);
    ok("E1: σ = 16,5 MPa (Ansys 16,46)", Math.round(E1.sigma * 10) === 165, E1.sigma);
    ok("E1: M secundario 19 N·m", Math.round(E1.Mmax) === 19, E1.Mmax);
    ok("E1-arm: 6666,7 / −7774,6 N, σ = 14,54 MPa", rel(E1a.Nbrazo, 6666.667) < 1e-6 && rel(E1a.Ntorna, -7774.603) < 1e-6 && Math.abs(E1a.sigma - 14.5375) < 1e-3, [E1a.Nbrazo, E1a.Ntorna, E1a.sigma]);
    ok("axiles a menos del 1 % (0,992 y 0,993)", Math.abs(E1.Nbrazo / E1a.Nbrazo - 0.9924) < 0.001 && Math.abs(E1.Ntorna / E1a.Ntorna - 0.9930) < 0.001);
    ok("E2: |M| = 640,82 N·m, N brazo 2066,80 N, flecha −1,3488 mm (pórtico del vídeo)", rel(E2.Mmax, 640.8226) < 1e-5 && rel(E2.Nbrazo, 2066.798) < 1e-5 && rel(E2.flecha, -1.3488) < 1e-4, [E2.Mmax, E2.Nbrazo, E2.flecha]);
    ok("a: |M| = 755,55 N·m (pórtico del vídeo)", rel(a.Mmax, 755.5535) < 1e-5, a.Mmax);
    ok("b: |M| = 1000 N·m, N brazo 3333,3 N (pórtico del vídeo)", rel(b.Mmax, 1000) < 1e-6 && rel(b.Nbrazo, 3333.333) < 1e-6, [b.Mmax, b.Nbrazo]);
    ok("σ y |M| a < 0,5 % de Ansys: E2 119,5 MPa / 640 N·m, a 140,1 / 754, b 186,8 / 1000", rel(E2.sigma, 119.466) < 0.005 && rel(a.sigma, 140.117) < 0.005 && rel(b.sigma, 186.825) < 0.005 && rel(E2.Mmax, 640.105) < 0.005 && rel(a.Mmax, 754.378) < 0.005, [E2.sigma, a.sigma, b.sigma]);
    ok("n del vídeo: 2,09 · 1,78 · 1,34 (y 2,1 / 1,3 en la voz)", Math.round(E2.n * 100) === 209 && Math.round(a.n * 100) === 178 && Math.round(b.n * 100) === 134, [E2.n, a.n, b.n]);
    ok("flechas en D a menos del 3 % de Ansys (−1,374 / −1,699 / −3,853 mm)", rel(E2.flecha, -1.374) < 0.03 && rel(a.flecha, -1.699) < 0.03 && rel(b.flecha, -3.853) < 0.03, [E2.flecha, a.flecha, b.flecha]);
    ok("c: mecanismo, todo cero y ΣR = 0 N", c.mecanismo && Math.abs(c.sumFY) < 1e-6 && Math.abs(c.Nbrazo) < 1e-6 && c.sigma === 0, c.sumFY);
    ok("el resto equilibra la carga: ΣR = 4000 N", [E1, E1a, E2, a, b].every(R => Math.abs(R.sumFY - 4000) < 1e-3));
    ok("ningún falso mecanismo (giros sin rigidez)", ![E1, E1a, E2, a, b].some(R => R.mecanismo));
    ok("de más rígido a más flexible: n baja (2,09 > 1,78 > 1,34) y el requisito 2 cae dentro", E2.n > a.n && a.n > b.n && b.n < 2 && 2 < E2.n);
    console.table(r); return r.every(x => x.ok);
  };

  function arranca() {
    document.querySelectorAll('.mef-int[data-widget="vigarmadura"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; vigarmadura(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
