import { describe, expect, it } from 'vitest'
import { fromBase, isDistance, roundAmount, stepFor, toBase } from './units'

describe('unidades', () => {
  it('guarda en km: las millas se convierten y vuelven', () => {
    expect(toBase(1, 'mi')).toBe(1.609)
    expect(fromBase(1.609, 'mi')).toBe(1)
    expect(fromBase(toBase(3, 'mi'), 'mi')).toBeCloseTo(3, 2)
  })

  it('no convierte lo que no es distancia', () => {
    expect(toBase(250, 'ml')).toBe(250)
    expect(fromBase(20, 'pages')).toBe(20)
  })

  it('redondea para evitar arrastres', () => {
    expect(roundAmount(0.1 + 0.2)).toBe(0.3)
  })

  it('sabe cuáles son distancias', () => {
    expect(isDistance('km')).toBe(true)
    expect(isDistance('mi')).toBe(true)
    expect(isDistance('min')).toBe(false)
  })

  it('calcula un salto redondo que deja al menos 40 pasos hasta el objetivo', () => {
    expect(stepFor('ml', 2000)).toBe(50)
    expect(stepFor('km', 5)).toBe(0.1)
    expect(stepFor('mi', toBase(5, 'mi'))).toBe(0.1)
    expect(stepFor('min', 60)).toBe(1)
    expect(stepFor('min', 600)).toBe(10)
    expect(stepFor('pages', 20)).toBe(1)
  })
})
