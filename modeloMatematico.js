"use strict";

/*
Normaliza el cero negativo (-0) de punto flotante IEEE-754 a 0 positivo.
Parametro: numero a limpiar.
Retorna: 0 si el valor es exactamente cero; en cualquier otro caso conserva
el valor original intacto (incluidos todos los valores negativos reales).
*/
function quitarCeroNegativo(numero) {
return numero === 0 ? 0 : numero;
}

/*
Calcula los parametros caracteristicos de la red RL paralela con fuente
controlada 2i_R. Por LCK en el nodo superior (i_R + 2i_R = 3i_R), la fuente
dependiente triplica la corriente drenada a tierra frente a la resistencia R.
Parametros: resistencia (Ohms) e inductancia (Henrios).
Retorna: objeto con resistenciaEquivalente (R/3), constanteTiempo (tau = 3L/R),
tiempoEstablecimiento (5*tau) y coeficienteEcuacion (R/(3L)).
*/
function calcularConstanteDeTiempo(resistencia, inductancia) {
var resistenciaEquivalente = resistencia / 3;
var constanteTiempo = (3 * inductancia) / resistencia;
var tiempoEstablecimiento = 5 * constanteTiempo;
var coeficienteEcuacion = resistencia / (3 * inductancia);

return {
resistenciaEquivalente: resistenciaEquivalente,
constanteTiempo: constanteTiempo,
tiempoEstablecimiento: tiempoEstablecimiento,
coeficienteEcuacion: coeficienteEcuacion
};
}

/*
Calcula las corrientes instantaneas en las tres ramas paralelas para t >= 0
usando la solucion analitica i_L(t) = i_0 * e^(-t/tau) y la LCK en el nodo
superior (i_R = -i_L/3, i_dep = 2i_R = -2i_L/3). Los signos negativos reales
indican corriente opuesta a la referencia de flecha hacia abajo.
Parametros: corrienteInicial (A), constanteTiempo (s) y tiempo (s).
Retorna: objeto con corrientes inductor, resistencia y dependiente (A).
*/
function calcularCorrientes(corrienteInicial, constanteTiempo, tiempo) {
var factorExponencial = Math.exp(-tiempo / constanteTiempo);
var inductor = quitarCeroNegativo(corrienteInicial * factorExponencial);
var resistencia = quitarCeroNegativo(-inductor / 3);
var dependiente = quitarCeroNegativo(2 * resistencia);

return {
inductor: inductor,
resistencia: resistencia,
dependiente: dependiente
};
}

/*
Calcula el voltaje comun v(t) = v_L(t) = v_R(t) del nodo superior respecto a
tierra mediante la Ley de Ohm (v = R * i_R). Conserva el signo real negativo
cuando i_R < 0 (polaridad opuesta al sentido + arriba, - abajo).
Parametros: resistencia (Ohms) y corrienteResistencia (A).
Retorna: voltaje instantaneo en Volts.
*/
function calcularVoltaje(resistencia, corrienteResistencia) {
return quitarCeroNegativo(resistencia * corrienteResistencia);
}

/*
Calcula las potencias instantaneas (p = v * i) en cada elemento bajo
convencion pasiva de signos: p < 0 indica que el elemento entrega energia al
circuito (inductor) y p > 0 indica que absorbe o disipa energia (R y 2i_R),
cumpliendo p_L + p_R + p_dep = 0 en todo instante.
Parametros: voltaje comun (V) y objeto corrientes {inductor, resistencia, dependiente}.
Retorna: objeto con potencias inductor, resistencia y dependiente (W).
*/
function calcularPotencias(voltaje, corrientes) {
return {
inductor: quitarCeroNegativo(voltaje * corrientes.inductor),
resistencia: quitarCeroNegativo(voltaje * corrientes.resistencia),
dependiente: quitarCeroNegativo(voltaje * corrientes.dependiente)
};
}

/*
Calcula la energia magnetica inicial W_0 = 0.5 * L * i_0^2 y su evolucion
temporal: energia remanente w_L(t) = W_0 * e^(-2t/tau), energia disipada en
la resistencia w_R(t) = (W_0/3)(1 - e^(-2t/tau)) y energia absorbida por la
fuente controlada w_dep(t) = (2W_0/3)(1 - e^(-2t/tau)), cumpliendo w_L + w_R + w_dep = W_0.
Parametros: inductancia (H), corrienteInicial (A), constanteTiempo (s) y tiempo (s).
Retorna: objeto con energias inicial, inductor, resistencia y dependiente (J).
*/
function calcularEnergias(inductancia, corrienteInicial, constanteTiempo, tiempo) {
var energiaInicial = quitarCeroNegativo(0.5 * inductancia * corrienteInicial * corrienteInicial);
var factorDoble = Math.exp((-2 * tiempo) / constanteTiempo);

return {
inicial: energiaInicial,
inductor: quitarCeroNegativo(energiaInicial * factorDoble),
resistencia: quitarCeroNegativo((energiaInicial / 3) * (1 - factorDoble)),
dependiente: quitarCeroNegativo(((2 * energiaInicial) / 3) * (1 - factorDoble))
};
}

/*
Evalua todas las magnitudes del circuito en un instante t >= 0 reutilizando
las constantes ya calculadas.
Parametros: resistencia (Ohms), inductancia (H), corrienteInicial (A),
tiempo (s) y constantes ({resistenciaEquivalente, constanteTiempo, ...}).
Retorna: registro completo con tiempo, constantes, corrientes, voltaje, potencias y energias.
*/
function evaluarInstanteConConstantes(resistencia, inductancia, corrienteInicial, tiempo, constantes) {
var tiempoSeguro = Math.max(0, tiempo);
var corrientes = calcularCorrientes(corrienteInicial, constantes.constanteTiempo, tiempoSeguro);
var voltaje = calcularVoltaje(resistencia, corrientes.resistencia);
var potencias = calcularPotencias(voltaje, corrientes);
var energias = calcularEnergias(inductancia, corrienteInicial, constantes.constanteTiempo, tiempoSeguro);

return {
tiempo: tiempoSeguro,
constantes: constantes,
corrientes: corrientes,
voltaje: voltaje,
potencias: potencias,
energias: energias
};
}

/*
Evalua todas las variables electricas del circuito para un instante dado t >= 0.
Parametros: resistencia (Ohms), inductancia (H), corrienteInicial (A) y tiempo (s).
Retorna: objeto completo con tiempo, constantes, corrientes, voltaje, potencias y energias.
*/
function evaluarCircuito(resistencia, inductancia, corrienteInicial, tiempo) {
var constantes = calcularConstanteDeTiempo(resistencia, inductancia);
return evaluarInstanteConConstantes(resistencia, inductancia, corrienteInicial, tiempo, constantes);
}

/*
Genera la serie temporal uniforme desde t = 0 hasta t = 5*tau para graficar
el transitorio completo, calculando las constantes del circuito una sola vez
fuera del bucle de muestreo.
Parametros: resistencia (Ohms), inductancia (H), corrienteInicial (A) y
totalIntervalos (entero, 200 por defecto -> 201 muestras).
Retorna: arreglo ordenado de evaluaciones completas desde 0 hasta 5*tau.
*/
function simularHastaCincoTau(resistencia, inductancia, corrienteInicial, totalIntervalos) {
var intervalos = totalIntervalos || 200;
var constantes = calcularConstanteDeTiempo(resistencia, inductancia);
var puntos = [];

for (var indice = 0; indice <= intervalos; indice += 1) {
var tiempoActual = (constantes.tiempoEstablecimiento * indice) / intervalos;
puntos.push(evaluarInstanteConConstantes(resistencia, inductancia, corrienteInicial, tiempoActual, constantes));
}

return puntos;
}

/*
Expone la API publica del modelo matematico tanto en navegador global
(window.modeloMatematicoRL) como en entornos CommonJS/Node (module.exports).
*/
var modeloExportado = {
quitarCeroNegativo: quitarCeroNegativo,
calcularConstanteDeTiempo: calcularConstanteDeTiempo,
calcularCorrientes: calcularCorrientes,
calcularVoltaje: calcularVoltaje,
calcularPotencias: calcularPotencias,
calcularEnergias: calcularEnergias,
evaluarCircuito: evaluarCircuito,
simularHastaCincoTau: simularHastaCincoTau
};

if (typeof window !== "undefined") {
window.modeloMatematicoRL = modeloExportado;
}
if (typeof module !== "undefined" && module.exports) {
module.exports = modeloExportado;
}
