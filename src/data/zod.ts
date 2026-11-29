/**
 * zod ya configurado. La política de seguridad de contenido prohíbe evaluar código, y zod lo
 * haría para acelerar: hay que impedirlo antes de definir cualquier esquema.
 */
import { z } from 'zod'

z.config({ jitless: true })

export { z }
