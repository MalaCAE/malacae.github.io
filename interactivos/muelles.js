// Figuras interactivas de la ficha T1: de los muelles a [K]{u}={F}.
// JavaScript a mano + canvas 2D, sin librerías (al estilo de ciechanow.ski).
// Uso en la página: <div class="mef-int" data-widget="ensamble"></div>
//                   <div class="mef-int" data-widget="resuelve"></div>
(function () {
  "use strict";
  const COL = ["#1f77b4", "#e8710a", "#2ca02c", "#9467bd", "#d62728"];
  const fmt = (x, d = 2) => {
    const v = Math.abs(x) < 1e-9 ? 0 : x;
    return v.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  const tinta = () => getComputedStyle(document.body).color || "#222";
  const fondo = () => {
    const c = getComputedStyle(document.body).backgroundColor;
    return c && c !== "rgba(0, 0, 0, 0)" ? c : "#fff";
  };
  const alfa = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  };

  // ---------- estilos (una vez) ----------
  const css = `
  .mef-int{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-int canvas{width:100%;display:block;touch-action:none}
  .mef-int .ctl{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;margin:6px 0}
  .mef-int .ctl label{display:flex;align-items:center;gap:6px;white-space:nowrap}
  .mef-int input[type=range]{width:130px}
  .mef-int .val{font-variant-numeric:tabular-nums;min-width:3.2em;display:inline-block}
  .mef-int button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-int button.on{background:rgba(31,119,180,.18);border-color:#1f77b4}
  .mef-int table.K{border-collapse:separate;border-spacing:3px;margin:6px auto;font-variant-numeric:tabular-nums}
  .mef-int table.K td{min-width:4.2em;height:2.1em;text-align:center;border-radius:4px;padding:0 6px;transition:background .25s,outline .15s;border:1px solid rgba(128,128,128,.25)}
  .mef-int table.K td.cero{opacity:.35}
  .mef-int table.K td.marca{outline:3px solid currentColor;outline-offset:-1px}
  .mef-int table.K td.apartada{opacity:.25}
  .mef-int table.K th{font-weight:normal;opacity:.6;font-size:.85em;padding:0 4px}
  .mef-int .fila{display:flex;flex-wrap:wrap;gap:4px 28px;align-items:center;justify-content:center}
  .mef-int .nota{opacity:.8;font-size:.92em;text-align:center;min-height:1.4em;margin-top:4px}
  `;
  if (!document.getElementById("mef-int-css")) {
    const s = document.createElement("style");
    s.id = "mef-int-css";
    s.textContent = css;
    document.head.appendChild(s);
  }

  // ---------- utilidades de dibujo ----------
  function lienzo(cont, alto) {
    const c = document.createElement("canvas");
    cont.appendChild(c);
    const ajusta = () => {
      const w = cont.clientWidth - 28, r = window.devicePixelRatio || 1;
      c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
      const g = c.getContext("2d");
      g.setTransform(r, 0, 0, r, 0, 0);
      return { g, w, h: alto };
    };
    return { c, ajusta };
  }
  function muelle(g, x0, x1, y, color, ancho, alfaV = 1) {
    const cab = Math.min(12, (x1 - x0) * 0.15), n = 7, amp = 9;
    const a = x0 + cab, b = x1 - cab, paso = (b - a) / (2 * n);
    g.save(); g.globalAlpha = alfaV; g.strokeStyle = color; g.lineWidth = ancho; g.lineJoin = "round";
    g.beginPath(); g.moveTo(x0, y); g.lineTo(a, y);
    for (let i = 0; i < 2 * n; i++) g.lineTo(a + paso * (i + 0.5), y + (i % 2 ? amp : -amp));
    g.lineTo(b, y); g.lineTo(x1, y); g.stroke(); g.restore();
  }
  function pared(g, x, y, col) {
    g.save(); g.strokeStyle = col; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x, y + 22); g.stroke();
    g.lineWidth = 1;
    for (let k = -22; k < 22; k += 7) { g.beginPath(); g.moveTo(x, k + y); g.lineTo(x - 8, k + y + 7); g.stroke(); }
    g.restore();
  }
  function nodo(g, x, y, txt, col, bg, r = 6) {
    g.save(); g.fillStyle = bg; g.strokeStyle = col; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
    if (txt) { g.fillStyle = col; g.font = "13px sans-serif"; g.textAlign = "center"; g.fillText(txt, x, y + 38); }
    g.restore();
  }
  function flecha(g, x0, y, dx, col, txt, arriba = true) {
    if (Math.abs(dx) < 2) return;
    const s = Math.sign(dx);
    g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + dx - 9 * s, y); g.stroke();
    g.beginPath(); g.moveTo(x0 + dx, y); g.lineTo(x0 + dx - 11 * s, y - 6); g.lineTo(x0 + dx - 11 * s, y + 6); g.fill();
    if (txt) { g.font = "13px sans-serif"; g.textAlign = "center"; g.fillText(txt, x0 + dx / 2, y + (arriba ? -9 : 18)); }
    g.restore();
  }
  function deslizador(padre, etiqueta, min, max, paso, valor, alCambiar, unidad = "") {
    const l = document.createElement("label");
    l.innerHTML = `${etiqueta} <input type="range" min="${min}" max="${max}" step="${paso}" value="${valor}"> <span class="val"></span>`;
    const inp = l.querySelector("input"), v = l.querySelector(".val");
    const pon = () => { v.textContent = (paso < 1 ? fmt(+inp.value, 1) : inp.value) + unidad; alCambiar(+inp.value); };
    inp.addEventListener("input", pon);
    padre.appendChild(l);
    return { inp, pon };
  }
  function vigilaTema(redibuja) {
    new MutationObserver(() => { redibuja(); setTimeout(redibuja, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", redibuja);
  }

  // =====================================================================
  // 1) ENSAMBLE: cada muelle aporta su 2x2 a la matriz global
  // =====================================================================
  function ensamble(cont) {
    let n = 2, m = 0, foco = -1, anim = null;
    const lz = lienzo(cont, 100);
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const sN = deslizador(ctl, "Muelles:", 1, 5, 1, n, v => { n = v; sM.inp.max = n; if (m > n) { m = n; sM.inp.value = m; sM.pon(); } todo(); });
    const sM = deslizador(ctl, "Ensamblados:", 0, n, 1, m, v => { m = v; todo(); });
    const bAnim = document.createElement("button"); bAnim.textContent = "▶ Ensamblar paso a paso"; ctl.appendChild(bAnim);
    const fila = document.createElement("div"); fila.className = "fila"; cont.appendChild(fila);
    const tabla = document.createElement("table"); tabla.className = "K"; fila.appendChild(tabla);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);

    bAnim.onclick = () => {
      if (anim) { clearInterval(anim); anim = null; bAnim.textContent = "▶ Ensamblar paso a paso"; return; }
      m = 0; sM.inp.value = 0; sM.pon(); bAnim.textContent = "■ Parar";
      anim = setInterval(() => {
        if (m >= n) { clearInterval(anim); anim = null; bAnim.textContent = "▶ Ensamblar paso a paso"; return; }
        m++; sM.inp.value = m; sM.pon();
      }, 1100);
    };

    // posiciones de los nodos en el lienzo
    let xs = [];
    function dibuja() {
      const { g, w, h } = lz.ajusta(), y = 48, ink = tinta(), bg = fondo();
      const x0 = 26, L = (w - x0 - 30) / n;
      xs = Array.from({ length: n + 1 }, (_, i) => x0 + i * L);
      pared(g, x0, y, ink);
      for (let e = 0; e < n; e++) {
        const hecho = e < m, f = e === foco;
        muelle(g, xs[e] + 6, xs[e + 1] - 6, y, hecho ? COL[e] : ink, f ? 4 : 2.2, hecho || f ? 1 : 0.3);
        g.save(); g.fillStyle = hecho ? COL[e] : ink; g.globalAlpha = hecho || f ? 1 : 0.45;
        g.font = "italic 14px serif"; g.textAlign = "center"; g.fillText("k" + (e + 1), (xs[e] + xs[e + 1]) / 2, y - 18); g.restore();
      }
      xs.forEach((x, i) => nodo(g, x, y, String(i + 1), ink, bg));
    }
    function tablaK() {
      const N = n + 1;
      let html = "<tr><th></th>" + Array.from({ length: N }, (_, j) => `<th>u${j + 1}</th>`).join("") + "</tr>";
      for (let r = 0; r < N; r++) {
        html += `<tr><th>nodo ${r + 1}</th>`;
        for (let c = 0; c < N; c++) {
          const ap = []; // elementos ensamblados que aportan a (r,c)
          for (let e = 0; e < m; e++) if ((r === e || r === e + 1) && (c === e || c === e + 1)) ap.push(e);
          const enFoco = foco >= 0 && (r === foco || r === foco + 1) && (c === foco || c === foco + 1);
          let txt, bgc = "";
          if (!ap.length) txt = "0";
          else {
            txt = ap.map(e => (r === c ? "" : "−") + "k" + (e + 1)).join(r === c ? " + " : "");
            if (ap.length === 1) bgc = alfa(COL[ap[0]], 0.22);
            else bgc = `linear-gradient(90deg, ${alfa(COL[ap[0]], 0.28)} 50%, ${alfa(COL[ap[1]], 0.28)} 50%)`;
          }
          html += `<td class="${ap.length ? "" : "cero"} ${enFoco ? "marca" : ""}" style="background:${bgc};${enFoco ? "color:" + COL[foco] : ""}">${txt}</td>`;
        }
        html += "</tr>";
      }
      tabla.innerHTML = html;
    }
    function texto() {
      if (foco >= 0) {
        const a = foco + 1, b = foco + 2;
        nota.innerHTML = `El muelle <b style="color:${COL[foco]}">k${a}</b> une los nodos ${a} y ${b}: su matriz de 2×2 va a las filas y columnas ${a} y ${b}.`;
      } else if (m === 0) nota.textContent = "Matriz vacía. Pulsa «Ensamblar» o pasa el ratón por un muelle.";
      else if (m < n) nota.textContent = `Llevamos ${m} de ${n} muelles. Donde dos muelles comparten un nodo, sus términos se suman en la diagonal.`;
      else nota.textContent = `Ensamblada. Cada nodo solo «ve» a sus vecinos: lejos de la diagonal todo son ceros (matriz en banda).`;
    }
    function todo() { dibuja(); tablaK(); texto(); }
    lz.c.addEventListener("mousemove", ev => {
      const r = lz.c.getBoundingClientRect(), x = ev.clientX - r.left;
      let f = -1;
      for (let e = 0; e < n; e++) if (x > xs[e] && x < xs[e + 1]) f = e;
      if (f !== foco) { foco = f; todo(); }
    });
    lz.c.addEventListener("mouseleave", () => { foco = -1; todo(); });
    sN.pon(); sM.pon(); vigilaTema(dibuja);
  }

  // =====================================================================
  // 2) RESUELVE: dos muelles en serie; resolver con F, o ver la columna j de [K]
  // =====================================================================
  function resuelve(cont) {
    let k1 = 2, k2 = 4, F = 6, modo = "F", j = 2;
    const lz = lienzo(cont, 178);
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const s1 = deslizador(ctl, "<i>k</i><sub>1</sub>", 1, 10, 0.5, k1, v => { k1 = v; todo(); });
    const s2 = deslizador(ctl, "<i>k</i><sub>2</sub>", 1, 10, 0.5, k2, v => { k2 = v; todo(); });
    const sF = deslizador(ctl, "<i>F</i>", 0, 10, 0.5, F, v => { F = v; todo(); });
    const ctl2 = document.createElement("div"); ctl2.className = "ctl"; cont.appendChild(ctl2);
    const bF = document.createElement("button"); bF.textContent = "Cargar con F"; ctl2.appendChild(bF);
    const sp = document.createElement("span"); sp.textContent = "o ver la columna de [K] de:"; ctl2.appendChild(sp);
    const bj = [1, 2, 3].map(i => { const b = document.createElement("button"); b.textContent = "u" + i; ctl2.appendChild(b); return b; });
    bF.onclick = () => { modo = "F"; todo(); };
    bj.forEach((b, i) => b.onclick = () => { modo = "col"; j = i + 1; todo(); });
    const fila = document.createElement("div"); fila.className = "fila"; cont.appendChild(fila);
    const tabla = document.createElement("table"); tabla.className = "K"; fila.appendChild(tabla);
    const res = document.createElement("div"); fila.appendChild(res);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);

    const K = () => [[k1, -k1, 0], [-k1, k1 + k2, -k2], [0, -k2, k2]];
    function dibuja() {
      const { g, w } = lz.ajusta(), y = 74, ink = tinta(), bg = fondo();
      const x0 = 70, L = (w - x0 - 90) / 3.4; // hueco para el alargamiento
      const rest = [x0, x0 + L, x0 + 2 * L];
      let u, fuerzas;
      if (modo === "F") {
        u = [0, F / k1, F / k1 + F / k2];
        fuerzas = [-F, 0, F];
      } else {
        u = [0, 0, 0]; u[j - 1] = 1;
        fuerzas = K().map(f => f[j - 1]);
      }
      const esc = modo === "F" ? (1.3 * L) / 20 : 0.25 * L; // px por unidad de u
      const xd = rest.map((x, i) => x + esc * u[i]);
      // posición de reposo, en gris
      g.save(); g.globalAlpha = 0.22;
      muelle(g, rest[0] + 6, rest[1] - 6, y + 72, ink, 1.5); muelle(g, rest[1] + 6, rest[2] - 6, y + 72, ink, 1.5);
      rest.forEach(x => nodo(g, x, y + 72, "", ink, bg, 4));
      g.restore();
      g.save(); g.fillStyle = ink; g.globalAlpha = 0.5; g.font = "11px sans-serif"; g.fillText("sin carga", 4, y + 76); g.restore();
      // deformada
      if (modo === "F") pared(g, x0, y, ink);
      muelle(g, xd[0] + 6, xd[1] - 6, y, COL[0], 1.2 + k1 / 2.5);
      muelle(g, xd[1] + 6, xd[2] - 6, y, COL[1], 1.2 + k2 / 2.5);
      xd.forEach((x, i) => {
        const bloq = modo === "col" && i !== j - 1;
        nodo(g, x, y, String(i + 1), ink, bg);
        if (bloq) { // cuña de bloqueo
          g.save(); g.fillStyle = ink; g.globalAlpha = 0.55;
          g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x - 7, y + 19); g.lineTo(x + 7, y + 19); g.fill(); g.restore();
        }
      });
      // fuerzas
      const fmax = modo === "F" ? 10 : 20, escF = 62 / fmax;
      fuerzas.forEach((f, i) => {
        const col = modo === "F" ? (i === 0 ? "#888" : "#c0392b") : "#c0392b";
        const nombre = modo === "F" ? (i === 0 ? "R₁" : i === 2 ? "F" : "") : "f" + (i + 1);
        if (Math.abs(f) > 1e-9) flecha(g, xd[i] + (f > 0 ? 9 : -9), y - 30 - (modo === "col" ? (i % 2) * 24 : 0), f * escF, col, `${nombre} = ${fmt(f, 1)}`);
      });
    }
    function tablaK() {
      const k = K(), apartada = modo === "F";
      let html = "<tr><th></th><th>u1</th><th>u2</th><th>u3</th></tr>";
      for (let r = 0; r < 3; r++) {
        html += `<tr><th>nodo ${r + 1}</th>`;
        for (let c = 0; c < 3; c++) {
          const cls = [];
          if (Math.abs(k[r][c]) < 1e-9) cls.push("cero");
          if (apartada && (r === 0 || c === 0)) cls.push("apartada");
          if (modo === "col" && c === j - 1) cls.push("marca");
          html += `<td class="${cls.join(" ")}" style="${modo === "col" && c === j - 1 ? "color:#c0392b" : ""}">${fmt(k[r][c], 1)}</td>`;
        }
        html += "</tr>";
      }
      tabla.innerHTML = html;
      if (modo === "F") {
        const u2 = F / k1, u3 = u2 + F / k2;
        res.innerHTML = `<i>u</i><sub>1</sub> = 0 (sujeto)<br><i>u</i><sub>2</sub> = F/k<sub>1</sub> = ${fmt(u2)}<br><i>u</i><sub>3</sub> = F/k<sub>1</sub> + F/k<sub>2</sub> = ${fmt(u3)}<br><i>R</i><sub>1</sub> = −k<sub>1</sub>u<sub>2</sub> = ${fmt(-F, 1)}`;
      } else {
        const c = K().map(f => f[j - 1]);
        res.innerHTML = `<i>u</i><sub>${j}</sub> = 1, los demás bloqueados:<br>` + c.map((v, i) => `<i>f</i><sub>${i + 1}</sub> = ${fmt(v, 1)}`).join("<br>") + `<br>Suma: ${fmt(c.reduce((a, b) => a + b, 0), 1)}`;
      }
      bF.classList.toggle("on", modo === "F");
      bj.forEach((b, i) => b.classList.toggle("on", modo === "col" && j === i + 1));
    }
    function texto() {
      if (modo === "F") nota.innerHTML = k1 === k2
        ? "Con los dos muelles iguales, cada uno se alarga lo mismo."
        : `El muelle más blando (${k1 < k2 ? "k₁" : "k₂"}) es el que más se alarga. La fila y la columna 1 se apartan porque u₁ = 0 es conocido.`;
      else nota.innerHTML = `Para mover solo el nodo ${j} una unidad hay que empujar en él y sujetar a sus vecinos: esas fuerzas son <b>la columna ${j} de [K]</b>. Suman cero, porque el conjunto está en equilibrio.`;
    }
    function todo() { dibuja(); tablaK(); texto(); }
    s1.pon(); s2.pon(); sF.pon(); vigilaTema(dibuja);
  }

  const W = { ensamble, resuelve };
  function arranca() {
    document.querySelectorAll(".mef-int[data-widget]").forEach(el => {
      const f = W[el.dataset.widget];
      if (!f || el.dataset.listo) return;   // solo los suyos: los demás widgets los arranca su script
      el.dataset.listo = 1;
      f(el);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca);
  else arranca();
})();
