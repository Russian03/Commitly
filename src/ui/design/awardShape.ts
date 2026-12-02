/** El galardón: un disco con su estrella y las dos cintas. */
export const AWARD = {
  disc: { cx: 12, cy: 8.8, r: 6.2 },
  star: 'M12 5.8 L12.82 7.67 L14.85 7.87 L13.33 9.23 L13.76 11.23 L12 10.2 L10.24 11.23 L10.67 9.23 L9.15 7.87 L11.18 7.67 Z',
  ribbons: [
    'M7.5 13.1 L3.6 17 L6.2 17.8 L7 20.4 L11.2 16.2 L11.4 15',
    'M16.5 13.1 L20.4 17 L17.8 17.8 L17 20.4 L12.8 16.2 L12.6 15',
  ],
  /** El lazo de la medalla grande: las dos cintas se juntan abajo del disco, sin hueco. */
  joinedRibbons: [
    'M7.5 13.1 L3.6 17 L6.2 17.8 L7 20.4 L11.2 16.2 L12 15',
    'M16.5 13.1 L20.4 17 L17.8 17.8 L17 20.4 L12.8 16.2 L12 15',
  ],
} as const
