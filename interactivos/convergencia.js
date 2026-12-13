// Figura interactiva: convergencia de malla en un concentrador y en una singularidad.
// Pletina a tracción con cambio de sección (D 60 -> d 40 mm), media pieza, tensión plana,
// 5 mallas (cada una con el tamaño de la anterior entre 2). Datos: MEF propio con T6
// (los del vídeo «concentrador-o-singularidad»), en datos/convergencia.json.
// JavaScript a mano + canvas 2D. Uso: <div class="mef-int" data-widget="convergencia"></div>
(function () {
  "use strict";
  const SCRIPT = document.currentScript ? document.currentScript.src : "";
  const BASE = SCRIPT.slice(0, SCRIPT.lastIndexOf("/") + 1);
  const VMAX = 300; // MPa: tope de la escala de colores (por encima, gris, como en SW)
  const NOMBRE = { redondeo: "Con redondeo (r = 5 mm)", arista_viva: "Arista viva (r = 0)" };
  const COLM = { redondeo: "#1f77b4", arista_viva: "#d62728" };
  const fmt = (x, d = 1) => x.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const ent = x => x.toLocaleString("es-ES");
  const tinta = () => getComputedStyle(document.body).color || "#222";

  const css = `
  .mef-int{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-int canvas{width:100%;display:block}
  .mef-int .ctl{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin:6px 0}
  .mef-int .ctl label{display:flex;align-items:center;gap:6px;white-space:nowrap}
  .mef-int input[type=range]{width:150px}
  .mef-int button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-int button.on{background:rgba(31,119,180,.18);border-color:#1f77b4}
  .mef-int .dos{display:grid;grid-template-columns:3fr 2fr;gap:12px;align-items:start}
  @media (max-width:700px){.mef-int .dos{grid-template-columns:1fr}}
  .mef-int .lectura{font-variant-numeric:tabular-nums;text-align:center;margin:4px 0}
  .mef-int .nota{opacity:.85;font-size:.92em;text-align:center;min-height:2.6em;margin-top:4px}
  .mef-int .cargando{opacity:.6;text-align:center;padding:2em}`;
  if (!document.getElementById("mef-int-css-conv")) {
    const s = document.createElement("style"); s.id = "mef-int-css-conv"; s.textContent = css; document.head.appendChild(s);
  }

  // mapa de colores tipo «arco iris» de los programas de EF (azul -> rojo)
  function color(v) {
    if (v > VMAX) return "rgb(150,150,150)";
    const t = Math.max(0, Math.min(1, v / VMAX));
    const p = [[0, 0, 0, 255], [0.25, 0, 200, 255], [0.5, 0, 220, 0], [0.75, 255, 230, 0], [1, 230, 0, 0]];
    let i = 0; while (i < p.length - 2 && t > p[i + 1][0]) i++;
    const a = p[i], b = p[i + 1], f = (t - a[0]) / (b[0] - a[0]);
    return `rgb(${a[1] + f * (b[1] - a[1]) | 0},${a[2] + f * (b[2] - a[2]) | 0},${a[3] + f * (b[3] - a[3]) | 0})`;
  }
  function lienzo(padre, alto) {
    const c = document.createElement("canvas"); padre.appendChild(c);
    return {
      c, alto, ajusta() {
        const w = padre.clientWidth, r = window.devicePixelRatio || 1, alto = this.alto;
        c.width = w * r; c.height = alto * r; c.style.height = alto + "px";
        const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0); return { g, w, h: alto };
      }
    };
  }

  let datosP = null;
  const carga = () => datosP || (datosP = fetch(BASE + "datos/convergencia.json").then(r => r.json()));

  function convergencia(cont) {
    cont.innerHTML = '<div class="cargando">Cargando las mallas…</div>';
    let hecho = false;
    const arranca = () => { if (hecho) return; hecho = true; carga().then(D => monta(cont, D)).catch(e => { cont.innerHTML = '<div class="cargando">No se pudieron cargar los datos.</div>'; console.error(e); }) };
    // solo descarga los datos cuando la figura se acerca a la pantalla
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); arranca(); } }, { rootMargin: "400px" });
      io.observe(cont);
    }
    setTimeout(arranca, 2500); // por si el observador no avisa (pestañas en segundo plano, etc.)
  }

  function monta(cont, D) {
    let modelo = cont.dataset.modelo || "redondeo", nivel = 1, vista = "hombro";
    cont.innerHTML = "";
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const bm = Object.keys(NOMBRE).map(m => {
      const b = document.createElement("button"); b.textContent = NOMBRE[m]; b.onclick = () => { modelo = m; todo(); }; ctl.appendChild(b); return [m, b];
    });
    const l = document.createElement("label");
    l.innerHTML = 'Malla: <input type="range" min="1" max="5" step="1" value="1"> <b class="nv">1</b>';
    ctl.appendChild(l);
    const sl = l.querySelector("input"), nv = l.querySelector(".nv");
    sl.oninput = () => { nivel = +sl.value; todo(); };
    const bv = document.createElement("button"); ctl.appendChild(bv);
    bv.onclick = () => { vista = vista === "hombro" ? "lupa" : "hombro"; todo(); };

    const dos = document.createElement("div"); dos.className = "dos"; cont.appendChild(dos);
    const izq = document.createElement("div"), der = document.createElement("div");
    dos.appendChild(izq); dos.appendChild(der);
    const lzM = lienzo(izq, 300), lzG = lienzo(der, 300);
    const lect = document.createElement("div"); lect.className = "lectura"; cont.appendChild(lect);
    const nota = document.createElement("div"); nota.className = "nota"; cont.appendChild(nota);

    const P = D.pieza; // D 60, d 40, r 5, L1 80
    const VENT = { hombro: D.ventana, lupa: [P.L1_mm - 4, P.L1_mm + 8, P.d_mm / 2 - 6, P.d_mm / 2 + 4] };

    function dibujaMalla() {
      const [x0, x1, y0, y1] = VENT[vista];
      lzM.alto = Math.min(330, (izq.clientWidth - 10) * (y1 - y0) / (x1 - x0) + 44);
      const { g, w, h } = lzM.ajusta();
      const esc = Math.min((w - 10) / (x1 - x0), (h - 30) / (y1 - y0));
      const ox = (w - esc * (x1 - x0)) / 2, oy = 6;
      const px = x => ox + (x - x0) * esc, py = y => oy + (y1 - y) * esc;
      const L = D.modelos[modelo][nivel - 1], X = L.x, V = L.vm, T = L.t;
      g.save(); g.beginPath(); g.rect(ox, oy, esc * (x1 - x0), esc * (y1 - y0)); g.clip();
      const sub = [[0, 3, 5], [3, 1, 4], [5, 4, 2], [3, 4, 5]];
      for (let e = 0; e < T.length; e += 6) {
        for (const s of sub) {
          const a = T[e + s[0]], b = T[e + s[1]], c = T[e + s[2]];
          g.fillStyle = color((V[a] + V[b] + V[c]) / 3);
          g.beginPath();
          g.moveTo(px(X[2 * a] / 100), py(X[2 * a + 1] / 100));
          g.lineTo(px(X[2 * b] / 100), py(X[2 * b + 1] / 100));
          g.lineTo(px(X[2 * c] / 100), py(X[2 * c + 1] / 100));
          g.closePath(); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 0.6; g.stroke();
        }
      }
      // aristas de los elementos (cada T6 como polígono de 6 puntos)
      const tamPx = esc * Math.sqrt(((x1 - x0) * (y1 - y0)) / Math.max(1, T.length / 6));
      g.strokeStyle = "rgba(0,0,0," + Math.min(0.55, 0.05 + tamPx / 60) + ")"; g.lineWidth = 0.7;
      const ord = [0, 3, 1, 4, 2, 5];
      for (let e = 0; e < T.length; e += 6) {
        g.beginPath();
        ord.forEach((k, i) => { const n = T[e + k]; const fx = px(X[2 * n] / 100), fy = py(X[2 * n + 1] / 100); i ? g.lineTo(fx, fy) : g.moveTo(fx, fy); });
        g.closePath(); g.stroke();
      }
      g.restore();
      // leyenda de colores
      const lw = Math.min(220, w - 150), lx = (w - lw) / 2, ly = h - 18;
      for (let i = 0; i < lw; i++) { g.fillStyle = color((i / lw) * VMAX); g.fillRect(lx + i, ly, 1.2, 8); }
      g.fillStyle = "rgb(150,150,150)"; g.fillRect(lx + lw + 4, ly, 14, 8);
      g.fillStyle = tinta(); g.font = "11px sans-serif"; g.textAlign = "center";
      g.fillText("0", lx, ly - 2); g.fillText(VMAX + " MPa", lx + lw, ly - 2); g.fillText("más", lx + lw + 11, ly + 18);
      g.textAlign = "right"; g.fillText("von Mises", lx - 6, ly + 8);
    }

    function dibujaCurva() {
      const { g, w, h } = lzG.ajusta(), ink = tinta();
      const m = { l: 44, r: 10, t: 14, b: 40 }, W = w - m.l - m.r, H = h - m.t - m.b;
      const lx0 = Math.log10(300), lx1 = Math.log10(2e5), ymax = 600;
      const X = gdl => m.l + ((Math.log10(gdl) - lx0) / (lx1 - lx0)) * W, Y = s => m.t + H - (s / ymax) * H;
      g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 1; g.font = "11px sans-serif";
      g.globalAlpha = 0.6; g.beginPath(); g.moveTo(m.l, m.t); g.lineTo(m.l, m.t + H); g.lineTo(m.l + W, m.t + H); g.stroke();
      g.textAlign = "right";
      for (let s = 0; s <= ymax; s += 100) { g.fillText(s, m.l - 4, Y(s) + 4); g.globalAlpha = 0.12; g.beginPath(); g.moveTo(m.l, Y(s)); g.lineTo(m.l + W, Y(s)); g.stroke(); g.globalAlpha = 0.6; }
      g.textAlign = "center";
      [1e3, 1e4, 1e5].forEach(v => { g.fillText(ent(v), X(v), m.t + H + 14); });
      g.fillText("gdl (escala logarítmica)", m.l + W / 2, m.t + H + 30);
      g.save(); g.translate(11, m.t + H / 2); g.rotate(-Math.PI / 2); g.fillText("σ máx (MPa)", 0, 0); g.restore();
      g.globalAlpha = 1;
      // valor al que converge el redondeo
      const sR = D.modelos.redondeo[4].smax;
      g.setLineDash([4, 4]); g.strokeStyle = COLM.redondeo; g.globalAlpha = 0.6;
      g.beginPath(); g.moveTo(m.l, Y(sR)); g.lineTo(m.l + W, Y(sR)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      g.fillStyle = COLM.redondeo; g.textAlign = "left"; g.fillText("≈ " + Math.round(sR) + " MPa", m.l + 4, Y(sR) + 13);
      for (const md of ["redondeo", "arista_viva"]) {
        const act = md === modelo, Ls = D.modelos[md], hasta = act ? nivel : 5;
        g.globalAlpha = act ? 1 : 0.25; g.strokeStyle = COLM[md]; g.fillStyle = COLM[md]; g.lineWidth = act ? 2.5 : 1.5;
        g.beginPath(); for (let i = 0; i < hasta; i++) { const p = [X(Ls[i].gdl), Y(Ls[i].smax)]; i ? g.lineTo(...p) : g.moveTo(...p); } g.stroke();
        for (let i = 0; i < hasta; i++) { g.beginPath(); g.arc(X(Ls[i].gdl), Y(Ls[i].smax), act && i === nivel - 1 ? 5.5 : 3.5, 0, 7); g.fill(); }
      }
      g.globalAlpha = 1;
    }

    function textos() {
      const Ls = D.modelos[modelo], L = Ls[nivel - 1];
      let cambio = "";
      if (nivel > 1) { const c = (L.smax / Ls[nivel - 2].smax - 1) * 100; cambio = ` · respecto a la malla ${nivel - 1}: <b>${c >= 0 ? "+" : ""}${fmt(c)} %</b>`; }
      lect.innerHTML = `Malla ${nivel}: ${ent(L.nodos)} nodos, ${ent(L.gdl)} gdl · σ<sub>máx</sub> = <b>${fmt(L.smax)} MPa</b>${cambio}`;
      if (modelo === "redondeo") nota.innerHTML = nivel < 3
        ? "Sube la malla: el máximo cambia cada vez menos."
        : `Converge: al dividir el tamaño entre 2 ya casi no cambia. Es un <b>concentrador</b>: la tensión real existe y vale unas ${fmt(L.smax / 100, 2)} veces la nominal (100 MPa).`;
      else nota.innerHTML = nivel < 3
        ? "Sube la malla y mira el máximo en la esquina."
        : "No converge: cada vez que el tamaño se divide entre 2, el máximo sube un 20–30 % y no se para. Es una <b>singularidad</b>: en una esquina perfecta la tensión «infinita» no existe, y el número que da el programa solo depende de la malla.";
      bm.forEach(([m, b]) => b.classList.toggle("on", m === modelo));
      bv.textContent = vista === "hombro" ? "🔍 Acercar a la esquina" : "Ver todo el hombro";
      nv.textContent = nivel;
    }
    function todo() { dibujaMalla(); dibujaCurva(); textos(); }
    window.addEventListener("resize", todo);
    new MutationObserver(todo).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    todo();
  }

  function arranca() {
    document.querySelectorAll('.mef-int[data-widget="convergencia"]').forEach(el => {
      if (el.dataset.listo) return; el.dataset.listo = 1; convergencia(el);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
