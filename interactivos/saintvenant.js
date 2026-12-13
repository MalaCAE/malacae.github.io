// Figura interactiva: el principio de Saint-Venant.
// Barra plana L = 8b empotrada a la izquierda; la misma fuerza F en el extremo derecho, en un punto o repartida.
// σx/(F/b) calculado con MEF (P2, tensión plana) para el vídeo «saint-venant»: datos/saintvenant.json,
// generado por datos-gen/saintvenant.py. Segunda vista: el eje de la práctica 8 (SolidWorks), fuerza en un
// punto (A1) frente a carga remota rígida (A3), por la generatriz superior hasta el hombro.
// Uso: <div class="mef-int" data-widget="saintvenant"></div>
(function () {
  "use strict";
  const SCRIPT = document.currentScript ? document.currentScript.src : "";
  const BASE = SCRIPT.slice(0, SCRIPT.lastIndexOf("/") + 1);
  const AZUL = "#1f77b4", NAR = "#e8710a", VERDE = "#2ca02c", MOR = "#9467bd", ROJO = "#d62728";
  const fmt = (x, d = 1) => (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  const tinta = () => getComputedStyle(document.body).color || "#222";
  const oscuro = () => { const m = (getComputedStyle(document.body).backgroundColor || "").match(/\d+/g); return m ? (+m[0] + +m[1] + +m[2]) / 3 < 100 : false; };

  const css = `
  .mef-int{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-int canvas{width:100%;display:block;touch-action:none}
  .mef-int .ctl{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:6px 0}
  .mef-int button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-int button.on{background:rgba(31,119,180,.18);border-color:#1f77b4}
  .mef-int .lectura{font-variant-numeric:tabular-nums;text-align:center;margin:4px 0}
  .mef-int .nota{opacity:.85;font-size:.92em;text-align:center;min-height:2.6em;margin-top:4px}
  .mef-int .cargando{opacity:.6;text-align:center;padding:2em}`;
  if (!document.getElementById("mef-int-css-sv")) {
    const s = document.createElement("style"); s.id = "mef-int-css-sv"; s.textContent = css; document.head.appendChild(s);
  }
  // mapa divergente centrado en F/b: azul por debajo, naranja y rojo por encima
  function color(v, neutro) {
    const mezcla = (a, b, t) => a.map((x, k) => Math.round(x + (b[k] - x) * t));
    const AZ = [31, 92, 160], AZ2 = [60, 30, 110], NA = [240, 140, 40], RO = [170, 20, 30];
    let c;
    if (v >= 1) c = v <= 2 ? mezcla(neutro, NA, v - 1) : mezcla(NA, RO, Math.min(1, (v - 2) / 4));
    else c = v >= 0 ? mezcla(neutro, AZ, 1 - v) : mezcla(AZ, AZ2, Math.min(1, -v));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }

  let datos = null;
  const carga = () => datos || (datos = fetch(BASE + "datos/saintvenant.json").then(r => r.json()));
  function saintvenant(cont) {
    cont.innerHTML = '<div class="cargando">Cargando…</div>';
    let hecho = false;
    const ya = () => { if (hecho) return; hecho = true; carga().then(D => monta(cont, D)).catch(e => { cont.innerHTML = '<div class="cargando">No se pudieron cargar los datos.</div>'; console.error(e); }); };
    if ("IntersectionObserver" in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); ya(); } }, { rootMargin: "400px" }); io.observe(cont); }
    setTimeout(ya, 2500);
  }

  function monta(cont, D) {
    cont.innerHTML = "";
    const Bd = D.barra, E = D.eje, nx = Bd.x.length, ny = Bd.y.length, L = Bd.L;
    let vista = "barra", ic = Bd.x.findIndex(x => x >= 7.5 - 1e-6), arr = false, cache = null;
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const bV = [["barra", "Barra: punto o repartida"], ["eje", "El eje del vídeo (SolidWorks)"]].map(([k, t]) => {
      const b = document.createElement("button"); b.textContent = t; b.onclick = () => { vista = k; todo(); }; ctl.appendChild(b); return [k, b];
    });
    const c = document.createElement("canvas"); cont.appendChild(c);
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);
    let G = null;

    // ------------------------------------------------------------------ vista 1: la barra
    function geometria(w) {
      const movil = w < 560, ml = 26, mr = 30, Wb = w - ml - mr, hb = Wb / L, gap = 30;
      const y1 = 22, y2 = y1 + hb + gap, yF = y2 + hb + 26;
      const hP = movil ? 210 : 190;
      return { movil, ml, Wb, hb, y1, y2, yF, hP, alto: yF + hP + 8, X: x => ml + x / L * Wb };
    }
    function pintaBarras(w, h) {   // mapa de colores en un lienzo aparte (se rehace al cambiar tamaño o tema)
      const r = window.devicePixelRatio || 1, off = document.createElement("canvas");
      off.width = w * r; off.height = h * r; const g = off.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
      const neutro = oscuro() ? [70, 70, 70] : [236, 236, 236];
      [[G.y1, Bd.punto], [G.y2, Bd.repartida]].forEach(([y0, campo]) => {
        for (let i = 0; i < nx; i++) {
          const xa = i ? (Bd.x[i - 1] + Bd.x[i]) / 2 : 0, xb = i < nx - 1 ? (Bd.x[i] + Bd.x[i + 1]) / 2 : L;
          const X0 = Math.floor(G.X(xa)), X1 = Math.ceil(G.X(xb));
          for (let j = 0; j < ny; j++) {
            const ya = j ? (Bd.y[j - 1] + Bd.y[j]) / 2 : 0, yb = j < ny - 1 ? (Bd.y[j] + Bd.y[j + 1]) / 2 : 1;
            g.fillStyle = color(campo[i][j] / 1000, neutro);
            g.fillRect(X0, y0 + (1 - yb) * G.hb, X1 - X0 + 0.5, (yb - ya) * G.hb + 0.5);
          }
        }
      });
      return off;
    }
    function flecha(g, x0, y0, x1, y1, col, ancho) {
      const Lf = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / Lf, uy = (y1 - y0) / Lf, cab = Math.min(9, Lf * 0.6);
      g.strokeStyle = col; g.fillStyle = col; g.lineWidth = ancho;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - ux * cab, y1 - uy * cab); g.stroke();
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - ux * cab - uy * cab * 0.5, y1 - uy * cab + ux * cab * 0.5); g.lineTo(x1 - ux * cab + uy * cab * 0.5, y1 - uy * cab - ux * cab * 0.5); g.fill();
    }
    function dibujaBarra() {
      const w = cont.clientWidth - 28; G = geometria(w);
      const r = window.devicePixelRatio || 1; c.width = w * r; c.height = G.alto * r; c.style.height = G.alto + "px";
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
      const ink = tinta(), clave = w + "|" + oscuro();
      if (!cache || cache.clave !== clave) cache = { clave, img: pintaBarras(w, G.alto) };
      g.drawImage(cache.img, 0, 0, w, G.alto);
      const x = Bd.x[ic], d = L - x;
      // contornos, empotramiento, cargas, rótulos
      [[G.y1, "fuerza en un punto", NAR], [G.y2, "la misma fuerza, repartida", AZUL]].forEach(([y0, t, col], k) => {
        g.strokeStyle = ink; g.globalAlpha = 0.6; g.lineWidth = 1; g.strokeRect(G.ml, y0, G.Wb, G.hb); g.globalAlpha = 1;
        g.strokeStyle = VERDE; g.lineWidth = 2; g.beginPath(); g.moveTo(G.ml - 1, y0 - 3); g.lineTo(G.ml - 1, y0 + G.hb + 3); g.stroke();
        for (let s = y0; s < y0 + G.hb; s += 7) { g.beginPath(); g.moveTo(G.ml - 1, s); g.lineTo(G.ml - 8, s + 6); g.stroke(); }
        g.fillStyle = col; g.font = "bold 12px sans-serif"; g.textAlign = "left"; g.fillText(t, G.ml, y0 - 6);
        const xe = G.ml + G.Wb;
        if (!k) flecha(g, xe + 2, y0 + G.hb / 2, xe + 26, y0 + G.hb / 2, MOR, 3);
        else for (let s = 0; s <= 4; s++) flecha(g, xe + 2, y0 + G.hb * (0.1 + 0.2 * s), xe + 14, y0 + G.hb * (0.1 + 0.2 * s), MOR, 1.5);
      });
      g.fillStyle = MOR; g.font = "12px sans-serif"; g.textAlign = "right"; g.fillText("F", G.ml + G.Wb + 26, G.y1 + G.hb / 2 - 7);
      // zona perturbada (diferencia > 5 % de F/b)
      g.fillStyle = ink; g.globalAlpha = 0.1; g.fillRect(G.X(L - Bd.d5), G.y1 - 2, G.X(L) - G.X(L - Bd.d5), G.y2 + G.hb + 2 - G.y1 + 2); g.globalAlpha = 1;
      // cota b
      g.strokeStyle = ink; g.fillStyle = ink; g.globalAlpha = 0.7; g.lineWidth = 1; g.font = "11px sans-serif"; g.textAlign = "center";
      const xb = G.X(L - Bd.d5); g.beginPath(); g.moveTo(xb, G.y2 + G.hb + 4); g.lineTo(xb, G.y2 + G.hb + 12); g.stroke();
      g.textAlign = "right"; g.fillText(`zona sombreada: difieren más de un 5 % (${fmt(Bd.d5, 2)} b)`, G.ml + G.Wb, G.y2 + G.hb + 22); g.globalAlpha = 1;
      // línea de corte (arrastrable)
      const X = G.X(x);
      g.strokeStyle = ink; g.lineWidth = 2; g.setLineDash([5, 3]); g.beginPath(); g.moveTo(X, G.y1 - 2); g.lineTo(X, G.y2 + G.hb + 2); g.stroke(); g.setLineDash([]);
      g.fillStyle = ink; g.beginPath(); g.arc(X, (G.y1 + G.hb + G.y2) / 2, 7, 0, 7); g.fill();
      g.fillStyle = oscuro() ? "#222" : "#fff"; g.font = "bold 10px sans-serif"; g.textAlign = "center"; g.fillText("↔", X, (G.y1 + G.hb + G.y2) / 2 + 4);
      // ---- perfiles en la sección y diferencia frente a la distancia
      const yP = G.yF, hP = G.hP - 34, mv = G.movil;
      const p1 = { l: G.ml + 30, t: yP, w: mv ? (w - G.ml - 40) * 0.45 : (w - G.ml - 40) * 0.42, h: hP };
      const p2 = { l: p1.l + p1.w + 50, t: yP, w: w - (p1.l + p1.w + 50) - 12, h: hP };
      // perfiles: horizontal σx/(F/b), vertical la altura de la sección
      const vmin = -0.5, vmax = 3, PX = v => p1.l + (Math.max(vmin, Math.min(vmax, v)) - vmin) / (vmax - vmin) * p1.w, PY = yy => p1.t + (1 - yy) * p1.h;
      g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 1; g.font = "11px sans-serif";
      g.globalAlpha = 0.12; [0, 1, 2, 3].forEach(v => { g.beginPath(); g.moveTo(PX(v), p1.t); g.lineTo(PX(v), p1.t + p1.h); g.stroke(); }); g.globalAlpha = 0.6;
      g.beginPath(); g.moveTo(p1.l, p1.t); g.lineTo(p1.l, p1.t + p1.h); g.lineTo(p1.l + p1.w, p1.t + p1.h); g.stroke();
      g.textAlign = "center"; [0, 1, 2, 3].forEach(v => g.fillText(fmt(v, 0), PX(v), p1.t + p1.h + 13));
      g.fillText("σx / (F/b) en el corte", p1.l + p1.w / 2, p1.t + p1.h + 27);
      g.textAlign = "right"; g.fillText("arriba", p1.l - 4, p1.t + 8); g.fillText("abajo", p1.l - 4, p1.t + p1.h);
      g.globalAlpha = 1;
      g.save(); g.beginPath(); g.rect(p1.l, p1.t - 4, p1.w + 4, p1.h + 8); g.clip();
      [[Bd.repartida, AZUL], [Bd.punto, NAR]].forEach(([campo, col]) => {
        g.strokeStyle = col; g.lineWidth = 2.2; g.beginPath();
        Bd.y.forEach((yy, j) => { const p = [PX(campo[ic][j] / 1000), PY(yy)]; j ? g.lineTo(...p) : g.moveTo(...p); }); g.stroke();
      });
      g.restore();
      const pk = Math.max(...Bd.punto[ic]) / 1000;
      if (pk > vmax) { g.fillStyle = NAR; g.textAlign = "right"; g.font = "bold 11px sans-serif"; g.fillText(`pico ${fmt(pk, 1)} →`, p1.l + p1.w, PY(0.5) - 6); }
      // diferencia máxima frente a la distancia al extremo (escala log)
      const dmax = 3, Dx = dd => p2.l + dd / dmax * p2.w, lo = -3, hi = 1.5, Dy = v => p2.t + (hi - Math.log10(Math.max(1e-3, v))) / (hi - lo) * p2.h;
      g.strokeStyle = ink; g.fillStyle = ink; g.globalAlpha = 0.12; [-3, -2, -1, 0, 1].forEach(e => { g.beginPath(); g.moveTo(p2.l, Dy(10 ** e)); g.lineTo(p2.l + p2.w, Dy(10 ** e)); g.stroke(); });
      g.globalAlpha = 0.6; g.beginPath(); g.moveTo(p2.l, p2.t); g.lineTo(p2.l, p2.t + p2.h); g.lineTo(p2.l + p2.w, p2.t + p2.h); g.stroke();
      g.textAlign = "right"; [[-2, "1 %"], [-1, "10 %"], [0, "100 %"], [1, "1000 %"]].forEach(([e, t]) => g.fillText(t, p2.l - 4, Dy(10 ** e) + 4));
      g.textAlign = "center"; [0, 1, 2, 3].forEach(v => g.fillText(fmt(v, 0) + (v ? " b" : ""), Dx(v), p2.t + p2.h + 13));
      g.fillText("distancia al extremo cargado", p2.l + p2.w / 2, p2.t + p2.h + 27); g.globalAlpha = 1;
      g.strokeStyle = VERDE; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(p2.l, Dy(0.05)); g.lineTo(p2.l + p2.w, Dy(0.05)); g.stroke(); g.setLineDash([]);
      g.fillStyle = VERDE; g.textAlign = "right"; g.fillText("5 %", p2.l + p2.w, Dy(0.05) - 4);
      g.strokeStyle = ROJO; g.lineWidth = 2; g.beginPath(); let pr = true;
      for (let i = nx - 1; i >= 0; i--) { const dd = L - Bd.x[i]; if (dd > dmax) break; const p = [Dx(dd), Dy(Bd.dif[i])]; pr ? g.moveTo(...p) : g.lineTo(...p); pr = false; } g.stroke();
      if (d <= dmax) { g.fillStyle = ROJO; g.beginPath(); g.arc(Dx(d), Dy(Bd.dif[ic]), 5, 0, 7); g.fill(); }
      g.fillStyle = ROJO; g.textAlign = "left"; g.font = "11px sans-serif"; g.fillText("diferencia máxima entre los perfiles", p2.l + 6, p2.t + 10);
      return { x, d, pk, dif: Bd.dif[ic] };
    }

    // ------------------------------------------------------------------ vista 2: el eje
    function dibujaEje() {
      const w = cont.clientWidth - 28, alto = 300, r = window.devicePixelRatio || 1;
      c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
      const ink = tinta(), C = E.curva, m = { l: 50, r: 12, t: 14, b: 44 }, W = w - m.l - m.r, H = alto - m.t - m.b;
      const x0 = 55, x1 = 80.5, X = x => m.l + (x - x0) / (x1 - x0) * W, Y = v => m.t + H - v / 100 * H;
      g.fillStyle = "#f2c200"; g.globalAlpha = 0.25; g.fillRect(X(E.xP - 0.6), m.t, X(E.xP + 0.6) - X(E.xP - 0.6), H); g.globalAlpha = 1;
      g.fillStyle = ink; g.globalAlpha = 0.08; g.fillRect(X(x0), m.t, X(70) - X(x0), H); g.globalAlpha = 1;
      g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 1; g.font = "11px sans-serif";
      g.globalAlpha = 0.12; [0, 20, 40, 60, 80, 100].forEach(v => { g.beginPath(); g.moveTo(m.l, Y(v)); g.lineTo(m.l + W, Y(v)); g.stroke(); });
      g.globalAlpha = 0.6; g.beginPath(); g.moveTo(m.l, m.t); g.lineTo(m.l, m.t + H); g.lineTo(m.l + W, m.t + H); g.stroke();
      g.textAlign = "right"; [0, 20, 40, 60, 80, 100].forEach(v => g.fillText(fmt(v, 0), m.l - 4, Y(v) + 4));
      g.textAlign = "center"; [55, 60, 65, 70, 75, 80].forEach(v => g.fillText(fmt(v, 0), X(v), m.t + H + 14));
      g.fillText("x a lo largo del eje (mm)", m.l + W / 2, m.t + H + 30);
      g.save(); g.translate(12, m.t + H / 2); g.rotate(-Math.PI / 2); g.fillText("σz, generatriz superior (MPa)", 0, 0); g.restore();
      g.globalAlpha = 0.8; g.textAlign = "center"; g.fillText("asiento de la rueda", (X(x0) + X(70)) / 2, m.t + 12); g.fillText("hombro", X(E.xP), m.t + 12); g.globalAlpha = 1;
      [[C.A1, NAR, "fuerza en un punto"], [C.A3, AZUL, "carga remota rígida"]].forEach(([v, col, t], k) => {
        g.strokeStyle = col; g.lineWidth = 2.2; g.beginPath(); C.x.forEach((xx, i) => i ? g.lineTo(X(xx), Y(v[i])) : g.moveTo(X(xx), Y(v[i]))); g.stroke();
        g.fillStyle = col; g.textAlign = "left"; g.font = "bold 11px sans-serif"; g.fillText(t, m.l + 8, m.t + 32 + 14 * k);
      });
      const pt = (x, v, col, t, dy) => { g.fillStyle = col; g.beginPath(); g.arc(X(x), Y(v), 4.5, 0, 7); g.fill(); g.font = "11px sans-serif"; g.textAlign = "left"; g.fillText(t, X(x) + 7, Y(v) + dy); };
      pt(70, E.sz70[0], NAR, fmt(E.sz70[0], 1), 12); pt(70, E.sz70[1], AZUL, fmt(E.sz70[1], 1), 4);
      pt(E.xP, E.szP[0], NAR, "", 0); pt(E.xP, E.szP[1], AZUL, `${fmt(E.szP[0], 1)} · ${fmt(E.szP[1], 1)}`, -8);
    }

    function todo() {
      bV.forEach(([k, b]) => b.classList.toggle("on", k === vista));
      if (vista === "eje") {
        dibujaEje(); c.style.cursor = "default";
        lect.innerHTML = `Misma fuerza (${fmt(E.F, 0)} N), mismas reacciones. En el borde de la rueda (x = 70 mm): <b>${fmt(E.sz70[0], 1)}</b> y <b>${fmt(E.sz70[1], 1)} MPa</b> · en el hombro, a ${fmt(E.dist_borde_P, 1)} mm: <b>${fmt(E.szP[0], 1)}</b> y <b>${fmt(E.szP[1], 1)} MPa</b> (${fmt(E.dif_P, 1)} %)`;
        nota.innerHTML = `Cerca de la carga, el resultado depende de cómo se metió; unos 2 mm más allá, las curvas ya casi coinciden, y el hombro queda fuera por poco. Pero la flecha en la sección de la rueda, que está donde entra la carga, sí cambia: ${fmt(E.d_um[0], 1)} frente a ${fmt(E.d_um[1], 1)} µm (${fmt(E.dif_d, 0)} %).`;
        return;
      }
      const R = dibujaBarra();
      lect.innerHTML = `Corte a <b>${fmt(R.d, 2)} b</b> del extremo cargado · diferencia máxima entre los perfiles: <b style="color:${R.dif > 0.05 ? ROJO : VERDE}">${fmt(R.dif * 100, R.dif < 0.1 ? 1 : 0)} % de F/b</b>`
        + (R.d < 0.3 ? ` · pico bajo la fuerza: ${fmt(R.pk, 1)} F/b` : "");
      let n;
      if (R.d < 0.05) n = "En la propia cara, con la fuerza en un punto la tensión se concentra en un pico (en teoría, infinito); repartida, vale F/b en toda la sección. Arrastra el corte hacia la izquierda.";
      else if (R.dif > 0.05) n = "Todavía cerca de la carga: los perfiles no se parecen. Lo que se lea aquí depende de cómo se metió la fuerza.";
      else if (R.d < 6.5) n = `A partir de unas ${fmt(Bd.d5, 1)} b (del orden del ancho de la barra), las dos barras tienen la misma tensión, F/b en toda la sección: ya no saben cómo se aplicó la carga. Es el principio de Saint-Venant.`;
      else n = "Junto al empotramiento la tensión tampoco es uniforme (la sujeción impide la contracción lateral), pero es igual en las dos barras: lo mismo vale para las sujeciones.";
      nota.innerHTML = n;
    }
    const pto = ev => { const r = c.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    const sobre = (x, y) => vista === "barra" && G && y >= G.y1 - 6 && y <= G.y2 + G.hb + 6 && x >= G.ml - 4 && x <= G.ml + G.Wb + 4;
    const mueve = x => { const xv = (x - G.ml) / G.Wb * L; let b = 0; Bd.x.forEach((xx, i) => { if (Math.abs(xx - xv) < Math.abs(Bd.x[b] - xv)) b = i; }); if (b !== ic) { ic = b; todo(); } };
    c.addEventListener("pointerdown", ev => { const [x, y] = pto(ev); if (!sobre(x, y)) return; arr = true; c.setPointerCapture(ev.pointerId); mueve(x); ev.preventDefault(); });
    c.addEventListener("pointermove", ev => { const [x, y] = pto(ev); if (arr) mueve(x); else c.style.cursor = sobre(x, y) ? "ew-resize" : "default"; });
    c.addEventListener("pointerup", () => { arr = false; }); c.addEventListener("pointercancel", () => { arr = false; });
    window.addEventListener("resize", () => { if (cont.isConnected) todo(); });
    new MutationObserver(() => { todo(); setTimeout(todo, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    todo();
  }

  function arranca() {
    document.querySelectorAll('.mef-int[data-widget="saintvenant"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; saintvenant(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
