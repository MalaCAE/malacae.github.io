// Figura interactiva: cálculo no lineal. Dos pestañas:
//  1) Newton-Raphson: incrementos de carga e iteraciones, paso a paso, en la barra del vídeo
//     «newton-raphson» (acero, L = 2 m, Ø 10 mm, articulada, 1000 N en el centro; se tensa como una cuerda).
//     Modelo de 1 gdl P(w) = k w + c w³ ajustado a la curva de Ansys (datos/newton.json, datos-gen/newton.py):
//     k es la rigidez lineal (1000 N -> 1698 mm) y la curva pasa por el punto final (38,16 mm).
//  2) Punto límite: el botón de goma del vídeo «punto-limite» (SolidWorks): fuerza impuesta, desplazamiento
//     impuesto y longitud de arco, con los resultados reales de la práctica M6.
// Uso: <div class="mef-int" data-widget="newton" [data-modelo="limite"]></div>
(function () {
  "use strict";
  const SCRIPT = document.currentScript ? document.currentScript.src : "";
  const BASE = SCRIPT.slice(0, SCRIPT.lastIndexOf("/") + 1);
  const AZUL = "#1f77b4", NAR = "#e8710a", VERDE = "#2ca02c", MOR = "#9467bd", ROJO = "#d62728";
  const fmt = (x, d = 1) => (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
  const fmtG = x => {   // 8,6·10⁷ para los números muy grandes o muy pequeños
    const a = Math.abs(x);
    if (a === 0) return "0";
    if (a >= 1e4 || a < 1e-2) { const e = Math.floor(Math.log10(a)), m = x / Math.pow(10, e); return fmt(m, 1) + "·10" + String(e).split("").map(c => SUP[c]).join(""); }
    return fmt(x, a >= 100 ? 0 : a >= 1 ? 1 : 3);
  };
  const tinta = () => getComputedStyle(document.body).color || "#222";

  const css = `
  .mef-int{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-int canvas{width:100%;display:block;touch-action:none}
  .mef-int .ctl{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:6px 0}
  .mef-int .ctl label{display:flex;align-items:center;gap:6px;white-space:nowrap}
  .mef-int input[type=range]{width:140px}
  .mef-int button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-int button.on{background:rgba(31,119,180,.18);border-color:#1f77b4}
  .mef-int .pest{display:flex;gap:4px;border-bottom:1px solid rgba(128,128,128,.35);margin-bottom:8px}
  .mef-int .pest button{border-radius:6px 6px 0 0;border-bottom:none}
  .mef-int .dos-nr{display:grid;grid-template-columns:3fr 2fr;gap:12px;align-items:start}
  @media (max-width:700px){.mef-int .dos-nr{grid-template-columns:1fr}}
  .mef-int .lectura{font-variant-numeric:tabular-nums;text-align:center;margin:4px 0}
  .mef-int .nota{opacity:.85;font-size:.92em;text-align:center;min-height:2.6em;margin-top:4px}
  .mef-int .rotulo{font-size:.85em;opacity:.7;margin:6px 0 0 2px}
  .mef-int .cargando{opacity:.6;text-align:center;padding:2em}`;
  if (!document.getElementById("mef-int-css-nr")) {
    const s = document.createElement("style"); s.id = "mef-int-css-nr"; s.textContent = css; document.head.appendChild(s);
  }
  function lienzo(c, padre, alto) {
    const w = padre.clientWidth, r = window.devicePixelRatio || 1;
    c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
    const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0); return { g, w, h: alto };
  }
  function ejes(g, m, W, H, xr, yr, xt, yt, xlab, ylab, ink, fx = v => fmt(v, 0), fy = v => fmt(v, 0)) {
    const X = v => m.l + (v - xr[0]) / (xr[1] - xr[0]) * W, Y = v => m.t + H - (v - yr[0]) / (yr[1] - yr[0]) * H;
    g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 1; g.font = "11px sans-serif";
    g.globalAlpha = 0.12; yt.forEach(v => { g.beginPath(); g.moveTo(m.l, Y(v)); g.lineTo(m.l + W, Y(v)); g.stroke(); });
    g.globalAlpha = 0.6; g.beginPath(); g.moveTo(m.l, m.t); g.lineTo(m.l, m.t + H); g.lineTo(m.l + W, m.t + H); g.stroke();
    g.textAlign = "right"; yt.forEach(v => g.fillText(fy(v), m.l - 4, Y(v) + 4));
    g.textAlign = "center"; xt.forEach(v => g.fillText(fx(v), X(v), m.t + H + 14));
    g.fillText(xlab, m.l + W / 2, m.t + H + 29);
    g.save(); g.translate(12, m.t + H / 2); g.rotate(-Math.PI / 2); g.fillText(ylab, 0, 0); g.restore();
    g.globalAlpha = 1;
    return { X, Y };
  }
  const marcas = (a, b, n) => { const paso = Math.pow(10, Math.floor(Math.log10((b - a) / n))), k = [1, 2, 5, 10].find(f => (b - a) / (paso * f) <= n) * paso; const o = []; for (let v = Math.ceil(a / k) * k; v <= b + 1e-9; v += k) o.push(+v.toFixed(10)); return o; };

  let datosP = null;
  const carga = () => datosP || (datosP = fetch(BASE + "datos/newton.json").then(r => r.json()));
  function newton(cont) {
    cont.innerHTML = '<div class="cargando">Cargando…</div>';
    let hecho = false;
    const ya = () => { if (hecho) return; hecho = true; carga().then(D => monta(cont, D)).catch(e => { cont.innerHTML = '<div class="cargando">No se pudieron cargar los datos.</div>'; console.error(e); }); };
    if ("IntersectionObserver" in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); ya(); } }, { rootMargin: "400px" }); io.observe(cont); }
    setTimeout(ya, 2500);
  }

  function monta(cont, D) {
    cont.innerHTML = "";
    let pest = cont.dataset.modelo === "limite" ? "limite" : "nr";
    const barra = document.createElement("div"); barra.className = "pest"; cont.appendChild(barra);
    const cuerpo = document.createElement("div"); cont.appendChild(cuerpo);
    const bp = [["nr", "Newton-Raphson: la barra que se tensa"], ["limite", "Punto límite: el botón de goma"]].map(([k, t]) => {
      const b = document.createElement("button"); b.textContent = t; b.onclick = () => { pest = k; abre(); }; barra.appendChild(b); return [k, b];
    });
    let parar = null;
    function abre() {
      if (parar) parar();
      cuerpo.innerHTML = ""; bp.forEach(([k, b]) => b.classList.toggle("on", k === pest));
      parar = pest === "nr" ? pestNR(cuerpo, D.cuerda) : pestLimite(cuerpo, D.boton);
    }
    abre();
  }

  // =================================================================== 1) Newton-Raphson
  function pestNR(cont, C) {
    const f = w => C.k * w + C.c * w * w * w, kt = w => C.k + 3 * C.c * w * w;
    let ninc = 1, tol = 1e-3, paso = 0, cerca = false, anim = null, ev = [];
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const l = document.createElement("label"); l.innerHTML = 'Incrementos de carga: <input type="range" min="1" max="20" step="1" value="1"> <b class="nv">1</b>'; ctl.appendChild(l);
    const sl = l.querySelector("input"), nv = l.querySelector(".nv");
    sl.oninput = () => { ninc = +sl.value; reinicia(); };
    const st = document.createElement("span"); st.textContent = "Tolerancia (fracción de la carga):"; ctl.appendChild(st);
    const bt = [1e-1, 1e-2, 1e-3, 1e-4].map(v => { const b = document.createElement("button"); b.textContent = "10" + String(Math.log10(v)).split("").map(c => SUP[c]).join(""); b.onclick = () => { tol = v; reinicia(); }; ctl.appendChild(b); return [v, b]; });
    const ctl2 = document.createElement("div"); ctl2.className = "ctl"; cont.appendChild(ctl2);
    const mk = (t, fn) => { const b = document.createElement("button"); b.textContent = t; b.onclick = fn; ctl2.appendChild(b); return b; };
    const bSig = mk("Siguiente iteración ›", () => { para(); if (paso < ev.length) paso++; todo(); });
    const bRes = mk("▶ Resolver", () => { if (anim) { para(); todo(); return; } if (paso >= ev.length) paso = 0; anim = setInterval(() => { if (paso >= ev.length) { para(); todo(); return; } paso++; todo(); }, 650); todo(); });
    mk("⟲ Reiniciar", () => { reinicia(); });
    const bC = mk("", () => { cerca = !cerca; todo(); });
    const dos = document.createElement("div"); dos.className = "dos-nr"; cont.appendChild(dos);
    const izq = document.createElement("div"), der = document.createElement("div"); dos.appendChild(izq); dos.appendChild(der);
    const r1 = document.createElement("div"); r1.className = "rotulo"; r1.innerHTML = "Carga frente a flecha del centro"; izq.appendChild(r1);
    const cA = document.createElement("canvas"); izq.appendChild(cA);
    const r2 = document.createElement("div"); r2.className = "rotulo"; r2.innerHTML = "Residuo |<i>R</i>| en cada iteración (escala logarítmica)"; der.appendChild(r2);
    const cB = document.createElement("canvas"); der.appendChild(cB);
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);
    function para() { if (anim) { clearInterval(anim); anim = null; } }
    function calcula() {
      ev = []; let w = 0;
      for (let i = 1; i <= ninc; i++) {
        const F = C.F * i / ninc; let j = 0;
        while (j < 60) {
          const Ra = F - f(w), wb = w + Ra / kt(w), Rb = F - f(wb); j++;
          const conv = Math.abs(Rb) <= tol * F;
          ev.push({ i, j, F, wa: w, wb, Ra, Rb, conv }); w = wb;
          if (conv) break;
        }
      }
    }
    function reinicia() { para(); paso = 0; calcula(); todo(); }

    function dibuja() {
      const ink = tinta(), vis = ev.slice(0, paso), act = vis.length ? vis[vis.length - 1] : null;
      const incAct = act ? (act.conv && act.i < ninc ? act.i + 1 : act.i) : 1;
      // --- curva carga–flecha
      const { g, w } = lienzo(cA, izq, 290), m = { l: 52, r: 12, t: 10, b: 40 }, W = w - m.l - m.r, H = 290 - m.t - m.b;
      let xmax = 45;
      if (!cerca) vis.filter(e => e.i === (act ? act.i : 1)).forEach(e => { xmax = Math.max(xmax, e.wb * 1.06); });
      const ymax = 1.3 * C.F;
      const A = ejes(g, m, W, H, [0, xmax], [0, ymax], marcas(0, xmax, 6), marcas(0, ymax, 5), "flecha del centro w (mm)", "carga (N)", ink);
      g.save(); g.beginPath(); g.rect(m.l, m.t - 6, W + 2, H + 6); g.clip();
      // niveles de carga de los incrementos
      for (let i = 1; i <= ninc; i++) {
        const F = C.F * i / ninc, cur = i === incAct;
        g.strokeStyle = MOR; g.globalAlpha = cur ? 0.8 : 0.22; g.lineWidth = cur ? 1.6 : 1; g.setLineDash([5, 4]);
        g.beginPath(); g.moveTo(m.l, A.Y(F)); g.lineTo(m.l + W, A.Y(F)); g.stroke(); g.setLineDash([]);
      }
      g.globalAlpha = 1;
      // curva (el programa no la conoce) y puntos de Ansys
      g.strokeStyle = ink; g.globalAlpha = 0.5; g.lineWidth = 2;
      g.beginPath(); for (let k = 0; k <= 300; k++) { const x = k / 300 * xmax; k ? g.lineTo(A.X(x), A.Y(f(x))) : g.moveTo(A.X(x), A.Y(f(x))); } g.stroke();
      g.globalAlpha = 0.35; g.fillStyle = ink; C.ansys_w.forEach((x, k) => { if (x <= xmax) { g.beginPath(); g.arc(A.X(x), A.Y(C.ansys_P[k]), 1.8, 0, 7); g.fill(); } });
      g.globalAlpha = 1;
      // recta lineal (pendiente inicial)
      g.strokeStyle = AZUL; g.globalAlpha = 0.35; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(A.X(0), A.Y(0)); g.lineTo(A.X(xmax), A.Y(C.k * xmax)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      // iteraciones
      vis.forEach(e => {
        const actual = act && e.i === act.i;
        g.globalAlpha = actual ? 1 : 0.25;
        g.strokeStyle = NAR; g.lineWidth = 1.8; g.beginPath(); g.moveTo(A.X(e.wa), A.Y(f(e.wa))); g.lineTo(A.X(e.wb), A.Y(e.F)); g.stroke();
        g.strokeStyle = ROJO; g.lineWidth = 2.2; g.beginPath(); g.moveTo(A.X(e.wb), A.Y(e.F)); g.lineTo(A.X(e.wb), A.Y(f(e.wb))); g.stroke();
        g.fillStyle = e.conv ? VERDE : ink; g.beginPath(); g.arc(A.X(e.wb), A.Y(Math.min(f(e.wb), ymax * 1.05)), e.conv ? 5 : 3, 0, 7); g.fill();
      });
      g.globalAlpha = 1; g.restore();
      // valor de la fuerza interna si se sale por arriba
      if (act && f(act.wb) > ymax) {
        g.fillStyle = ROJO; g.font = "12px sans-serif"; g.textAlign = act.wb > xmax * 0.7 ? "right" : "left";
        g.fillText("↑ fuerza interna " + fmtG(f(act.wb)) + " N", A.X(act.wb) + (act.wb > xmax * 0.7 ? -6 : 6), m.t + 10);
      }
      g.fillStyle = MOR; g.font = "11px sans-serif"; g.textAlign = "right"; g.fillText("carga del incremento", m.l + W - 2, A.Y(C.F * incAct / ninc) - 4);
      g.fillStyle = AZUL; g.globalAlpha = 0.7; g.textAlign = "left"; g.fillText("lineal", A.X(Math.min(xmax * 0.6, ymax / C.k * 0.9)) + 4, A.Y(C.k * Math.min(xmax * 0.6, ymax / C.k * 0.9)) + 12); g.globalAlpha = 1;
      // --- residuo
      const L2 = lienzo(cB, der, 290), g2 = L2.g, m2 = { l: 46, r: 10, t: 10, b: 40 }, W2 = L2.w - m2.l - m2.r, H2 = 290 - m2.t - m2.b;
      const nmax = Math.max(15, ev.length), lr = [-3, 9];
      const B = ejes(g2, m2, W2, H2, [0, nmax], lr, marcas(0, nmax, 6), [-3, 0, 3, 6, 9], "iteración (acumulada)", "|R| (N)", ink, v => fmt(v, 0), v => "10" + String(v).split("").map(c => SUP[c]).join(""));
      const YL = v => B.Y(Math.max(lr[0], Math.min(lr[1], Math.log10(Math.max(Math.abs(v), 1e-9)))));
      // tolerancia de cada incremento
      g2.strokeStyle = VERDE; g2.setLineDash([4, 4]); g2.lineWidth = 1.4; g2.beginPath();
      ev.forEach((e, k) => { const y = YL(tol * e.F); k ? g2.lineTo(B.X(k + 0.5), y) : g2.moveTo(B.X(0.5), y); g2.lineTo(B.X(k + 1.5), y); }); g2.stroke(); g2.setLineDash([]);
      g2.fillStyle = VERDE; g2.font = "11px sans-serif"; g2.textAlign = "right"; g2.fillText("tolerancia", m2.l + W2, YL(tol * C.F) - 4);
      g2.strokeStyle = ROJO; g2.lineWidth = 1.6; g2.beginPath();
      vis.forEach((e, k) => { const p = [B.X(k + 1), YL(e.Rb)]; (k && vis[k - 1].i === e.i) ? g2.lineTo(...p) : g2.moveTo(...p); }); g2.stroke();
      vis.forEach((e, k) => { g2.fillStyle = e.conv ? VERDE : ROJO; g2.beginPath(); g2.arc(B.X(k + 1), YL(e.Rb), e.conv ? 4.5 : 3, 0, 7); g2.fill(); });
      return act;
    }

    function todo() {
      const act = dibuja();
      nv.textContent = ninc;
      bt.forEach(([v, b]) => b.classList.toggle("on", v === tol));
      bRes.textContent = anim ? "■ Parar" : "▶ Resolver";
      bC.textContent = cerca ? "Ver todo el recorrido" : "🔍 Ver de cerca (0–45 mm)";
      bSig.disabled = paso >= ev.length;
      const total = ev.length, fin = paso >= total && total > 0;
      if (!act) {
        lect.innerHTML = `${ninc} incremento${ninc > 1 ? "s" : ""} de ${fmt(C.F / ninc, 0)} N · tolerancia ${fmtG(tol * C.F / ninc)} N en el primero`;
        nota.innerHTML = "La curva gris es la respuesta de la barra, que el programa no conoce: solo sabe calcular, para una flecha dada, la fuerza interna y la pendiente (rigidez tangente). Pulsa «Siguiente iteración».";
        return;
      }
      lect.innerHTML = `Incremento ${act.i} de ${ninc} (carga ${fmt(act.F, 0)} N) · iteración ${act.j} · flecha <b>${fmt(act.wb, act.wb < 100 ? 2 : 0)} mm</b> · residuo |R| = <b style="color:${act.conv ? VERDE : ROJO}">${fmtG(Math.abs(act.Rb))} N</b> (tolerancia ${fmtG(tol * act.F)} N)`
        + ` · iteraciones en total: <b>${paso}</b>`;
      let n;
      if (fin) {
        const por = []; for (let i = 1; i <= ninc; i++) por.push(ev.filter(e => e.i === i).length);
        n = `Terminado: <b>${total} iteraciones</b>${ninc > 1 ? " (" + por.join(" · ") + ")" : ""} y flecha final ${fmt(act.wb, 2)} mm. `
          + (ninc === 1 ? "Con un solo incremento solo sale el último punto. Prueba con 10: más iteraciones en total, pero ninguna se va tan lejos y sale la curva entera."
            : `El primero necesita ${por[0]} iteraciones, porque arranca de la barra recta; los demás arrancan del anterior, ya cerca de la solución, y se cierran en ${Math.min(...por.slice(1)) === Math.max(...por.slice(1)) ? Math.min(...por.slice(1)) : Math.min(...por.slice(1)) + " a " + Math.max(...por.slice(1))}. Los puntos verdes dibujan la curva.`)
          + ` <span style="opacity:.75">(Ansys, con la barra completa: ${C.ansys_it_1} iteraciones con un incremento y ${C.ansys_it_10.reduce((a, b) => a + b, 0)} con diez; aquí, un modelo de un solo grado de libertad con la misma curva.)</span>`;
        if (tol >= 0.1) n += " Ojo: con una tolerancia tan holgada da por bueno un punto que no está del todo en equilibrio.";
      } else if (act.i === 1 && act.j === 1) n = `Primera iteración: parte de la barra recta, con su rigidez lineal (azul). ${ninc === 1 ? "Da exactamente el cálculo lineal: <b>" + fmt(act.wb, 0) + " mm</b>, casi tan larga como la barra." : "Es el cálculo lineal con la carga de este incremento."} Con esa flecha, la fuerza interna es enorme y el residuo se dispara.`;
      else if (act.conv) n = `Residuo menor que la tolerancia: hay equilibrio en el incremento ${act.i} (punto verde). ${act.i < ninc ? "El siguiente incremento arranca de aquí." : ""}`;
      else n = "Con la flecha de esta iteración, la fuerza interna no equilibra la carga: lo que falta es el residuo (rojo). Newton corrige con la pendiente de la curva en ese punto, la rigidez tangente (naranja), y repite.";
      nota.innerHTML = n;
    }
    const vivo = () => { if (cont.isConnected) todo(); };
    window.addEventListener("resize", vivo);
    new MutationObserver(() => { vivo(); setTimeout(vivo, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    reinicia();
    return para;
  }

  // =================================================================== 2) Punto límite
  function pestLimite(cont, B) {
    let modo = "fuerza", k = 0, anim = null;
    const S = {
      fuerza: { u: B.fuerza_u, F: B.fuerza_F, t: "Imponer la fuerza", col: ROJO },
      desp: { u: B.desp_u, F: B.desp_F, t: "Imponer el desplazamiento", col: AZUL },
      arco: { u: B.arco_u, F: B.arco_F, t: "Longitud de arco", col: VERDE },
    };
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const bm = Object.keys(S).map(kk => { const b = document.createElement("button"); b.textContent = S[kk].t; b.onclick = () => { modo = kk; arranca(); }; ctl.appendChild(b); return [kk, b]; });
    const ctl2 = document.createElement("div"); ctl2.className = "ctl"; cont.appendChild(ctl2);
    const bA = document.createElement("button"); ctl2.appendChild(bA);
    bA.onclick = () => { if (anim) { para(); todo(); } else arranca(); };
    const l = document.createElement("label"); l.innerHTML = 'Incremento: <input type="range" min="0" max="10" step="1" value="0">'; ctl2.appendChild(l);
    const sl = l.querySelector("input"); sl.oninput = () => { para(); k = +sl.value; todo(); };
    const c = document.createElement("canvas"); cont.appendChild(c);
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);
    function para() { if (anim) { cancelAnimationFrame(anim); anim = null; } }
    function arranca() {
      para(); const s = S[modo], n = s.u.length, t0 = performance.now(), dur = modo === "fuerza" ? 5000 : 4500;
      sl.max = n - 1;
      const paso = t => { k = Math.min(n - 1, Math.round((t - t0) / dur * (n - 1))); todo(); if (k < n - 1) anim = requestAnimationFrame(paso); else { anim = null; todo(); } };
      anim = requestAnimationFrame(paso);
    }
    // donde la curva de desplazamiento impuesto vuelve a alcanzar la fuerza máxima (tras el mínimo): el salto
    const uSalto = (() => { for (let i = 1; i < B.desp_u.length; i++) if (B.desp_u[i] > B.u2 && B.desp_F[i] >= B.F1) { const a = i - 1, t = (B.F1 - B.desp_F[a]) / (B.desp_F[i] - B.desp_F[a]); return B.desp_u[a] + t * (B.desp_u[i] - B.desp_u[a]); } return 1; })();

    function dibuja() {
      const ink = tinta(), s = S[modo], alto = 300;
      const { g, w } = lienzo(c, cont, alto), m = { l: 52, r: 14, t: 12, b: 40 }, W = w - m.l - m.r, H = alto - m.t - m.b;
      const xr = [0, 1.05], yr = [0, 0.3];
      const A = ejes(g, m, W, H, xr, yr, [0, 0.2, 0.4, 0.6, 0.8, 1], [0, 0.1, 0.2, 0.3], "recorrido del émbolo (mm)", "fuerza (N)", ink, v => fmt(v, 1), v => fmt(v, 1));
      g.save(); g.beginPath(); g.rect(m.l, m.t - 6, W + 2, H + 6); g.clip();
      // la curva completa, de referencia
      g.strokeStyle = ink; g.globalAlpha = 0.2; g.lineWidth = 6; g.lineJoin = "round";
      g.beginPath(); B.desp_u.forEach((u, i) => i ? g.lineTo(A.X(u), A.Y(B.desp_F[i])) : g.moveTo(A.X(u), A.Y(B.desp_F[i]))); g.stroke(); g.globalAlpha = 1;
      // máximo y mínimo
      [[B.u1, B.F1, "máximo (punto límite)"], [B.u2, B.F2, "mínimo"]].forEach(([u, F, t], i) => {
        g.fillStyle = "#f2c200"; g.strokeStyle = ink; g.lineWidth = 1; g.beginPath(); g.arc(A.X(u), A.Y(F), 5, 0, 7); g.fill(); g.stroke();
        g.fillStyle = ink; g.font = "11px sans-serif"; g.textAlign = "center"; g.fillText(t, A.X(u), A.Y(F) + (i ? 18 : -10));
      });
      const n = Math.min(k, s.u.length - 1), u = s.u[n], F = s.F[n];
      // guía del control: horizontal (fuerza), vertical (desplazamiento), arco (longitud de arco)
      g.strokeStyle = s.col; g.globalAlpha = 0.55; g.lineWidth = 1.4; g.setLineDash([5, 4]);
      if (modo === "fuerza") { g.beginPath(); g.moveTo(m.l, A.Y(F)); g.lineTo(m.l + W, A.Y(F)); g.stroke(); }
      else if (modo === "desp") { g.beginPath(); g.moveTo(A.X(u), m.t); g.lineTo(A.X(u), m.t + H); g.stroke(); }
      else if (n > 0) { const p = [A.X(s.u[n - 1]), A.Y(s.F[n - 1])], q = [A.X(u), A.Y(F)], r = Math.hypot(q[0] - p[0], q[1] - p[1]); g.setLineDash([]); g.globalAlpha = 0.9; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], r, 0, 2 * Math.PI); g.stroke(); }
      g.setLineDash([]); g.globalAlpha = 1;
      // puntos calculados
      g.fillStyle = s.col;
      for (let i = 0; i <= n; i++) { g.beginPath(); g.arc(A.X(s.u[i]), A.Y(s.F[i]), i === n ? 5 : 2.4, 0, 7); g.fill(); }
      // el salto, cuando la fuerza impuesta llega al máximo
      if (modo === "fuerza" && n === s.u.length - 1) {
        g.strokeStyle = ROJO; g.fillStyle = ROJO; g.lineWidth = 2; g.setLineDash([6, 4]);
        const y = A.Y(F), x0 = A.X(u) + 8, x1 = A.X(uSalto) - 4;
        g.beginPath(); g.moveTo(x0, y); g.lineTo(x1 - 8, y); g.stroke(); g.setLineDash([]);
        g.beginPath(); g.moveTo(x1, y); g.lineTo(x1 - 11, y - 6); g.lineTo(x1 - 11, y + 6); g.fill();
        g.font = "12px sans-serif"; g.textAlign = "center"; g.fillText("la pieza real salta (clic); el cálculo, no", (x0 + x1) / 2, y - 8);
      }
      g.restore();
      // contacto con la placa
      g.fillStyle = ink; g.globalAlpha = 0.6; g.font = "11px sans-serif"; g.textAlign = "right"; g.fillText("toca la placa ↑", A.X(1.0), m.t + 12); g.globalAlpha = 1;
      return { n, u, F, N: s.u.length };
    }
    function todo() {
      const R = dibuja();
      bm.forEach(([kk, b]) => b.classList.toggle("on", kk === modo));
      bA.textContent = anim ? "■ Parar" : "▶ Calcular otra vez";
      sl.max = R.N - 1; sl.value = R.n;
      lect.innerHTML = `${S[modo].t}: incremento ${R.n} de ${R.N - 1} · recorrido ${fmt(R.u, 3)} mm · fuerza <b>${fmt(R.F, 3)} N</b>`
        + ` · máximo ${fmt(B.F1, 3)} N, mínimo ${fmt(B.F2, 3)} N (cae un ${fmt((1 - B.F2 / B.F1) * 100, 0)} %)`;
      const fin = R.n === R.N - 1;
      if (modo === "fuerza") nota.innerHTML = fin
        ? `Se para en ${fmt(R.F, 3)} N con el émbolo a ${fmt(R.u, 2)} mm. Pasado el máximo no hay equilibrio cerca con más fuerza: el programa reduce el incremento una y otra vez (los últimos puntos se amontonan) y no pasa. De la rama que baja no dice nada. Que no converja aquí no es un error: es el límite de la pieza.`
        : "La fuerza sube por escalones (línea roja) y el punto de equilibrio sigue la curva hacia el máximo.";
      else if (modo === "desp") nota.innerHTML = fin
        ? "Cada posición del émbolo tiene su fuerza, así que se recorre también la rama que baja: la fuerza cae más de un 40 % y solo vuelve a subir cuando el émbolo toca la placa."
        : "Se impone el recorrido (línea azul) y se calcula la fuerza que hace falta: la línea vertical corta a la curva en un solo punto, también después del máximo.";
      else nota.innerHTML = fin
        ? "La longitud de arco avanza un tramo de la propia curva en cada incremento, suba o baje, y da la misma curva que el desplazamiento impuesto: si no coincidieran, uno de los dos no estaría bien convergido."
        : "En cada incremento no se fija ni la fuerza ni el desplazamiento, sino la distancia recorrida sobre la curva (el arco verde, centrado en el punto anterior).";
    }
    const vivo = () => { if (cont.isConnected) todo(); };
    window.addEventListener("resize", vivo);
    new MutationObserver(() => { vivo(); setTimeout(vivo, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    arranca();
    return para;
  }

  function arrancaTodo() {
    document.querySelectorAll('.mef-int[data-widget="newton"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; newton(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancaTodo); else arrancaTodo();
})();
