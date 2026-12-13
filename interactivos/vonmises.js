// Figura interactiva: la tensión de von Mises en tensión plana (σ3 = 0).
// Dos tensiones principales en el plano, con deslizadores o arrastrando el punto sobre el plano
// (σ1, σ2); la elipse de von Mises y, si se quiere, el hexágono de Tresca para un límite elástico Sy.
// Cifras del vídeo «von-mises»: barra de aluminio 1060-H16 a flexión, σx = ±99,9 MPa en las dos caras,
// Sy = 105 MPa (datos_von-mises.json, de G03 y CIFRAS-P1-P8).
// Uso: <div class="mef-int" data-widget="vonmises"></div>
(function () {
  "use strict";
  const AZUL = "#1f77b4", NAR = "#e8710a", VERDE = "#2ca02c", MOR = "#9467bd", ROJO = "#d62728";
  const fmt = (x, d = 1) => (Math.abs(x) < 5e-3 ? 0 : x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  const tinta = () => getComputedStyle(document.body).color || "#222";
  const SMAX = 200;

  const css = `
  .mef-int{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-int canvas{width:100%;display:block;touch-action:none}
  .mef-int .ctl{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin:6px 0}
  .mef-int .ctl label{display:flex;align-items:center;gap:6px;white-space:nowrap}
  .mef-int input[type=range]{width:150px}
  .mef-int .val{font-variant-numeric:tabular-nums;min-width:4.6em;display:inline-block}
  .mef-int button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-int button.on{background:rgba(31,119,180,.18);border-color:#1f77b4}
  .mef-int .dos-vm{display:grid;grid-template-columns:2fr 3fr;gap:12px;align-items:start}
  @media (max-width:640px){.mef-int .dos-vm{grid-template-columns:1fr}}
  .mef-int .lectura{font-variant-numeric:tabular-nums;text-align:center;margin:4px 0}
  .mef-int .nota{opacity:.85;font-size:.92em;text-align:center;min-height:2.6em;margin-top:4px}`;
  if (!document.getElementById("mef-int-css-vm")) {
    const s = document.createElement("style"); s.id = "mef-int-css-vm"; s.textContent = css; document.head.appendChild(s);
  }
  const vm = (a, b) => Math.sqrt(a * a - a * b + b * b);
  const tresca = (a, b) => Math.max(Math.abs(a - b), Math.abs(a), Math.abs(b));   // σ1 − σ3 con σ3 = 0 incluido

  function vonmises(cont) {
    let s1 = 99.9, s2 = 0, Sy = 105, verT = false, arrastra = false;
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    function desl(padre, html, min, max, paso, v, f) {
      const l = document.createElement("label");
      l.innerHTML = `${html} <input type="range" min="${min}" max="${max}" step="${paso}" value="${v}"> <span class="val"></span>`;
      padre.appendChild(l);
      const inp = l.querySelector("input"), sp = l.querySelector(".val");
      inp.oninput = () => { f(+inp.value); todo(); };
      return { inp, sp };
    }
    const d1 = desl(ctl, "σ<sub>1</sub>", -SMAX, SMAX, 0.1, s1, v => { s1 = v; });
    const d2 = desl(ctl, "σ<sub>2</sub>", -SMAX, SMAX, 0.1, s2, v => { s2 = v; });
    const dS = desl(ctl, "Límite elástico <i>S</i><sub>y</sub>", 50, 400, 1, Sy, v => { Sy = v; });
    const ctl2 = document.createElement("div"); ctl2.className = "ctl"; cont.appendChild(ctl2);
    const sp = document.createElement("span"); sp.textContent = "Casos:"; ctl2.appendChild(sp);
    const PRE = [
      ["Cara de arriba de la barra", 99.9, 0, 105], ["Cara de abajo", -99.9, 0, 105],
      ["Cortante puro", 60, -60, 105], ["Biaxial igual", 100, 100, 105], ["Biaxial opuesto", 100, -100, 105],
    ];
    PRE.forEach(([t, a, b, s]) => { const bt = document.createElement("button"); bt.textContent = t; bt.onclick = () => { s1 = a; s2 = b; Sy = s; todo(); }; ctl2.appendChild(bt); });
    const bT = document.createElement("button"); ctl2.appendChild(bT);
    bT.onclick = () => { verT = !verT; todo(); };
    const dos = document.createElement("div"); dos.className = "dos-vm"; cont.appendChild(dos);
    const izq = document.createElement("div"), der = document.createElement("div"); dos.appendChild(izq); dos.appendChild(der);
    const cEl = document.createElement("canvas"); izq.appendChild(cEl);
    const cP = document.createElement("canvas"); der.appendChild(cP);
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);
    let geo = null;

    function lienzo(c, padre, alto) {
      const w = padre.clientWidth, r = window.devicePixelRatio || 1;
      c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0); return { g, w, h: alto };
    }
    function flecha(g, x0, y0, x1, y1, col, ancho) {
      const L = Math.hypot(x1 - x0, y1 - y0); if (L < 3) return;
      const ux = (x1 - x0) / L, uy = (y1 - y0) / L;
      g.strokeStyle = col; g.fillStyle = col; g.lineWidth = ancho;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - ux * 8, y1 - uy * 8); g.stroke();
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - ux * 11 - uy * 5.5, y1 - uy * 11 + ux * 5.5); g.lineTo(x1 - ux * 11 + uy * 5.5, y1 - uy * 11 - ux * 5.5); g.fill();
    }

    function dibujaElemento() {
      const { g, w } = lienzo(cEl, izq, 300), ink = tinta();
      const cx = w / 2, cy = 118, a = 44;
      g.font = "12px sans-serif"; g.fillStyle = ink; g.textAlign = "center";
      g.fillText("Un punto de la pieza (σ₃ = 0)", cx, 14);
      g.fillStyle = "rgba(128,128,128,.18)"; g.strokeStyle = ink; g.lineWidth = 1.5;
      g.fillRect(cx - a, cy - a, 2 * a, 2 * a); g.strokeRect(cx - a, cy - a, 2 * a, 2 * a);
      const esc = 60 / SMAX;
      // σ1 horizontal (azul), σ2 vertical (naranja); tracción hacia fuera, compresión hacia dentro
      const par = (val, col, horiz) => {
        const L = Math.abs(val) * esc + (Math.abs(val) > 0.5 ? 8 : 0), out = val > 0;
        [-1, 1].forEach(sg => {
          if (horiz) {
            const xb = cx + sg * (a + 4);
            if (out) flecha(g, xb, cy, xb + sg * L, cy, col, 3); else flecha(g, xb + sg * L, cy, xb, cy, col, 3);
          } else {
            const yb = cy + sg * (a + 4);
            if (out) flecha(g, cx, yb, cx, yb + sg * L, col, 3); else flecha(g, cx, yb + sg * L, cx, yb, col, 3);
          }
        });
      };
      par(s1, AZUL, true); par(s2, NAR, false);
      g.font = "italic 14px serif"; g.fillStyle = AZUL; g.textAlign = "left"; g.fillText("σ₁", cx + a + 8, cy - 12);
      g.fillStyle = NAR; g.fillText("σ₂", cx + 8, cy - a - 10);
      // barra que se llena: σVM / Sy (como en el vídeo)
      const v = vm(s1, s2), bx = 26, bw = w - 52, by = 238, bh = 16, top = Math.max(1.6, (v / Sy) * 1.1);
      const X = f => bx + (f / top) * bw;
      g.fillStyle = "rgba(128,128,128,.18)"; g.fillRect(bx, by, bw, bh);
      g.fillStyle = v > Sy ? ROJO : v > 0.8 * Sy ? NAR : VERDE; g.fillRect(bx, by, X(v / Sy) - bx, bh);
      g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.moveTo(X(1), by - 6); g.lineTo(X(1), by + bh + 6); g.stroke();
      g.fillStyle = ink; g.font = "12px sans-serif"; g.textAlign = "center";
      g.fillText("Sy", X(1), by - 9);
      g.textAlign = "left"; g.fillText("σVM / Sy = " + fmt(v / Sy, 2), bx, by + bh + 18);
      g.textAlign = "right"; g.globalAlpha = 0.7; g.fillText(v > Sy ? "plastifica" : "elástico", bx + bw, by + bh + 18); g.globalAlpha = 1;
    }

    function dibujaPlano() {
      const w = der.clientWidth, alto = Math.min(380, Math.max(280, w * 0.9));
      const { g } = lienzo(cP, der, alto), ink = tinta();
      const R = Math.max(160, 1.5 * Sy), m = 30, S = Math.min(w - 2 * m, alto - 2 * m) / 2;
      const cx = w / 2, cy = alto / 2, X = v => cx + v / R * S, Y = v => cy - v / R * S;
      geo = { X, Y, R, S, cx, cy };
      // ejes
      g.strokeStyle = ink; g.globalAlpha = 0.5; g.lineWidth = 1;
      g.beginPath(); g.moveTo(X(-R), cy); g.lineTo(X(R), cy); g.moveTo(cx, Y(-R)); g.lineTo(cx, Y(R)); g.stroke();
      g.globalAlpha = 1; g.fillStyle = ink; g.font = "italic 14px serif"; g.textAlign = "right";
      g.fillText("σ₁", X(R) - 2, cy - 6); g.textAlign = "left"; g.fillText("σ₂", cx + 6, Y(R) + 12);
      g.font = "11px sans-serif"; g.globalAlpha = 0.7; g.textAlign = "center";
      [-1, 1].forEach(sg => { g.fillText(fmt(sg * Sy, 0), X(sg * Sy), cy + 14); g.textAlign = "left"; g.fillText(fmt(sg * Sy, 0), cx + 4, Y(sg * Sy) + 4); g.textAlign = "center"; });
      g.globalAlpha = 1;
      // zona elástica de von Mises: σ1² − σ1σ2 + σ2² = Sy²  (elipse a 45°)
      const elipse = k => { const P = []; for (let i = 0; i <= 180; i++) { const t = i / 180 * 2 * Math.PI, u = Math.cos(t) * Math.SQRT2 * k, vv = Math.sin(t) * Math.sqrt(2 / 3) * k; P.push([(u - vv) / Math.SQRT2, (u + vv) / Math.SQRT2]); } return P; };
      g.fillStyle = VERDE; g.globalAlpha = 0.12; g.beginPath(); elipse(Sy).forEach(([a, b], i) => i ? g.lineTo(X(a), Y(b)) : g.moveTo(X(a), Y(b))); g.fill();
      g.globalAlpha = 1; g.strokeStyle = VERDE; g.lineWidth = 2.5; g.stroke();
      if (verT) {
        const H = [[1, 0], [1, 1], [0, 1], [-1, 0], [-1, -1], [0, -1]].map(([a, b]) => [a * Sy, b * Sy]);
        g.strokeStyle = MOR; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); H.forEach(([a, b], i) => i ? g.lineTo(X(a), Y(b)) : g.moveTo(X(a), Y(b))); g.closePath(); g.stroke(); g.setLineDash([]);
      }
      g.font = "12px sans-serif"; g.fillStyle = VERDE; g.textAlign = "left";
      g.fillText("von Mises: σVM = Sy", X(Sy * 0.62) + 6, Y(Sy * 1.08) - 4);
      if (verT) { g.fillStyle = MOR; g.fillText("Tresca: σ₁ − σ₃ = Sy", X(-Sy * 1.15), Y(-Sy * 1.12) + 16); }
      // radio de carga proporcional y punto de fallo sobre la elipse
      const v = vm(s1, s2);
      if (v > 1e-6) {
        const k = Sy / v;
        g.strokeStyle = ink; g.globalAlpha = 0.45; g.setLineDash([4, 4]); g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(X(s1 * Math.max(1, k)), Y(s2 * Math.max(1, k))); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        g.strokeStyle = VERDE; g.fillStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(X(s1 * k), Y(s2 * k), 4, 0, 7); g.fill(); g.stroke();
      }
      g.save(); g.beginPath(); g.rect(0, 0, w, alto); g.clip();
      // el estado opuesto, en gris: mismo von Mises
      g.fillStyle = ink; g.globalAlpha = 0.25; g.beginPath(); g.arc(X(-s1), Y(-s2), 6, 0, 7); g.fill(); g.globalAlpha = 1;
      // el punto
      g.fillStyle = v > Sy ? ROJO : AZUL; g.strokeStyle = ink; g.lineWidth = 1.5;
      g.beginPath(); g.arc(X(s1), Y(s2), arrastra ? 10 : 8, 0, 7); g.fill(); g.stroke();
      g.fillStyle = ink; g.font = "11px sans-serif"; g.textAlign = "center"; g.globalAlpha = 0.6;
      g.fillText("arrastra el punto", X(s1), Y(s2) + 22); g.globalAlpha = 1; g.restore();
    }

    function todo() {
      s1 = Math.max(-SMAX, Math.min(SMAX, s1)); s2 = Math.max(-SMAX, Math.min(SMAX, s2));
      d1.inp.value = s1; d2.inp.value = s2; dS.inp.value = Sy;
      d1.sp.textContent = fmt(s1) + " MPa"; d2.sp.textContent = fmt(s2) + " MPa"; dS.sp.textContent = fmt(Sy, 0) + " MPa";
      dibujaElemento(); dibujaPlano();
      const v = vm(s1, s2), t = tresca(s1, s2);
      bT.textContent = verT ? "Ocultar Tresca" : "Comparar con Tresca"; bT.classList.toggle("on", verT);
      lect.innerHTML = `σ<sub>VM</sub> = <b>${fmt(v)} MPa</b> · coeficiente de seguridad <i>S</i><sub>y</sub>/σ<sub>VM</sub> = <b style="color:${v > Sy ? ROJO : "inherit"}">${v > 1e-6 ? fmt(Sy / v, 2) : "∞"}</b>`
        + (verT ? ` · Tresca: σ<sub>1</sub> − σ<sub>3</sub> = <b>${fmt(t)} MPa</b>, coeficiente <b>${t > 1e-6 ? fmt(Sy / t, 2) : "∞"}</b>` : "");
      const ig = (a, b) => Math.abs(a - b) < 1;
      let n;
      if (v < 1) n = "Sin tensión. Mueve el punto o los deslizadores.";
      else if (v > Sy) n = "Fuera de la elipse: von Mises pasa del límite elástico y el material plastifica. El programa lineal lo pinta igual y no protesta: ahí el cálculo ha dejado de valer.";
      else if (Math.abs(s2) < 0.5 || Math.abs(s1) < 0.5) n = (s1 + s2 >= 0 ? "Tracción" : "Compresión") + " simple: von Mises coincide con la tensión de la barra. " + (s1 + s2 >= 0 ? "Prueba la cara de abajo" : "La cara de arriba da lo mismo") + ": a compresión sale el mismo valor, porque <b>von Mises no tiene signo</b> (el punto gris es el estado opuesto).";
      else if (ig(s1, -s2)) n = `Cortante puro (σ<sub>1</sub> = −σ<sub>2</sub> = τ): von Mises vale √3·τ ≈ ${fmt(v)} MPa, bastante más que cada componente.` + (verT ? " Tresca da 2τ: es donde más se separan los dos criterios (un 15 %)." : " Compáralo con Tresca.");
      else if (ig(s1, s2)) n = "Biaxial igual: con dos tensiones de " + fmt(s1, 0) + " MPa, von Mises vale lo mismo que una sola. Por eso la elipse llega tan lejos en esta dirección.";
      else n = s1 * s2 > 0 ? "Con las dos tensiones del mismo signo, von Mises nunca pasa de la mayor de ellas: se compensan en parte." : "Con signos opuestos, las dos tensiones se suman en von Mises: el punto se acerca antes a la elipse.";
      if (verT && v <= Sy && v >= 1 && !ig(s1, -s2)) n += " El hexágono de Tresca queda siempre dentro de la elipse: es algo más conservador.";
      nota.innerHTML = n;
    }
    // arrastre del punto en el plano
    const pto = ev => { const r = cP.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    cP.addEventListener("pointerdown", ev => {
      const [x, y] = pto(ev);
      if (Math.hypot(x - geo.X(s1), y - geo.Y(s2)) < 22) { arrastra = true; cP.setPointerCapture(ev.pointerId); ev.preventDefault(); todo(); }
    });
    cP.addEventListener("pointermove", ev => {
      const [x, y] = pto(ev);
      if (!arrastra) { cP.style.cursor = Math.hypot(x - geo.X(s1), y - geo.Y(s2)) < 22 ? "grab" : "default"; return; }
      s1 = Math.round((x - geo.cx) / geo.S * geo.R * 2) / 2; s2 = Math.round((geo.cy - y) / geo.S * geo.R * 2) / 2; todo();
    });
    const suelta = () => { if (arrastra) { arrastra = false; todo(); } };
    cP.addEventListener("pointerup", suelta); cP.addEventListener("pointercancel", suelta);
    window.addEventListener("resize", todo);
    new MutationObserver(() => { todo(); setTimeout(todo, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    todo();
  }

  function arranca() {
    document.querySelectorAll('.mef-int[data-widget="vonmises"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; vonmises(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
