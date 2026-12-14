// Figura interactiva: tensión plana frente a deformación plana.
// Voladizo prismático (L = 10 h) con una carga en el extremo, en su plano. El ancho t (fuera del plano) va de
// 0,1 h a 32 h. Solución 3D con MEF propio (hexaedros cuadráticos) frente a los dos modelos 2D, para varios ν:
// datos/planos.json, generado por datos-gen/planos.py. «Caras sujetas» = paredes sin rozamiento en las dos caras
// (u_z = 0): ahí el 3D es exactamente deformación plana.
// Uso: <div class="mef-int" data-widget="planos"></div>
(function () {
  "use strict";
  const SCRIPT = document.currentScript ? document.currentScript.src : "";
  const BASE = SCRIPT.slice(0, SCRIPT.lastIndexOf("/") + 1);
  const AZUL = "#1f77b4", NAR = "#e8710a", VERDE = "#2ca02c", MOR = "#9467bd", ROJO = "#d62728";
  const fmt = (x, d = 1) => (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−");
  const tinta = () => getComputedStyle(document.body).color || "#222";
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
  .mef-int .cargando{opacity:.6;text-align:center;padding:2em}`;
  if (!document.getElementById("mef-int-css-pl")) { const s = document.createElement("style"); s.id = "mef-int-css-pl"; s.textContent = css; document.head.appendChild(s); }

  let datos = null;
  const carga = () => datos || (datos = fetch(BASE + "datos/planos.json").then(r => r.json()));
  function planos(cont) {
    cont.innerHTML = '<div class="cargando">Cargando…</div>';
    let hecho = false;
    const ya = () => { if (hecho) return; hecho = true; carga().then(D => monta(cont, D)).catch(e => { cont.innerHTML = '<div class="cargando">No se pudieron cargar los datos.</div>'; console.error(e); }); };
    if ("IntersectionObserver" in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); ya(); } }, { rootMargin: "400px" }); io.observe(cont); }
    setTimeout(ya, 2500);
  }

  function monta(cont, D) {
    cont.innerHTML = "";
    let it = 1, inu = 3, caras = "libres", mod2 = "tp";
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const desl = (txt, n, v0, fn) => { const l = document.createElement("label"); l.innerHTML = `${txt} <input type="range" min="0" max="${n - 1}" step="1" value="${v0}"> <b style="min-width:3.5em;display:inline-block"></b>`; ctl.appendChild(l); const i = l.querySelector("input"); i.oninput = () => { fn(+i.value); todo(); }; return { i, o: l.querySelector("b") }; };
    const sT = desl("Ancho t:", D.ts.length, it, v => { it = v; });
    const sN = desl("ν:", D.nus.length, inu, v => { inu = v; });
    const fila = (titulo, ops, get, set) => {
      const f = document.createElement("div"); f.className = "ctl"; cont.appendChild(f);
      const s = document.createElement("span"); s.textContent = titulo; f.appendChild(s);
      return ops.map(([k, t]) => { const b = document.createElement("button"); b.textContent = t; b.onclick = () => { set(k); todo(); }; f.appendChild(b); return [k, b, get]; });
    };
    const bC = fila("La pieza real (3D):", [["libres", "caras libres"], ["paredes", "caras sujetas por dos paredes"]], () => caras, v => { caras = v; });
    const bM = fila("Modelo 2D:", [["tp", "tensión plana"], ["dp", "deformación plana"]], () => mod2, v => { mod2 = v; });
    const c = document.createElement("canvas"); cont.appendChild(c);
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);

    function dibuja() {
      const ink = tinta(), w = cont.clientWidth - 28, movil = w < 600, r = window.devicePixelRatio || 1;
      const alto = movil ? 170 + 270 + 260 : 330;
      c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
      const nu = D.nus[inu], t = D.ts[it], C = D.casos[String(nu)], T3 = C.td[String(t)];
      const de3 = caras === "paredes" ? C.pe.delta : T3.delta, ps = C.ps.delta, pe = C.pe.delta;
      g.font = "11px sans-serif";
      // ---- 1) la pieza en perspectiva caballera
      const W1 = movil ? w : w * 0.34, H1 = movil ? 160 : 150;
      {
        const s = Math.min((W1 - 40) / 14, 12), ox = 18, oy = 105, kx = 0.55, ky = -0.4;
        const tz = Math.min(t, 6) * s * 1.5;                      // ancho dibujado (recortado para los muy anchos)
        const P = (x, y, z) => [ox + x * s + z * kx, oy - y * s + z * ky];
        const Lb = 10, hb = 1.6;
        const cara = (pts, fill, a) => { g.globalAlpha = a; g.fillStyle = fill; g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); g.globalAlpha = 1; g.strokeStyle = ink; g.lineWidth = 1; g.stroke(); };
        cara([P(0, hb, 0), P(Lb, hb, 0), P(Lb, hb, tz), P(0, hb, tz)], AZUL, 0.18);
        cara([P(Lb, 0, 0), P(Lb, hb, 0), P(Lb, hb, tz), P(Lb, 0, tz)], AZUL, 0.3);
        cara([P(0, 0, 0), P(Lb, 0, 0), P(Lb, hb, 0), P(0, hb, 0)], caras === "paredes" ? VERDE : "#f2c200", caras === "paredes" ? 0.3 : 0.35);
        if (caras === "paredes") { g.strokeStyle = VERDE; g.lineWidth = 3; [0, tz].forEach(z => { g.beginPath(); g.moveTo(...P(-0.3, -0.4, z)); g.lineTo(...P(Lb + 0.3, -0.4, z)); g.lineTo(...P(Lb + 0.3, hb + 0.4, z)); g.lineTo(...P(-0.3, hb + 0.4, z)); g.closePath(); g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1; }); }
        g.strokeStyle = VERDE; g.lineWidth = 2; g.beginPath(); g.moveTo(...P(0, -0.3, 0)); g.lineTo(...P(0, hb + 0.3, 0)); g.lineTo(...P(0, hb + 0.3, tz)); g.stroke();
        const [ax, ay] = P(Lb, hb, tz / 2); g.strokeStyle = MOR; g.fillStyle = MOR; g.lineWidth = 2.5; g.beginPath(); g.moveTo(ax + 8, ay - 34); g.lineTo(ax + 8, ay - 8); g.stroke(); g.beginPath(); g.moveTo(ax + 8, ay - 2); g.lineTo(ax + 3, ay - 11); g.lineTo(ax + 13, ay - 11); g.fill();
        g.fillStyle = ink; g.textAlign = "left"; g.font = "11px sans-serif";
        g.fillText(`t = ${fmt(t, t < 1 ? 2 : 0)} h` + (t > 6 ? " (recortado)" : ""), ox, oy + 30);
        g.globalAlpha = 0.7; g.fillText(caras === "paredes" ? "paredes: el ancho no puede cambiar" : "caras libres (amarillo)", ox, oy + 44); g.globalAlpha = 1;
      }
      // ---- 2) sección en x = L/2, deformada (exagerada), y σz a lo ancho en la fibra de arriba
      const x2 = movil ? 0 : w * 0.36, y2 = movil ? H1 + 10 : 0, W2 = movil ? w : w * 0.30;
      {
        const zz = T3.z, ny = T3.uy[0].length, half = zz[zz.length - 1];
        const pared = caras === "paredes";
        // forma: quitar el descenso medio; uz ya es relativo
        // forma: se quita el descenso de la sección (uy de la línea central z = 0, nudo a nudo)
        const dyf = (k, j) => T3.uy[k][j] - T3.uy[0][j];
        let am = 1e-12; T3.uy.forEach((f, k) => f.forEach((v, j) => { am = Math.max(am, Math.abs(dyf(k, j)), Math.abs(T3.uz[k][j])); }));
        const ancho = W2 - 50, hS = 54, aEsc = t <= 3, escZ = aEsc ? Math.max(4, half * hS) : ancho / 2;
        const fac = (pared ? 0 : 1) * 0.12 * hS / am;          // píxeles por unidad de desplazamiento
        const cx = x2 + 36 + ancho / 2, cy = y2 + 40 + hS / 2;
        const Pt = (k, j, sg) => { const zn = zz[k] / half, yn = j / (ny - 1) - 0.5; return [cx + sg * (zn * escZ + fac * T3.uz[k][j]), cy - yn * hS - fac * dyf(k, j)]; };
        g.fillStyle = ink; g.textAlign = "left"; g.font = "bold 11px sans-serif"; g.fillText("Sección a media longitud (deformación exagerada)", x2 + 4, y2 + 14); g.font = "11px sans-serif";
        g.globalAlpha = 0.6; g.fillText(aEsc ? "a escala" : "ancho no a escala (es " + fmt(t, 0) + " veces el canto)", x2 + 4, y2 + 27); g.globalAlpha = 1;
        g.strokeStyle = ink; g.globalAlpha = 0.25; g.setLineDash([3, 3]); g.strokeRect(cx - escZ, cy - hS / 2, 2 * escZ, hS); g.setLineDash([]); g.globalAlpha = 1;
        g.fillStyle = AZUL; g.globalAlpha = 0.25; g.strokeStyle = AZUL; g.lineWidth = 1.6;
        g.beginPath();
        for (let k = zz.length - 1; k >= 0; k--) g.lineTo(...Pt(k, 0, -1)); for (let k = 0; k < zz.length; k++) g.lineTo(...Pt(k, 0, 1));
        for (let j = 0; j < ny; j++) g.lineTo(...Pt(zz.length - 1, j, 1));
        for (let k = zz.length - 1; k >= 0; k--) g.lineTo(...Pt(k, ny - 1, 1)); for (let k = 0; k < zz.length; k++) g.lineTo(...Pt(k, ny - 1, -1));
        for (let j = ny - 1; j >= 0; j--) g.lineTo(...Pt(zz.length - 1, j, -1));
        g.closePath(); g.fill(); g.globalAlpha = 1; g.stroke();
        g.fillStyle = ink; g.globalAlpha = 0.7; g.textAlign = "center"; g.fillText("arriba: tracción", cx, cy - hS / 2 - 8); g.fillText("abajo: compresión", cx, cy + hS / 2 + 14); g.globalAlpha = 1;
        // σz/σx a lo ancho (fibra superior)
        const gy = cy + hS / 2 + 30, gh = movil ? 110 : 120, gx = cx - ancho / 2, gw = ancho;
        const Yv = v => gy + gh - (v + 0.05) / 0.6 * gh, Xz = zn => cx + zn * ancho / 2;
        g.strokeStyle = ink; g.globalAlpha = 0.6; g.lineWidth = 1; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx, gy + gh); g.lineTo(gx + gw, gy + gh); g.stroke();
        g.textAlign = "right"; [0, 0.2, 0.4].forEach(v => g.fillText(fmt(v, 1), gx - 3, Yv(v) + 4)); g.textAlign = "center"; g.fillText("σz / σx en la fibra de arriba, a lo ancho", cx, gy + gh + 14); g.globalAlpha = 1;
        [[0, AZUL, "tensión plana: 0"], [nu, NAR, "deformación plana: ν"]].forEach(([v, col, tx]) => { g.strokeStyle = col; g.setLineDash([5, 4]); g.lineWidth = 1.4; g.beginPath(); g.moveTo(gx, Yv(v)); g.lineTo(gx + gw, Yv(v)); g.stroke(); g.setLineDash([]); g.fillStyle = col; g.textAlign = "right"; g.fillText(tx, gx + gw, Yv(v) - 4); });
        const sz = pared ? zz.map(() => C.pe.sz / C.pe.sx) : T3.sz.map((v, k) => v / T3.sx[k]);
        g.strokeStyle = VERDE; g.lineWidth = 2.4; g.beginPath();
        for (let k = zz.length - 1; k >= 0; k--) g.lineTo(Xz(-zz[k] / half), Yv(sz[k])); for (let k = 0; k < zz.length; k++) g.lineTo(Xz(zz[k] / half), Yv(sz[k])); g.stroke();
        g.fillStyle = VERDE; g.textAlign = "left"; g.fillText("3D", gx + 4, Yv(Math.max(...sz)) - 5);
      }
      // ---- 3) rigidez frente al ancho
      const x3 = movil ? 0 : w * 0.68, y3 = movil ? y2 + 270 : 0, W3 = movil ? w : w * 0.32, H3 = movil ? 260 : alto;
      {
        const m = { l: x3 + 42, t: y3 + 24, w: W3 - 52, h: H3 - 70 };
        const lx = v => m.l + (Math.log10(v) + 1) / (Math.log10(32) + 1) * m.w, kmin = 0.95, kmax = 1 / (1 - 0.45 * 0.45) * 1.05;
        const Yk = v => m.t + m.h - (v - kmin) / (kmax - kmin) * m.h;
        g.fillStyle = ink; g.textAlign = "left"; g.font = "bold 11px sans-serif"; g.fillText("Rigidez frente a la de tensión plana", x3 + 4, y3 + 14); g.font = "11px sans-serif";
        g.strokeStyle = ink; g.globalAlpha = 0.6; g.lineWidth = 1; g.beginPath(); g.moveTo(m.l, m.t); g.lineTo(m.l, m.t + m.h); g.lineTo(m.l + m.w, m.t + m.h); g.stroke();
        g.textAlign = "right"; [1, 1.1, 1.2, 1.3].forEach(v => g.fillText(fmt(v, 1), m.l - 3, Yk(v) + 4));
        g.textAlign = "center"; [0.1, 1, 10].forEach(v => g.fillText(fmt(v, v < 1 ? 1 : 0), lx(v), m.t + m.h + 13)); g.fillText("t / h (escala log)", m.l + m.w / 2, m.t + m.h + 27); g.globalAlpha = 1;
        [[1, AZUL, "tensión plana"], [ps / pe, NAR, "deformación plana"]].forEach(([v, col, tx]) => { g.strokeStyle = col; g.setLineDash([5, 4]); g.lineWidth = 1.4; g.beginPath(); g.moveTo(m.l, Yk(v)); g.lineTo(m.l + m.w, Yk(v)); g.stroke(); g.setLineDash([]); g.fillStyle = col; g.textAlign = "left"; g.fillText(tx, m.l + 4, Yk(v) + (v > 1 ? -4 : 12)); });
        g.strokeStyle = VERDE; g.lineWidth = 2.4; g.beginPath();
        D.ts.forEach((tt, k) => { const v = caras === "paredes" ? ps / pe : ps / C.td[String(tt)].delta; k ? g.lineTo(lx(tt), Yk(v)) : g.moveTo(lx(tt), Yk(v)); }); g.stroke();
        g.fillStyle = VERDE; g.beginPath(); g.arc(lx(t), Yk(ps / de3), 5.5, 0, 7); g.fill();
        g.textAlign = "right"; g.fillText("3D", m.l + m.w, Yk(ps / C.td["32"].delta) - 6);
      }
      return { nu, t, C, T3, de3, ps, pe };
    }
    function todo() {
      sT.o.textContent = fmt(D.ts[it], D.ts[it] < 1 ? 2 : 0) + " h"; sN.o.textContent = fmt(D.nus[inu], 2);
      [...bC, ...bM].forEach(([k, b, get]) => b.classList.toggle("on", k === get()));
      const R = dibuja(), { nu, C, T3, de3 } = R, pared = caras === "paredes";
      const m2 = mod2 === "tp" ? C.ps : C.pe, err = (de3 / m2.delta - 1) * 100;   // flecha 3D frente a la del modelo 2D
      const sz3 = pared ? C.pe.sz / C.pe.sx : T3.sz[0] / T3.sx[0], ez3 = pared ? 0 : T3.ez[0] / T3.sx[0];
      const sz2 = m2.sz / m2.sx, ez2 = m2.ez / m2.sx, ok = Math.abs(err) < 3;
      lect.innerHTML = `Flecha: el 3D da <b style="color:${ok ? VERDE : ROJO}">${Math.abs(err) < 0.05 ? "" : err > 0 ? "+" : "−"}${fmt(Math.abs(err), 1)} %</b> respecto a ${mod2 === "tp" ? "tensión plana" : "deformación plana"}`
        + ` · en el centro de la fibra de arriba: σz/σx = ${fmt(sz3, 2)} (3D) y ${fmt(sz2, 2)} (2D) · εz·E/σx = ${fmt(ez3, 2)} y ${fmt(ez2, 2)}`;
      let n;
      if (pared) n = mod2 === "dp" ? "Con las dos caras sujetas, ninguna rebanada puede cambiar de ancho: es exactamente deformación plana, sea cual sea el ancho. Aparece σz = ν σx, la tensión que hace falta para impedirlo." : `Con las caras sujetas, la tensión plana deja que el ancho cambie cuando no puede: el modelo sale un ${fmt((m2.delta / de3 - 1) * 100, 0)} % más flexible. Cuánto, depende de ν.`;
      else if (R.t <= 1) n = mod2 === "tp" ? "Pieza estrecha con las caras libres: el ancho cambia sin estorbo (la sección se hace un trapecio) y σz ≈ 0. Es tensión plana." : "Estrecha y con las caras libres, nada impide que el ancho cambie: la deformación plana la hace más rígida de lo que es y se inventa una σz que no existe.";
      else if (R.t < 16) n = "Ancho intermedio: el centro empieza a no poder cambiar de ancho, porque se lo impiden las rebanadas de al lado, pero los bordes sí. Ni una hipótesis ni la otra son exactas.";
      else n = mod2 === "dp" ? "Muy ancha: lejos de los bordes, cada rebanada está entre otras que quieren hacer lo mismo. El centro trabaja en deformación plana (σz ≈ ν σx); solo los bordes, a unos pocos cantos, se escapan." : "Muy ancha: es la propia longitud del cuerpo la que impide que el ancho cambie. La tensión plana la hace más flexible de lo que es; mira cuánto con ν = 0 y con ν = 0,45.";
      if (D.nus[inu] === 0) n += " Con ν = 0 no hay efecto Poisson y las dos hipótesis coinciden.";
      nota.innerHTML = n;
    }
    window.addEventListener("resize", () => { if (cont.isConnected) todo(); });
    new MutationObserver(() => { todo(); setTimeout(todo, 300); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    todo();
  }

  function arranca() {
    document.querySelectorAll('.mef-int[data-widget="planos"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; planos(el); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
