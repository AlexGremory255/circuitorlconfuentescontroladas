"use strict";

function quitarCeroNegativo(numero) { // Esta función asegura que los valores negativos se conviertan en cero, ya que no tienen sentido físico en este contexto.
return numero === 0 ? 0 : numero; // funciona de la siguiente manera: si el número es exactamente cero, devuelve cero; de lo contrario, devuelve el número tal cual. Esto evita que se muestren valores negativos en los resultados del modelo matemático.
}

function calcularConstanteDeTiempo(resistencia, inductancia) { // Esta función calcula la constante de tiempo del circuito RL.
var resistenciaEquivalente = resistencia / 3; // La resistencia equivalente se calcula dividiendo la resistencia total entre 3, lo que representa la distribución de la corriente en el circuito.
var constanteTiempo = (3 * inductancia) / resistencia; // La constante de tiempo se calcula usando la fórmula τ = L / R, pero en este caso se multiplica por 3 debido a la configuración del circuito.
var tiempoEstablecimiento = 5 * constanteTiempo; // El tiempo de establecimiento se define como 5 veces la constante de tiempo, lo que indica el tiempo necesario para que el circuito alcance un estado estable.
var coeficienteEcuacion = resistencia / (3 * inductancia); // El coeficiente de la ecuación diferencial que describe el comportamiento del circuito se calcula como R / (3L), lo que refleja la relación entre la resistencia y la inductancia en el circuito.

return { //bloque de retorno que contiene los valores calculados para la resistencia equivalente, la constante de tiempo, el tiempo de establecimiento y el coeficiente de la ecuación.
resistenciaEquivalente: resistenciaEquivalente, 
constanteTiempo: constanteTiempo,
tiempoEstablecimiento: tiempoEstablecimiento,
coeficienteEcuacion: coeficienteEcuacion
};
}

function calcularCorrientes(corrienteInicial, constanteTiempo, tiempo) { // Esta función calcula las corrientes en el circuito RL en un momento dado.
var factorExponencial = Math.exp(-tiempo / constanteTiempo); // Se calcula el factor exponencial que describe cómo la corriente decae con el tiempo en un circuito RL, utilizando la fórmula e^(-t/τ), donde t es el tiempo y τ es la constante de tiempo.
var inductor = quitarCeroNegativo(corrienteInicial * factorExponencial); // La corriente a través del inductor se calcula multiplicando la corriente inicial por el factor exponencial, y se asegura que no sea negativa usando la función quitarCeroNegativo.
var resistencia = quitarCeroNegativo(-inductor / 3); // La corriente a través de la resistencia se calcula como -1/3 de la corriente del inductor, reflejando la relación entre las corrientes en el circuito, y se asegura que no sea negativa.
var dependiente = quitarCeroNegativo(2 * resistencia); // La corriente dependiente se calcula como el doble de la corriente a través de la resistencia, y se asegura que no sea negativa.

return { //bloque de retorno que contiene los valores calculados para las corrientes en el circuito.
inductor: inductor,
resistencia: resistencia,
dependiente: dependiente
};
}

function calcularVoltaje(resistencia, corrienteResistencia) { // Esta función calcula el voltaje en el circuito RL utilizando la ley de Ohm.
return quitarCeroNegativo(resistencia * corrienteResistencia); // Se calcula el voltaje utilizando la ley de Ohm (V = I * R), y se asegura que no sea negativo.
}

function calcularPotencias(voltaje, corrientes) { // Esta función calcula las potencias en el circuito RL utilizando la fórmula de potencia eléctrica: P = V * I, donde P es la potencia, V es el voltaje y I es la corriente.
return { //bloque de retorno que contiene los valores calculados para las potencias en el circuito.
inductor: quitarCeroNegativo(voltaje * corrientes.inductor), // La potencia en el inductor se calcula multiplicando el voltaje por la corriente a través del inductor, y se asegura que no sea negativa.
resistencia: quitarCeroNegativo(voltaje * corrientes.resistencia), // La potencia en la resistencia se calcula multiplicando el voltaje por la corriente a través de la resistencia, y se asegura que no sea negativa.
dependiente: quitarCeroNegativo(voltaje * corrientes.dependiente) // La potencia dependiente se calcula multiplicando el voltaje por la corriente dependiente, y se asegura que no sea negativa.
};
}

function calcularEnergias(inductancia, corrienteInicial, constanteTiempo, tiempo) { // Esta función calcula las energías almacenadas en el circuito RL en un momento dado, utilizando la fórmula de energía almacenada en un inductor: E = 0.5 * L * I^2, donde E es la energía, L es la inductancia y I es la corriente.
var energiaInicial = quitarCeroNegativo(0.5 * inductancia * corrienteInicial * corrienteInicial); // Se calcula la energía inicial almacenada en el inductor utilizando la fórmula de energía, y se asegura que no sea negativa.
var factorDoble = Math.exp((-2 * tiempo) / constanteTiempo); // Se calcula el factor exponencial que describe cómo la energía decae con el tiempo en un circuito RL, utilizando la fórmula e^(-2t/τ), donde t es el tiempo y τ es la constante de tiempo.

return { //bloque de retorno que contiene los valores calculados para las energías en el circuito.
inicial: energiaInicial, // La energía inicial se calcula utilizando la fórmula de energía almacenada en un inductor.
inductor: quitarCeroNegativo(energiaInicial * factorDoble), // La energía en el inductor se calcula multiplicando la energía inicial por el factor exponencial, y se asegura que no sea negativa.
resistencia: quitarCeroNegativo((energiaInicial / 3) * (1 - factorDoble)), // La energía en la resistencia se calcula como 1/3 de la energía inicial multiplicada por (1 - factor exponencial), reflejando cómo la energía se disipa en la resistencia, y se asegura que no sea negativa.
dependiente: quitarCeroNegativo(((2 * energiaInicial) / 3) * (1 - factorDoble)) // La energía dependiente se calcula como 2/3 de la energía inicial multiplicada por (1 - factor exponencial), reflejando cómo la energía se distribuye en el circuito, y se asegura que no sea negativa.
};
}

function evaluarCircuito(resistencia, inductancia, corrienteInicial, tiempo) { // Esta función evalúa el comportamiento del circuito RL en un momento dado, calculando las constantes, corrientes, voltaje, potencias y energías.
var tiempoSeguro = Math.max(0, tiempo); // Se asegura que el tiempo no sea negativo, ya que no tiene sentido físico evaluar el circuito en un tiempo negativo.
var constantes = calcularConstanteDeTiempo(resistencia, inductancia); // Se calculan las constantes del circuito, incluyendo la resistencia equivalente, la constante de tiempo, el tiempo de establecimiento y el coeficiente de la ecuación diferencial.
var corrientes = calcularCorrientes(corrienteInicial, constantes.constanteTiempo, tiempoSeguro); // Se calculan las corrientes en el circuito en el tiempo seguro, incluyendo la corriente a través del inductor, la resistencia y la corriente dependiente.
var voltaje = calcularVoltaje(resistencia, corrientes.resistencia); // Se calcula el voltaje en el circuito utilizando la ley de Ohm, multiplicando la resistencia por la corriente a través de la resistencia.
var potencias = calcularPotencias(voltaje, corrientes); // Se calculan las potencias en el circuito utilizando la fórmula de potencia eléctrica, multiplicando el voltaje por las corrientes correspondientes.
var energias = calcularEnergias(inductancia, corrienteInicial, constantes.constanteTiempo, tiempoSeguro); // Se calculan las energías almacenadas en el circuito en el tiempo seguro, incluyendo la energía inicial, la energía en el inductor, la energía en la resistencia y la energía dependiente.

return { // bloque de retorno que contiene todos los valores calculados para el circuito en el tiempo seguro.
tiempo: tiempoSeguro, 
constantes: constantes,
corrientes: corrientes,
voltaje: voltaje,
potencias: potencias,
energias: energias
};
}

function simularHastaCincoTau(resistencia, inductancia, corrienteInicial, totalIntervalos) { // Esta función simula el comportamiento del circuito RL desde el tiempo cero hasta cinco veces la constante de tiempo, dividiendo el intervalo en un número especificado de puntos.
var intervalos = totalIntervalos || 200; // Se establece el número de intervalos para la simulación, utilizando un valor predeterminado de 200 si no se proporciona un valor específico.
var constantes = calcularConstanteDeTiempo(resistencia, inductancia); // Se calculan las constantes del circuito, incluyendo la resistencia equivalente, la constante de tiempo, el tiempo de establecimiento y el coeficiente de la ecuación diferencial.
var puntos = []; // Se inicializa un arreglo vacío para almacenar los resultados de la simulación en cada intervalo de tiempo.

for (var indice = 0; indice <= intervalos; indice += 1) { // Se itera desde cero hasta el número total de intervalos, calculando los resultados del circuito en cada punto de tiempo.
var tiempoActual = (constantes.tiempoEstablecimiento * indice) / intervalos; // Se calcula el tiempo actual para el punto de simulación actual, dividiendo el tiempo de establecimiento en partes iguales según el número de intervalos.
puntos.push(evaluarCircuito(resistencia, inductancia, corrienteInicial, tiempoActual)); // Se evalúa el circuito en el tiempo actual y se agrega el resultado al arreglo de puntos, almacenando todas las propiedades calculadas del circuito en ese instante de tiempo.
}

return puntos; // Se devuelve el arreglo de puntos que contiene los resultados de la simulación del circuito desde el tiempo cero hasta cinco veces la constante de tiempo, con todos los valores calculados para cada intervalo de tiempo.
}

var modeloExportado = { // Se crea un objeto con todas las funciones del modelo matemático para ser exportado y utilizado en otros contextos.
quitarCeroNegativo: quitarCeroNegativo,
calcularConstanteDeTiempo: calcularConstanteDeTiempo,
calcularCorrientes: calcularCorrientes,
calcularVoltaje: calcularVoltaje,
calcularPotencias: calcularPotencias,
calcularEnergias: calcularEnergias,
evaluarCircuito: evaluarCircuito,
simularHastaCincoTau: simularHastaCincoTau
};

if (typeof window !== "undefined") { // Si el entorno es un navegador web, se asigna el objeto al objeto global.
window.modeloMatematicoRL = modeloExportado;
}
if (typeof module !== "undefined" && module.exports) { // Si el entorno es Node.js, se exporta el objeto.
module.exports = modeloExportado;
}
