export interface PersonaInicial {
  nombre: string;
  email: string;
  numeroDocumento: string;
  fechaNacimiento: string;
  numeroTelefono: string;
  fechaIngreso: string;
}

export interface AlumnoInicial extends PersonaInicial {
  profesorDocumento: string;
}

export const PROFESORES: readonly PersonaInicial[] = [
  {
    nombre: 'Lucía Ríos',
    email: 'lucia.rios.profesor@example.test',
    numeroDocumento: '99000001',
    fechaNacimiento: '1990-03-15',
    numeroTelefono: '0000000101',
    fechaIngreso: '2026-01-05T12:00:00.000Z',
  },
  {
    nombre: 'Martín Sosa',
    email: 'martin.sosa.profesor@example.test',
    numeroDocumento: '99000002',
    fechaNacimiento: '1988-07-22',
    numeroTelefono: '0000000102',
    fechaIngreso: '2026-01-05T12:00:00.000Z',
  },
  {
    nombre: 'Carla Vega',
    email: 'carla.vega.profesor@example.test',
    numeroDocumento: '99000003',
    fechaNacimiento: '1993-11-08',
    numeroTelefono: '0000000103',
    fechaIngreso: '2026-01-05T12:00:00.000Z',
  },
];

const ALUMNOS_FICTICIOS = [
  [
    'Ana Torres',
    'ana.torres.alumno@example.test',
    '99100001',
    '1999-02-10',
    '99000001',
  ],
  [
    'Bruno Díaz',
    'bruno.diaz.alumno@example.test',
    '99100002',
    '2000-05-18',
    '99000001',
  ],
  [
    'Camila López',
    'camila.lopez.alumno@example.test',
    '99100003',
    '1997-08-24',
    '99000001',
  ],
  [
    'Diego Molina',
    'diego.molina.alumno@example.test',
    '99100004',
    '2001-01-12',
    '99000001',
  ],
  [
    'Elena Castro',
    'elena.castro.alumno@example.test',
    '99100005',
    '1998-06-30',
    '99000002',
  ],
  [
    'Facundo Pérez',
    'facundo.perez.alumno@example.test',
    '99100006',
    '2002-04-09',
    '99000002',
  ],
  [
    'Gabriela Luna',
    'gabriela.luna.alumno@example.test',
    '99100007',
    '1996-09-16',
    '99000002',
  ],
  [
    'Hugo Navarro',
    'hugo.navarro.alumno@example.test',
    '99100008',
    '2003-12-03',
    '99000003',
  ],
  [
    'Inés Romero',
    'ines.romero.alumno@example.test',
    '99100009',
    '1995-10-27',
    '99000003',
  ],
  [
    'Julián Silva',
    'julian.silva.alumno@example.test',
    '99100010',
    '2000-07-14',
    '99000003',
  ],
] as const;

export const ALUMNOS: readonly AlumnoInicial[] = ALUMNOS_FICTICIOS.map(
  (
    [nombre, email, numeroDocumento, fechaNacimiento, profesorDocumento],
    index,
  ) => ({
    nombre,
    email,
    numeroDocumento,
    fechaNacimiento,
    profesorDocumento,
    numeroTelefono: `00000002${String(index + 1).padStart(2, '0')}`,
    fechaIngreso: '2026-02-02T12:00:00.000Z',
  }),
);
