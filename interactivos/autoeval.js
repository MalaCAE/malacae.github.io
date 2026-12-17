// Autoevaluación al final de las fichas T1-T4: 5 preguntas cortas de opción múltiple, corrección inmediata y
// explicación con el enlace al apartado. Las preguntas y las explicaciones salen del texto de cada ficha
// (biblioteca/metodo/T1..T4 de los apuntes, tal como las genera build.py): no añaden contenido.
// Autoprueba: window.mefAutoevalTest() en la consola.
// Uso: <div class="mef-int" data-widget="autoeval-T1"></div>   (T1, T2, T3 o T4)
(function () {
  "use strict";
  const VERDE = "#2ca02c", ROJO = "#d62728";
  // [pregunta, [opciones], índice de la correcta, explicación, ancla del apartado, título del apartado]
  const P = {
    T1: [
      ["¿Cuántos grados de libertad tiene cada nodo de un tetraedro (un elemento sólido)?",
        ["Tres traslaciones y tres giros", "Tres traslaciones y ningún giro", "Dos traslaciones", "Uno por cada elemento al que pertenece"], 1,
        "Los elementos sólidos tienen 3 traslaciones por nodo y ningún giro. Por eso un momento no se puede aplicar en un nodo (se reparte como fuerzas sobre una cara) y las reacciones son solo fuerzas. Las láminas y las vigas sí tienen 6 gdl por nodo.",
        "sec-T1-gdl", "Grados de libertad"],
      ["Las cargas de una pieza están en equilibrio, pero las sujeciones dejan libre un giro. ¿Qué pasa al calcular?",
        ["Nada: si las cargas están equilibradas, la solución es única", "La matriz de rigidez es singular: no hay solución única", "El programa añade por su cuenta la sujeción que falta"], 1,
        "No basta con que las cargas estén en equilibrio: si queda libre algún movimiento de sólido rígido, [K] es singular. El solver se detiene o, como en el eje de la práctica 4, da desplazamientos absurdos con el aviso «Se calcularon demasiados desplazamientos».",
        "sec-T1-sujeciones", "Por qué hacen falta sujeciones"],
      ["¿Qué calcula directamente el solver?",
        ["Los desplazamientos de los nodos", "Las tensiones en los nodos", "Las deformaciones unitarias", "La tensión de von Mises"], 0,
        "Los desplazamientos de los nodos son la incógnita primaria. Las deformaciones unitarias se obtienen derivando, las tensiones con la ley de Hooke y las reacciones con las filas de [K] que se apartaron.",
        "sec-T1-derivados", "Los desplazamientos primero; todo lo demás, después"],
      ["En un modelo 3D de tetraedros divides por dos el tamaño de elemento. ¿Por cuánto se multiplica, más o menos, el número de nodos?",
        ["Por 2", "Por 4", "Por entre 6 y 7", "Por 16"], 2,
        "En 3D, algo menos de 2³ = 8: entre 6 y 7. En la célula de carga de la práctica 12, de 3046 a 19 613 y a 133 377 nodos. Por eso no se refina «por si acaso» toda la pieza: se refina donde hace falta.",
        "sec-T1-K", "La matriz de rigidez y el coste de cálculo"],
      ["¿Por qué, en un estático lineal, se pueden resolver muchos casos de carga con la misma matriz [K]?",
        ["Porque es dispersa", "Porque es simétrica", "Porque es constante: depende de la geometría, la malla y el material, no de las cargas"], 2,
        "[K] es cuadrada, simétrica, dispersa y, en lineal, constante. La última propiedad es la que permite resolver muchos casos de carga con la misma matriz y sumar sus efectos (ficha T4).",
        "sec-T1-K", "La matriz de rigidez y el coste de cálculo"],
    ],
    T2: [
      ["En la barra a flexión de la práctica 3, con tetraedros lineales, ¿cómo sale la flecha frente a la teórica?",
        ["Menor: el elemento lineal es demasiado rígido (bloqueo)", "Mayor: el elemento lineal es demasiado flexible", "Igual: la geometría de la barra es exacta"], 0,
        "Un elemento de aristas rectas no puede curvarse: para que sus caras giren se deforma como un trapecio y aparece una deformación por cortante que la pieza no tiene. Es el bloqueo: desplazamientos y tensiones menores que los reales. El cuadrático reproduce la flexión pura.",
        "sec-T2-desplazamientos", "La aproximación de desplazamientos: lineal o cuadrática"],
      ["En la barra a tracción de la práctica 2 (3,1 mm de diámetro, elementos de 1,5 mm) con tetraedros lineales, el desplazamiento y la tensión salen mayores que los teóricos. ¿Por qué?",
        ["Porque el elemento lineal no reproduce la deformación constante", "Porque las aristas rectas recortan material: la sección del modelo es menor que la de la barra", "Porque falta refinar en el empotramiento"], 1,
        "Es la aproximación geométrica. Con seis elementos alrededor de un círculo, los lineales pierden el 17 % del área; los cuadráticos, que colocan el nodo intermedio sobre la superficie, menos del 0,3 %. Todo elemento bien formulado reproduce sin error la deformación constante.",
        "sec-T2-geometria", "La aproximación geométrica: aristas rectas o curvas"],
      ["Las funciones de forma de un elemento suman 1 en cualquier punto. ¿Qué garantiza esa propiedad?",
        ["Que en cada nodo el desplazamiento interpolado es exactamente el calculado", "Que el elemento reproduce sin error un movimiento de sólido rígido", "Que la tensión es continua entre elementos"], 1,
        "Si todos los nodos se mueven lo mismo, todo el elemento se mueve lo mismo, sin deformarse. La otra propiedad (1 en su nodo y 0 en los demás) es la que hace que el desplazamiento en cada nodo sea el calculado.",
        "sec-T2-forma", "Funciones de forma: interpolar entre nodos"],
      ["¿Cuántos nodos tiene el tetraedro de «alta calidad» de SolidWorks y cómo varía la tensión dentro de él?",
        ["4 nodos; tensión constante", "10 nodos; tensión cuadrática", "10 nodos; tensión lineal", "4 nodos; tensión lineal"], 2,
        "El cuadrático tiene 10 nodos (30 gdl), aristas curvas y desplazamiento cuadrático; su derivada, la deformación, y con ella la tensión, varía linealmente. El lineal (borrador) tiene 4 nodos y tensión constante.",
        "sec-T2-tetras", "Los elementos sólidos de SolidWorks"],
      ["En una singularidad, ¿qué método de refinado hace converger la tensión?",
        ["El método h (elementos más pequeños)", "El método p (elementos de más orden)", "Ninguno de los dos"], 2,
        "Allí la tensión exacta es infinita y ningún refinado la hace converger. El método p converge más deprisa cuando la solución es suave; el h funciona mejor donde hay cambios bruscos; ninguno arregla una singularidad.",
        "sec-T2-hp", "Métodos h y p: dos maneras de mejorar la solución"],
    ],
    T3: [
      ["Una pieza se traslada y gira como sólido rígido, con desplazamientos grandes. ¿Qué tensión tiene?",
        ["Nula: la distancia entre sus puntos no cambia", "Proporcional al desplazamiento", "Depende de la escala de la deformada"], 0,
        "Puede haber desplazamiento sin deformación: si la distancia entre los puntos no cambia, no hay deformación unitaria y, por la ley de Hooke, tampoco tensión.",
        "sec-T3-palabras", "Tres palabras que no son sinónimos"],
      ["¿Dónde son más precisas las tensiones que calcula un elemento?",
        ["En sus nodos", "En sus puntos de integración (puntos de Gauss)", "En el centro de sus aristas"], 1,
        "El programa calcula las tensiones en los puntos de integración, donde son más precisas, y las extrapola a los nodos para pintar el mapa. En los extremos de cada elemento el error es máximo.",
        "sec-T3-puntos", "Dónde se calculan las tensiones"],
      ["Con una malla gruesa, el trazado nodal (el de por defecto) sale suave y sin saltos en la zona de interés. ¿Qué indica?",
        ["Que el resultado es fiable: no hay saltos", "Que la malla ya ha convergido", "Nada por sí solo: el promedio borra los saltos, que eran el síntoma del error"], 2,
        "Un mapa suave no es un mapa fiable. El promedio nodal borra los saltos y, en el contorno, se queda por debajo del pico. Hay que compararlo con el trazado de valores en los elementos: si este muestra saltos grandes, la malla es demasiado gruesa ahí.",
        "sec-T3-promedio", "Valores elementales y valores nodales"],
      ["El ERR es pequeño en la zona de interés. ¿Qué se puede decir?",
        ["Que el modelo es correcto", "Que la malla resuelve bien el modelo que le hemos dado; nada de sujeciones, cargas o material", "Que la tensión ya no cambiará con otra malla, sea cual sea el modelo"], 1,
        "El ERR mide solo el error de discretización. Un ERR pequeño indica que el modelo está bien resuelto, no que el modelo sea correcto: no sabe nada de una sujeción mal puesta, de una carga mal estimada o de un material equivocado.",
        "sec-T3-zz", "El campo mejorado y la estimación del error"],
      ["Quieres comparar con la teoría de vigas la tensión en la cara comprimida de una barra a flexión. ¿Qué trazado usas?",
        ["La componente en la dirección de la barra (SX, por ejemplo), con el sistema de referencia adecuado", "Von Mises (VON)", "La intensidad (INT)"], 0,
        "Von Mises no tiene signo: la fibra traccionada y la comprimida dan el mismo valor. Para comparar con la teoría de barras y vigas hay que representar la componente adecuada.",
        "sec-T3-vonmises", "Un número para resumir: la tensión de von Mises"],
    ],
    T4: [
      ["En un estático lineal duplicas la carga. ¿Qué pasa con las tensiones?",
        ["Se duplican, igual que los desplazamientos y las deformaciones", "Se multiplican por 4", "Depende de si el material plastifica: el programa lo tiene en cuenta"], 0,
        "Con las tres hipótesis del lineal, [K] es constante y la respuesta es proporcional a la carga. El programa aplica Hooke sin límite: no tiene en cuenta la plasticidad.",
        "sec-T4-lineal", "El estático lineal y sus tres hipótesis"],
      ["En un punto, el caso de carga A da σVM = 50 MPa y el caso B, 40 MPa. ¿Cuánto vale σVM con los dos casos a la vez?",
        ["90 MPa", "√(50² + 40²) ≈ 64 MPa", "No se sabe con esos datos: hay que sumar las componentes y calcular von Mises después"], 2,
        "Lo que se superpone son las componentes. La tensión de von Mises, las principales y el coeficiente de seguridad son funciones no lineales de ellas: σVM(A + B) ≠ σVM(A) + σVM(B).",
        "sec-T4-superposicion", "Superposición: una matriz, muchos casos de carga"],
      ["En un estático lineal, von Mises supera el límite elástico. ¿Qué hace el programa?",
        ["Avisa y corta el cálculo", "Recalcula esa zona con plasticidad", "No avisa: sigue dando tensiones proporcionales a la carga, ficticias por encima del límite"], 2,
        "Lo que sí dice el resultado es que esa zona plastifica. Si es un pico muy local, puede ser aceptable; si es una zona extensa, hay que rediseñar o hacer un análisis no lineal de material.",
        "sec-T4-lineal", "El estático lineal y sus tres hipótesis"],
      ["El programa avisa de desplazamientos grandes y ofrece activar «grandes desplazamientos». ¿Qué haces primero?",
        ["Activarla: es lo que pide el programa", "Comprobar las sujeciones: el aviso a menudo esconde un movimiento de sólido rígido, y la opción no arregla un modelo mal sujeto", "Pasar a elementos lineales"], 1,
        "Si el aviso viene de un movimiento libre (como el giro del eje de la práctica 4), la matriz es singular con la opción o sin ella. Bien usada, la opción sirve para comprobar si el lineal basta: si los resultados cambian unos pocos por ciento, valía.",
        "sec-T4-nolineal", "Cuando la respuesta deja de ser lineal"],
      ["Al cargar, una holgura entre dos piezas se cierra. ¿Qué tipo de no linealidad es?",
        ["De material", "Geométrica", "De contacto"], 2,
        "En la de contacto las condiciones de contorno cambian con la carga: una holgura se cierra, dos piezas se separan o deslizan, y cambia la zona por la que pasa la carga.",
        "sec-T4-nolineal", "Cuando la respuesta deja de ser lineal"],
    ],
  };

  const css = `
  .mef-int.mef-auto{border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:12px 14px;margin:1.2em 0;font-size:.95em}
  .mef-auto .preg{margin:0 0 14px}
  .mef-auto .preg p{margin:0 0 6px}
  .mef-auto .ops{display:flex;flex-direction:column;gap:4px;align-items:flex-start}
  .mef-auto button.op{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:3px 10px;cursor:pointer;text-align:left}
  .mef-auto button.op:disabled{cursor:default}
  .mef-auto button.op.bien{border-color:${VERDE};background:rgba(44,160,44,.15)}
  .mef-auto button.op.mal{border-color:${ROJO};background:rgba(214,39,40,.12);text-decoration:line-through}
  .mef-auto .expl{margin-top:6px;padding:6px 10px;border-left:3px solid rgba(128,128,128,.5);font-size:.95em}
  .mef-auto .pie{display:flex;gap:12px;align-items:center;flex-wrap:wrap;border-top:1px solid rgba(128,128,128,.3);padding-top:8px}
  .mef-auto .pie button{border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;border-radius:5px;padding:2px 10px;cursor:pointer}`;
  if (!document.getElementById("mef-int-css-auto")) { const s = document.createElement("style"); s.id = "mef-int-css-auto"; s.textContent = css; document.head.appendChild(s); }

  function autoeval(cont, fid) {
    const Q = P[fid]; if (!Q) return;
    cont.classList.add("mef-auto");
    function pinta() {
      cont.innerHTML = "";
      let hechas = 0, bien = 0;
      const marcador = document.createElement("span");
      Q.forEach(([txt, ops, ok, expl, ancla, tit], i) => {
        const d = document.createElement("div"); d.className = "preg";
        d.innerHTML = `<p><b>${i + 1}.</b> ${txt}</p>`;
        const cajaOps = document.createElement("div"); cajaOps.className = "ops"; d.appendChild(cajaOps);
        const ex = document.createElement("div"); ex.className = "expl"; ex.hidden = true; d.appendChild(ex);
        const bs = ops.map((o, j) => {
          const b = document.createElement("button"); b.className = "op"; b.textContent = String.fromCharCode(97 + j) + ") " + o;
          b.onclick = () => {
            bs.forEach((x, k) => { x.disabled = true; if (k === ok) x.classList.add("bien"); });
            if (j !== ok) b.classList.add("mal");
            hechas++; if (j === ok) bien++;
            ex.hidden = false;
            ex.innerHTML = `<b style="color:${j === ok ? VERDE : ROJO}">${j === ok ? "Correcto." : "No."}</b> ${expl} <a href="#${ancla}">Repasa «${tit}»</a>.`;
            marcador.textContent = `${bien} de ${hechas} acertadas` + (hechas === Q.length ? (bien === Q.length ? ". Todo bien." : `. Repasa los apartados de las que has fallado.`) : ` (quedan ${Q.length - hechas})`);
          };
          cajaOps.appendChild(b); return b;
        });
        cont.appendChild(d);
      });
      const pie = document.createElement("div"); pie.className = "pie";
      marcador.textContent = `${Q.length} preguntas: elige una respuesta en cada una.`;
      const r = document.createElement("button"); r.textContent = "Empezar de nuevo"; r.onclick = pinta;
      pie.appendChild(marcador); pie.appendChild(r); cont.appendChild(pie);
    }
    pinta();
  }

  window.mefAutoevalTest = function () {
    const r = [], ok = (n, c, d) => r.push({ prueba: n, ok: !!c, detalle: d });
    Object.entries(P).forEach(([f, Q]) => {
      ok(`${f}: entre 3 y 5 preguntas`, Q.length >= 3 && Q.length <= 5, Q.length);
      ok(`${f}: la correcta existe en cada pregunta`, Q.every(q => q[2] >= 0 && q[2] < q[1].length));
      ok(`${f}: la correcta no está siempre en el mismo sitio`, new Set(Q.map(q => q[2])).size > 1 || Q.length < 3);
      ok(`${f}: anclas con el prefijo de la ficha`, Q.every(q => q[4].startsWith(`sec-${f}-`)));
      const enPagina = document.querySelector(`[data-widget="autoeval-${f}"]`);
      if (enPagina) ok(`${f}: las anclas existen en la página`, Q.every(q => document.getElementById(q[4])), Q.filter(q => !document.getElementById(q[4])).map(q => q[4]));
    });
    console.table(r); return r.every(x => x.ok);
  };

  function arranca() {
    document.querySelectorAll('.mef-int[data-widget^="autoeval-"]').forEach(el => { if (el.dataset.listo) return; el.dataset.listo = 1; autoeval(el, el.dataset.widget.slice(9)); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
