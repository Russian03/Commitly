import { describe, expect, it } from 'vitest'
import { reflow } from './reflow'

const WRAPPED = 'Permission is hereby granted, free of charge, to any person'

describe('reflow', () => {
  it('une las líneas cortadas a lo ancho de una frase', () => {
    expect(reflow(`${WRAPPED}\nobtaining a copy of this software`)).toBe(
      `${WRAPPED} obtaining a copy of this software`,
    )
  })

  it('quita la sangría de la línea que continúa', () => {
    expect(reflow(`      ${WRAPPED}\n      (the "Software")`)).toBe(
      `      ${WRAPPED} (the "Software")`,
    )
  })

  it('respeta los párrafos y las líneas cortas', () => {
    const text = 'MIT License\n\nCopyright (c) 2026\nall rights reserved'

    expect(reflow(text)).toBe(text)
  })

  it('no junta líneas que empiezan otra cosa', () => {
    const list = `${WRAPPED}\nGuava ListenableFuture\n${WRAPPED}\n- otra`

    expect(reflow(list)).toBe(list)
  })

  it('junta varias seguidas', () => {
    expect(
      reflow(`${WRAPPED}\nobtaining a copy of this software and associated files\nto deal`),
    ).toBe(`${WRAPPED} obtaining a copy of this software and associated files to deal`)
  })
})
