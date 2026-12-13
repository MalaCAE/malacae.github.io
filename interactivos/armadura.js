// Figura interactiva («laboratorio de bolsillo»): una armadura plana resuelta en el navegador con [K]{u} = {F}.
// 7 nudos y 11 barras de acero (EA = 2,1·10⁵ kN, A = 1000 mm²); vano de 3 m y canto de 0,8 m; carga de 10 kN.
// El alumno pone y quita apoyos (clic en un nudo: libre → fijo → rodillo que impide y → rodillo que impide x),
// quita y pone barras (clic en una barra), mueve la carga (arrastra su punta, o su base a otro nudo).
// Si la matriz reducida es singular, en vez de un resultado se anima el movimiento libre (sólido rígido o mecanismo).
// Uso: <div class="mef-int" data-widget="armadura"></div>
(function () {
  "use strict";
  const AZUL = "#1f77b4", NAR = "#e8710a", VERDE = "#2ca02c", MOR = "#9467bd", ROJO = "#d62728";
  const fmt = (x, d = 1) => (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  const tinta = () => getComputedStyle(document.body).color || "#222";
  const fondo = () => { const c = getComputedStyle(document.body).backgroundColor; return c && c !== "rgba(0, 0, 0, 0)" ? c : "#fff"; };
  const EA = 2.1e5; // kN
  const NUDOS = [[0, 0], [1, 0], [2, 0], [3, 0], [0.5, 0.8], [1.5, 0.8], [2.5, 0.8]];
  const BARRAS = [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [0, 4], [4, 1], [1, 5], [5, 2], [2, 6], [6, 3]];
  const TIPOS = ["libre", "fijo", "rodillo (impide y)", "rodillo (impide x)"];
  const BLOQ = [[false, false], [true, true], [false, true], [true, false]];

  const css = `
  .mef-int{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-int canvas{width:100%;display:block;touch-action:none}
  .mef-int .ctl{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:6px 0}
  .mef-int button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-int button.on{background:rgba(31,119,180,.18);border-color:#1f77b4}
  .mef-int .lectura{font-variant-numeric:tabular-nums;text-align:center;margin:4px 0}
  .mef-int .nota{opacity:.85;font-size:.92em;text-align:center;min-height:2.6em;margin-top:4px}
  .mef-int .ayuda{font-size:.85em;opacity:.7;text-align:center}`;
  if (!document.getElementById("mef-int-css-arm")) {
    const s = document.createElement("style"); s.id = "mef-int-css-arm"; s.textContent = css; document.head.appendChild(s);
  }

  // ------------------------------------------------------------ álgebra
  function jacobi(A) { // autovalores y autovectores de una simétrica pequeña
    const n = A.length, a = A.map(r => r.slice()), V = a.map((_, i) => a.map((_, j) => (i === j ? 1 : 0)));
    for (let barrido = 0; barrido < 80; barrido++) {
      let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
      if (off < 1e-22 * (1 + a.reduce((s, r, i) => s + r[i] * r[i], 0))) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-300) continue;
        const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const akp = a[k][p], akq = a[k][q]; a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq; }
        for (let k = 0; k < n; k++) { const apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk; }
        for (let k = 0; k < n; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
      }
    }
    return { val: a.map((r, i) => r[i]), vec: V };
  }
  function resuelve(A, b) { // Gauss con pivote parcial
    const n = b.length, M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    const x = Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
    return x;
  }
  function calcula(apoyo, activa, carga) {
    const nd = 2 * NUDOS.length, K = Array.from({ length: nd }, () => Array(nd).fill(0));
    const geo = BARRAS.map(([i, j]) => { const dx = NUDOS[j][0] - NUDOS[i][0], dy = NUDOS[j][1] - NUDOS[i][1], L = Math.hypot(dx, dy); return { c: dx / L, s: dy / L, L }; });
    BARRAS.forEach(([i, j], e) => {
      if (!activa[e]) return;
      const { c, s, L } = geo[e], k = EA / L, d = [2 * i, 2 * i + 1, 2 * j, 2 * j + 1], v = [-c, -s, c, s];
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) K[d[a]][d[b]] += k * v[a] * v[b];
    });
    const F = Array(nd).fill(0); F[2 * carga.n] = carga.fx; F[2 * carga.n + 1] = carga.fy;
    const libres = []; NUDOS.forEach((_, i) => BLOQ[apoyo[i]].forEach((b, k) => { if (!b) libres.push(2 * i + k); }));
    const Kr = libres.map(a => libres.map(b => K[a][b]));
    const { val, vec } = jacobi(Kr), vmax = Math.max(1, ...val.map(Math.abs));
    const nulos = val.map((v, k) => [v, k]).filter(([v]) => Math.abs(v) < 1e-9 * vmax).map(([, k]) => k);
    const nReac = apoyo.reduce((s, t) => s + BLOQ[t].filter(Boolean).length, 0), nBar = activa.filter(Boolean).length;
    const r = { geo, libres, nReac, nBar, g: nBar + nReac - nd };
    if (nulos.length) {
      r.modos = nulos.map(k => { const u = Array(nd).fill(0); libres.forEach((d, a) => { u[d] = vec[a][k]; }); return u; });
      r.modos.forEach(u => { // ¿es un movimiento de sólido rígido de toda la armadura? (ajuste de a, b, θ)
        const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], y = [0, 0, 0];
        NUDOS.forEach(([x, z], i) => { const fil = [[1, 0, -z], [0, 1, x]]; fil.forEach((f, k) => { for (let p = 0; p < 3; p++) { y[p] += f[p] * u[2 * i + k]; for (let q = 0; q < 3; q++) M[p][q] += f[p] * f[q]; } }); });
        const p = resuelve(M, y); let res = 0, tot = 0;
        NUDOS.forEach(([x, z], i) => { res += (u[2 * i] - (p[0] - p[2] * z)) ** 2 + (u[2 * i + 1] - (p[1] + p[2] * x)) ** 2; tot += u[2 * i] ** 2 + u[2 * i + 1] ** 2; });
        u.rigido = res < 1e-6 * tot; u.tipo = Math.abs(p[2]) > 1e-3 ? "giro" : "traslación";
      });
      return r;
    }
    const ur = resuelve(Kr, libres.map(d => F[d])), u = Array(nd).fill(0); libres.forEach((d, a) => { u[d] = ur[a]; });
    r.u = u;
    r.N = BARRAS.map(([i, j], e) => { if (!activa[e]) return 0; const { c, s, L } = geo[e]; return EA / L * (c * (u[2 * j] - u[2 * i]) + s * (u[2 * j + 1] - u[2 * i + 1])); });
    r.R = NUDOS.map((_, i) => [0, 1].map(k => { const d = 2 * i + k; if (!BLOQ[apoyo[i]][k]) return 0; let s = -F[d]; for (let b = 0; b < nd; b++) s += K[d][b] * u[b]; return s; }));
    const P = Math.hypot(carga.fx, carga.fy);
    r.delta = P > 0 ? (u[2 * carga.n] * carga.fx + u[2 * carga.n + 1] * carga.fy) / P : 0;   // en la dirección de la carga (m)
    r.k = P > 0 && r.delta > 0 ? P / (r.delta * 1000) : null;                                   // kN/mm
    return r;
  }

  function armadura(cont) {
    let apoyo = [1, 0, 0, 2, 0, 0, 0], activa = BARRAS.map(() => true), carga = { n: 5, fx: 0, fy: -10 };
    let arr = null, t0 = performance.now(), raf = null, R = null;
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const sp = document.createElement("span"); sp.textContent = "Casos:"; ctl.appendChild(sp);
    const PRE = [
      ["Fijo + rodillo", [1, 0, 0, 2, 0, 0, 0]],
      ["Sin apoyos", [0, 0, 0, 0, 0, 0, 0]],
      ["Solo un fijo", [1, 0, 0, 0, 0, 0, 0]],
      ["Dos rodillos", [2, 0, 0, 2, 0, 0, 0]],
      ["Dos fijos", [1, 0, 0, 1, 0, 0, 0]],
      ["Todo abajo fijo", [1, 1, 1, 1, 0, 0, 0]],
    ];
    const bPre = PRE.map(([t, a]) => { const b = document.createElement("button"); b.textContent = t; b.onclick = () => { apoyo = a.slice(); activa = BARRAS.map(() => true); todo(); }; ctl.appendChild(b); return [a, b]; });
    const c = document.createElement("canvas"); cont.appendChild(c);
    const ayuda = document.createElement("div"); ayuda.className = "ayuda"; cont.appendChild(ayuda);
    ayuda.innerHTML = "Clic en un nudo: cambia su apoyo (libre → fijo → rodillo → rodillo vertical). Clic en una barra: la quita o la pone. Arrastra la punta de la carga para girarla o cambiarla, y su base para llevarla a otro nudo.";
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);

    let V = null;
    function vista() {
      const w = cont.clientWidth - 28, alto = Math.max(200, Math.min(380, w * 0.58)), r = window.devicePixelRatio || 1;
      c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
      const x0 = -0.6, x1 = 3.75, y0 = -0.95, y1 = 1.35, esc = Math.min(w / (x1 - x0), alto / (y1 - y0));
      const ox = (w - esc * (x1 - x0)) / 2, oy = (alto - esc * (y1 - y0)) / 2;
      V = { esc, X: x => ox + (x - x0) * esc, Y: y => oy + (y1 - y) * esc, inv: (sx, sy) => [x0 + (sx - ox) / esc, y1 - (sy - oy) / esc], w, alto };
      return g;
    }
    function flecha(g, x0, y0, x1, y1, col, ancho = 2.5) {
      const L = Math.hypot(x1 - x0, y1 - y0); if (L < 4) return;
      const ux = (x1 - x0) / L, uy = (y1 - y0) / L;
      g.strokeStyle = col; g.fillStyle = col; g.lineWidth = ancho;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - ux * 9, y1 - uy * 9); g.stroke();
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - ux * 12 - uy * 6, y1 - uy * 12 + ux * 6); g.lineTo(x1 - ux * 12 + uy * 6, y1 - uy * 12 - ux * 6); g.fill();
    }
    function simbolo(g, x, y, t, ink) {
      if (!t) return;
      g.save(); g.strokeStyle = VERDE; g.fillStyle = VERDE; g.lineWidth = 2;
      if (t === 3) { g.translate(x, y); g.rotate(Math.PI / 2); g.translate(-x, -y); }
      g.globalAlpha = 0.85; g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x - 11, y + 24); g.lineTo(x + 11, y + 24); g.closePath(); g.stroke(); g.globalAlpha = 0.2; g.fill(); g.globalAlpha = 1;
      if (t === 1) { g.beginPath(); g.moveTo(x - 16, y + 24); g.lineTo(x + 16, y + 24); g.stroke(); for (let k = -14; k <= 12; k += 6) { g.beginPath(); g.moveTo(x + k, y + 24); g.lineTo(x + k - 5, y + 30); g.stroke(); } }
      else { [-6, 6].forEach(k => { g.beginPath(); g.arc(x + k, y + 28, 3.5, 0, 7); g.stroke(); }); g.beginPath(); g.moveTo(x - 16, y + 33); g.lineTo(x + 16, y + 33); g.stroke(); }
      g.restore();
    }

    function dibuja(t) {
      const g = vista(), ink = tinta(), bg = fondo();
      const pos = NUDOS.map(p => p.slice());
      let escala = 0;
      if (R.modos) { const m = R.modos[Math.floor(t / 3000) % R.modos.length], mx = Math.max(...m.map(Math.abs)) || 1, a = 0.22 * Math.sin(t / 380) / mx; pos.forEach((p, i) => { p[0] += a * m[2 * i]; p[1] += a * m[2 * i + 1]; }); }
      else { const mx = Math.max(...R.u.map(Math.abs)); escala = mx > 0 ? 0.16 / mx : 0; pos.forEach((p, i) => { p[0] += escala * R.u[2 * i]; p[1] += escala * R.u[2 * i + 1]; }); }
      // sin deformar
      g.strokeStyle = ink; g.globalAlpha = 0.18; g.lineWidth = 2;
      BARRAS.forEach(([i, j], e) => { if (!activa[e]) return; g.beginPath(); g.moveTo(V.X(NUDOS[i][0]), V.Y(NUDOS[i][1])); g.lineTo(V.X(NUDOS[j][0]), V.Y(NUDOS[j][1])); g.stroke(); });
      g.globalAlpha = 1;
      // barras quitadas
      g.strokeStyle = ink; g.globalAlpha = 0.35; g.setLineDash([4, 5]); g.lineWidth = 1.2;
      BARRAS.forEach(([i, j], e) => { if (activa[e]) return; g.beginPath(); g.moveTo(V.X(NUDOS[i][0]), V.Y(NUDOS[i][1])); g.lineTo(V.X(NUDOS[j][0]), V.Y(NUDOS[j][1])); g.stroke(); });
      g.setLineDash([]); g.globalAlpha = 1;
      // deformada (o mecanismo)
      const Nmax = R.N ? Math.max(1e-9, ...R.N.map(Math.abs)) : 1;
      BARRAS.forEach(([i, j], e) => {
        if (!activa[e]) return;
        let col = R.modos ? ROJO : ink, wd = 3;
        if (R.N) { const n = R.N[e], f = Math.abs(n) / Nmax; col = Math.abs(n) < 1e-6 * Nmax ? "rgba(128,128,128,.8)" : n > 0 ? ROJO : AZUL; wd = 1.5 + 5 * f; }
        g.strokeStyle = col; g.lineWidth = wd; g.lineCap = "round";
        g.beginPath(); g.moveTo(V.X(pos[i][0]), V.Y(pos[i][1])); g.lineTo(V.X(pos[j][0]), V.Y(pos[j][1])); g.stroke();
        if (R.N && V.w > 420) {
          const mx = (pos[i][0] + pos[j][0]) / 2, my = (pos[i][1] + pos[j][1]) / 2;
          g.font = "11px sans-serif"; g.textAlign = "center"; const txt = fmt(R.N[e], 1);
          const tw = g.measureText(txt).width + 6; g.fillStyle = bg; g.globalAlpha = 0.85; g.fillRect(V.X(mx) - tw / 2, V.Y(my) - 8, tw, 15); g.globalAlpha = 1;
          g.fillStyle = col; g.fillText(txt, V.X(mx), V.Y(my) + 4);
        }
      });
      g.lineCap = "butt";
      // apoyos, nudos
      NUDOS.forEach((p, i) => simbolo(g, V.X(NUDOS[i][0]), V.Y(NUDOS[i][1]), apoyo[i], ink));
      pos.forEach((p, i) => { g.fillStyle = bg; g.strokeStyle = ink; g.lineWidth = 1.8; g.beginPath(); g.arc(V.X(p[0]), V.Y(p[1]), 6, 0, 7); g.fill(); g.stroke(); });
      // reacciones
      if (R.R) {
        const Rmax = Math.max(1e-9, ...R.R.flat().map(Math.abs));
        R.R.forEach((rr, i) => rr.forEach((v, k) => {
          if (!BLOQ[apoyo[i]][k] || Math.abs(v) < 1e-6 * Rmax) return;
          const L = 18 + 34 * Math.abs(v) / Math.max(10, Rmax), sx = V.X(NUDOS[i][0]), sy = V.Y(NUDOS[i][1]);
          let x0, y0, x1, y1;
          if (k) { x0 = x1 = sx + 24; const a = sy + 30, b = sy + 30 + L; [y0, y1] = v > 0 ? [b, a] : [a, b]; }
          else { y0 = y1 = sy - 16; const der = NUDOS[i][0] > 1.5, a = der ? sx + 14 : sx - 14, b = der ? sx + 14 + L : sx - 14 - L; [x0, x1] = (v > 0) === der ? [a, b] : [b, a]; }
          flecha(g, x0, y0, x1, y1, VERDE, 2);
          g.fillStyle = VERDE; g.font = "11px sans-serif"; g.textAlign = k ? "left" : "center"; g.fillText(fmt(Math.abs(v), 1), k ? x0 + 5 : (x0 + x1) / 2, k ? (y0 + y1) / 2 + 4 : y0 - 6);
        }));
      }
      // carga
      const n = carga.n, cx = V.X(pos[n][0]), cy = V.Y(pos[n][1]), esc = 0.047 * V.esc, tx = cx + carga.fx * esc, ty = cy - carga.fy * esc;
      flecha(g, cx, cy, tx, ty, MOR, 3);
      g.strokeStyle = MOR; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 10, 0, 7); g.stroke();
      g.fillStyle = MOR; g.beginPath(); g.arc(tx, ty, 5, 0, 7); g.fill();
      g.font = "bold 12px sans-serif"; g.textAlign = tx < cx - 5 ? "right" : "left"; g.fillText(fmt(Math.hypot(carga.fx, carga.fy), 1) + " kN", tx + (tx < cx - 5 ? -9 : 9), ty + (ty > cy ? 12 : -4));
      // leyenda
      g.font = "11px sans-serif"; g.textAlign = "left"; g.fillStyle = ink; g.globalAlpha = 0.75;
      if (R.N) {
        g.fillText(`deformada ×${fmt(escala, 0)} · axiles en kN:`, 6, V.alto - 8);
        const x = 6 + g.measureText(`deformada ×${fmt(escala, 0)} · axiles en kN:`).width + 8;
        g.globalAlpha = 1; g.fillStyle = ROJO; g.fillText("tracción", x, V.alto - 8); g.fillStyle = AZUL; g.fillText("compresión", x + 52, V.alto - 8);
      } else { g.globalAlpha = 1; g.fillStyle = ROJO; g.fillText("movimiento libre (escala arbitraria): no cuesta ninguna fuerza", 6, V.alto - 8); }
      g.globalAlpha = 1;
      // posiciones para la interacción
      V.carga = { cx, cy, tx, ty };
    }

    function textos() {
      bPre.forEach(([a, b]) => b.classList.toggle("on", a.every((v, i) => v === apoyo[i]) && activa.every(Boolean)));
      const P = Math.hypot(carga.fx, carga.fy);
      if (R.modos) {
        const rig = R.modos.filter(m => m.rigido), mec = R.modos.length - rig.length;
        lect.innerHTML = `<b style="color:${ROJO}">La matriz es singular</b>: ${R.modos.length} movimiento${R.modos.length > 1 ? "s" : ""} libre${R.modos.length > 1 ? "s" : ""} · ${R.nReac} reacciones, ${R.nBar} barras, ${2 * NUDOS.length} incógnitas · no hay solución única`;
        let n;
        if (R.nReac === 0) n = "Sin apoyos, la armadura entera puede trasladarse y girar sin estirar ninguna barra: tres movimientos de sólido rígido en el plano. La carga da igual: el sistema no tiene solución única.";
        else if (rig.length && !mec) n = `Queda libre un movimiento de sólido rígido (${rig.map(m => m.tipo).join(" y ")}): no cuesta ninguna fuerza, así que [K] es singular. El programa se para, o da desplazamientos absurdos. Añade el apoyo que lo impide.`;
        else if (mec && !rig.length) n = "Los apoyos bastan, pero falta una barra: una parte de la armadura se mueve sin estirar ninguna barra. Es un <b>mecanismo</b> interno y [K] también es singular.";
        else n = "Quedan libres movimientos de sólido rígido y además un mecanismo interno: falta algún apoyo y alguna barra.";
        nota.innerHTML = n;
        return;
      }
      const kRef = calcula([1, 0, 0, 2, 0, 0, 0], BARRAS.map(() => true), carga).k, d = R.delta * 1000, rel = kRef && R.k ? R.k / kRef : null;
      const reac = R.R.map((rr, i) => rr.map((v, k) => BLOQ[apoyo[i]][k] ? `${k ? "R<sub>y</sub>" : "R<sub>x</sub>"}${i + 1} = ${fmt(v, 2)}` : null).filter(Boolean)).flat();
      lect.innerHTML = `Desplazamiento del nudo cargado en la dirección de la carga: <b>${fmt(d, 3)} mm</b> · rigidez <i>F</i>/δ = <b>${R.k ? fmt(R.k, 0) : "—"} kN/mm</b>${rel && Math.abs(rel - 1) > 0.005 ? ` (<b>×${fmt(rel, 2)}</b> frente a fijo + rodillo)` : ""}<br>Reacciones (kN): ${reac.join(" · ")} · grado de hiperestaticidad: <b>${R.g}</b>`;
      if (R.g === 0) nota.innerHTML = "Isostática: tres reacciones para tres movimientos de sólido rígido. Las reacciones salen solo del equilibrio y no dependen de la rigidez de las barras. Rojo, tracción; azul, compresión.";
      else nota.innerHTML = `Hiperestática de grado ${R.g}: ${R.g > 1 ? "sobran " + R.g + " reacciones" : "sobra una reacción"} para el equilibrio, así que el reparto lo decide la rigidez. Cada apoyo de más impide un movimiento que la pieza real quizá sí tiene: el modelo se vuelve más rígido${rel ? ` (aquí, ×${fmt(rel, 2)})` : ""} y los esfuerzos cambian de camino.`;
    }
    function todo() { R = calcula(apoyo, activa, carga); textos(); pinta(); }
    function pinta() {
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      dibuja(performance.now() - t0);
      if (R.modos) { const bucle = () => { if (!cont.isConnected || !R.modos) { raf = null; return; } dibuja(performance.now() - t0); raf = requestAnimationFrame(bucle); }; raf = requestAnimationFrame(bucle); }
    }

    // ------------------------------------------------------------ interacción
    const pto = ev => { const r = c.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    const nudoCerca = (x, y, lim = 14) => { let b = -1, dm = lim; NUDOS.forEach((p, i) => { const d = Math.hypot(V.X(p[0]) - x, V.Y(p[1]) - y); if (d < dm) { dm = d; b = i; } }); return b; };
    const barraCerca = (x, y) => {
      let b = -1, dm = 7;
      BARRAS.forEach(([i, j], e) => {
        const ax = V.X(NUDOS[i][0]), ay = V.Y(NUDOS[i][1]), bx = V.X(NUDOS[j][0]), by = V.Y(NUDOS[j][1]);
        const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
        if (t < 0.15 || t > 0.85) return;
        const d = Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)); if (d < dm) { dm = d; b = e; }
      });
      return b;
    };
    c.addEventListener("pointerdown", ev => {
      const [x, y] = pto(ev);
      if (Math.hypot(x - V.carga.tx, y - V.carga.ty) < 14) arr = { tipo: "punta" };
      else { const n = nudoCerca(x, y); if (n >= 0) arr = { tipo: "nudo", n, x, y, movio: false }; else { const b = barraCerca(x, y); if (b >= 0) arr = { tipo: "barra", b }; } }
      if (arr) { c.setPointerCapture(ev.pointerId); ev.preventDefault(); }
    });
    c.addEventListener("pointermove", ev => {
      const [x, y] = pto(ev);
      if (!arr) { c.style.cursor = Math.hypot(x - V.carga.tx, y - V.carga.ty) < 14 || nudoCerca(x, y) >= 0 || barraCerca(x, y) >= 0 ? "pointer" : "default"; return; }
      if (arr.tipo === "punta") {
        let fx = (x - V.carga.cx) / (0.047 * V.esc), fy = -(y - V.carga.cy) / (0.047 * V.esc), m = Math.hypot(fx, fy);
        if (m > 16) { fx *= 16 / m; fy *= 16 / m; } if (m < 2) return;
        carga.fx = Math.round(fx * 2) / 2; carga.fy = Math.round(fy * 2) / 2; todo();
      } else if (arr.tipo === "nudo" && arr.n === carga.n && Math.hypot(x - arr.x, y - arr.y) > 8) {
        arr.movio = true; const n = nudoCerca(x, y, 40); if (n >= 0 && n !== carga.n) { carga.n = n; arr.n = n; todo(); }
      }
    });
    const suelta = () => {
      if (!arr) return;
      if (arr.tipo === "nudo" && !arr.movio) { apoyo[arr.n] = (apoyo[arr.n] + 1) % 4; todo(); }
      else if (arr.tipo === "barra") { activa[arr.b] = !activa[arr.b]; todo(); }
      arr = null;
    };
    c.addEventListener("pointerup", suelta); c.addEventListener("pointercancel", () => { arr = null; });
    window.addEventListener("resize", () => { if (cont.isConnected) pinta(); });
    new MutationObserver(() => { pinta(); setTimeout(pinta, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    todo();
  }

  function arranca() {
    document.querySelectorAll('.mef-int[data-widget="armadura"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; armadura(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
