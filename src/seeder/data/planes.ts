export const PLANES = [
  {
    alumnoDocumento: '99100001',
    fechaDesde: '2026-11-30',
    objetivo: 'Fuerza',
    movilidad: ['Estiramiento de cuádriceps en cuadrupedia'],
    core: ['Abdominal parcial'],
    fuerza: [
      ['Sentadilla completa con barra', 'Press de banca con barra'],
      ['Peso muerto con barra', 'Remo sentado en polea baja'],
    ],
    cantidades: [6, 7, 8, 8],
  },
  {
    alumnoDocumento: '99100005',
    fechaDesde: '2026-12-07',
    objetivo: 'Hipertrofia',
    movilidad: ['Estiramiento de pecho y hombro anterior'],
    core: ['Abdominal inverso'],
    fuerza: [
      ['Sentadilla con mancuerna al pecho', 'Press de banca con mancuernas'],
      ['Zancada con mancuernas', 'Remo inclinado con mancuernas'],
    ],
    cantidades: [8, 9, 10, 10],
  },
] as const;
