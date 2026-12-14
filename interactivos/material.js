// Figura interactiva: qué cambia si el módulo de Young está mal (vídeo «material-e-y-nu»).
// Estático lineal, material isótropo, sin peso propio ni temperatura: u = F / k con k ∝ E.
// Con la fuerza impuesta, un error en E va entero a los desplazamientos (u ∝ 1/E) y las tensiones no cambian;
// con el desplazamiento impuesto, va a la fuerza y a las tensiones (∝ E) y el desplazamiento no cambia.
// Mismas cifras que el vídeo: −10 % en E → la pinza abre un 11 % más con la fuerza fija; la fuerza y la tensión
// bajan un 10 % con la apertura fija.
// Uso: <div class="mef-int" data-widget="material"></div>
(function () {
  "use strict";
  const AZUL = "#1f77b4", NAR = "#e8710a", VERDE = "#2ca02c", MOR = "#9467bd", ROJO = "#d62728";
  const fmt = (x, d = 1) => (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  const tinta = () => getComputedStyle(document.body).color || "#222";
  const css = `
  .mef-int{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-int canvas{width:100%;display:block}
  .mef-int .ctl{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:6px 0}
  .mef-int .ctl label{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .mef-int input[type=range]{width:150px}
  .mef-int button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-int button.on{background:rgba(31,119,180,.18);border-color:#1f77b4}
  .mef-int .lectura{font-variant-numeric:tabular-nums;text-align:center;margin:4px 0}
  .mef-int .nota{opacity:.85;font-size:.92em;text-align:center;min-height:2.6em;margin-top:4px}`;
  if (!document.getElementById("mef-int-css-mat")) { const s = document.createElement("style"); s.id = "mef-int-css-mat"; s.textContent = css; document.head.appendChild(s); }

  function material(cont) {
    let dE = -10, modo = "F";
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const l = document.createElement("label"); l.innerHTML = `Error en E: <input type="range" min="-30" max="30" step="1" value="${dE}"> <b style="min-width:3.5em;display:inline-block"></b>`; ctl.appendChild(l);
    const sl = l.querySelector("input"), ov = l.querySelector("b"); sl.oninput = () => { dE = +sl.value; todo(); };
    const ctl2 = document.createElement("div"); ctl2.className = "ctl"; cont.appendChild(ctl2);
    const bM = [["F", "Impongo la fuerza"], ["u", "Impongo el desplazamiento"]].map(([k, t]) => { const b = document.createElement("button"); b.textContent = t; b.onclick = () => { modo = k; todo(); }; ctl2.appendChild(b); return [k, b]; });
    const c = document.createElement("canvas"); cont.appendChild(c);
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);

    function dibuja() {
      const ink = tinta(), w = cont.clientWidth - 28, movil = w < 520, alto = movil ? 400 : 230, r = window.devicePixelRatio || 1;
      c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
      const fE = 1 + dE / 100, u = modo === "F" ? 1 / fE : 1, F = modo === "F" ? 1 : fE, s = modo === "F" ? 1 : fE;
      // voladizo (brazo de la pinza): nominal discontinuo y el calculado
      const W1 = movil ? w : w * 0.5, x0 = 30, y0 = 60, Lp = W1 - 90, d0 = 42;
      const curva = (def, col, dash, wd) => { g.strokeStyle = col; g.lineWidth = wd; g.setLineDash(dash); g.beginPath(); for (let k = 0; k <= 40; k++) { const x = k / 40, y = def * x * x * (3 - x) / 2; k ? g.lineTo(x0 + x * Lp, y0 + y) : g.moveTo(x0, y0); } g.stroke(); g.setLineDash([]); };
      g.fillStyle = VERDE; g.fillRect(x0 - 10, y0 - 22, 10, 44);
      curva(d0, ink, [5, 4], 1.5); g.globalAlpha = 0.6; g.fillStyle = ink; g.font = "11px sans-serif"; g.textAlign = "left"; g.fillText("E nominal", x0 + Lp * 0.35, y0 + d0 * 0.2 - 8); g.globalAlpha = 1;
      curva(d0 * u, AZUL, [], 7);
      const xt = x0 + Lp, yt = y0 + d0 * u;
      g.strokeStyle = MOR; g.fillStyle = MOR; g.lineWidth = 3; const La = 26 + 20 * F;
      g.beginPath(); g.moveTo(xt + 12, yt - La); g.lineTo(xt + 12, yt - 6); g.stroke(); g.beginPath(); g.moveTo(xt + 12, yt); g.lineTo(xt + 6, yt - 11); g.lineTo(xt + 18, yt - 11); g.fill();
      g.font = "bold 12px sans-serif"; g.textAlign = "left"; g.fillText(modo === "F" ? "F impuesta" : "F de reacción", xt - 30, yt - La - 6);
      if (modo === "u") { g.strokeStyle = VERDE; g.lineWidth = 2; g.beginPath(); g.moveTo(xt - 10, yt + 10); g.lineTo(xt + 30, yt + 10); g.stroke(); g.fillStyle = VERDE; g.font = "11px sans-serif"; g.fillText("tope: u impuesto", xt - 30, yt + 24); }
      // barras: u, F, σ en % del nominal
      const x2 = movil ? 0 : w * 0.54, y2 = movil ? 170 : 10, W2 = movil ? w : w * 0.46, H2 = 200;
      const m = { l: x2 + 34, t: y2 + 12, w: W2 - 44, h: H2 - 46 }, vmax = 1.5, Y = v => m.t + m.h - v / vmax * m.h;
      g.strokeStyle = ink; g.fillStyle = ink; g.font = "11px sans-serif"; g.lineWidth = 1;
      g.globalAlpha = 0.6; g.beginPath(); g.moveTo(m.l, m.t); g.lineTo(m.l, m.t + m.h); g.lineTo(m.l + m.w, m.t + m.h); g.stroke();
      g.textAlign = "right"; [0, 0.5, 1, 1.5].forEach(v => g.fillText(fmt(v * 100, 0) + " %", m.l - 3, Y(v) + 4)); g.globalAlpha = 1;
      g.setLineDash([4, 4]); g.beginPath(); g.moveTo(m.l, Y(1)); g.lineTo(m.l + m.w, Y(1)); g.stroke(); g.setLineDash([]);
      const bw = m.w / 3;
      [["desplazamiento", u, AZUL], ["fuerza", F, MOR], ["tensión", s, NAR]].forEach(([tx, v, col], k) => {
        const x = m.l + k * bw + bw * 0.2, ww = bw * 0.6;
        g.fillStyle = col; g.globalAlpha = 0.85; g.fillRect(x, Y(v), ww, Y(0) - Y(v)); g.globalAlpha = 1;
        const cambio = (v - 1) * 100;
        g.font = "bold 12px sans-serif"; g.textAlign = "center"; g.fillStyle = Math.abs(cambio) < 0.05 ? ink : ROJO;
        g.fillText(Math.abs(cambio) < 0.05 ? "igual" : (cambio > 0 ? "+" : "−") + fmt(Math.abs(cambio), 0) + " %", x + ww / 2, Y(v) - 5);
        g.font = "11px sans-serif"; g.fillStyle = ink; g.fillText(tx, x + ww / 2, m.t + m.h + 14);
      });
      return { u, F, s };
    }
    function todo() {
      ov.textContent = (dE > 0 ? "+" : "") + fmt(dE, 0) + " %";
      bM.forEach(([k, b]) => b.classList.toggle("on", k === modo));
      const R = dibuja();
      lect.innerHTML = `E ${dE > 0 ? "+" : ""}${fmt(dE, 0)} % → desplazamiento ×${fmt(R.u, 2)} · fuerza ×${fmt(R.F, 2)} · tensión ×${fmt(R.s, 2)}`;
      if (dE === 0) nota.innerHTML = "Con el E correcto, todo coincide. Mueve el deslizador: el error en E va a un sitio o a otro según lo que impongas.";
      else if (modo === "F") nota.innerHTML = `Con la fuerza impuesta, la tensión la fija el equilibrio y no depende de E: el error va entero a los desplazamientos (${dE < 0 ? "más" : "menos"} flexible). Ojo: no es simétrico; con E un ${fmt(Math.abs(dE), 0)} % ${dE < 0 ? "más bajo" : "más alto"}, el desplazamiento cambia un ${fmt(Math.abs(1 / (1 + dE / 100) - 1) * 100, 0)} %.`;
      else nota.innerHTML = "Con el desplazamiento impuesto (una pinza que se abre hasta un tope, un ajuste a presión), la forma no cambia: el error va a la fuerza y a las tensiones, en la misma proporción que E.";
    }
    window.addEventListener("resize", () => { if (cont.isConnected) todo(); });
    new MutationObserver(() => { todo(); setTimeout(todo, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    todo();
  }
  function arranca() {
    document.querySelectorAll('.mef-int[data-widget="material"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; material(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
