// Figura interactiva: el tamaño de los modelos de EF frente al año (ficha T0, historia).
// Datos: interactivos/datos/historia.json, generado por fuente-latex\apuntes-mef\calc\t0_historia.py
// (los mismos puntos y fuentes que la figura T0-gdl de la ficha y los hitos de la línea de tiempo).
// Gráfica semilogarítmica gdl–año; deslizador de año con lectura interpolada (en escala log) de la
// envolvente de cada serie; comparación con un modelo de las prácticas; hitos en una tira debajo.
// Uso: <div class="mef-int" data-widget="historia"></div>
(function () {
  "use strict";
  const COL = { record: "#d62728", industria: "#1f77b4", pc: "#2ca02c" };
  const CALLE = { 1: "#2a3b5c", 2: "#6b8e23", 3: "#00a5c5", 4: "#d60093" };
  const tinta = () => getComputedStyle(document.body).color || "#222";
  const fmtN = n => {
    if (n < 1e4) return Math.round(n).toLocaleString("es-ES");
    const e = Math.floor(Math.log10(n)), m = n / Math.pow(10, e);
    const pal = { 4: "decenas de miles", 5: "cientos de miles", 6: "millones", 7: "decenas de millones",
                  8: "cientos de millones", 9: "miles de millones", 10: "decenas de miles de millones",
                  11: "cientos de miles de millones", 12: "billones" };
    return `${m.toLocaleString("es-ES", { maximumFractionDigits: 1 })}·10<sup>${e}</sup> (${pal[e] || ""})`;
  };
  const css = `
  .mef-int{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-int canvas{width:100%;display:block;touch-action:none}
  .mef-int .ctl{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:6px 0}
  .mef-int .ctl label{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .mef-int input[type=range]{width:220px}
  .mef-int button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-int button.on{background:rgba(31,119,180,.18);border-color:#1f77b4}
  .mef-int .lectura{font-variant-numeric:tabular-nums;margin:6px 0;line-height:1.45}
  .mef-int .nota{opacity:.9;font-size:.92em;min-height:3.2em;margin-top:4px;border-left:3px solid rgba(128,128,128,.4);padding-left:8px}`;
  if (!document.getElementById("mef-int-css-his")) { const s = document.createElement("style"); s.id = "mef-int-css-his"; s.textContent = css; document.head.appendChild(s); }

  function historia(cont, D) {
    let anio = 1960, sel = null, ref = 0;
    const series = D.series, puntos = D.puntos, hitos = D.hitos.filter(h => h.anio >= D.ejes.x0), refs = D.referencias;
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const l = document.createElement("label");
    l.innerHTML = `Año: <input type="range" min="${D.ejes.x0}" max="${D.ejes.x1}" step="1" value="${anio}"> <b style="min-width:3em;display:inline-block"></b>`;
    ctl.appendChild(l);
    const sl = l.querySelector("input"), ov = l.querySelector("b");
    sl.oninput = () => { anio = +sl.value; sel = null; todo(); };
    const ctl2 = document.createElement("div"); ctl2.className = "ctl"; cont.appendChild(ctl2);
    ctl2.insertAdjacentHTML("beforeend", "<span>Comparar con:</span>");
    const bR = refs.map((r, k) => { const b = document.createElement("button"); b.textContent = r.nombre; b.onclick = () => { ref = k; todo(); }; ctl2.appendChild(b); return b; });
    const c = document.createElement("canvas"); cont.appendChild(c);
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);
    let geo = null;

    // envolvente de una serie en escala log, interpolada entre sus puntos (sin extrapolar)
    function valor(serie, a) {
      const p = puntos.filter(q => q.serie === serie).sort((u, v) => u.anio - v.anio);
      if (!p.length || a < p[0].anio) return null;
      for (let i = 0; i < p.length - 1; i++) {
        if (a <= p[i + 1].anio) {
          const t = (a - p[i].anio) / (p[i + 1].anio - p[i].anio);
          return Math.pow(10, Math.log10(p[i].gdl) * (1 - t) + Math.log10(p[i + 1].gdl) * t);
        }
      }
      return a - p[p.length - 1].anio <= 2 ? p[p.length - 1].gdl : null;
    }

    function dibuja() {
      const ink = tinta(), w = cont.clientWidth - 28, movil = w < 560, alto = movil ? 420 : 400, r = window.devicePixelRatio || 1;
      c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
      const m = { l: 52, r: 14, t: 14, b: 110 }, W = w - m.l - m.r, H = alto - m.t - m.b;
      const { x0, x1, y0, y1 } = D.ejes;
      const X = a => m.l + (a - x0) / (x1 - x0) * W, Y = n => m.t + H - (Math.log10(n) - y0) / (y1 - y0) * H;
      geo = { X, Y, m, W, H };
      g.font = "11px sans-serif"; g.lineWidth = 1;
      // rejilla
      for (let e = y0; e <= y1; e++) {
        g.strokeStyle = ink; g.globalAlpha = e % 3 === 0 ? 0.22 : 0.09;
        g.beginPath(); g.moveTo(m.l, Y(Math.pow(10, e))); g.lineTo(m.l + W, Y(Math.pow(10, e))); g.stroke();
        g.globalAlpha = 0.75; g.fillStyle = ink; g.textAlign = "right";
        if (e % (movil ? 2 : 1) === 0) g.fillText("10" + String(e).split("").map(d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]).join(""), m.l - 5, Y(Math.pow(10, e)) + 4);
      }
      for (let a = Math.ceil(x0 / 10) * 10; a <= x1; a += 10) {
        g.globalAlpha = 0.12; g.beginPath(); g.moveTo(X(a), m.t); g.lineTo(X(a), m.t + H); g.stroke();
        g.globalAlpha = 0.75; g.textAlign = "center"; g.fillText(a, X(a), m.t + H + 14);
      }
      g.globalAlpha = 1;
      g.save(); g.translate(13, m.t + H / 2); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.fillText("grados de libertad", 0, 0); g.restore();
      // referencia (modelo de las prácticas): línea horizontal
      const R = refs[ref];
      g.strokeStyle = "#e8710a"; g.setLineDash([6, 4]); g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(m.l, Y(R.gdl)); g.lineTo(m.l + W, Y(R.gdl)); g.stroke(); g.setLineDash([]);
      g.fillStyle = "#e8710a"; g.textAlign = "left"; g.fillText(R.nombre, m.l + 4, Y(R.gdl) - 5);
      // series: líneas y puntos
      series.forEach(s => {
        const p = puntos.filter(q => q.serie === s.id).sort((u, v) => u.anio - v.anio);
        g.strokeStyle = COL[s.id]; g.globalAlpha = 0.45; g.lineWidth = 2;
        g.beginPath(); p.forEach((q, i) => i ? g.lineTo(X(q.anio), Y(q.gdl)) : g.moveTo(X(q.anio), Y(q.gdl))); g.stroke(); g.globalAlpha = 1;
        p.forEach(q => { g.fillStyle = COL[s.id]; g.beginPath(); g.arc(X(q.anio), Y(q.gdl), q === sel ? 7 : 4.5, 0, 2 * Math.PI); g.fill(); });
      });
      // leyenda
      let lx = m.l + 8; g.font = "11px sans-serif";
      series.forEach(s => { g.fillStyle = COL[s.id]; g.beginPath(); g.arc(lx + 4, m.t + 10, 4.5, 0, 2 * Math.PI); g.fill(); g.fillStyle = ink; g.textAlign = "left"; g.fillText(s.nombre, lx + 12, m.t + 14); lx += g.measureText(s.nombre).width + 30; });
      // cursor de año
      g.strokeStyle = ink; g.globalAlpha = 0.6; g.lineWidth = 1.2; g.beginPath(); g.moveTo(X(anio), m.t); g.lineTo(X(anio), m.t + H); g.stroke(); g.globalAlpha = 1;
      series.forEach(s => { const v = valor(s.id, anio); if (v) { g.strokeStyle = COL[s.id]; g.lineWidth = 2; g.beginPath(); g.arc(X(anio), Y(v), 6, 0, 2 * Math.PI); g.stroke(); } });
      // tira de hitos
      const yt = m.t + H + 30;
      g.font = "10px sans-serif"; g.textAlign = "left"; g.fillStyle = ink; g.globalAlpha = 0.7; g.fillText("hitos", 4, yt + 4); g.globalAlpha = 1;
      [3, 4].forEach((cl, k) => {
        const y = yt + k * 16;
        g.strokeStyle = CALLE[cl]; g.globalAlpha = 0.35; g.beginPath(); g.moveTo(m.l, y); g.lineTo(m.l + W, y); g.stroke(); g.globalAlpha = 1;
        hitos.filter(h => h.calle === cl).forEach(h => { h._x = X(h.anio); h._y = y; g.fillStyle = CALLE[cl]; g.beginPath(); g.arc(h._x, y, h === sel ? 6 : 3.5, 0, 2 * Math.PI); g.fill(); });
      });
      g.globalAlpha = 0.7; g.fillStyle = ink; g.fillText("matrices y MEF", m.l + W - 80, yt - 4); g.fillText("ordenadores y programas", m.l + W - 128, yt + 28); g.globalAlpha = 1;
      // hito más cercano al año (si no hay selección): nombre bajo la tira
      const cerca = sel && sel.texto ? sel : hitos.reduce((b, h) => Math.abs(h.anio - anio) < Math.abs(b.anio - anio) ? h : b, hitos[0]);
      if (cerca && Math.abs(cerca.anio - anio) <= 3) { g.fillStyle = ink; g.textAlign = "center"; g.font = "11px sans-serif"; g.fillText(`${cerca.anio}: ${cerca.texto}`, Math.min(Math.max(X(cerca.anio), m.l + 140), m.l + W - 140), yt + 52); }
    }

    function todo() {
      ov.textContent = anio;
      bR.forEach((b, k) => b.classList.toggle("on", k === ref));
      dibuja();
      const R = refs[ref], vi = valor("industria", anio), vr = valor("record", anio);
      let s = `<b>${anio}</b> · `;
      s += vi ? `modelo grande de la industria: unos ${fmtN(vi)} gdl` : "todavía no hay modelos de EF en la industria";
      if (vr) s += ` · récord: unos ${fmtN(vr)} gdl`;
      s += `<br>${R.nombre}: ${fmtN(R.gdl)} gdl → `;
      if (!vi) s += "nadie habría podido calcularlo.";
      else if (vi >= R.gdl) s += `cabía en un modelo grande de la época (unas ${fmtN(vi / R.gdl).replace(/ \(.*\)/, "")} veces).`;
      else s += `era unas ${fmtN(R.gdl / vi).replace(/ \(.*\)/, "")} veces más grande que los modelos grandes de la época.`;
      lect.innerHTML = s;
      if (sel && sel.gdl) nota.innerHTML = `<b>${sel.anio} · ${fmtN(sel.gdl)} gdl.</b> ${sel.que} <i>Fuente: ${sel.fuente}.</i>`;
      else if (sel) nota.innerHTML = `<b>${sel.anio}.</b> ${sel.texto}`;
      else nota.innerHTML = "Mueve el año, o toca un punto o un hito para ver qué es y de dónde sale. Las cifras son órdenes de magnitud: el «modelo grande de la industria» es lo que se resolvía en un cálculo corriente de una empresa puntera, no un récord.";
    }

    function elige(ev) {
      if (!geo) return;
      const b = c.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top;
      let mejor = null, d = 14;
      puntos.forEach(q => { const dd = Math.hypot(geo.X(q.anio) - x, geo.Y(q.gdl) - y); if (dd < d) { d = dd; mejor = q; } });
      hitos.forEach(h => { const dd = Math.hypot(h._x - x, h._y - y); if (dd < d) { d = dd; mejor = h; } });
      if (mejor) { sel = mejor; anio = mejor.anio; sl.value = anio; todo(); }
      else if (x > geo.m.l && x < geo.m.l + geo.W) { anio = Math.round(D.ejes.x0 + (x - geo.m.l) / geo.W * (D.ejes.x1 - D.ejes.x0)); sl.value = anio; sel = null; todo(); }
    }
    c.addEventListener("pointerdown", elige);
    window.addEventListener("resize", () => { if (cont.isConnected) todo(); });
    new MutationObserver(() => { todo(); setTimeout(todo, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    todo();
  }

  function arranca() {
    const els = [...document.querySelectorAll('.mef-int[data-widget="historia"]')].filter(el => !el.dataset.listo);
    if (!els.length) return;
    els.forEach(el => el.dataset.listo = 1);
    const src = (document.currentScript && document.currentScript.src) || [...document.scripts].map(s => s.src).find(s => /historia\.js/.test(s));
    fetch(new URL("datos/historia.json", src)).then(r => r.json()).then(D => els.forEach(el => historia(el, D)))
      .catch(e => els.forEach(el => el.textContent = "No se pudieron cargar los datos de la figura (" + e + ")."));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
