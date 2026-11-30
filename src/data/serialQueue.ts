/** Ejecuta las escrituras de una en una, en el orden en que se piden. */
export function serialQueue() {
  let tail: Promise<unknown> = Promise.resolve()

  return {
    run<T>(task: () => Promise<T>): Promise<T> {
      const result = tail.then(task)
      // El fallo lo recibe quien pidió la tarea; las siguientes continúan.
      tail = result.catch(() => undefined)
      return result
    },
    /** Se cumple cuando no queda nada pendiente de lo ya pedido. */
    idle: (): Promise<unknown> => tail,
  }
}
