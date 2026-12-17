// Figura interactiva: el coeficiente de seguridad y dónde se lee (vídeo «coeficiente-de-seguridad»).
// n = S_y / (γ·σ_eq): el programa da σ; el criterio (von Mises o Tresca), la resistencia S_y y el margen pedido los pone el
// ingeniero. Modelo lineal: multiplicar las cargas por γ divide n por γ.
// Datos reales del eje de las prácticas 5 y 6 (AISI 1045, S_y = 530 MPa, SolidWorks 2025 SP5), los mismos del vídeo:
//   P (redondeo del hombro), Control malla 3: σ_VM = 80,7 MPa → n = 6,57 (von Mises) y 6,33 (Tresca); σz 70,9 → 70,7 MPa
//     con Control malla 4 (0,3 %: convergida).                                  G05 l. 960-961 y 1027-1030; CIFRAS-P1-P8 l. 77
//   N (máxima tensión nominal), Control malla 3: n = 10,75 (von Mises) y 10,25 (Tresca).   auditoría P05-17
//   S (bajo la fuerza puntual): σ_VM = 113 MPa con Control malla 4 (n = 4,69, el mínimo del mapa salta ahí); con el
//     mallado adaptativo de la práctica 6, 682 MPa (3 bucles) y 143 054 MPa (6 bucles): singularidad.
//                                                              G05 l. 1040-1043; auditoría P05-22 y P06-08; CIFRAS l. 78 y 95
//   P con el adaptativo: el hombro no se refina (ERR 18,4 % y 12,5 %; σz 57,1 MPa al final, −19 %): no se lee.  P06-12
// Los n están calculados nodo a nodo como S_y/σ (G05 l. 1044-1047): no hay API para el trazado del factor de seguridad.
// En S solo se calculó von Mises. Con Control malla 3, S no es el mínimo (está por encima de P), pero no hay cifra.
// Autoprueba: window.mefCoeficienteTest() en la consola.
// Uso: <div class="mef-int" data-widget="coeficiente"></div>
(function () {
  "use strict";
  const VERDE = "#2ca02c", AMBAR = "#d9a400", ROJO = "#d62728", MAG = "#c2185b", AZUL = "#1f77b4", GRIS = "#8a8a8a";
  const fmt = (x, d = 1) => (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  const fmtn = x => (x >= 100 ? fmt(x, 0) : x >= 0.995 ? fmt(x, x < 9.95 ? 2 : 1) : x >= 0.0995 ? fmt(x, 2) : x >= 0.00995 ? fmt(x, 3) : fmt(x, 4));
  const tinta = () => getComputedStyle(document.body).color || "#222";
  const fondo = () => { const c = getComputedStyle(document.body).backgroundColor; return c && c !== "rgba(0, 0, 0, 0)" ? c : "#fff"; };
  const SY0 = 530;
  // tensión equivalente [MPa] = S_y / n de las fuentes (con S_y = 530); null = sin cifra
  const sig = n => SY0 / n;
  const MALLAS = [
    { id: "cm3", nom: "Control malla 3", gdl: "41 940 gdl",
      P: { vm: 80.7, tr: sig(6.33) }, N: { vm: sig(10.75), tr: sig(10.25) }, S: null, minEn: "P",
      nota: "S no es el mínimo: su coeficiente queda por encima del de P (no hay cifra)." },
    { id: "cm4", nom: "Control malla 4", gdl: "63 435 gdl",
      P: { vm: 80.7, tr: sig(6.33), igual: true }, N: { vm: sig(10.75), tr: sig(10.25), igual: true }, S: { vm: 113 }, minEn: "S" },
    { id: "h3", nom: "Adaptativo, 3 bucles", gdl: "41 379 gdl (práctica 6)",
      P: null, N: null, S: { vm: 682 }, minEn: "S", errP: "18,4" },
    { id: "h6", nom: "Adaptativo, 6 bucles", gdl: "85 125 gdl (práctica 6)",
      P: null, N: null, S: { vm: 143054 }, minEn: "S", errP: "12,5", szP: 57.1 },
  ];
  const PUNTOS = { P: "P · redondeo del hombro", N: "N · sección nominal", S: "S · bajo la fuerza" };

  const css = `
  .mef-int{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-int canvas{width:100%;display:block;touch-action:manipulation}
  .mef-int .ctl{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:6px 0}
  .mef-int .ctl label{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .mef-int .ctl .tit{opacity:.75;min-width:4.5em}
  .mef-int input[type=range]{width:140px}
  .mef-int button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-int button.on{background:rgba(31,119,180,.18);border-color:#1f77b4}
  .mef-int .lectura{font-variant-numeric:tabular-nums;text-align:center;margin:4px 0}
  .mef-int .nota{opacity:.85;font-size:.92em;text-align:center;min-height:2.6em;margin-top:4px}`;
  if (!document.getElementById("mef-int-css-coef")) { const s = document.createElement("style"); s.id = "mef-int-css-coef"; s.textContent = css; document.head.appendChild(s); }

  // ------------------------------------------------------------ cálculo (sin dibujo, para la autoprueba)
  // valor de un punto: {n, sigma, criterioUsado} o null si no hay cifra
  function valor(malla, punto, crit, Sy, gam) {
    const d = malla[punto];
    if (!d) return null;
    const c = crit === "tr" && d.tr != null ? "tr" : "vm";
    const s = d[c] * gam;
    return { n: Sy / s, sigma: s, crit: c };
  }
  function minimoMapa(malla) { return malla.minEn; }

  function coeficiente(cont) {
    const st = { malla: 0, crit: "vm", leo: "min", Sy: SY0, nreq: 2, gam: 1 };
    const fila = (t) => { const d = document.createElement("div"); d.className = "ctl"; const s = document.createElement("span"); s.className = "tit"; s.textContent = t; d.appendChild(s); cont.appendChild(d); return d; };
    const botones = (padre, lista, clave) => lista.map(([k, t]) => { const b = document.createElement("button"); b.textContent = t; b.onclick = () => { st[clave] = k; todo(); }; padre.appendChild(b); return [k, b]; });
    const bMalla = botones(fila("Malla:"), MALLAS.map((m, i) => [i, m.nom]), "malla");
    const bLeo = botones(fila("Leo en:"), [["min", "el mínimo del mapa"], ["P", "P · hombro"], ["N", "N · nominal"], ["S", "S · bajo la fuerza"]], "leo");
    const bCrit = botones(fila("Criterio:"), [["vm", "von Mises"], ["tr", "Tresca"]], "crit");
    const fs = document.createElement("div"); fs.className = "ctl"; cont.appendChild(fs);
    const desl = (t, k, a, b, p, f) => {
      const l = document.createElement("label"); l.innerHTML = `${t} <input type="range" min="${a}" max="${b}" step="${p}" value="${st[k]}"> <b style="min-width:4.2em;display:inline-block"></b>`; fs.appendChild(l);
      const i = l.querySelector("input"), o = l.querySelector("b"); i.oninput = () => { st[k] = +i.value; todo(); }; return () => { o.textContent = f(st[k]); };
    };
    const oSy = desl("S<sub>y</sub>:", "Sy", 300, 700, 5, v => fmt(v, 0) + " MPa");
    const oN = desl("n pedido ≥", "nreq", 1, 4, 0.1, v => fmt(v, 1));
    const oG = desl("cargas ×", "gam", 0.5, 8, 0.05, v => fmt(v, 2));
    const c = document.createElement("canvas"); cont.appendChild(c);
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);
    let zonas = [];

    const color = n => (n == null ? GRIS : n < 1 ? ROJO : n < st.nreq ? AMBAR : VERDE);

    function dibuja() {
      const ink = tinta(), bg = fondo(), w = cont.clientWidth - 28, movil = w < 470, r = window.devicePixelRatio || 1;
      const H1 = movil ? 220 : 270, alto = movil ? H1 + 250 : H1;
      c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, alto);
      const M = MALLAS[st.malla], minEn = minimoMapa(M), sel = st.leo === "min" ? minEn : st.leo;
      const V = {}; ["P", "N", "S"].forEach(k => { V[k] = valor(M, k, st.crit, st.Sy, st.gam); });
      zonas = [];
      // ---------------- eje (esquema)
      const W1 = movil ? w : w * 0.6, x0 = 18, x1 = W1 - 14, yc = 118, X = t => x0 + t * (x1 - x0);
      const tramos = [[0, 0.11, 15], [0.11, 0.42, 24], [0.42, 0.78, 34], [0.78, 0.89, 24], [0.89, 1, 15]];
      g.fillStyle = "rgba(150,150,150,.28)"; g.strokeStyle = ink; g.lineWidth = 1.3;
      const rf = 7;   // redondeo del hombro (en el esquema)
      g.beginPath();
      g.moveTo(X(0), yc - tramos[0][2]);
      tramos.forEach(([a, b, h], i) => {
        if (i === 2) { g.lineTo(X(a) - rf, yc - tramos[1][2]); g.quadraticCurveTo(X(a), yc - tramos[1][2], X(a), yc - tramos[1][2] - rf); }
        g.lineTo(X(a), yc - h); g.lineTo(X(b), yc - h);
      });
      for (let i = tramos.length - 1; i >= 0; i--) {
        const [a, b, h] = tramos[i];
        g.lineTo(X(b), yc + h);
        if (i === 2) { g.lineTo(X(a), yc + h); g.lineTo(X(a), yc + tramos[1][2] + rf); g.quadraticCurveTo(X(a), yc + tramos[1][2], X(a) - rf, yc + tramos[1][2]); }
        else g.lineTo(X(a), yc + h);
      }
      g.closePath(); g.fill(); g.stroke();
      g.setLineDash([4, 4]); g.globalAlpha = 0.5; g.beginPath(); g.moveTo(X(0) - 6, yc); g.lineTo(X(1) + 6, yc); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      // apoyos (rodamientos)
      [0.055, 0.945].forEach(t => { g.fillStyle = VERDE; g.beginPath(); g.moveTo(X(t), yc + 16); g.lineTo(X(t) - 9, yc + 32); g.lineTo(X(t) + 9, yc + 32); g.closePath(); g.fill(); });
      // fuerza en S
      const xS = X(0.6), yS = yc - 34;
      g.strokeStyle = MAG; g.fillStyle = MAG; g.lineWidth = 3; g.beginPath(); g.moveTo(xS, yS - 52); g.lineTo(xS, yS - 9); g.stroke();
      g.beginPath(); g.moveTo(xS, yS); g.lineTo(xS - 6, yS - 11); g.lineTo(xS + 6, yS - 11); g.closePath(); g.fill();
      g.font = "bold 12px sans-serif"; g.textAlign = "right"; g.fillText("F", xS - 6, yS - 42);
      // puntos
      const PT = { P: [X(0.42) + 2, yc + 26], N: [X(0.2), yc + 24], S: [xS, yS] };
      g.font = "11px sans-serif"; g.fillStyle = ink; g.textAlign = "center"; g.globalAlpha = 0.7;
      g.textAlign = "right"; g.fillText("hombro con redondeo", X(0.42) + 22, yc - 44); g.textAlign = "center"; g.fillText("rodamiento", X(0.055), yc + 46); g.fillText("rodamiento", X(0.945), yc + 46);
      if (W1 > 420) g.fillText("zona dentada", X(0.64), yc + 52); g.globalAlpha = 1;
      g.strokeStyle = ink; g.globalAlpha = 0.4; g.lineWidth = 1; g.beginPath(); g.moveTo(X(0.42), yc - 40); g.lineTo(X(0.42) - 3, yc - 27); g.stroke(); g.globalAlpha = 1;
      Object.entries(PT).forEach(([k, [px, py]]) => {
        const v = V[k], col = color(v && v.n);
        if (k === sel) { g.strokeStyle = AZUL; g.lineWidth = 3; g.globalAlpha = 0.35; g.beginPath(); g.arc(px, py, 15, 0, 7); g.stroke(); g.globalAlpha = 1; }
        g.fillStyle = col; g.strokeStyle = bg; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 7, 0, 7); g.fill(); g.stroke();
        let txt = v ? "n = " + fmt(v.n, v.n < 0.995 ? (v.n < 0.0995 ? 4 : 2) : 1) : (k === "S" ? "n > P" : "?");
        if (k === "S" && v && st.crit === "tr") txt += " (VM)";
        g.font = "bold 13px sans-serif"; g.fillStyle = ink;
        if (k === "S") { g.textAlign = "right"; g.fillText("S", px - 12, py - 2); }
        else { g.textAlign = "center"; g.fillText(k, px, py + 22); }
        g.font = (W1 > 420 ? 12 : 11) + "px sans-serif"; g.fillStyle = col === GRIS ? ink : col; g.globalAlpha = col === GRIS ? 0.6 : 1;
        if (k === "S") { g.textAlign = "left"; g.fillText(txt, px + 12, py - 20); } else { g.textAlign = "center"; g.fillText(txt, px, py + 37); }
        g.globalAlpha = 1;
        zonas.push({ k, x: px, y: py, r: 22 });
      });
      // el mínimo del mapa
      const pm = PT[minEn]; g.fillStyle = ink; g.font = "bold 11px sans-serif";
      if (minEn === "S") { g.textAlign = "left"; g.fillText("◀ mín. del mapa", pm[0] + 12, pm[1] - 36); }
      else { g.textAlign = "center"; g.fillText("▲ mín. del mapa", pm[0], pm[1] + 52); }
      g.font = "11px sans-serif"; g.globalAlpha = 0.65; g.textAlign = "left";
      g.fillText(M.nom + " · " + M.gdl, x0, 16); g.globalAlpha = 1;

      // ---------------- regla logarítmica de n
      const x2 = movil ? 0 : w * 0.63, y2 = movil ? H1 + 6 : 8, W2 = movil ? w : w * 0.37, H2 = movil ? 230 : H1 - 22;
      const nmin = 1e-3, nmax = 30, lx0 = x2 + 44, ly0 = y2 + 10, lh = H2 - 26;
      const Y = n => ly0 + lh * (1 - (Math.log10(Math.max(nmin, Math.min(nmax, n))) - Math.log10(nmin)) / (Math.log10(nmax) - Math.log10(nmin)));
      const bw = 26;
      [[nmin, 1, ROJO], [1, st.nreq, AMBAR], [st.nreq, nmax, VERDE]].forEach(([a, b, col]) => { g.fillStyle = col; g.globalAlpha = 0.22; g.fillRect(lx0, Y(b), bw, Y(a) - Y(b)); });
      g.globalAlpha = 1; g.strokeStyle = ink; g.lineWidth = 1; g.strokeRect(lx0, ly0, bw, lh);
      g.font = "11px sans-serif"; g.fillStyle = ink; g.textAlign = "right";
      [0.001, 0.01, 0.1, 1, 10].forEach(n => { g.globalAlpha = 0.7; g.fillText(n >= 1 ? fmt(n, 0) : fmt(n, Math.round(-Math.log10(n))), lx0 - 4, Y(n) + 4); g.beginPath(); g.moveTo(lx0 - 2, Y(n)); g.lineTo(lx0, Y(n)); g.stroke(); });
      g.globalAlpha = 1;
      g.strokeStyle = ink; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(lx0 - 2, Y(st.nreq)); g.lineTo(x2 + W2 - 4, Y(st.nreq)); g.stroke(); g.setLineDash([]);
      g.textAlign = "right"; g.font = "11px sans-serif"; g.fillText("pedido: " + fmt(st.nreq, 1), x2 + W2 - 4, Y(st.nreq) - 4);
      g.beginPath(); g.moveTo(lx0 - 2, Y(1)); g.lineTo(x2 + W2 - 4, Y(1)); g.stroke(); g.fillText("n = 1: fallo", x2 + W2 - 4, Y(1) + 13);
      g.save(); g.translate(x2 + 10, ly0 + lh / 2); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.fillText("coeficiente n (escala log.)", 0, 0); g.restore();
      // marcas de P, N, S
      const usados = [];
      ["N", "P", "S"].forEach(k => {
        const v = V[k]; if (!v) return;
        let yy = Y(v.n); const col = color(v.n);
        g.fillStyle = col; g.strokeStyle = k === sel ? AZUL : bg; g.lineWidth = k === sel ? 3 : 1.5;
        g.beginPath(); g.moveTo(lx0 + bw + 2, yy); g.lineTo(lx0 + bw + 12, yy - 6); g.lineTo(lx0 + bw + 12, yy + 6); g.closePath(); g.fill(); g.stroke();
        let yt = yy + 4; while (usados.some(u => Math.abs(u - yt) < 13)) yt += 13; usados.push(yt);
        g.fillStyle = ink; g.font = (k === sel ? "bold " : "") + "12px sans-serif"; g.textAlign = "left";
        g.fillText(k + "  " + fmtn(v.n) + (v.n < nmin ? " (fuera)" : ""), lx0 + bw + 16, yt);
      });
      return { V, sel, M };
    }

    function todo() {
      oSy(); oN(); oG();
      bMalla.forEach(([k, b]) => b.classList.toggle("on", k === st.malla));
      bLeo.forEach(([k, b]) => b.classList.toggle("on", k === st.leo));
      bCrit.forEach(([k, b]) => b.classList.toggle("on", k === st.crit));
      const { V, sel, M } = dibuja(), v = V[sel];
      const critTxt = v && v.crit === "tr" ? "Tresca" : "von Mises";
      if (v) {
        const gtxt = st.gam !== 1 ? fmt(st.gam, 2) + " · " : "";
        const s0 = v.sigma / st.gam;
        lect.innerHTML = `${PUNTOS[sel]} (${critTxt}): n = S<sub>y</sub> / (${gtxt}σ) = ${fmt(st.Sy, 0)} / (${gtxt}${fmt(s0, s0 > 1000 ? 0 : 1)} MPa) = <b>${fmtn(v.n)}</b> → `
          + (sel === "S" ? `<span style="color:${ROJO}">no vale: singularidad</span>` : v.n >= st.nreq ? `<span style="color:${VERDE}">cumple (≥ ${fmt(st.nreq, 1)})</span>` : v.n >= 1 ? `<span style="color:${AMBAR}">no llega al margen</span>` : `<span style="color:${ROJO}">por debajo de 1</span>`);
      } else lect.innerHTML = `${PUNTOS[sel]}: sin cifra con esta malla.`;
      const singular = sel === "S";
      let t;
      if (singular && M.id !== "cm3") t = `S es una <b>singularidad</b> (la fuerza entra por un punto): la tensión crece con cada malla (113 → 682 → 143 054 MPa) y el coeficiente baja con ella. Ese número no significa nada: no se usa para dimensionar.`
        + (st.leo === "min" ? " El mínimo del mapa ha saltado del hombro al punto de la fuerza." : "") + (st.crit === "tr" ? " (En S solo se calculó von Mises; con cualquier criterio es igual de inútil.)" : "");
      else if (singular) t = "Con esta malla el mínimo del mapa está en P; S queda por encima, pero es una singularidad: refina y verás.";
      else if (!v) t = `El adaptativo refina las singularidades, no el hombro: en P el error estimado sigue en el ${M.errP} %` + (M.szP ? ` y σz sale ${fmt(M.szP, 1)} MPa, un 19 % por debajo de la convergida. Con una tensión baja, el coeficiente saldría alto: del lado inseguro.` : ".") + " No se lee.";
      else if (v.n < 1) t = "Por debajo de 1 se predice el fallo. Pero un pico local por encima del límite elástico no siempre lo es: con carga estática y material dúctil, esa zona plastifica un poco y la tensión se reparte. En fatiga, o con un material frágil, el pico sí cuenta.";
      else if (v.n < st.nreq) t = `Resiste, pero sin el margen pedido. El margen cubre lo que no se conoce bien (cargas, material, modelo): un ${fmt(v.n, 2)} no es seguro, por muy fina que sea la malla.`;
      else if (sel === "P") t = `Tensión convergida (σz 70,9 → 70,7 MPa, 0,3 %): esto sí es un resultado. Como el modelo es lineal, las cargas podrían multiplicarse por ${fmt(v.n / st.nreq, 1)} antes de bajar de ${fmt(st.nreq, 1)}.` + (M.id === "cm4" ? " (Con Control malla 4 se toman las tensiones de Control malla 3: ya no cambian.)" : "");
      else t = `Lejos del hombro, la tensión es la nominal y el coeficiente, holgado. El punto que manda es P.` + (M.id === "cm4" ? " (Tensiones de Control malla 3.)" : "");
      if (st.gam !== 1 && v) t += ` Con las cargas ×${fmt(st.gam, 2)}, el coeficiente se divide por ${fmt(st.gam, 2)} (solo en un modelo lineal).`;
      nota.innerHTML = t;
    }
    c.addEventListener("click", ev => {
      const b = c.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top;
      const z = zonas.find(z => Math.hypot(z.x - x, z.y - y) < z.r); if (z) { st.leo = z.k; todo(); }
    });
    window.addEventListener("resize", () => { if (cont.isConnected) todo(); });
    new MutationObserver(() => { todo(); setTimeout(todo, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    todo();
  }

  // ------------------------------------------------------------ autoprueba (cifras del vídeo y de G05)
  window.mefCoeficienteTest = function () {
    const r = [], ok = (n, c, d) => r.push({ prueba: n, ok: !!c, detalle: d });
    const cm3 = MALLAS[0], cm4 = MALLAS[1], h6 = MALLAS[3];
    const p = valor(cm3, "P", "vm", 530, 1), pt = valor(cm3, "P", "tr", 530, 1), s4 = valor(cm4, "S", "vm", 530, 1);
    ok("n en P, von Mises = 6,57 (vídeo: 6,6)", Math.round(p.n * 100) === 657, p.n);
    ok("n en P, Tresca = 6,33 (vídeo: 6,3)", Math.round(pt.n * 100) === 633, pt.n);
    ok("Tresca más conservador que von Mises en P (−3,7 %)", Math.abs(pt.n / p.n - 1 + 0.037) < 0.002, pt.n / p.n - 1);
    ok("n en S con Control malla 4 = 4,69 (vídeo: 4,7)", Math.round(s4.n * 100) === 469, s4.n);
    ok("mínimo del mapa: P con CM3, S con CM4", minimoMapa(cm3) === "P" && minimoMapa(cm4) === "S");
    ok("n en N = 10,75 / 10,25", Math.abs(valor(cm3, "N", "vm", 530, 1).n - 10.75) < 1e-9 && Math.abs(valor(cm3, "N", "tr", 530, 1).n - 10.25) < 1e-9);
    ok("cargas ×3,165 con Tresca → n = 2 (vídeo: «más de tres»)", Math.abs(valor(cm3, "P", "tr", 530, 6.33 / 2).n - 2) < 1e-9, 6.33 / 2);
    ok("lineal: n(γ = 2) = n/2", Math.abs(valor(cm3, "P", "vm", 530, 2).n - p.n / 2) < 1e-12);
    ok("S con 6 bucles: n = 0,0037", Math.abs(valor(h6, "S", "vm", 530, 1).n - 0.003705) < 1e-5, valor(h6, "S", "vm", 530, 1).n);
    ok("adaptativo: sin cifra en P", valor(h6, "P", "vm", 530, 1) === null);
    ok("S con Tresca usa von Mises (único calculado)", valor(cm4, "S", "tr", 530, 1).crit === "vm");
    console.table(r); return r.every(x => x.ok);
  };

  function arranca() {
    document.querySelectorAll('.mef-int[data-widget="coeficiente"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; coeficiente(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
