/** Una línea larga seguida de otra que sigue la frase: un corte pensado para pantallas anchas. */
const HARD_BREAK = /(?<=[^\n]{50})\n[ \t]*(?=[a-z("*])/g

/** El mismo texto, para que sea el móvil el que decida dónde partir las líneas. */
export function reflow(text: string): string {
  return text.replace(/\r\n/g, '\n').replace(HARD_BREAK, ' ')
}
