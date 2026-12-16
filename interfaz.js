"use strict";

(function iniciarSimulador() {
var modelo = window.modeloMatematicoRL;
if (!modelo) {
return;
}

var valoresIniciales = {
resistencia: 3,
inductancia: 1,
unidadInductancia: "H",
corrienteInicial: 5
};

var estado = {
resistencia: valoresIniciales.resistencia,
inductancia: valoresIniciales.inductancia,
unidadInductancia: valoresIniciales.unidadInductancia,
corrienteInicial: valoresIniciales.corrienteInicial,
magnitudActiva: "corrientes",
elementosVisibles: {
inductor: true,
resistencia: true,
dependiente: true
},
mostrarValoresDiagrama: true,
etapaActiva: 0,
verTodoPasos: false
};

var referencias = {
formularioParametros: document.getElementById("formularioParametros"),
numeroR: document.getElementById("numeroR"),
numeroL: document.getElementById("numeroL"),
numeroI0: document.getElementById("numeroI0"),
unidadH: document.getElementById("unidadH"),
unidadMh: document.getElementById("unidadMh"),
botonReiniciar: document.getElementById("botonReiniciar"),
botonValoresDiagrama: document.getElementById("botonValoresDiagrama"),
grupoValoresSvg: document.getElementById("grupoValoresSvg"),
svgValorR: document.getElementById("svgValorR"),
svgValorL: document.getElementById("svgValorL"),
svgNumeroI0: document.getElementById("svgNumeroI0"),
lienzoGrafica: document.getElementById("lienzoGrafica"),
avisoSinGrafica: document.getElementById("avisoSinGrafica"),
botonVerTodo: document.getElementById("botonVerTodo"),
navegacionEtapas: document.getElementById("navegacionEtapas"),
contenedorEtapas: document.getElementById("contenedorEtapas"),
pieEtapas: document.getElementById("pieEtapas"),
botonAnteriorEtapa: document.getElementById("botonAnteriorEtapa"),
indicadorEtapa: document.getElementById("indicadorEtapa"),
botonSiguienteEtapa: document.getElementById("botonSiguienteEtapa"),
botonesMagnitud: Array.prototype.slice.call(document.querySelectorAll(".botonMagnitud")),
chipsElemento: Array.prototype.slice.call(document.querySelectorAll(".chipElemento")),
botonesEtapa: Array.prototype.slice.call(document.querySelectorAll(".botonEtapa")),
botonesPaso: Array.prototype.slice.call(document.querySelectorAll(".botonPaso"))
};

var instanciaGrafica = null;
var temporizadorRepeticion = null;
var intervaloRepeticion = null;

function formatearNumero(valor, decimalesMaximos) {
var limite = typeof decimalesMaximos === "number" ? decimalesMaximos : 4;
var limpio = modelo.quitarCeroNegativo(Number(valor));
if (!Number.isFinite(limpio) || limpio === 0) {
return "0";
}
var magnitud = Math.abs(limpio);
var decimalesNecesarios = limite;
if (magnitud < 1) {
var cerosIniciales = Math.max(0, -Math.floor(Math.log10(magnitud)) - 1);
decimalesNecesarios = Math.min(12, Math.max(limite, cerosIniciales + 3));
}
var textoFijo = limpio.toFixed(decimalesNecesarios).replace(/\.?0+$/, "");
return textoFijo === "-0" ? "0" : textoFijo;
}

function obtenerInductanciaEnUnidadVisible() {
if (estado.unidadInductancia === "mH") {
return estado.inductancia * 1000;
}
return estado.inductancia;
}

function obtenerTextoInductancia() {
var cantidad = obtenerInductanciaEnUnidadVisible();
return formatearNumero(cantidad, 4) + " " + estado.unidadInductancia;
}

function obtenerExponenteTexto(constanteTiempo, factorDos) {
var textoTau = formatearNumero(constanteTiempo, 4);
if (factorDos) {
return textoTau === "1" ? "e^{-2t}" : "e^{-2t/" + textoTau + "}";
}
return textoTau === "1" ? "e^{-t}" : "e^{-t/" + textoTau + "}";
}

function obtenerConfiguracionCampo(idCampo) {
if (idCampo === "numeroR") {
return {
minimo: 0.1,
paso: 0.5,
obtenerValor: function () {
return estado.resistencia;
},
aplicarValor: function (nuevo) {
estado.resistencia = Math.max(0.1, nuevo);
}
};
}
if (idCampo === "numeroL") {
var enMili = estado.unidadInductancia === "mH";
return {
minimo: enMili ? 1 : 0.01,
paso: enMili ? 50 : 0.1,
obtenerValor: function () {
return obtenerInductanciaEnUnidadVisible();
},
aplicarValor: function (nuevo) {
var minimoVisible = enMili ? 1 : 0.01;
var acotado = Math.max(minimoVisible, nuevo);
estado.inductancia = enMili ? acotado / 1000 : acotado;
}
};
}
return {
minimo: -Infinity,
paso: 0.5,
obtenerValor: function () {
return estado.corrienteInicial;
},
aplicarValor: function (nuevo) {
estado.corrienteInicial = nuevo;
}
};
}

function sincronizarCamposEntrada() {
referencias.numeroR.value = formatearNumero(estado.resistencia, 4);
referencias.numeroL.value = formatearNumero(obtenerInductanciaEnUnidadVisible(), 4);
referencias.numeroL.min = estado.unidadInductancia === "mH" ? "1" : "0.01";
referencias.numeroL.step = estado.unidadInductancia === "mH" ? "50" : "0.1";
referencias.numeroI0.value = formatearNumero(estado.corrienteInicial, 4);
referencias.unidadH.checked = estado.unidadInductancia === "H";
referencias.unidadMh.checked = estado.unidadInductancia === "mH";
}

function modificarCampoPorPaso(idCampo, direccion) {
var configuracion = obtenerConfiguracionCampo(idCampo);
var base = configuracion.obtenerValor();
var siguiente = Number((base + direccion * configuracion.paso).toFixed(4));
if (siguiente < configuracion.minimo) {
siguiente = configuracion.minimo;
}
configuracion.aplicarValor(siguiente);
sincronizarCamposEntrada();
actualizarTodo();
}

function actualizarDiagrama() {
referencias.svgValorR.textContent = formatearNumero(estado.resistencia, 3) + " \u03A9";
referencias.svgValorL.textContent = obtenerTextoInductancia();
referencias.svgNumeroI0.textContent = formatearNumero(estado.corrienteInicial, 3);

referencias.grupoValoresSvg.classList.toggle("oculto", !estado.mostrarValoresDiagrama);
referencias.botonValoresDiagrama.setAttribute("aria-pressed", String(estado.mostrarValoresDiagrama));
}

function construirSeriesGrafica(muestras, constantes) {
var activos = estado.elementosVisibles;
var series = [];
var catalogo = {
inductor: { nombre: "Inductor", color: "#008E5A" },
resistencia: { nombre: "Resistencia", color: "#D97706" },
dependiente: { nombre: "Fuente dependiente", color: "#E11D48" }
};

function crearDataset(clave, selectorValor, guion) {
var meta = catalogo[clave];
return {
label: meta.nombre,
borderColor: meta.color,
backgroundColor: meta.color,
borderWidth: 2.3,
borderDash: guion || [],
pointRadius: 0,
pointHoverRadius: 4,
tension: 0.15,
data: muestras.map(function (punto) {
return { x: punto.tiempo, y: selectorValor(punto) };
})
};
}

if (estado.magnitudActiva === "corrientes") {
if (activos.inductor) {
series.push(crearDataset("inductor", function (punto) { return punto.corrientes.inductor; }));
}
if (activos.resistencia) {
series.push(crearDataset("resistencia", function (punto) { return punto.corrientes.resistencia; }));
}
if (activos.dependiente) {
series.push(crearDataset("dependiente", function (punto) { return punto.corrientes.dependiente; }));
}
return { tituloY: "Corriente (A)", unidad: "A", datasets: series };
}

if (estado.magnitudActiva === "voltaje") {
var activosCount = Number(activos.inductor) + Number(activos.resistencia) + Number(activos.dependiente);
if (activos.inductor) {
series.push(crearDataset("inductor", function (punto) { return punto.voltaje; }));
}
if (activos.resistencia) {
series.push(crearDataset("resistencia", function (punto) { return punto.voltaje; }, activosCount > 1 ? [7, 5] : []));
}
if (activos.dependiente) {
series.push(crearDataset("dependiente", function (punto) { return punto.voltaje; }, activosCount > 1 ? [2, 4] : []));
}
return { tituloY: "Voltaje (V)", unidad: "V", datasets: series };
}

if (estado.magnitudActiva === "potencias") {
if (activos.inductor) {
series.push(crearDataset("inductor", function (punto) { return punto.potencias.inductor; }));
}
if (activos.resistencia) {
series.push(crearDataset("resistencia", function (punto) { return punto.potencias.resistencia; }));
}
if (activos.dependiente) {
series.push(crearDataset("dependiente", function (punto) { return punto.potencias.dependiente; }));
}
return { tituloY: "Potencia (W)", unidad: "W", datasets: series };
}

if (activos.inductor) {
series.push(crearDataset("inductor", function (punto) { return punto.energias.inductor; }));
}
if (activos.resistencia) {
series.push(crearDataset("resistencia", function (punto) { return punto.energias.resistencia; }));
}
if (activos.dependiente) {
series.push(crearDataset("dependiente", function (punto) { return punto.energias.dependiente; }));
}
if (series.length > 0 && muestras.length > 0) {
var energiaInicial = muestras[0].energias.inicial;
series.push({
label: "Energía inicial W0",
borderColor: "#64748B",
backgroundColor: "#64748B",
borderWidth: 1.5,
borderDash: [5, 5],
pointRadius: 0,
pointHoverRadius: 0,
tension: 0,
data: [
{ x: 0, y: energiaInicial },
{ x: constantes.tiempoEstablecimiento, y: energiaInicial }
]
});
}
return { tituloY: "Energía (J)", unidad: "J", datasets: series };
}

function renderizarGrafica(constantes) {
if (typeof window.Chart !== "function") {
referencias.avisoSinGrafica.textContent = "La gráfica requiere Chart.js. Los cálculos algebraicos siguen disponibles.";
referencias.avisoSinGrafica.classList.remove("oculto");
return;
}

var hayElementosVisibles = estado.elementosVisibles.inductor
|| estado.elementosVisibles.resistencia
|| estado.elementosVisibles.dependiente;

if (hayElementosVisibles) {
referencias.avisoSinGrafica.classList.add("oculto");
} else {
referencias.avisoSinGrafica.textContent = "Activa al menos un elemento arriba para mostrar su curva.";
referencias.avisoSinGrafica.classList.remove("oculto");
}

var muestras = modelo.simularHastaCincoTau(
estado.resistencia,
estado.inductancia,
estado.corrienteInicial,
200
);
var configuracion = construirSeriesGrafica(muestras, constantes);
var tau = constantes.constanteTiempo;
var limiteTiempo = constantes.tiempoEstablecimiento;

var opciones = {
responsive: true,
maintainAspectRatio: false,
animation: false,
interaction: {
mode: "index",
intersect: false
},
layout: {
padding: { top: 8, right: 16, bottom: 4, left: 6 }
},
plugins: {
legend: {
display: false
},
tooltip: {
backgroundColor: "#0F172A",
titleColor: "#F8FAFC",
bodyColor: "#E2E8F0",
padding: 9,
cornerRadius: 8,
callbacks: {
title: function (elementos) {
if (!elementos || !elementos.length) {
return "";
}
var tiempo = elementos[0].parsed.x;
var multiploTau = tau > 0 ? tiempo / tau : 0;
return "t = " + formatearNumero(tiempo, 4) + " s (" + formatearNumero(multiploTau, 2) + "\u03C4)";
},
label: function (contexto) {
return contexto.dataset.label + ": " + formatearNumero(contexto.parsed.y, 4) + " " + configuracion.unidad;
}
}
}
},
scales: {
x: {
type: "linear",
min: 0,
max: limiteTiempo,
grid: {
color: "#E2E8F0",
tickLength: 4
},
border: {
color: "#CBD5E1"
},
afterBuildTicks: function (eje) {
var marcas = [];
for (var paso = 0; paso <= 5; paso += 1) {
marcas.push({ value: paso * tau });
}
eje.ticks = marcas;
},
ticks: {
color: "#475569",
font: { size: 10.5, weight: "600" },
maxRotation: 0,
autoSkip: false,
callback: function (valorMarca) {
return formatearNumero(valorMarca, 3) + " s";
}
},
title: {
display: true,
text: "Tiempo t (s)",
color: "#475569",
font: { size: 11, weight: "600" }
}
},
y: {
grace: "10%",
grid: {
color: function (contexto) {
return contexto.tick && contexto.tick.value === 0 ? "#94A3B8" : "#E2E8F0";
}
},
border: {
color: "#CBD5E1"
},
ticks: {
color: "#475569",
font: { size: 11 }
},
title: {
display: true,
text: configuracion.tituloY,
color: "#475569",
font: { size: 11, weight: "600" }
}
}
}
};

if (instanciaGrafica) {
instanciaGrafica.data.datasets = configuracion.datasets;
instanciaGrafica.options = opciones;
instanciaGrafica.update("none");
return;
}

instanciaGrafica = new window.Chart(referencias.lienzoGrafica.getContext("2d"), {
type: "line",
data: { datasets: configuracion.datasets },
options: opciones
});
}

function renderizarLatex(elemento, expresion) {
if (window.katex && typeof window.katex.render === "function") {
try {
window.katex.render(expresion, elemento, { displayMode: true, throwOnError: false });
return;
} catch (errorKatex) {
elemento.classList.add("respaldoFormula");
elemento.textContent = expresion;
return;
}
}
elemento.classList.add("respaldoFormula");
elemento.textContent = expresion;
}

function construirEtapasDesarrollo(constantes) {
var textoR = formatearNumero(estado.resistencia, 4);
var textoL = formatearNumero(estado.inductancia, 4);
var textoI0 = formatearNumero(estado.corrienteInicial, 4);
var textoI0Par = estado.corrienteInicial < 0 ? "(" + textoI0 + ")" : textoI0;
var textoReq = formatearNumero(constantes.resistenciaEquivalente, 4);
var textoTau = formatearNumero(constantes.constanteTiempo, 4);
var textoCincoTau = formatearNumero(constantes.tiempoEstablecimiento, 4);
var textoCoef = formatearNumero(constantes.coeficienteEcuacion, 4);
var expTau = obtenerExponenteTexto(constantes.constanteTiempo, false);
var expDosTau = obtenerExponenteTexto(constantes.constanteTiempo, true);
var esCeroInicial = estado.corrienteInicial === 0;
var prefijoTau = textoTau === "1" ? "" : textoTau + "\\,";
var prefijoCoef = textoCoef === "1" ? "" : textoCoef + "\\,";
var ecuacionInductor = textoL === "1"
? "v_L = 1\\,\\frac{di_L}{dt} = \\frac{di_L}{dt} \\quad (1), \\qquad v_L = v_R = v"
: "v_L = " + textoL + "\\,\\frac{di_L}{dt} \\quad (1), \\qquad v_L = v_R = v";
var ecuacionOhm = textoR === "3"
? "i_R = \\frac{v_L}{3} \\implies \\frac{3}{3}\\,v_L + i_L = 0 \\implies v_L + i_L = 0 \\quad (2)"
: "i_R = \\frac{v_L}{" + textoR + "} \\implies \\frac{3}{" + textoR + "}\\,v_L + i_L = 0 \\quad (2)";
var ecuacionEstandar = textoTau === "1"
? "\\frac{di_L}{dt} + i_L = 0"
: "\\frac{di_L}{dt} + \\frac{1}{" + textoTau + "}\\,i_L = 0 \\implies \\frac{di_L}{dt} + " + prefijoCoef + "i_L = 0";
var notaEquivalenciaTau = textoTau === "1"
? ""
: " \\quad \\left(\\text{con } " + textoCoef + " = \\frac{1}{" + textoTau + "} = \\frac{1}{\\tau}\\right)";
var formulaTau = "\\tau = \\frac{L}{R_{eq}} = \\frac{" + textoL + "}{" + textoReq + "} = " + textoTau + "\\text{ s}, \\qquad 5\\tau = " + textoCincoTau + "\\text{ s}";
var enCero = modelo.evaluarCircuito(
estado.resistencia,
estado.inductancia,
estado.corrienteInicial,
0
);

var etapa3 = esCeroInicial
? {
numero: 3,
titulo: "Solución por variables separables",
nota: "Con condición inicial i<sub>L</sub>(0) = 0 A no hay energía magnética almacenada y el circuito permanece en equilibrio:",
bloques: [
{
etiqueta: "Solución trivial homogénea",
lineas: [
"i_L(0) = 0\\text{ A} \\implies \\frac{di_L}{dt} = 0"
]
},
{
etiqueta: "Resistencia equivalente y constante de tiempo",
lineas: [
"R_{eq} = \\frac{" + textoR + "}{3} = " + textoReq + "\\,\\Omega",
formulaTau
]
},
{
etiqueta: "Corriente del inductor para todo t \u2265 0",
destacado: true,
lineas: [
"i_L(t) = 0\\text{ A}"
]
}
]
}
: {
numero: 3,
titulo: "Solución por variables separables",
nota: "Se integra respecto al tiempo, se despeja i<sub>L</sub>(t) y se evalúa la condición inicial i<sub>L</sub>(0) = " + textoI0 + " A:",
bloques: [
{
etiqueta: "Resistencia equivalente y constante de tiempo",
lineas: [
"R_{eq} = \\frac{" + textoR + "}{3} = " + textoReq + "\\,\\Omega",
formulaTau
]
},
{
etiqueta: "Separación, integración y forma exponencial",
lineas: [
"\\int \\frac{di_L}{i_L} = -\\int " + prefijoCoef + "dt \\implies \\ln|i_L| = -" + prefijoCoef + "t + K",
"i_L(t) = \\pm e^{K}\\,e^{-" + prefijoCoef + "t} = A\\," + expTau + notaEquivalenciaTau
]
},
{
etiqueta: "Evaluación en t = 0 y corriente del inductor",
destacado: true,
lineas: [
"i_L(0) = A\\,e^{0} = " + textoI0 + " \\implies i_L(t) = " + textoI0 + "\\," + expTau + "\\text{ A}"
]
}
]
};

var etapa4 = esCeroInicial
? {
numero: 4,
titulo: "Corrientes de rama y voltaje común",
nota: "De 3i<sub>R</sub> + i<sub>L</sub> = 0 y la Ley de Ohm se obtienen directamente i<sub>R</sub>(t), 2i<sub>R</sub>(t) y v(t):",
bloques: [
{
etiqueta: "Corriente en la resistencia y en la fuente controlada",
lineas: [
"i_R(t) = 0\\text{ A}, \\qquad 2i_R(t) = 0\\text{ A}"
]
},
{
etiqueta: "Voltaje común en paralelo",
destacado: true,
lineas: [
"v(t) = 0\\text{ V}"
]
}
]
}
: {
numero: 4,
titulo: "Corrientes de rama y voltaje común",
nota: "De 3i<sub>R</sub> + i<sub>L</sub> = 0 y la Ley de Ohm se obtienen directamente i<sub>R</sub>(t), 2i<sub>R</sub>(t) y v(t):",
bloques: [
{
etiqueta: "Corriente en la resistencia y en la fuente controlada",
lineas: [
"i_R(t) = -\\frac{1}{3}\\left(" + textoI0 + "\\," + expTau + "\\right) = " + formatearNumero(enCero.corrientes.resistencia, 4) + "\\," + expTau + "\\text{ A}",
"2i_R(t) = " + formatearNumero(enCero.corrientes.dependiente, 4) + "\\," + expTau + "\\text{ A}"
]
},
{
etiqueta: "Voltaje común en paralelo",
destacado: true,
lineas: [
"v(t) = " + textoR + "\\,i_R(t) = " + formatearNumero(enCero.voltaje, 4) + "\\," + expTau + "\\text{ V}"
]
}
]
};

var etapa5 = esCeroInicial
? {
numero: 5,
titulo: "Potencias y conservación de energía",
nota: "Sin corriente inicial ni energía almacenada, todas las potencias y energías permanecen en cero:",
bloques: [
{
etiqueta: "Potencias instantáneas (p = v \u00B7 i)",
lineas: [
"p_L(t) = 0\\text{ W}, \\qquad p_R(t) = 0\\text{ W}, \\qquad p_{\\text{dep}}(t) = 0\\text{ W}"
]
},
{
etiqueta: "Energía magnética inicial",
lineas: [
"W_0 = \\frac{1}{2}(" + textoL + ")(0)^2 = 0\\text{ J}"
]
},
{
etiqueta: "Distribución de energía en el tiempo",
destacado: true,
lineas: [
"w_L(t) = 0\\text{ J}, \\qquad w_R(t) = 0\\text{ J}, \\qquad w_{\\text{dep}}(t) = 0\\text{ J}"
]
}
]
}
: {
numero: 5,
titulo: "Potencias y conservación de energía",
nota: "Bajo convención pasiva (p < 0 entrega, p > 0 absorbe), al multiplicar v(t)·i(t) el exponente resulta -2t/τ y al integrar p(t) se obtiene w(t) (R disipa 1/3 de W<sub>0</sub> y 2i<sub>R</sub> absorbe 2/3):",
bloques: [
{
etiqueta: "Potencias instantáneas (p = v \u00B7 i)",
lineas: [
"p_L(t) = " + formatearNumero(enCero.potencias.inductor, 4) + "\\," + expDosTau + "\\text{ W}",
"p_R(t) = " + formatearNumero(enCero.potencias.resistencia, 4) + "\\," + expDosTau + "\\text{ W}",
"p_{\\text{dep}}(t) = " + formatearNumero(enCero.potencias.dependiente, 4) + "\\," + expDosTau + "\\text{ W}"
]
},
{
etiqueta: "Energía magnética inicial",
lineas: [
"W_0 = \\frac{1}{2}(" + textoL + ")(" + textoI0Par + ")^2 = " + formatearNumero(enCero.energias.inicial, 4) + "\\text{ J}"
]
},
{
etiqueta: "Distribución de energía en el tiempo",
destacado: true,
lineas: [
"w_L(t) = " + formatearNumero(enCero.energias.inicial, 4) + "\\," + expDosTau + "\\text{ J}",
"w_R(t) = " + formatearNumero(enCero.energias.inicial / 3, 4) + "(1 - " + expDosTau + ")\\text{ J}",
"w_{\\text{dep}}(t) = " + formatearNumero((2 * enCero.energias.inicial) / 3, 4) + "(1 - " + expDosTau + ")\\text{ J}"
]
}
]
};

return [
{
numero: 1,
titulo: "Relaciones en paralelo, LCK y Ley de Ohm",
nota: "Con R = " + textoR + " \u03A9 y L = " + obtenerTextoInductancia() + ", las tres ramas comparten el mismo voltaje:",
bloques: [
{
etiqueta: "Voltaje en el inductor y conexión en paralelo",
lineas: [ecuacionInductor]
},
{
etiqueta: "Ley de Corrientes de Kirchhoff (LCK)",
lineas: [
"i_R + 2i_R + i_L = 0 \\implies 3i_R + i_L = 0"
]
},
{
etiqueta: "Ley de Ohm en la resistencia",
lineas: [ecuacionOhm]
}
]
},
{
numero: 2,
titulo: "Ecuación diferencial de primer orden",
nota: "Se sustituye (1) en (2) para dejar la ecuación en términos de i<sub>L</sub>(t) con t \u2265 0:",
bloques: [
{
etiqueta: "Sustitución de v<sub>L</sub>",
lineas: [
"\\frac{3}{" + textoR + "}\\left(" + textoL + "\\,\\frac{di_L}{dt}\\right) + i_L = 0 \\implies " + prefijoTau + "\\frac{di_L}{dt} + i_L = 0"
]
},
{
etiqueta: "Forma estándar homogénea",
destacado: true,
lineas: [
ecuacionEstandar
]
}
]
},
etapa3,
etapa4,
etapa5
];
}

function crearTarjetaEtapa(etapa) {
var tarjeta = document.createElement("article");
tarjeta.className = "tarjetaEtapa";

var encabezado = document.createElement("div");
encabezado.className = "encabezadoEtapa";

var insignia = document.createElement("span");
insignia.className = "numeroEtapa";
insignia.textContent = String(etapa.numero);

var titulo = document.createElement("h3");
titulo.className = "tituloEtapa";
titulo.textContent = etapa.titulo;

encabezado.appendChild(insignia);
encabezado.appendChild(titulo);
tarjeta.appendChild(encabezado);

var nota = document.createElement("p");
nota.className = "notaEtapa";
nota.innerHTML = etapa.nota;
tarjeta.appendChild(nota);

etapa.bloques.forEach(function (bloque) {
var caja = document.createElement("div");
caja.className = bloque.destacado ? "bloqueFormula bloqueFormulaDestacado" : "bloqueFormula";

var etiqueta = document.createElement("span");
etiqueta.className = "etiquetaBloque";
etiqueta.innerHTML = bloque.etiqueta;
caja.appendChild(etiqueta);

var lista = document.createElement("div");
lista.className = "listaFormulas";
bloque.lineas.forEach(function (expresion) {
var formula = document.createElement("div");
renderizarLatex(formula, expresion);
lista.appendChild(formula);
});
caja.appendChild(lista);

tarjeta.appendChild(caja);
});

return tarjeta;
}

function renderizarDesarrollo(constantes) {
var etapas = construirEtapasDesarrollo(constantes);
referencias.contenedorEtapas.innerHTML = "";

var listaVisible = estado.verTodoPasos ? etapas : [etapas[estado.etapaActiva]];
listaVisible.forEach(function (etapa) {
referencias.contenedorEtapas.appendChild(crearTarjetaEtapa(etapa));
});

referencias.botonVerTodo.setAttribute("aria-pressed", String(estado.verTodoPasos));
referencias.navegacionEtapas.classList.toggle("oculto", estado.verTodoPasos);
referencias.pieEtapas.classList.toggle("oculto", estado.verTodoPasos);

referencias.botonesEtapa.forEach(function (boton, indice) {
if (indice === estado.etapaActiva) {
boton.setAttribute("aria-current", "step");
} else {
boton.removeAttribute("aria-current");
}
});

referencias.indicadorEtapa.textContent = "Etapa " + (estado.etapaActiva + 1) + " de " + etapas.length;
referencias.botonAnteriorEtapa.disabled = estado.etapaActiva <= 0;
referencias.botonSiguienteEtapa.disabled = estado.etapaActiva >= etapas.length - 1;
}

function actualizarTodo() {
var constantes = modelo.calcularConstanteDeTiempo(estado.resistencia, estado.inductancia);
actualizarDiagrama();
renderizarGrafica(constantes);
renderizarDesarrollo(constantes);
}

function detenerRepeticionPaso() {
clearTimeout(temporizadorRepeticion);
clearInterval(intervaloRepeticion);
temporizadorRepeticion = null;
intervaloRepeticion = null;
}

function seleccionarMagnitud(nuevaMagnitud) {
estado.magnitudActiva = nuevaMagnitud;
referencias.botonesMagnitud.forEach(function (boton) {
var activo = boton.dataset.magnitud === nuevaMagnitud;
boton.setAttribute("aria-selected", String(activo));
boton.setAttribute("tabindex", activo ? "0" : "-1");
});
var constantes = modelo.calcularConstanteDeTiempo(estado.resistencia, estado.inductancia);
renderizarGrafica(constantes);
}

function vincularEventos() {
referencias.formularioParametros.addEventListener("submit", function (evento) {
evento.preventDefault();
});

referencias.numeroR.addEventListener("input", function () {
var valor = Number(referencias.numeroR.value);
if (!Number.isFinite(valor) || valor <= 0) {
return;
}
estado.resistencia = Math.max(0.1, valor);
actualizarTodo();
});

referencias.numeroR.addEventListener("blur", function () {
var valor = Number(referencias.numeroR.value);
if (!Number.isFinite(valor) || valor < 0.1) {
estado.resistencia = 0.1;
}
sincronizarCamposEntrada();
actualizarTodo();
});

referencias.numeroL.addEventListener("input", function () {
var valor = Number(referencias.numeroL.value);
if (!Number.isFinite(valor) || valor <= 0) {
return;
}
var enHenrios = estado.unidadInductancia === "mH" ? valor / 1000 : valor;
estado.inductancia = Math.max(0.001, enHenrios);
actualizarTodo();
});

referencias.numeroL.addEventListener("blur", function () {
var valor = Number(referencias.numeroL.value);
var minimoVisible = estado.unidadInductancia === "mH" ? 1 : 0.01;
if (!Number.isFinite(valor) || valor < minimoVisible) {
estado.inductancia = estado.unidadInductancia === "mH" ? 0.001 : 0.01;
}
sincronizarCamposEntrada();
actualizarTodo();
});

referencias.numeroI0.addEventListener("input", function () {
var valor = Number(referencias.numeroI0.value);
if (!Number.isFinite(valor)) {
return;
}
estado.corrienteInicial = valor;
actualizarTodo();
});

referencias.numeroI0.addEventListener("blur", function () {
if (!Number.isFinite(Number(referencias.numeroI0.value)) || referencias.numeroI0.value.trim() === "") {
estado.corrienteInicial = 0;
}
sincronizarCamposEntrada();
actualizarTodo();
});

[referencias.unidadH, referencias.unidadMh].forEach(function (radio) {
radio.addEventListener("change", function () {
if (!radio.checked) {
return;
}
estado.unidadInductancia = radio.value;
sincronizarCamposEntrada();
actualizarTodo();
});
});

referencias.botonesPaso.forEach(function (boton) {
var campo = boton.dataset.campo;
var direccion = Number(boton.dataset.direccion);

boton.addEventListener("pointerdown", function (evento) {
if (evento.button !== 0) {
return;
}
detenerRepeticionPaso();
modificarCampoPorPaso(campo, direccion);
temporizadorRepeticion = setTimeout(function () {
intervaloRepeticion = setInterval(function () {
modificarCampoPorPaso(campo, direccion);
}, 85);
}, 320);
});

boton.addEventListener("keydown", function (evento) {
if (evento.key === "Enter" || evento.key === " ") {
evento.preventDefault();
modificarCampoPorPaso(campo, direccion);
}
});
});

window.addEventListener("pointerup", detenerRepeticionPaso);
window.addEventListener("pointercancel", detenerRepeticionPaso);

referencias.botonValoresDiagrama.addEventListener("click", function () {
estado.mostrarValoresDiagrama = !estado.mostrarValoresDiagrama;
actualizarDiagrama();
});

referencias.botonesMagnitud.forEach(function (boton, indice) {
boton.addEventListener("click", function () {
seleccionarMagnitud(boton.dataset.magnitud);
});

boton.addEventListener("keydown", function (evento) {
var total = referencias.botonesMagnitud.length;
var siguienteIndice = null;
if (evento.key === "ArrowRight") {
siguienteIndice = (indice + 1) % total;
} else if (evento.key === "ArrowLeft") {
siguienteIndice = (indice - 1 + total) % total;
} else if (evento.key === "Home") {
siguienteIndice = 0;
} else if (evento.key === "End") {
siguienteIndice = total - 1;
}
if (siguienteIndice === null) {
return;
}
evento.preventDefault();
var destino = referencias.botonesMagnitud[siguienteIndice];
destino.focus();
seleccionarMagnitud(destino.dataset.magnitud);
});
});

referencias.chipsElemento.forEach(function (chip) {
chip.addEventListener("click", function () {
var clave = chip.dataset.elemento;
estado.elementosVisibles[clave] = !estado.elementosVisibles[clave];
chip.setAttribute("aria-pressed", String(estado.elementosVisibles[clave]));
var constantes = modelo.calcularConstanteDeTiempo(estado.resistencia, estado.inductancia);
renderizarGrafica(constantes);
});
});

referencias.botonVerTodo.addEventListener("click", function () {
estado.verTodoPasos = !estado.verTodoPasos;
var constantes = modelo.calcularConstanteDeTiempo(estado.resistencia, estado.inductancia);
renderizarDesarrollo(constantes);
referencias.contenedorEtapas.scrollTop = 0;
});

referencias.botonesEtapa.forEach(function (boton, indice) {
boton.addEventListener("click", function () {
estado.etapaActiva = Number(boton.dataset.etapa) || 0;
var constantes = modelo.calcularConstanteDeTiempo(estado.resistencia, estado.inductancia);
renderizarDesarrollo(constantes);
referencias.contenedorEtapas.scrollTop = 0;
});

boton.addEventListener("keydown", function (evento) {
var total = referencias.botonesEtapa.length;
var siguienteIndice = null;
if (evento.key === "ArrowRight") {
siguienteIndice = (indice + 1) % total;
} else if (evento.key === "ArrowLeft") {
siguienteIndice = (indice - 1 + total) % total;
} else if (evento.key === "Home") {
siguienteIndice = 0;
} else if (evento.key === "End") {
siguienteIndice = total - 1;
}
if (siguienteIndice === null) {
return;
}
evento.preventDefault();
var destino = referencias.botonesEtapa[siguienteIndice];
estado.etapaActiva = Number(destino.dataset.etapa) || 0;
var constantes = modelo.calcularConstanteDeTiempo(estado.resistencia, estado.inductancia);
renderizarDesarrollo(constantes);
destino.focus();
referencias.contenedorEtapas.scrollTop = 0;
});
});

referencias.botonAnteriorEtapa.addEventListener("click", function () {
if (estado.etapaActiva <= 0) {
return;
}
estado.etapaActiva -= 1;
var constantes = modelo.calcularConstanteDeTiempo(estado.resistencia, estado.inductancia);
renderizarDesarrollo(constantes);
referencias.contenedorEtapas.scrollTop = 0;
});

referencias.botonSiguienteEtapa.addEventListener("click", function () {
if (estado.etapaActiva >= 4) {
return;
}
estado.etapaActiva += 1;
var constantes = modelo.calcularConstanteDeTiempo(estado.resistencia, estado.inductancia);
renderizarDesarrollo(constantes);
referencias.contenedorEtapas.scrollTop = 0;
});

referencias.botonReiniciar.addEventListener("click", function () {
estado.resistencia = valoresIniciales.resistencia;
estado.inductancia = valoresIniciales.inductancia;
estado.unidadInductancia = valoresIniciales.unidadInductancia;
estado.corrienteInicial = valoresIniciales.corrienteInicial;
estado.mostrarValoresDiagrama = true;
estado.etapaActiva = 0;
estado.verTodoPasos = false;
estado.elementosVisibles.inductor = true;
estado.elementosVisibles.resistencia = true;
estado.elementosVisibles.dependiente = true;
referencias.chipsElemento.forEach(function (chip) {
chip.setAttribute("aria-pressed", "true");
});
sincronizarCamposEntrada();
seleccionarMagnitud("corrientes");
actualizarTodo();
});
}

sincronizarCamposEntrada();
vincularEventos();
actualizarTodo();
})();