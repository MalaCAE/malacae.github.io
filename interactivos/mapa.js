// Mapa de conceptos «Del grado al máster» (página mapa.qmd).
// Columnas = las cinco estaciones del mapa del ciclo (colores de videos\curso-EF\comun\mapa.json); filas = nivel del
// catálogo: G (grado), G→M (grado, y el máster lo da por sabido: la nivelación), M (máster), A (ampliación).
// Flechas = campo «antes» de catalogo.json (lo que conviene ver antes). Al pasar o pulsar un concepto se iluminan sus
// requisitos (todo lo que hay detrás, en naranja) y lo que abre (en azul); el recuadro de abajo da la idea, los enlaces a
// su vídeo (con su figura interactiva, si la tiene) y a la ficha de la web. Los recorridos numeran los conceptos en el
// orden de las listas del catálogo (grado y máster, práctica a práctica; nivelación).
// Datos: los escribe build.py (pagina_mapa) desde catalogo.json en <script type="application/json" id="mef-mapa-datos">.
// Autoprueba: window.mefMapaTest() en la consola.
// Uso: <div class="mef-int" data-widget="mapa"></div>
(function () {
  "use strict";
  const NAR = "#e8710a", AZUL = "#1f77b4";
  const NIVELES = [["G", "Grado"], ["G→M", "Grado · base del máster"], ["M", "Máster"], ["A", "Ampliación"]];
  // etiquetas cortas (los id no llevan tildes); si falta una, se usa el id con espacios
  const ET = {
    "de-la-pieza-a-ku-f": "De la pieza a K u = F", "grados-de-libertad": "Grados de libertad", "de-desplazamientos-a-tensiones": "De u a tensiones: derivar",
    "cuando-vale-el-lineal": "Cuándo vale el lineal", "superposicion": "Superposición", "cadena-del-analisis": "La cadena del análisis",
    "planificar-el-modelo": "Planificar el modelo", "simplificar-la-geometria": "Simplificar la geometría", "presupuesto-de-error": "Presupuesto de error",
    "material-e-y-nu": "El material: E y ν", "toda-sujecion-rigidiza": "Toda sujeción rigidiza", "solido-rigido": "Sólido rígido",
    "saint-venant": "Saint-Venant", "rigida-o-distribuida": "Carga rígida o distribuida", "acotar-con-dos-extremos": "Acotar con dos extremos",
    "cargas-de-inercia": "Cargas de inercia", "la-malla-no-es-la-pieza": "La malla no es la pieza", "lineal-o-cuadratico": "Lineal o cuadrático",
    "convergencia-de-malla": "Convergencia de malla", "malla-en-dos-fases": "Malla en dos fases", "coste-de-calculo": "Coste de cálculo",
    "jacobiano-y-aspecto": "Jacobiano y aspecto", "la-distorsion-es-local": "La distorsión es local", "mallado-adaptativo": "Mallado adaptativo",
    "nodal-o-elemental": "Nodal o elemental", "error-estimado": "Error estimado", "concentrador-o-singularidad": "Concentrador o singularidad",
    "zona-de-interes": "Zona de interés", "que-tension-leo": "¿Qué tensión leo?", "von-mises": "Von Mises", "coeficiente-de-seguridad": "Coeficiente de seguridad",
    "la-deformada": "La deformada", "equilibrio-y-reacciones": "Equilibrio y reacciones", "cuenta-a-mano": "La cuenta a mano",
    "analisis-de-sensibilidad": "Análisis de sensibilidad", "validar-con-un-ensayo": "Validar con un ensayo", "simetria": "Simetría",
    "tension-plana": "Tensión plana", "deformacion-plana": "Deformación plana", "axisimetria": "Axisimetría", "conexion-entre-piezas": "Conexión entre piezas",
    "contacto": "Contacto", "perno-con-precarga": "Perno con precarga", "cortante-por-rozamiento": "Cortante por rozamiento",
    "contar-incognitas": "Contar incógnitas", "conector-de-pasador": "Conector de pasador", "presion-en-un-orificio": "Presión en un orificio",
    "estudio-de-diseno": "Estudio de diseño", "superficie-de-respuesta": "Superficie de respuesta", "una-dimension-menos": "Una dimensión menos",
    "laminas": "Láminas", "membrana-y-flexion": "Membrana y flexión", "union-solido-lamina": "Unión sólido-lámina", "viga": "La viga",
    "viga-o-armadura": "Viga o armadura", "rigidez-geometrica": "Rigidez geométrica", "cargas-seguidoras": "Cargas seguidoras",
    "newton-raphson": "Newton-Raphson", "punto-limite": "Punto límite", "plasticidad": "Plasticidad", "historia-de-carga": "Historia de carga",
    "hiperelasticidad": "Hiperelasticidad", "verificar-un-no-lineal": "Verificar un no lineal", "esfuerzos-en-un-corte": "Esfuerzos en un corte",
    "sujetar-sin-apoyos": "Sujetar sin apoyos", "fuerzas-o-desplazamientos": "¿Fuerzas o desplazamientos?", "submodelado": "Submodelado",
    "fatiga-con-un-estatico": "Fatiga con un estático", "pandeo": "Pandeo", "mismo-modelo-otro-programa": "Mismo modelo, otro programa",
    "forma-debil": "Forma débil", "minima-energia-potencial": "Mínima energía potencial", "rayleigh-ritz": "Rayleigh-Ritz",
    "matriz-de-un-elemento": "Matriz de un elemento", "cargas-consistentes": "Cargas consistentes", "integracion-de-gauss": "Integración de Gauss",
  };
  const etiqueta = id => ET[id] || id.replace(/-/g, " ");
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const css = `
  .mef-int.mef-mapa{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.92em}
  .mef-mapa .ctl{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:6px 0}
  .mef-mapa button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}
  .mef-mapa button.on{background:rgba(31,119,180,.18);border-color:#1f77b4}
  .mef-mapa svg{display:block;width:100%;user-select:none}
  .mef-mapa svg .nodo{cursor:pointer}
  .mef-mapa svg text{fill:currentColor}
  .mef-mapa .ficha-c{border-top:1px solid rgba(128,128,128,.3);margin-top:8px;padding-top:8px;min-height:5.5em}
  .mef-mapa .ficha-c h4{margin:0 0 4px;font-size:1.05em}
  .mef-mapa .ficha-c .meta{opacity:.75;font-size:.9em}
  .mef-mapa .ficha-c a.rel{cursor:pointer;margin-right:.6em;white-space:nowrap}
  .mef-mapa .leyenda{font-size:.85em;opacity:.8}
  .mef-mapa .leyenda i{display:inline-block;width:18px;height:3px;vertical-align:middle;margin:0 4px 0 10px}
  .mef-mapa ol.rec{columns:2;column-gap:2em;margin:.3em 0;padding-left:1.6em}
  @media (max-width:700px){.mef-mapa ol.rec{columns:1}}`;
  if (!document.getElementById("mef-int-css-mapa")) { const s = document.createElement("style"); s.id = "mef-int-css-mapa"; s.textContent = css; document.head.appendChild(s); }

  function datos() { const el = document.getElementById("mef-mapa-datos"); return el ? JSON.parse(el.textContent) : null; }

  // ------------------------------------------------------------ grafo (sin dibujo, para la autoprueba)
  function grafo(D) {
    const N = {}; D.conceptos.forEach(c => { N[c.id] = Object.assign({ hijos: [] }, c); });
    D.conceptos.forEach(c => { c.antes = c.antes.filter(a => N[a]); c.antes.forEach(a => N[a].hijos.push(c.id)); N[c.id].antes = c.antes; });
    const cierre = (id, campo) => { const v = new Set(), pila = [...N[id][campo]]; while (pila.length) { const x = pila.pop(); if (v.has(x)) continue; v.add(x); pila.push(...N[x][campo]); } return v; };
    return { N, previos: id => cierre(id, "antes"), siguientes: id => cierre(id, "hijos") };
  }
  function recorrido(D, clave) {   // [{id, grupo}] en orden
    const out = [];
    (D.listas[clave] || []).forEach(x => {
      if (typeof x === "string") { if (D.conceptos.some(c => c.id === x)) out.push({ id: x, grupo: "" }); }
      else (x.conceptos || []).forEach(id => out.push({ id, grupo: D.practicas[x.practica] || x.practica }));
    });
    return out;
  }

  function mapa(cont, D) {
    cont.classList.add("mef-mapa");
    const G = grafo(D), N = G.N, cols = D.estaciones.map(e => e.nombre);
    const st = { sel: null, hover: null, rec: "" };
    const ctl = document.createElement("div"); ctl.className = "ctl"; cont.appendChild(ctl);
    const tit = document.createElement("span"); tit.textContent = "Recorrido:"; tit.style.opacity = .75; ctl.appendChild(tit);
    const RECS = [["", "Ninguno"], ["grado", "Grado, práctica a práctica"], ["nivelacion", "Nivelación para el máster"], ["master", "Máster, práctica a práctica"]];
    const bR = RECS.map(([k, t]) => { const b = document.createElement("button"); b.textContent = t; b.onclick = () => { st.rec = k; st.sel = null; todo(); }; ctl.appendChild(b); return [k, b]; });
    const ley = document.createElement("div"); ley.className = "leyenda";
    ley.innerHTML = `Pasa el ratón o pulsa un concepto:<i style="background:${NAR}"></i>lo que conviene ver antes<i style="background:${AZUL}"></i>lo que abre después. Borde discontinuo: vídeo aún sin publicar.`;
    cont.appendChild(ley);
    const svgNS = "http://www.w3.org/2000/svg", svg = document.createElementNS(svgNS, "svg"); cont.appendChild(svg);
    const info = document.createElement("div"); info.className = "ficha-c"; cont.appendChild(info);
    let pos = {};

    function construye() {
      const w = Math.max(320, cont.clientWidth - 28), movil = w < 900;
      const izq = movil ? 0 : 92, cw = (w - izq) / cols.length, gap = 4, cab = w < 640 ? 30 : 58, fs = w < 640 ? 9.5 : w < 900 ? 10.5 : 11.5;
      const ctx = document.createElement("canvas").getContext("2d"); ctx.font = `${fs}px ${getComputedStyle(cont).fontFamily}`;
      const ancho = t => ctx.measureText(t).width, util = cw - 10 - 10;
      const lineas = id => {   // la etiqueta en una o dos líneas que quepan
        const t = etiqueta(id); if (ancho(t) <= util) return [t];
        const pal = t.split(" "); let l1 = "";
        while (pal.length && ancho((l1 + " " + pal[0]).trim()) <= util) l1 = (l1 + " " + pal.shift()).trim();
        if (!l1) { l1 = pal.shift(); }
        let l2 = pal.join(" "); while (l2 && ancho(l2 + "…") > util) l2 = l2.slice(0, -1);
        return [l1, l2 + (l2.length < pal.join(" ").length ? "…" : "")];
      };
      const dosLineas = D.conceptos.some(c => lineas(c.id).length > 1), hN = dosLineas ? 2 * fs + 9 : fs + 11;
      pos = {}; let y = cab + 6, html = "";
      // cabecera de las estaciones
      D.estaciones.forEach((e, i) => {
        const x = izq + i * cw;
        html += `<rect x="${x + 3}" y="2" width="${cw - 6}" height="${cab - 6}" rx="5" fill="${e.color}" fill-opacity=".22" stroke="${e.color}"/>`;
        html += `<text x="${x + cw / 2}" y="${cab < 40 ? 19 : 18}" text-anchor="middle" font-weight="bold" font-size="${cab < 40 ? 9.5 : 12}">${esc(cw < 120 ? e.nombre.replace(" crítico", "") : e.nombre)}</text>`;
        if (cab > 40) {   // la pregunta, partida en dos líneas
          const p = e.pregunta, pal = p.split(" "), lim = Math.floor((cw - 12) / 5.6); let l1 = "", l2 = "";
          pal.forEach(q => { if (!l2 && (l1 + " " + q).trim().length <= lim) l1 = (l1 + " " + q).trim(); else l2 = (l2 + " " + q).trim(); });
          if (l2.length > lim) l2 = l2.slice(0, lim - 1) + "…";
          html += `<text x="${x + cw / 2}" y="33" text-anchor="middle" font-size="9.5" opacity=".8">${esc(l1)}</text><text x="${x + cw / 2}" y="45" text-anchor="middle" font-size="9.5" opacity=".8">${esc(l2)}</text>`;
        }
      });
      const bandas = [];
      NIVELES.forEach(([nv, nom], ib) => {
        const enBanda = cols.map(cn => D.conceptos.filter(c => c.nivel === nv && c.estacion === cn));
        const filas = Math.max(1, ...enBanda.map(l => l.length));
        const y0 = y + (movil ? 16 : 0), h = filas * (hN + gap) + 12 + (movil ? 16 : 0);
        bandas.push({ nv, nom, y0: y, h: h + (movil ? 0 : 0) });
        enBanda.forEach((lista, ic) => lista.forEach((c, k) => { pos[c.id] = { x: izq + ic * cw + 5, y: y0 + 6 + k * (hN + gap), w: cw - 10, h: hN, col: ic }; }));
        y += h + 6;
      });
      const alto = y + 2;
      svg.setAttribute("viewBox", `0 0 ${w} ${alto}`); svg.setAttribute("height", alto);
      // bandas
      bandas.forEach((b, i) => {
        html += `<rect x="0" y="${b.y0}" width="${w}" height="${b.h}" fill="currentColor" fill-opacity="${i % 2 ? 0.045 : 0.0}" rx="4"/>`;
        if (movil) html += `<text x="4" y="${b.y0 + 12}" font-size="10" font-weight="bold" opacity=".8">${esc(b.nom)}</text>`;
        else {
          const pal = b.nom.split(" · ");
          pal.forEach((p, k) => { html += `<text x="6" y="${b.y0 + 18 + k * 14}" font-size="11.5" font-weight="${k ? "normal" : "bold"}" opacity="${k ? 0.75 : 0.9}">${esc(p)}</text>`; });
        }
        if (i === 1 && !movil) html += `<text x="6" y="${b.y0 + 48}" font-size="9.5" opacity=".7">(nivelación)</text>`;
      });
      // flechas
      html += `<defs><marker id="mef-flecha" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L8,4 L0,8 z" fill="context-stroke"/></marker></defs><g class="aristas">`;
      D.conceptos.forEach(c => c.antes.forEach(a => {
        const p = pos[a], q = pos[c.id]; if (!p || !q) return;
        let d;
        const py = p.y + p.h / 2, qy = q.y + q.h / 2;
        if (q.col > p.col) d = `M${p.x + p.w},${py} C${p.x + p.w + 30},${py} ${q.x - 30},${qy} ${q.x},${qy}`;
        else if (q.col < p.col) d = `M${p.x},${py} C${p.x - 30},${py} ${q.x + q.w + 30},${qy} ${q.x + q.w},${qy}`;
        else {
          const b = 14 + Math.min(40, Math.abs(qy - py) * 0.15), der = p.col < cols.length - 1;   // en la última columna, por la izquierda
          const sx = der ? p.x + p.w : p.x, ex = der ? q.x + q.w : q.x, sg = der ? 1 : -1;
          d = `M${sx},${py} C${sx + sg * b},${py} ${ex + sg * b},${qy} ${ex},${qy}`;
        }
        html += `<path data-de="${a}" data-a="${c.id}" d="${d}" fill="none" stroke="currentColor" opacity=".14" stroke-width="1.2" marker-end="url(#mef-flecha)"/>`;
      }));
      html += `</g><g class="nodos">`;
      const est = {}; D.estaciones.forEach(e => { est[e.nombre] = e.color; });
      D.conceptos.forEach(c => {
        const p = pos[c.id]; if (!p) return;
        const ls = lineas(c.id), y1 = p.y + p.h / 2 + fs * 0.36 - (ls.length - 1) * (fs + 1) / 2;
        html += `<g class="nodo" data-id="${c.id}"><title>${esc(c.titulo)}</title><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="4" fill="${est[c.estacion]}" fill-opacity=".2" stroke="${est[c.estacion]}" stroke-width="1.3"${c.web ? "" : ' stroke-dasharray="4 3"'}/>`
          + `<text font-size="${fs}">${ls.map((l, k) => `<tspan x="${p.x + 6}" y="${y1 + k * (fs + 1)}">${esc(l)}</tspan>`).join("")}</text><g class="num"></g></g>`;
      });
      html += "</g>";
      svg.innerHTML = html;
      svg.querySelectorAll(".nodo").forEach(gn => {
        const id = gn.dataset.id;
        gn.addEventListener("mouseenter", () => { st.hover = id; resalta(); });
        gn.addEventListener("mouseleave", () => { st.hover = null; resalta(); });
        gn.addEventListener("click", ev => { ev.stopPropagation(); if (st.sel === id && N[id].web) { location.href = "videos/" + id + ".html"; return; } st.sel = id; resalta(); ficha(); });
      });
      svg.onclick = () => { st.sel = null; resalta(); ficha(); };
    }

    function resalta() {
      const foco = st.hover || st.sel;
      const prev = foco ? G.previos(foco) : new Set(), sig = foco ? G.siguientes(foco) : new Set();
      const rec = st.rec ? recorrido(D, st.rec) : [], enRec = new Map(); rec.forEach((r, i) => { if (!enRec.has(r.id)) enRec.set(r.id, i + 1); });
      svg.querySelectorAll(".nodo").forEach(gn => {
        const id = gn.dataset.id, r = gn.querySelector("rect");
        let op = 1;
        if (foco) op = id === foco || prev.has(id) || sig.has(id) ? 1 : 0.25;
        else if (st.rec) op = enRec.has(id) ? 1 : 0.22;
        gn.style.opacity = op;
        r.setAttribute("stroke-width", id === foco ? 3 : prev.has(id) || sig.has(id) ? 2.4 : 1.3);
        r.style.stroke = prev.has(id) ? NAR : sig.has(id) ? AZUL : "";
        const num = gn.querySelector(".num"), p = pos[id];
        num.innerHTML = st.rec && enRec.has(id) ? `<circle cx="${p.x + p.w - 2}" cy="${p.y + 2}" r="7.5" fill="${AZUL}"/><text x="${p.x + p.w - 2}" y="${p.y + 5.3}" text-anchor="middle" font-size="9" style="fill:#fff">${enRec.get(id)}</text>` : "";
      });
      svg.querySelectorAll(".aristas path").forEach(pa => {
        const a = pa.dataset.de, b = pa.dataset.a;
        let col = null;
        if (foco) { if ((b === foco || prev.has(b)) && (prev.has(a))) col = NAR; else if ((a === foco || sig.has(a)) && sig.has(b)) col = AZUL; }
        pa.style.stroke = col || ""; pa.setAttribute("opacity", col ? 0.95 : foco || st.rec ? 0.05 : 0.14); pa.setAttribute("stroke-width", col ? 2 : 1.2);
      });
    }

    const enlace = id => `<a class="rel" data-id="${id}">${esc(etiqueta(id))}</a>`;
    function ficha() {
      if (!st.sel) {
        if (st.rec) {
          const rec = recorrido(D, st.rec); let html = `<h4>${esc(RECS.find(r => r[0] === st.rec)[1])}: ${rec.length} conceptos</h4><ol class="rec">`, g0 = null;
          rec.forEach(r => { const grp = r.grupo && r.grupo !== g0 ? ` <span class="meta">· ${esc(r.grupo)}</span>` : ""; g0 = r.grupo; html += `<li>${enlace(r.id)}${grp}</li>`; });
          info.innerHTML = html + "</ol>" + (st.rec === "nivelacion" ? `<p class="meta">Los conceptos que el máster da por sabidos, en el orden de la lista de nivelación. Quien viene del grado ya los ha visto; quien no, puede ponerse al día con sus vídeos, en este orden.</p>` : "");
        } else info.innerHTML = `<p class="meta">Pulsa un concepto para ver su idea, qué conviene ver antes y qué abre después. Una segunda pulsación abre su página.</p>`;
      } else {
        const c = N[st.sel], nv = NIVELES.find(n => n[0] === c.nivel);
        const ant = c.antes.map(enlace).join(" ") || "—", des = c.hijos.map(enlace).join(" ") || "—";
        const links = [c.web ? `<a href="videos/${c.id}.html"><b>Vídeo${c.interactivo ? " y figura interactiva" : ""} →</b></a>` : "<span class='meta'>Vídeo pendiente de publicar.</span>"]
          .concat(c.fichas.map(f => `<a href="fichas/${f}.html">Ficha ${f} →</a>`)).join(" · ");
        info.innerHTML = `<h4>${esc(c.titulo)}</h4><div class="meta">${esc(c.estacion)} · ${esc(c.bloque)} · ${esc(nv ? nv[1] : c.nivel)}${c.practica ? " · " + esc(c.practica) : ""}</div>`
          + `<p style="margin:.4em 0">${esc(c.idea)}.</p><div><b style="color:${NAR}">Antes:</b> ${ant}</div><div><b style="color:${AZUL}">Abre paso a:</b> ${des}</div><div style="margin-top:.4em">${links}</div>`;
      }
      info.querySelectorAll("a.rel").forEach(a => { a.onclick = () => { st.sel = a.dataset.id; resalta(); ficha(); }; });
    }

    function todo() { bR.forEach(([k, b]) => b.classList.toggle("on", k === st.rec)); construye(); resalta(); ficha(); }
    let ancho = 0; window.addEventListener("resize", () => { if (cont.isConnected && Math.abs(cont.clientWidth - ancho) > 4) { ancho = cont.clientWidth; todo(); } });
    ancho = cont.clientWidth; todo();
  }

  // ------------------------------------------------------------ autoprueba
  window.mefMapaTest = function () {
    const D = datos(), r = [], ok = (n, c, d) => r.push({ prueba: n, ok: !!c, detalle: d });
    if (!D) { console.warn("sin datos"); return false; }
    const G = grafo(JSON.parse(JSON.stringify(D))), ids = D.conceptos.map(c => c.id);
    ok("conceptos de la serie (no los del tintero)", ids.length >= 70, ids.length);
    ok("ids únicos", new Set(ids).size === ids.length);
    ok("todos con estación y nivel conocidos", D.conceptos.every(c => D.estaciones.some(e => e.nombre === c.estacion) && NIVELES.some(n => n[0] === c.nivel)));
    ok("todos los «antes» existen", D.conceptos.every(c => c.antes.every(a => ids.includes(a))), D.conceptos.filter(c => c.antes.some(a => !ids.includes(a))).map(c => c.id));
    ok("sin ciclos (nadie es requisito de sí mismo)", ids.every(id => !G.previos(id).has(id)));
    const niv = recorrido(D, "nivelacion");
    ok("nivelación: 27 conceptos, todos G→M", niv.length === 27 && niv.every(x => G.N[x.id].nivel === "G→M"), niv.length);
    ok("etiqueta corta para todos", ids.every(id => ET[id]), ids.filter(id => !ET[id]));
    const sv = document.querySelector(".mef-mapa svg");
    if (sv) {
      const rs = [...sv.querySelectorAll(".nodo rect")].map(x => [+x.getAttribute("x"), +x.getAttribute("y"), +x.getAttribute("width"), +x.getAttribute("height")]);
      let solapes = 0; for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], b = rs[j]; if (a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]) solapes++; }
      ok("un recuadro por concepto y ninguno se solapa", rs.length === ids.length && solapes === 0, [rs.length, solapes]);
    }
    console.table(r); return r.every(x => x.ok);
  };

  function arranca() {
    const D = datos(); if (!D) return;
    document.querySelectorAll('.mef-int[data-widget="mapa"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; mapa(el, D); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
