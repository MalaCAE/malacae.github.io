// Figura interactiva: simetría. Una viga de gran canto con una ventana en el centro, articulada en los dos
// extremos inferiores, con una carga en la cara de arriba. MEF 2D en tensión plana resuelto en el navegador
// (Q4, 48 × 8 elementos de 25 mm, solver en banda). Se compara el modelo completo con medio modelo:
// condición de simetría en el corte (u_x = 0), corte empotrado, corte libre, y la descomposición de una carga
// descentrada en parte simétrica y antisimétrica (u_y = 0 en el corte para la antisimétrica).
// Acero E = 210 GPa, ν = 0,3; L = 1200 mm, canto 200 mm, espesor 10 mm, P = 20 kN. Cifras de juguete.
// Uso: <div class="mef-int" data-widget="simetria"></div>
(function () {
  "use strict";
  const AZUL = "#1f77b4", NAR = "#e8710a", VERDE = "#2ca02c", MOR = "#9467bd", ROJO = "#d62728";
  const fmt = (x, d = 1) => (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  const tinta = () => getComputedStyle(document.body).color || "#222";
  const oscuro = () => { const m = (getComputedStyle(document.body).backgroundColor || "").match(/\d+/g); return m ? (+m[0] + +m[1] + +m[2]) / 3 < 100 : false; };

  const E = 210000, NU = 0.3, T = 10, P = 20000, A = 25;            // MPa, mm, N, tamaño de elemento (mm)
  const NX = 48, NY = 8, L = NX * A, H = NY * A, IC = NX / 2;
  const hueco = (i, j) => i >= 20 && i < 28 && j >= 3 && j < 5;        // ventana de 200 × 50 mm en el centro

  // matriz de rigidez del rectángulo a × a (igual para todos los elementos), 2 × 2 puntos de Gauss
  const D = (() => { const c = E / (1 - NU * NU); return [[c, c * NU, 0], [c * NU, c, 0], [0, 0, c * (1 - NU) / 2]]; })();
  function Bmat(xi, eta) {
    const dN = [[-(1 - eta), -(1 - xi)], [(1 - eta), -(1 + xi)], [(1 + eta), (1 + xi)], [-(1 + eta), (1 - xi)]].map(([a, b]) => [a / 4 * 2 / A, b / 4 * 2 / A]);
    const B = [Array(8).fill(0), Array(8).fill(0), Array(8).fill(0)];
    dN.forEach(([nx, ny], k) => { B[0][2 * k] = nx; B[1][2 * k + 1] = ny; B[2][2 * k] = ny; B[2][2 * k + 1] = nx; });
    return B;
  }
  const KE = (() => {
    const K = Array.from({ length: 8 }, () => Array(8).fill(0)), g = 1 / Math.sqrt(3), detJ = A * A / 4;
    [[-g, -g], [g, -g], [g, g], [-g, g]].forEach(([x, y]) => {
      const B = Bmat(x, y);
      for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { let s = 0; for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) s += B[p][a] * D[p][q] * B[q][b]; K[a][b] += s * T * detJ; }
    });
    return K;
  })();
  const B0 = Bmat(0, 0);

  // malla de las columnas i0..i1 (en elementos); nudos numerados por columnas
  function resuelve(i0, i1, fijos, cargas) {
    const nc = i1 - i0, nn = (nc + 1) * (NY + 1), n = 2 * nn, bw = 2 * (NY + 2) + 1;
    const id = (i, j) => (i - i0) * (NY + 1) + j;
    const K = Array.from({ length: n }, () => new Float64Array(bw + 1)), F = new Float64Array(n);
    const pon = (a, b, v) => { if (b >= a) K[a][b - a] += v; };
    const elem = [];
    for (let i = i0; i < i1; i++) for (let j = 0; j < NY; j++) {
      if (hueco(i, j)) continue;
      const nd = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)], d = nd.flatMap(k => [2 * k, 2 * k + 1]);
      elem.push({ i, j, d });
      for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) pon(d[a], d[b], KE[a][b]);
    }
    cargas.forEach(([i, j, fx, fy]) => { F[2 * id(i, j)] += fx; F[2 * id(i, j) + 1] += fy; });
    const fijo = new Uint8Array(n); fijos.forEach(([i, j, k]) => { fijo[2 * id(i, j) + k] = 1; });
    for (let a = 0; a < n; a++) if (K[a][0] === 0) fijo[a] = 1;                 // nudos sueltos dentro de la ventana
    for (let a = 0; a < n; a++) if (fijo[a]) { for (let k = 0; k <= bw; k++) K[a][k] = 0; for (let b = Math.max(0, a - bw); b < a; b++) K[b][a - b] = 0; K[a][0] = 1; F[a] = 0; }
    // Cholesky en banda
    const dmax = Math.max(...K.map(r => r[0]));
    for (let a = 0; a < n; a++) {
      let s = K[a][0]; for (let k = Math.max(0, a - bw); k < a; k++) s -= K[k][a - k] * K[k][a - k];
      if (s < 1e-9 * dmax) return { singular: true, i0, i1 };
      const r = Math.sqrt(s); K[a][0] = r;
      for (let b = a + 1; b <= Math.min(n - 1, a + bw); b++) { let t = K[a][b - a]; for (let k = Math.max(0, b - bw); k < a; k++) t -= K[k][a - k] * K[k][b - k]; K[a][b - a] = t / r; }
    }
    const y = new Float64Array(n);
    for (let a = 0; a < n; a++) { let s = F[a]; for (let k = Math.max(0, a - bw); k < a; k++) s -= K[k][a - k] * y[k]; y[a] = s / K[a][0]; }
    const u = new Float64Array(n);
    for (let a = n - 1; a >= 0; a--) { let s = y[a]; for (let k = a + 1; k <= Math.min(n - 1, a + bw); k++) s -= K[a][k - a] * u[k]; u[a] = s / K[a][0]; }
    const sx = elem.map(e => { let s = 0; for (let k = 0; k < 8; k++) s += (D[0][0] * B0[0][k] + D[0][1] * B0[1][k]) * u[e.d[k]]; return s; });
    return { i0, i1, n, u, elem, sx, id };
  }

  // ---- los casos
  const apoyos = (i0, i1) => [[0, 0, 0], [0, 0, 1], [NX, 0, 0], [NX, 0, 1]].filter(([i]) => i >= i0 && i <= i1);
  function caso(modelo, a) {     // a: desplazamiento de la carga respecto al centro, en elementos (≥ 0)
    const ip = IC + a;
    const corte = k => Array.from({ length: NY + 1 }, (_, j) => [IC, j, k]);
    if (modelo === "completo") return { tipo: "completo", r: resuelve(0, NX, apoyos(0, NX), [[ip, NY, 0, -P]]) };
    const Pm = a === 0 ? P / 2 : P;   // carga en el plano de corte: la mitad; fuera, la que cae en la mitad modelada
    if (modelo === "sim") return { tipo: "sim", r: resuelve(IC, NX, [...apoyos(IC, NX), ...corte(0)], [[ip, NY, 0, -Pm]]) };
    if (modelo === "emp") return { tipo: "emp", r: resuelve(IC, NX, [...apoyos(IC, NX), ...corte(0), ...corte(1)], [[ip, NY, 0, -Pm]]) };
    if (modelo === "libre") return { tipo: "libre", r: resuelve(IC, NX, apoyos(IC, NX), [[ip, NY, 0, -Pm]]) };
    // simétrica + antisimétrica: P en +a = (P/2 en +a y P/2 en −a) + (P/2 en +a y −P/2 en −a)
    const s = resuelve(IC, NX, [...apoyos(IC, NX), ...corte(0)], [[ip, NY, 0, -P / 2]]);
    const t = a === 0 ? null : resuelve(IC, NX, [...apoyos(IC, NX), ...corte(1)], [[ip, NY, 0, -P / 2]]);
    return { tipo: "sa", r: s, anti: t };
  }
  // desplazamiento de cualquier nudo (i, j) del conjunto entero reconstruido a partir del modelo
  function despl(C, i, j) {
    const r = C.r;
    if (C.tipo === "completo") { const k = r.id(i, j); return [r.u[2 * k], r.u[2 * k + 1]]; }
    const ii = i >= IC ? i : 2 * IC - i, sg = i >= IC ? 1 : -1, k = r.id(ii, j);
    let ux = sg * r.u[2 * k], uy = r.u[2 * k + 1];               // espejo simétrico
    if (C.tipo === "sa" && C.anti) { const ua = C.anti.u[2 * k], va = C.anti.u[2 * k + 1]; ux += ua; uy += sg * va; } // antisimétrico: ux par, uy impar
    return [ux, uy];
  }
  function tension(C, i, j) {   // σx del elemento (i, j) del conjunto reconstruido
    const r = C.r;
    if (C.tipo === "completo") { const e = r.elem.findIndex(x => x.i === i && x.j === j); return r.sx[e]; }
    const ii = i >= IC ? i : 2 * IC - 1 - i, e = r.elem.findIndex(x => x.i === ii && x.j === j);
    let s = r.sx[e];
    if (C.tipo === "sa" && C.anti) s += (i >= IC ? 1 : -1) * C.anti.sx[e];
    return s;
  }
  function color(v, esc, neutro) {
    const t = Math.max(-1, Math.min(1, v / esc)), c = t >= 0 ? [214, 39, 40] : [31, 119, 180], f = Math.abs(t);
    return `rgb(${neutro.map((x, k) => Math.round(x + (c[k] - x) * f)).join(",")})`;
  }

  function simetria(cont) {
    let modelo = "sim", a = 0, cache = {};
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const MOD = [["completo", "Modelo completo"], ["sim", "Mitad: simetría (uₓ = 0)"], ["emp", "Mitad: corte empotrado"], ["libre", "Mitad: corte libre"], ["sa", "Mitad: simétrica + antisimétrica"]];
    const bM = MOD.map(([k, t]) => { const b = document.createElement("button"); b.textContent = t; b.onclick = () => { modelo = k; todo(); }; ctl.appendChild(b); return [k, b]; });
    const ctl2 = document.createElement("div"); ctl2.className = "ctl"; cont.appendChild(ctl2);
    const l = document.createElement("label"); l.innerHTML = `Carga, desde el centro: <input type="range" min="0" max="18" step="1" value="0"> <b></b>`; ctl2.appendChild(l);
    const sl = l.querySelector("input"), ov = l.querySelector("b"); sl.oninput = () => { a = +sl.value; todo(); };
    const c = document.createElement("canvas"); cont.appendChild(c);
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);
    const obten = (m, aa) => cache[m + aa] || (cache[m + aa] = caso(m, aa));

    function dibuja(t) {
      const w = cont.clientWidth - 28, r = window.devicePixelRatio || 1, ink = tinta();
      const ml = 14, esc = (w - 2 * ml) / L, alto = Math.round(H * esc + (w < 520 ? 134 : 120));
      c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
      const oy = 52, X = x => ml + x * esc, Y = y => oy + (H - y) * esc;
      const F = obten("completo", a), C = obten(modelo, a);
      // escala común: la de la flecha del modelo completo
      let umax = 0; for (let k = 0; k < F.r.u.length; k++) umax = Math.max(umax, Math.abs(F.r.u[k]));
      const fac = 0.06 * L / umax;
      const sMax = (() => { const v = F.r.sx.map(Math.abs).sort((p, q) => p - q); return v[Math.floor(v.length * 0.97)]; })();
      const neutro = oscuro() ? [60, 60, 60] : [238, 238, 238];
      const P2 = (i, j, U) => [X(i * A + fac * U[0]), Y(j * A + fac * U[1])];
      const singular = C.r.singular;
      let modo = null;
      if (singular) { const amp = 0.06 * Math.sin(t / 400); modo = (i, j) => { const dx = i * A - L, dy = j * A; return [-amp * dy / fac, amp * dx / fac]; }; }
      // elementos (los del medio modelo, macizos; su espejo, más claros)
      for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
        if (hueco(i, j)) continue;
        const propio = C.tipo === "completo" || i >= IC;
        if (singular && !propio) continue;
        const U = (ii, jj) => singular ? modo(ii, jj) : despl(C, ii, jj);
        const pts = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([ii, jj]) => P2(ii, jj, U(ii, jj)));
        g.globalAlpha = propio ? 1 : 0.45;
        g.fillStyle = singular ? (oscuro() ? "#5a3030" : "#f3c9c9") : color(tension(C, i, j), sMax, neutro);
        g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill();
        g.strokeStyle = ink; g.globalAlpha = propio ? 0.12 : 0.06; g.lineWidth = 0.6; g.stroke();
      }
      g.globalAlpha = 1;
      // contorno del modelo completo (referencia), discontinuo
      if (C.tipo !== "completo") {
        const Uf = (i, j) => despl(F, i, j);
        const borde = []; for (let i = 0; i <= NX; i++) borde.push([i, 0]); for (let j = 1; j <= NY; j++) borde.push([NX, j]); for (let i = NX - 1; i >= 0; i--) borde.push([i, NY]); for (let j = NY - 1; j > 0; j--) borde.push([0, j]);
        g.strokeStyle = ink; g.lineWidth = 1.4; g.setLineDash([5, 4]); g.globalAlpha = 0.8;
        g.beginPath(); borde.forEach(([i, j], k) => { const p = P2(i, j, Uf(i, j)); k ? g.lineTo(...p) : g.moveTo(...p); }); g.closePath(); g.stroke();
        const v = []; [[20, 3], [28, 3], [28, 5], [20, 5]].forEach(([i, j]) => v.push(P2(i, j, Uf(i, j))));
        g.beginPath(); v.forEach((p, k) => k ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.stroke();
        g.setLineDash([]); g.globalAlpha = 1;
      }
      // plano de simetría
      g.strokeStyle = MOR; g.lineWidth = 1.2; g.setLineDash([10, 3, 2, 3]); g.beginPath(); g.moveTo(X(L / 2), oy - 34); g.lineTo(X(L / 2), Y(0) + 26); g.stroke(); g.setLineDash([]);
      // condición en el corte
      if (C.tipo !== "completo") {
        const xc = X(L / 2);
        for (let j = 0; j <= NY; j += 2) {
          const [px, py] = singular ? P2(IC, j, modo(IC, j)) : P2(IC, j, despl(C, IC, j));
          g.strokeStyle = VERDE; g.fillStyle = VERDE; g.lineWidth = 1.6;
          if (C.tipo === "sim" || C.tipo === "sa") { g.beginPath(); g.moveTo(px - 2, py); g.lineTo(px - 11, py - 5); g.lineTo(px - 11, py + 5); g.closePath(); g.stroke(); g.beginPath(); g.arc(px - 14, py, 2.5, 0, 7); g.stroke(); }
          if (C.tipo === "emp") { g.fillRect(px - 9, py - 3, 7, 6); }
          if (C.tipo === "sa" && C.anti) { g.strokeStyle = NAR; g.beginPath(); g.moveTo(px + 2, py + 2); g.lineTo(px + 7, py + 11); g.lineTo(px - 3, py + 11); g.closePath(); g.stroke(); }
        }
        if (singular) { g.fillStyle = ROJO; g.font = "bold 12px sans-serif"; g.textAlign = "left"; g.fillText("gira sin resistencia", xc + 8, Y(0) + 22); }
      }
      // apoyos
      [0, NX].forEach(i => { if (C.tipo !== "completo" && i < IC) return; const x = X(i * A), y = Y(0); g.strokeStyle = VERDE; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 8, y + 13); g.lineTo(x + 8, y + 13); g.closePath(); g.stroke(); });
      if (C.tipo !== "completo") { const x = X(0), y = Y(0); g.globalAlpha = 0.4; g.strokeStyle = VERDE; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 8, y + 13); g.lineTo(x + 8, y + 13); g.closePath(); g.stroke(); g.globalAlpha = 1; }
      // cargas
      const flecha = (x, y0, y1, col, wd) => { g.strokeStyle = col; g.fillStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1 - 8); g.stroke(); g.beginPath(); g.moveTo(x, y1); g.lineTo(x - 5, y1 - 10); g.lineTo(x + 5, y1 - 10); g.fill(); };
      const ip = IC + a, Ucar = (ii) => (C.tipo !== "completo" && ii < IC) ? [0, 0] : (singular ? modo(ii, NY) : despl(C, ii, NY)), [xp, yq] = P2(ip, NY, Ucar(ip)), yp = yq - 3;
      if (C.tipo === "completo") flecha(xp, yp - 36, yp, MOR, 3);
      else if (a === 0) flecha(xp, yp - 36, yp, MOR, C.tipo === "sa" ? 3 : 2);
      else {
        if (C.tipo === "sa") { flecha(xp, yp - 36, yp, MOR, 3); }
        else { flecha(xp, yp - 36, yp, MOR, 3); g.globalAlpha = 0.45; { const [xm, ym] = P2(IC - a, NY, despl(C, IC - a, NY)); flecha(xm, ym - 39, ym - 3, MOR, 3); } g.globalAlpha = 1; g.fillStyle = MOR; g.font = "11px sans-serif"; g.textAlign = "center"; g.fillText("(su espejo)", P2(IC - a, NY, despl(C, IC - a, NY))[0], yp - 42); }
      }
      g.fillStyle = MOR; g.font = "bold 12px sans-serif"; g.textAlign = "left";
      const etP = C.tipo === "completo" || C.tipo === "sa" ? "P" : (a === 0 ? "P/2" : "P");
      g.fillText(etP, xp + 6, yp - 24);
      // leyenda
      g.font = "11px sans-serif"; g.fillStyle = ink; g.globalAlpha = 0.75; g.textAlign = "left";
      const ley1 = `σx: rojo tracción, azul compresión · deformada ×${fmt(fac, 0)}`, ley2 = C.tipo !== "completo" ? "discontinuo: modelo completo" : "";
      if (w < 520) { g.fillText(ley1, 4, alto - 20); g.fillText(ley2, 4, alto - 6); } else g.fillText(ley1 + (ley2 ? " · " + ley2 : ""), 4, alto - 6);
      g.globalAlpha = 1;
      return { F, C, singular };
    }
    let raf = null;
    function todo() {
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      ov.textContent = a ? fmt(a * A, 0) + " mm" : "centrada";
      bM.forEach(([k, b]) => b.classList.toggle("on", k === modelo));
      const t0 = performance.now(), R = dibuja(0);
      if (R.singular) { const bucle = () => { if (!cont.isConnected || !obten(modelo, a).r.singular) return; dibuja(performance.now() - t0); raf = requestAnimationFrame(bucle); }; raf = requestAnimationFrame(bucle); }
      const { F, C } = R, ip = IC + a;
      const fl = M => -despl(M, ip, NY)[1], dF = fl(F);
      const gdl = M => M.r.n - 0;   // incluye los gdl fijados: es el tamaño del sistema
      const sF = F.r.sx[F.r.elem.findIndex(e => e.i === ip - (a ? 0 : 1) && e.j === 0)];
      if (R.singular) {
        lect.innerHTML = `<b style="color:${ROJO}">Matriz singular</b>: la media viga solo tiene la articulación del extremo y puede girar alrededor de ella. No hay solución.`;
        nota.innerHTML = "Al quitar la otra mitad, se quita también lo que sujetaba el corte. Dejarlo libre no es «no poner nada»: hay que poner la condición de simetría.";
        return;
      }
      const d = fl(C), err = (d / dF - 1) * 100;
      const okc = Math.abs(err) < 1 ? VERDE : ROJO;
      lect.innerHTML = `Flecha bajo la carga: modelo completo <b>${fmt(dF, 3)} mm</b>` + (C.tipo !== "completo" ? ` · este modelo <b style="color:${okc}">${fmt(d, 3)} mm</b> (${Math.abs(err) < 0.05 ? "" : err > 0 ? "+" : "−"}${fmt(Math.abs(err), 1)} %)` : "")
        + ` · ecuaciones: completo ${F.r.n}` + (C.tipo !== "completo" ? `, mitad ${C.r.n}` + (C.tipo === "sa" && C.anti ? " (dos veces)" : "") : "");
      let n;
      if (C.tipo === "completo") n = a ? "Con la carga descentrada, la viga ya no es simétrica: la deformada y las tensiones se tuercen hacia la carga. Prueba los medios modelos." : "Todo es simétrico: geometría, material, apoyos y carga. La mitad izquierda es el espejo de la derecha. Prueba a calcular solo una mitad.";
      else if (C.tipo === "sim") n = a ? `Con la carga descentrada, este medio modelo calcula otra cosa: una carga P a cada lado (la suya y su espejo), el doble de la real. La simetría exige las cuatro cosas, también la carga.`
        : "Corte con u<sub>x</sub> = 0: los puntos del plano no se van a ningún lado, pero pueden bajar. La mitad con P/2 da lo mismo que el modelo completo con la mitad de ecuaciones; las reacciones son las de la mitad.";
      else if (C.tipo === "emp") n = "Empotrar el corte le impide también bajar: es como clavar la viga en el centro. Sale mucho más rígida de lo que es, y las tensiones cambian de sitio.";
      else n = a ? "Una carga cualquiera es la suma de una parte simétrica (P/2 y su espejo) y otra antisimétrica (P/2 y −P/2 en el espejo). Cada una se calcula con la mitad: la simétrica con u<sub>x</sub> = 0 en el corte; la antisimétrica, al revés, con u<sub>y</sub> = 0 (naranja). Sumadas, dan el modelo completo."
        : "Con la carga centrada, la parte antisimétrica es nula: queda solo la simétrica. Mueve la carga para ver la descomposición.";
      nota.innerHTML = n;
    }
    window.addEventListener("resize", () => { if (cont.isConnected) todo(); });
    new MutationObserver(() => { todo(); setTimeout(todo, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    todo();
  }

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
  @media (max-width:520px){.mef-int[data-widget="simetria"] .ctl label{white-space:normal;flex-wrap:wrap}.mef-int[data-widget="simetria"] input[type=range]{width:120px}}`;
  if (!document.getElementById("mef-int-css-sim")) { const s = document.createElement("style"); s.id = "mef-int-css-sim"; s.textContent = css; document.head.appendChild(s); }
  function arranca() {
    document.querySelectorAll('.mef-int[data-widget="simetria"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; simetria(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
