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
mostrarValoresPasos: true,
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
valorReq: document.getElementById("valorReq"),
valorTau: document.getElementById("valorTau"),
valorCincoTau: document.getElementById("valorCincoTau"),
botonReiniciar: document.getElementById("botonReiniciar"),
botonValoresDiagrama: document.getElementById("botonValoresDiagrama"),
grupoValoresSvg: document.getElementById("grupoValoresSvg"),
svgValorR: document.getElementById("svgValorR"),
svgValorL: document.getElementById("svgValorL"),
svgNumeroI0: document.getElementById("svgNumeroI0"),
lienzoGrafica: document.getElementById("lienzoGrafica"),
avisoSinGrafica: document.getElementById("avisoSinGrafica"),
botonValoresPasos: document.getElementById("botonValoresPasos"),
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
if (!Number.isFinite(limpio)) {
return "0";
}
if (Math.abs(limpio) > 0 && Math.abs(limpio) < 0.0001) {
return limpio.toExponential(2);
}
return String(modelo.quitarCeroNegativo(Number(limpio.toFixed(limite))));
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
var divisor = factorDos ? constanteTiempo / 2 : constanteTiempo;
var textoDivisor = formatearNumero(divisor, 4);
if (textoDivisor === "1") {
return "e^{-t}";
}
return "e^{-t/" + textoDivisor + "}";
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

function actualizarCabeceraYDiagrama(constantes) {
referencias.valorReq.textContent = formatearNumero(constantes.resistenciaEquivalente, 3) + " \u03A9";
referencias.valorTau.textContent = formatearNumero(constantes.constanteTiempo, 3) + " s";
referencias.valorCincoTau.textContent = formatearNumero(constantes.tiempoEstablecimiento, 3) + " s";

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
inductor: { nombre: "Inductor", color: "#0284C7" },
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
referencias.avisoSinGrafica.classList.remove("oculto");
return;
}
referencias.avisoSinGrafica.classList.add("oculto");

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
padding: { top: 8, right: 12, bottom: 4, left: 6 }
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
return "t = " + formatearNumero(tiempo, 3) + " s (" + formatearNumero(multiploTau, 2) + "\u03C4)";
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
font: { size: 11, weight: "600" },
callback: function (valorMarca) {
if (tau <= 0) {
return formatearNumero(valorMarca, 2);
}
var multiplo = Math.round(valorMarca / tau);
return multiplo === 0 ? "0" : multiplo + "\u03C4";
}
},
title: {
display: true,
text: "Tiempo t (5\u03C4 = " + formatearNumero(limiteTiempo, 3) + " s)",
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
var textoReq = formatearNumero(constantes.resistenciaEquivalente, 4);
var textoTau = formatearNumero(constantes.constanteTiempo, 4);
var textoCoef = formatearNumero(constantes.coeficienteEcuacion, 4);
var expTau = obtenerExponenteTexto(constantes.constanteTiempo, false);
var expDosTau = obtenerExponenteTexto(constantes.constanteTiempo, true);
var enCero = modelo.evaluarCircuito(
estado.resistencia,
estado.inductancia,
estado.corrienteInicial,
0
);

return [
{
numero: 1,
titulo: "Relaciones del circuito, LCK y Ley de Ohm",
nota: "Los tres elementos comparten el nodo superior y la referencia inferior a tierra.",
bloques: [
{
etiqueta: "Relación del inductor y ramas en paralelo",
latex: "v_L = L\\frac{di_L}{dt} \\quad (1), \\qquad v_L = v_R = v"
},
{
etiqueta: "Ley de Corrientes de Kirchhoff (LCK)",
latex: "i_R + 2i_R + i_L = 0 \\implies 3i_R + i_L = 0"
},
{
etiqueta: "Ley de Ohm en la resistencia",
latex: "i_R = \\frac{v_R}{R} = \\frac{v_L}{R} \\implies 3\\frac{v_L}{R} + i_L = 0 \\quad (2)"
}
],
sustitucion: "R = " + textoR + "\\,\\Omega \\implies i_R = \\frac{v_L}{" + textoR + "}, \\qquad 3\\frac{v_L}{" + textoR + "} + i_L = 0"
},
{
numero: 2,
titulo: "Ecuación diferencial de primer orden",
nota: "Al sustituir (1) en (2) queda una ecuación diferencial homogénea para i_L(t) con t \u2265 0.",
bloques: [
{
etiqueta: "Sustitución de v_L",
latex: "\\frac{3}{R}\\left(L\\frac{di_L}{dt}\\right) + i_L = 0 \\implies \\frac{3L}{R}\\frac{di_L}{dt} + i_L = 0"
},
{
etiqueta: "Forma estándar homogénea",
destacado: true,
latex: "\\frac{di_L}{dt} + \\frac{R}{3L}i_L = 0"
}
],
sustitucion: "\\frac{R}{3L} = \\frac{" + textoR + "}{3(" + textoL + ")} = " + textoCoef + "\\text{ s}^{-1}, \\qquad \\frac{di_L}{dt} + " + textoCoef + "\\,i_L = 0"
},
{
numero: 3,
titulo: "Solución por variables separables",
nota: "Se integra respecto al tiempo y se determina la constante A con la condición inicial i_L(0).",
bloques: [
{
etiqueta: "Separación e integración",
latex: "\\int \\frac{di_L}{i_L} = -\\int \\frac{R}{3L}dt \\implies \\ln|i_L| = -\\frac{R}{3L}t + K"
},
{
etiqueta: "Constante de tiempo y condición inicial",
destacado: true,
latex: "i_L(t) = A e^{-t/\\tau}, \\quad \\tau = \\frac{3L}{R}, \\quad i_L(0) = A \\implies i_L(t) = i_0 e^{-t/\\tau}"
}
],
sustitucion: "R_{eq} = \\frac{R}{3} = " + textoReq + "\\,\\Omega, \\quad \\tau = \\frac{3(" + textoL + ")}{" + textoR + "} = " + textoTau + "\\text{ s}, \\quad i_L(t) = " + textoI0 + "\\," + expTau + "\\text{ A}"
},
{
numero: 4,
titulo: "Corrientes de rama y voltaje común",
nota: "De la LCK y la Ley de Ohm se calculan directamente i_R(t), 2i_R(t) y v(t).",
bloques: [
{
etiqueta: "Corrientes de la resistencia y fuente controlada",
latex: "i_R(t) = -\\frac{i_0}{3}e^{-t/\\tau}, \\qquad 2i_R(t) = -\\frac{2i_0}{3}e^{-t/\\tau}"
},
{
etiqueta: "Voltaje común del nodo",
latex: "v(t) = R\\,i_R(t) = -\\frac{R\\,i_0}{3}e^{-t/\\tau}"
}
],
sustitucion: "i_R(t) = " + formatearNumero(enCero.corrientes.resistencia, 4) + "\\," + expTau + "\\text{ A}, \\quad 2i_R(t) = " + formatearNumero(enCero.corrientes.dependiente, 4) + "\\," + expTau + "\\text{ A}, \\quad v(t) = " + formatearNumero(enCero.voltaje, 4) + "\\," + expTau + "\\text{ V}"
},
{
numero: 5,
titulo: "Potencias y conservación de energía",
nota: "El inductor entrega la energía W_0: 1/3 se disipa en R y 2/3 es absorbida por la fuente controlada.",
bloques: [
{
etiqueta: "Potencias instantáneas (convención pasiva)",
latex: "p_L(t) = v(t)i_L(t), \\quad p_R(t) = v(t)i_R(t), \\quad p_{\\text{dep}}(t) = v(t)(2i_R(t))"
},
{
etiqueta: "Energía inicial y distribución",
latex: "W_0 = \\frac{1}{2}Li_0^2, \\quad w_L(t) = W_0 e^{-2t/\\tau}, \\quad w_R(t) = \\frac{W_0}{3}(1 - e^{-2t/\\tau}), \\quad w_{\\text{dep}}(t) = \\frac{2W_0}{3}(1 - e^{-2t/\\tau})"
}
],
sustitucion: "W_0 = " + formatearNumero(enCero.energias.inicial, 4) + "\\text{ J}, \\quad p_L(0) = " + formatearNumero(enCero.potencias.inductor, 4) + "\\text{ W}, \\quad w_L(t) = " + formatearNumero(enCero.energias.inicial, 4) + "\\," + expDosTau + "\\text{ J}"
}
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
nota.textContent = etapa.nota;
tarjeta.appendChild(nota);

etapa.bloques.forEach(function (bloque) {
var caja = document.createElement("div");
caja.className = bloque.destacado ? "bloqueFormula bloqueFormulaDestacado" : "bloqueFormula";

var etiqueta = document.createElement("span");
etiqueta.className = "etiquetaBloque";
etiqueta.textContent = bloque.etiqueta;
caja.appendChild(etiqueta);

var formula = document.createElement("div");
renderizarLatex(formula, bloque.latex);
caja.appendChild(formula);

tarjeta.appendChild(caja);
});

if (estado.mostrarValoresPasos) {
var cajaValores = document.createElement("div");
cajaValores.className = "cajaSustitucion";

var etiquetaValores = document.createElement("span");
etiquetaValores.className = "etiquetaBloque";
etiquetaValores.textContent = "Con valores actuales";
cajaValores.appendChild(etiquetaValores);

var formulaValores = document.createElement("div");
renderizarLatex(formulaValores, etapa.sustitucion);
cajaValores.appendChild(formulaValores);

tarjeta.appendChild(cajaValores);
}

return tarjeta;
}

function renderizarDesarrollo(constantes) {
var etapas = construirEtapasDesarrollo(constantes);
referencias.contenedorEtapas.innerHTML = "";

var listaVisible = estado.verTodoPasos ? etapas : [etapas[estado.etapaActiva]];
listaVisible.forEach(function (etapa) {
referencias.contenedorEtapas.appendChild(crearTarjetaEtapa(etapa));
});

referencias.botonValoresPasos.setAttribute("aria-pressed", String(estado.mostrarValoresPasos));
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
actualizarCabeceraYDiagrama(constantes);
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
var constantes = modelo.calcularConstanteDeTiempo(estado.resistencia, estado.inductancia);
actualizarCabeceraYDiagrama(constantes);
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

referencias.botonValoresPasos.addEventListener("click", function () {
estado.mostrarValoresPasos = !estado.mostrarValoresPasos;
var constantes = modelo.calcularConstanteDeTiempo(estado.resistencia, estado.inductancia);
renderizarDesarrollo(constantes);
});

referencias.botonVerTodo.addEventListener("click", function () {
estado.verTodoPasos = !estado.verTodoPasos;
var constantes = modelo.calcularConstanteDeTiempo(estado.resistencia, estado.inductancia);
renderizarDesarrollo(constantes);
referencias.contenedorEtapas.scrollTop = 0;
});

referencias.botonesEtapa.forEach(function (boton) {
boton.addEventListener("click", function () {
estado.etapaActiva = Number(boton.dataset.etapa) || 0;
var constantes = modelo.calcularConstanteDeTiempo(estado.resistencia, estado.inductancia);
renderizarDesarrollo(constantes);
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
estado.mostrarValoresPasos = true;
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
