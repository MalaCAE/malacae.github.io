// Figura interactiva: superposición de dos casos de carga y por qué von Mises no se suma.
// Datos reales del vídeo «superposicion»: eje de la práctica 4, nodo 381 del hombro (tercera malla refinada),
// SolidWorks 2025 SP5, 11/12/2026. Componentes cilíndricas en MPa leídas de
// videos\curso-EF\conceptos\superposicion\componentes-P.csv («CM3 solo flexion», «CM3 solo torsion»);
// el estudio con todas las cargas da exactamente la suma (σVM = 80,67 MPa).
// Uso: <div class="mef-int" data-widget="superposicion"></div>
(function () {
  "use strict";
  const AZUL = "#1f77b4", NAR = "#e8710a", VERDE = "#2ca02c", ROJO = "#d62728";
  const fmt = (x, d = 1) => (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  const tinta = () => getComputedStyle(document.body).color || "#222";
  // orden: σr, σθ, σz (axial), τrθ, τrz, τθz
  const NOM = ["σ<sub>r</sub>", "σ<sub>θ</sub>", "σ<sub>z</sub>", "τ<sub>rθ</sub>", "τ<sub>rz</sub>", "τ<sub>θz</sub>"];
  const A = [4.24325085, 16.669651, 71.0580444, -0.0765598938, 16.2615891, -0.0109698167];   // flexión (fuerza de la rueda)
  const B = [-0.0234815404, -0.0169970412, -0.190233901, 5.80937386, -0.0482001565, 24.8561535]; // torsión (los dos pares)
  const vm = s => Math.sqrt(0.5 * ((s[0] - s[1]) ** 2 + (s[1] - s[2]) ** 2 + (s[2] - s[0]) ** 2) + 3 * (s[3] ** 2 + s[4] ** 2 + s[5] ** 2));
  const VA = vm(A), VB = vm(B);

  const css = `
  .mef-int{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-int canvas{width:100%;display:block;touch-action:none}
  .mef-int .ctl{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;margin:6px 0}
  .mef-int .ctl label{display:flex;align-items:center;gap:6px;white-space:nowrap}
  .mef-int input[type=range]{width:150px}
  .mef-int button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-int .lectura{font-variant-numeric:tabular-nums;text-align:center;margin:4px 0}
  .mef-int .nota{opacity:.85;font-size:.92em;text-align:center;min-height:2.6em;margin-top:4px}
  .mef-int table.sup{border-collapse:collapse;margin:6px auto;font-variant-numeric:tabular-nums;font-size:.92em}
  .mef-int table.sup td,.mef-int table.sup th{padding:2px 8px;text-align:right;border-bottom:1px solid rgba(128,128,128,.2)}
  .mef-int table.sup th{font-weight:600}`;
  if (!document.getElementById("mef-int-css-sup")) {
    const s = document.createElement("style"); s.id = "mef-int-css-sup"; s.textContent = css; document.head.appendChild(s);
  }

  function superposicion(cont) {
    let a = 1, b = 1;
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const desl = (txt, col, v0, fn) => {
      const l = document.createElement("label");
      l.innerHTML = `<span style="color:${col};font-weight:600">${txt}</span> × <input type="range" min="-2" max="2" step="0.1" value="${v0}"> <b style="min-width:2.6em;display:inline-block"></b>`;
      ctl.appendChild(l); const i = l.querySelector("input"), o = l.querySelector("b");
      i.oninput = () => { fn(+i.value); todo(); };
      return { pon: v => { i.value = v; o.textContent = fmt(+i.value, 1); } };
    };
    const sA = desl("Flexión (rueda)", AZUL, a, v => { a = v; });
    const sB = desl("Torsión (pares)", NAR, b, v => { b = v; });
    const ctl2 = document.createElement("div"); ctl2.className = "ctl"; cont.appendChild(ctl2);
    [["Las dos (1, 1)", 1, 1], ["Par doble (1, 2)", 1, 2], ["Par al revés (1, −1)", 1, -1], ["Solo flexión", 1, 0], ["Solo torsión", 0, 1]].forEach(([t, x, y]) => {
      const bt = document.createElement("button"); bt.textContent = t; bt.onclick = () => { a = x; b = y; todo(); }; ctl2.appendChild(bt);
    });
    const c = document.createElement("canvas"); cont.appendChild(c);
    const tabla = document.createElement("table"); tabla.className = "sup"; cont.appendChild(tabla);
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);

    function dibuja() {
      const ink = tinta(), w = cont.clientWidth - 28, movil = w < 560, alto = movil ? 470 : 260, r = window.devicePixelRatio || 1;
      c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
      const S = A.map((v, k) => a * v + b * B[k]), bien = vm(S), mal = a * VA + b * VB;
      const ymax = 200, ymin = -100;
      // ---- barras
      const W1 = movil ? w : w * 0.46, H1 = movil ? 210 : alto, m = { l: 40, r: 8, t: 14, b: 44 };
      const Wb = W1 - m.l - m.r, Hb = H1 - m.t - m.b, Y = v => m.t + (ymax - v) / (ymax - ymin) * Hb;
      g.font = "11px sans-serif"; g.strokeStyle = ink; g.fillStyle = ink;
      g.globalAlpha = 0.12; [-100, -50, 0, 50, 100, 150, 200].forEach(v => { g.beginPath(); g.moveTo(m.l, Y(v)); g.lineTo(m.l + Wb, Y(v)); g.stroke(); });
      g.globalAlpha = 0.7; g.textAlign = "right"; [-100, 0, 100, 200].forEach(v => g.fillText(fmt(v, 0), m.l - 4, Y(v) + 4));
      g.beginPath(); g.moveTo(m.l, Y(0)); g.lineTo(m.l + Wb, Y(0)); g.stroke();
      g.save(); g.translate(11, m.t + Hb / 2); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.fillText("σVM (MPa)", 0, 0); g.restore();
      g.globalAlpha = 1;
      const barras = [
        ["flexión", Math.abs(a) * VA, AZUL], ["torsión", Math.abs(b) * VB, NAR],
        ["suma de σVM", mal, ROJO], ["σVM de la suma", bien, VERDE],
      ];
      const bw = Wb / barras.length;
      barras.forEach(([t, v, col], k) => {
        const x = m.l + k * bw + bw * 0.18, ww = bw * 0.64, vv = Math.max(ymin, Math.min(ymax, v));
        g.fillStyle = col; g.globalAlpha = k === 2 ? 0.45 : 0.85;
        g.fillRect(x, Math.min(Y(0), Y(vv)), ww, Math.abs(Y(vv) - Y(0)));
        if (k === 2) { g.globalAlpha = 1; g.strokeStyle = col; g.setLineDash([4, 3]); g.lineWidth = 1.5; g.strokeRect(x, Math.min(Y(0), Y(vv)), ww, Math.abs(Y(vv) - Y(0))); g.setLineDash([]); }
        g.globalAlpha = 1; g.fillStyle = col; g.textAlign = "center"; g.font = "bold 12px sans-serif";
        g.fillText(fmt(v, 1) + (Math.abs(v) > ymax ? "↑" : ""), x + ww / 2, v >= 0 ? Y(vv) - 4 : Y(vv) + 13);
        g.font = "11px sans-serif"; g.fillStyle = ink; g.globalAlpha = 0.85;
        const pal = t.split(" "); pal.length > 2 ? (g.fillText(pal[0] + " " + pal[1], x + ww / 2, m.t + Hb + 16), g.fillText(pal.slice(2).join(" "), x + ww / 2, m.t + Hb + 29)) : g.fillText(t, x + ww / 2, m.t + Hb + 16);
        g.globalAlpha = 1;
      });
      // ---- σVM frente al factor de torsión, con la flexión fija
      const ox = movil ? 0 : w * 0.52, oy = movil ? 220 : 0, W2 = movil ? w : w * 0.48, H2 = movil ? 250 : alto;
      const m2 = { l: ox + 40, r: 10, t: oy + 14, b: 44 }, Wc = W2 - 50, Hc = H2 - m2.t + oy - m2.b;
      const X2 = v => m2.l + (v + 2) / 4 * Wc, Y2 = v => m2.t + (ymax - v) / (ymax - ymin) * Hc;
      g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 1;
      g.globalAlpha = 0.12; [-100, -50, 0, 50, 100, 150, 200].forEach(v => { g.beginPath(); g.moveTo(m2.l, Y2(v)); g.lineTo(m2.l + Wc, Y2(v)); g.stroke(); });
      g.globalAlpha = 0.7; g.textAlign = "right"; [-100, 0, 100, 200].forEach(v => g.fillText(fmt(v, 0), m2.l - 4, Y2(v) + 4));
      g.textAlign = "center"; [-2, -1, 0, 1, 2].forEach(v => g.fillText(fmt(v, 0), X2(v), m2.t + Hc + 14));
      g.fillText(`factor de la torsión (flexión × ${fmt(a, 1)})`, m2.l + Wc / 2, m2.t + Hc + 30);
      g.beginPath(); g.moveTo(m2.l, Y2(0)); g.lineTo(m2.l + Wc, Y2(0)); g.stroke(); g.globalAlpha = 1;
      g.save(); g.beginPath(); g.rect(m2.l, m2.t, Wc, Hc); g.clip();
      g.strokeStyle = ROJO; g.lineWidth = 2; g.setLineDash([6, 4]);
      g.beginPath(); g.moveTo(X2(-2), Y2(a * VA - 2 * VB)); g.lineTo(X2(2), Y2(a * VA + 2 * VB)); g.stroke(); g.setLineDash([]);
      g.strokeStyle = VERDE; g.lineWidth = 2.5; g.beginPath();
      for (let k = 0; k <= 200; k++) { const bb = -2 + 4 * k / 200, v = vm(A.map((x, j) => a * x + bb * B[j])); k ? g.lineTo(X2(bb), Y2(v)) : g.moveTo(X2(bb), Y2(v)); }
      g.stroke(); g.restore();
      [[mal, ROJO], [bien, VERDE]].forEach(([v, col]) => { if (v > ymin && v < ymax) { g.fillStyle = col; g.beginPath(); g.arc(X2(b), Y2(v), 5, 0, 7); g.fill(); } });
      g.font = "11px sans-serif"; g.textAlign = "left";
      g.fillStyle = VERDE; g.fillText("σVM de la suma de componentes (bien)", m2.l + 6, m2.t + 10);
      g.fillStyle = ROJO; g.fillText("suma de los σVM (mal)", m2.l + 6, m2.t + 24);
      return { S, bien, mal };
    }
    function todo() {
      sA.pon(a); sB.pon(b);
      const { S, bien, mal } = dibuja();
      tabla.innerHTML = `<tr><th>MPa</th>${NOM.map(n => `<th>${n}</th>`).join("")}<th>σ<sub>VM</sub></th></tr>`
        + `<tr><td style="color:${AZUL}">flexión × ${fmt(a, 1)}</td>${A.map(v => `<td>${fmt(a * v, 1)}</td>`).join("")}<td>${fmt(Math.abs(a) * VA, 1)}</td></tr>`
        + `<tr><td style="color:${NAR}">torsión × ${fmt(b, 1)}</td>${B.map(v => `<td>${fmt(b * v, 1)}</td>`).join("")}<td>${fmt(Math.abs(b) * VB, 1)}</td></tr>`
        + `<tr><td style="color:${VERDE}"><b>suma</b></td>${S.map(v => `<td><b>${fmt(v, 1)}</b></td>`).join("")}<td style="color:${VERDE}"><b>${fmt(bien, 1)}</b></td></tr>`;
      const ex = bien > 0.05 ? (mal / bien - 1) * 100 : 0;
      lect.innerHTML = `σVM de la suma de componentes: <b style="color:${VERDE}">${fmt(bien, 1)} MPa</b> · suma de los σVM: <b style="color:${ROJO}">${fmt(mal, 1)} MPa</b>`
        + (a && b ? ` (${ex >= 0 ? "+" : "−"}${fmt(Math.abs(ex), 1)} %)` : "");
      let n;
      if (!a || !b) n = "Con un solo caso, escalar sí vale: con el doble de carga, el doble de cada componente y el doble de von Mises. El problema aparece al sumar dos casos.";
      else if (mal < 0) n = "La «suma» de von Mises sale negativa, y von Mises nunca lo es: no es una componente y no se puede combinar con coeficientes. Las componentes, sí.";
      else if (b < 0) n = "Con el par al revés cambia de signo τθz, pero von Mises de la suma apenas cambia: la flexión pone sobre todo σz y la torsión, τθz, y en von Mises entran al cuadrado. Sumar los σVM da algo sin sentido.";
      else n = "Cada caso pone una componente distinta (la flexión, sobre todo σz; la torsión, τθz), y en von Mises entran al cuadrado: por eso la suma directa se pasa. Lo correcto: sumar las componentes y calcular von Mises al final. Los desplazamientos y las reacciones también se suman.";
      nota.innerHTML = n;
    }
    window.addEventListener("resize", () => { if (cont.isConnected) todo(); });
    new MutationObserver(() => { todo(); setTimeout(todo, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    todo();
  }

  function arranca() {
    document.querySelectorAll('.mef-int[data-widget="superposicion"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; superposicion(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
