export interface DatoCatalogo {
  nombre: string;
  descripcion: string;
}

export interface EjercicioInicial extends DatoCatalogo {
  origenId: string;
  categoria: string;
  material: string | null;
  unidad: string;
  sha256: string;
}

export const CATEGORIAS: readonly DatoCatalogo[] = [
  {
    nombre: 'Pecho',
    descripcion: 'Ejercicios de pecho.',
  },
  {
    nombre: 'Espalda',
    descripcion: 'Ejercicios de espalda.',
  },
  {
    nombre: 'Piernas',
    descripcion: 'Ejercicios de piernas.',
  },
  {
    nombre: 'Hombros',
    descripcion: 'Ejercicios de hombros.',
  },
  {
    nombre: 'Brazos',
    descripcion: 'Ejercicios de brazos.',
  },
  {
    nombre: 'Core',
    descripcion: 'Ejercicios de core.',
  },
  {
    nombre: 'Movilidad',
    descripcion: 'Ejercicios de movilidad.',
  },
  {
    nombre: 'Cardio',
    descripcion: 'Ejercicios de cardio.',
  },
];

export const MATERIALES: readonly DatoCatalogo[] = [
  {
    nombre: 'Barra',
    descripcion: 'Barra para ejercicios de fuerza.',
  },
  {
    nombre: 'Mancuernas',
    descripcion: 'Pesas individuales para ejercicios de fuerza.',
  },
  {
    nombre: 'Polea',
    descripcion: 'Equipo de resistencia mediante cable y polea.',
  },
];

export const UNIDADES: readonly DatoCatalogo[] = [
  {
    nombre: 'Repeticiones',
    descripcion: 'Cantidad de ejecuciones completas del ejercicio.',
  },
  {
    nombre: 'Segundos',
    descripcion: 'Duración del ejercicio en segundos.',
  },
  {
    nombre: 'Minutos',
    descripcion: 'Duración del ejercicio en minutos.',
  },
];

export const OBJETIVOS_PLAN: readonly DatoCatalogo[] = [
  {
    nombre: 'Fuerza',
    descripcion: 'Desarrollar la capacidad de producir fuerza.',
  },
  {
    nombre: 'Hipertrofia',
    descripcion: 'Favorecer el desarrollo de la masa muscular.',
  },
  {
    nombre: 'Resistencia',
    descripcion: 'Mejorar la capacidad de sostener el esfuerzo.',
  },
  {
    nombre: 'Movilidad',
    descripcion: 'Mejorar el rango de movimiento.',
  },
  {
    nombre: 'Acondicionamiento general',
    descripcion: 'Desarrollar la condición física general.',
  },
];

export const EJERCICIOS: readonly EjercicioInicial[] = [
  {
    origenId: '0001',
    nombre: 'Abdominal parcial',
    descripcion:
      'Túmbate sobre tu espalda con las rodillas flexionadas y los pies apoyados en el suelo. Coloca las manos detrás de la cabeza con los codos apuntando hacia afuera. Activando el abdomen, levanta lentamente la parte superior del cuerpo del suelo, curvándote hacia adelante hasta que tu torso forme un ángulo de 45 grados. Haz una pausa por un momento en la parte superior, luego baja lentamente la parte superior del cuerpo de vuelta a la posición inicial. Repite el número de repeticiones deseado.',
    categoria: 'Core',
    material: null,
    unidad: 'Repeticiones',
    sha256: '52b897152a76309a61be8bc917196bfe3558e7d55861f2d44b8375e4d5720286',
  },
  {
    origenId: '0003',
    nombre: 'Bicicleta abdominal',
    descripcion:
      'Túmbate sobre tu espalda con las manos colocadas detrás de la cabeza. Levanta las piernas del suelo y flexiona las rodillas formando un ángulo de 90 grados. Lleva el codo derecho hacia la rodilla izquierda mientras simultáneamente estiras la pierna derecha. Regresa a la posición inicial y repite el movimiento del lado opuesto, llevando el codo izquierdo hacia la rodilla derecha mientras estiras la pierna izquierda. Continúa alternando lados con un movimiento de pedaleo durante el número de repeticiones deseado.',
    categoria: 'Core',
    material: null,
    unidad: 'Repeticiones',
    sha256: '891cca34f2990de99115d133e44b5bdab67cd071e4f41e988496931a40cd2560',
  },
  {
    origenId: '0023',
    nombre: 'Flexión alternada de bíceps con barra',
    descripcion:
      'Ponte de pie con los pies separados a la altura de los hombros y sujeta una barra en cada mano, con las palmas mirando hacia delante. Mantén los brazos superiores fijos y exhala mientras levantas el peso contrayendo los bíceps. Continúa levantando las barras hasta que los bíceps estén completamente contraídos y las barras estén a la altura de los hombros. Mantén la posición contraída durante una breve pausa mientras aprietas los bíceps. Inhala mientras comienzas a bajar lentamente las barras de vuelta a la posición inicial. Repite el número de repeticiones deseado, alternando los brazos.',
    categoria: 'Brazos',
    material: 'Barra',
    unidad: 'Repeticiones',
    sha256: 'd8486bc24f084ee938984b51e6adcca68c19b4b32c2c1e9afaefe406e3cadca7',
  },
  {
    origenId: '0025',
    nombre: 'Press de banca con barra',
    descripcion:
      'Túmbate sobre un banco con los pies apoyados en el suelo y la espalda presionada contra el banco. Agarra la barra con un agarre pronado un poco más ancho que la separación de los hombros. Levanta la barra del soporte y sostenla directamente sobre el pecho con los brazos completamente extendidos. Baja la barra lentamente hacia el pecho, manteniendo los codos pegados al cuerpo. Haz una pausa breve cuando la barra toque el pecho. Empuja la barra de vuelta a la posición inicial extendiendo los brazos. Repite el número de repeticiones deseado.',
    categoria: 'Pecho',
    material: 'Barra',
    unidad: 'Repeticiones',
    sha256: '912e8d38fda80b15dceb0771ca950314523470f30347bf654c649c5d35d431f4',
  },
  {
    origenId: '0032',
    nombre: 'Peso muerto con barra',
    descripcion:
      'Ponte de pie con los pies separados a la altura de los hombros y la barra en el suelo frente a ti. Flexiona las rodillas y las caderas para bajar el torso y agarra la barra con un agarre pronado, con las manos un poco más separadas que el ancho de los hombros. Mantén la espalda recta y el pecho elevado mientras empujas con los talones para levantar la barra del suelo, extendiendo las caderas y las rodillas. Al ponerte de pie, aprieta los glúteos y mantén el core activado. Baja la barra de vuelta al suelo flexionando las caderas y las rodillas, manteniendo la espalda recta. Repite el número de repeticiones deseado.',
    categoria: 'Piernas',
    material: 'Barra',
    unidad: 'Repeticiones',
    sha256: 'fbe9328f07114a4147ac5c9a48afc2971cff8f1225f5041830b8d2d89da5c9d2',
  },
  {
    origenId: '0043',
    nombre: 'Sentadilla completa con barra',
    descripcion:
      'Ponte de pie con los pies separados a la altura de los hombros, con los dedos de los pies ligeramente hacia afuera. Sujeta la barra sobre la parte superior de la espalda, apoyándola en los trapecios o los deltoides posteriores. Activa el core y mantén el pecho elevado mientras comienzas a bajar el cuerpo. Flexiona las rodillas y las caderas, empujando las caderas hacia atrás y hacia abajo como si te sentaras en una silla. Baja hasta que los muslos queden paralelos al suelo o un poco por debajo. Mantén las rodillas alineadas con los dedos de los pies y el peso sobre los talones. Empuja con los talones para volver a ponerte de pie, extendiendo las caderas y las rodillas. Repite el número de repeticiones deseado.',
    categoria: 'Piernas',
    material: 'Barra',
    unidad: 'Repeticiones',
    sha256: '7dfb739e4060e402d71201195b34d81a3bfbc26cf3c8243c476be855744aef7d',
  },
  {
    origenId: '0047',
    nombre: 'Press inclinado con barra',
    descripcion:
      'Coloca un banco inclinado a un ángulo de 45 grados. Túmbate en el banco con los pies planos sobre el suelo. Agarra la barra con un agarre pronado un poco más ancho que la separación de los hombros. Saca la barra del soporte y bájala lentamente hacia el pecho, manteniendo los codos a un ángulo de 45 grados. Haz una pausa breve en la parte baja y luego empuja la barra de vuelta a la posición inicial. Repite el número de repeticiones deseado.',
    categoria: 'Pecho',
    material: 'Barra',
    unidad: 'Repeticiones',
    sha256: '9de109482740e9b266d74f6b88566a4ab91ce64abfade717c5fc34271c354e01',
  },
  {
    origenId: '0054',
    nombre: 'Zancada con barra',
    descripcion:
      'Empieza de pie con los pies separados a la altura de los hombros y una barra apoyada sobre la parte superior de la espalda. Da un paso hacia delante con el pie derecho, manteniendo el torso erguido. Baja el cuerpo flexionando la rodilla derecha hasta que el muslo quede paralelo al suelo. Empuja con el talón derecho para regresar a la posición inicial. Repite con la pierna izquierda, alternando las piernas el número de repeticiones deseado.',
    categoria: 'Piernas',
    material: 'Barra',
    unidad: 'Repeticiones',
    sha256: 'e29088cae57d8387ec42d63acd29ca37a645a067c56871b4e52b8cd44c971ff7',
  },
  {
    origenId: '0085',
    nombre: 'Peso muerto rumano con barra',
    descripcion:
      'Ponte de pie con los pies separados a la altura de los hombros y los dedos de los pies apuntando hacia delante. Sujeta la barra con un agarre pronado, manos un poco más separadas que el ancho de los hombros. Flexiona las caderas, manteniendo la espalda recta y las rodillas ligeramente flexionadas. Baja la barra hacia el suelo, manteniéndola cerca del cuerpo. Siente el estiramiento en los isquiotibiales mientras bajas la barra. Cuando sientas el estiramiento en los isquiotibiales, empuja las caderas hacia delante y ponte de pie. Aprieta los glúteos en la parte alta del movimiento. Baja la barra de vuelta a la posición inicial y repite el número de repeticiones deseado.',
    categoria: 'Piernas',
    material: 'Barra',
    unidad: 'Repeticiones',
    sha256: '9f11ba0fc2ce811e73e13d403a4a8281950ce60ebb0987d09c86e93d148cf06d',
  },
  {
    origenId: '0117',
    nombre: 'Peso muerto sumo con barra',
    descripcion:
      'Ponte de pie con los pies más separados que el ancho de los hombros, con las puntas de los pies hacia afuera. Coloca una barra en el suelo frente a ti, centrada entre los pies. Flexiona las rodillas y baja las caderas, manteniendo la espalda recta y el pecho elevado, para sujetar la barra con agarre prono. Activa el core y empuja con los talones para levantar la barra del suelo, extendiendo las caderas y las rodillas simultáneamente. Al levantar, mantén el pecho elevado y la espalda recta, y empuja las caderas hacia adelante para activar completamente los glúteos. Haz una pausa breve en la parte más alta, luego baja lentamente la barra de vuelta a la posición inicial, manteniendo el control durante todo el movimiento. Repite el número de repeticiones deseado.',
    categoria: 'Piernas',
    material: 'Barra',
    unidad: 'Repeticiones',
    sha256: '06cb1e484e19c64e2d1f67f13d7b1c3d98414f72e5105f647229b37ed63dac7d',
  },
  {
    origenId: '1373',
    nombre: 'Elevación de talones de pie',
    descripcion:
      'Ponte de pie con los pies separados a la altura de los hombros, con las puntas de los pies apuntando hacia adelante. Coloca las manos sobre una pared o superficie estable para mantener el equilibrio. Levanta lentamente los talones del suelo, llevando el peso del cuerpo hacia las puntas de los pies. Haz una pausa breve en la parte alta y luego baja lentamente los talones de vuelta a la posición inicial. Repite el número de repeticiones deseado.',
    categoria: 'Piernas',
    material: null,
    unidad: 'Repeticiones',
    sha256: 'd8e3ad3b3ca701d8a9bddd73e352f5b0a394319691365457ddfbc593a4acdaa2',
  },
  {
    origenId: '0178',
    nombre: 'Elevación lateral en polea',
    descripcion:
      'Ponte de pie con los pies separados a la altura de los hombros y sujeta las agarraderas del cable con un agarre prono. Mantén los brazos rectos y el core activado. Levanta los brazos hacia los lados hasta que queden paralelos al suelo. Haz una pausa por un momento en la parte superior, luego baja lentamente los brazos de vuelta a la posición inicial. Repite el número de repeticiones deseado.',
    categoria: 'Hombros',
    material: 'Polea',
    unidad: 'Repeticiones',
    sha256: '778cbe7a8c68e0419719e0a5a68a410dd9edd2962126fde42b0488a77796bdf1',
  },
  {
    origenId: '0180',
    nombre: 'Remo sentado en polea baja',
    descripcion:
      'Siéntate en la máquina con los pies planos sobre los apoyapiés y las rodillas ligeramente flexionadas. Sujeta las agarraderas con un agarre prono, con las palmas hacia abajo. Mantén la espalda recta e inclínate ligeramente hacia adelante, manteniendo una ligera flexión en los codos. Jala las agarraderas hacia el cuerpo, apretando los omóplatos entre sí. Haz una pausa por un momento en el punto máximo del movimiento, luego suelta lentamente las agarraderas de vuelta a la posición inicial. Repite el número de repeticiones deseado.',
    categoria: 'Espalda',
    material: 'Polea',
    unidad: 'Repeticiones',
    sha256: '49d67a069aee8fbfd7fd89880f66d3a8a25016a79f0b864a22523dbacb35843f',
  },
  {
    origenId: '0241',
    nombre: 'Extensión de tríceps en polea con barra en V',
    descripcion:
      'Coloca un accesorio en V en la máquina de cable en el ajuste más alto. Ponte de pie frente a la máquina de cable con los pies separados a la altura de los hombros. Agarra el accesorio en V con un agarre prono, con las palmas hacia abajo y las manos separadas a la altura de los hombros. Mantén los codos cerca de los costados y los brazos superiores quietos durante todo el ejercicio. Activa los tríceps y exhala mientras empujas el accesorio en V hacia abajo hasta que los brazos estén completamente extendidos. Haz una pausa breve en la parte baja del movimiento, apretando los tríceps. Inhala mientras regresas lentamente el accesorio en V a la posición inicial, manteniendo el control. Repite el número de repeticiones deseado.',
    categoria: 'Brazos',
    material: 'Polea',
    unidad: 'Repeticiones',
    sha256: '4c4bd94e5600cd01bea6d9565ef0e359fe4d50b47492c629675442e5d45fbc1a',
  },
  {
    origenId: '0274',
    nombre: 'Abdominal en el suelo',
    descripcion:
      'Túmbate sobre tu espalda con las rodillas flexionadas y los pies apoyados en el suelo. Coloca las manos detrás de la cabeza con los codos apuntando hacia afuera. Activa el abdomen y levanta los hombros del suelo, flexionándote hacia adelante en dirección a las rodillas. Haz una pausa breve en la parte alta, luego baja lentamente los hombros de vuelta a la posición inicial. Repite el número de repeticiones deseado.',
    categoria: 'Core',
    material: null,
    unidad: 'Repeticiones',
    sha256: '7a9c0bd7e006271336db53da7918741adea5f1cb4d2ded606c6d80ef4a186ad0',
  },
  {
    origenId: '0289',
    nombre: 'Press de banca con mancuernas',
    descripcion:
      'Túmbate sobre un banco con los pies apoyados en el suelo y la espalda presionada contra el banco. Sujeta una mancuerna en cada mano, con las palmas hacia adelante y los brazos extendidos por encima del pecho. Baja lentamente las mancuernas hacia los lados del pecho, manteniendo los codos en un ángulo de 90 grados. Haz una pausa breve, luego empuja las mancuernas de vuelta hacia arriba hasta la posición inicial, extendiendo completamente los brazos. Repite el número de repeticiones deseado.',
    categoria: 'Pecho',
    material: 'Mancuernas',
    unidad: 'Repeticiones',
    sha256: '3f007f6e74bf23ae843aea1934fe5b2a1d65e464e0ddedf4b5dcadbe47461034',
  },
  {
    origenId: '0293',
    nombre: 'Remo inclinado con mancuernas',
    descripcion:
      'Ponte de pie con los pies separados a la altura de los hombros, las rodillas ligeramente flexionadas, y sujeta una mancuerna en cada mano con las palmas hacia tu cuerpo. Inclínate hacia adelante desde las caderas, manteniendo la espalda recta y el core activado. Deja que los brazos cuelguen rectos hacia el suelo, con los codos ligeramente flexionados. Tira de las mancuernas hacia arriba, hacia el pecho, apretando los omóplatos entre sí. Haz una pausa breve en la parte alta, luego baja lentamente las mancuernas de vuelta a la posición inicial. Repite el número de repeticiones deseado.',
    categoria: 'Espalda',
    material: 'Mancuernas',
    unidad: 'Repeticiones',
    sha256: '9bac4fee689c0b53dc19a8e88f76304c82808b018ff7a7d8ea472a3afb41983c',
  },
  {
    origenId: '0294',
    nombre: 'Flexión de bíceps con mancuernas',
    descripcion:
      'Ponte de pie con una mancuerna en cada mano, con las palmas hacia adelante y los brazos completamente extendidos. Manteniendo los brazos superiores fijos, exhala y levanta el peso mientras contraes los bíceps. Continúa levantando las pesas hasta que los bíceps estén completamente contraídos y las mancuernas estén a la altura de los hombros. Mantén la posición contraída durante una breve pausa mientras aprietas los bíceps. Inhala y comienza a bajar lentamente las mancuernas de vuelta a la posición inicial. Repite el número de repeticiones deseado.',
    categoria: 'Brazos',
    material: 'Mancuernas',
    unidad: 'Repeticiones',
    sha256: 'b359ca062b7a20527518f0ba90391f27018739c32b738a1764a679a47ef72d0d',
  },
  {
    origenId: '1760',
    nombre: 'Sentadilla con mancuerna al pecho',
    descripcion:
      'Ponte de pie con los pies separados a la altura de los hombros, sosteniendo una mancuerna verticalmente contra el pecho con ambas manos. Manteniendo el pecho erguido y el core activado, baja el cuerpo a una posición de sentadilla empujando las caderas hacia atrás y flexionando las rodillas. Continúa bajando hasta que los muslos queden paralelos al suelo, o tan abajo como puedas hacerlo cómodamente. Haz una pausa por un momento en la parte inferior, luego empuja con los talones para regresar a la posición inicial. Repite el número de repeticiones deseado.',
    categoria: 'Piernas',
    material: 'Mancuernas',
    unidad: 'Repeticiones',
    sha256: '77b9dd136aeff3264e9309f6c413d473e525f3f411a62572a97af1e3103f837c',
  },
  {
    origenId: '0334',
    nombre: 'Elevación lateral con mancuernas',
    descripcion:
      'Ponte de pie con los pies separados a la altura de los hombros y sostén una mancuerna en cada mano, con las palmas hacia el cuerpo. Mantén la espalda recta y activa el core. Levanta los brazos hacia los lados hasta que queden paralelos al suelo, manteniendo una ligera flexión en los codos. Haz una pausa por un momento en la parte superior, luego baja lentamente los brazos de vuelta a la posición inicial. Repite el número de repeticiones deseado.',
    categoria: 'Hombros',
    material: 'Mancuernas',
    unidad: 'Repeticiones',
    sha256: '360e2168c8e3c2532a84ba658d058eee1b39c53b886494b50663ebb01ccd3c88',
  },
  {
    origenId: '0336',
    nombre: 'Zancada con mancuernas',
    descripcion:
      'Ponte de pie con los pies separados a la altura de los hombros, sujetando una mancuerna en cada mano. Da un paso adelante con el pie derecho, bajando el cuerpo hasta una posición de zancada. Mantén la espalda recta y el pecho erguido mientras bajas el cuerpo. Empuja con el talón derecho para regresar a la posición inicial. Repite con la pierna izquierda. Alterna las piernas el número de repeticiones deseado.',
    categoria: 'Piernas',
    material: 'Mancuernas',
    unidad: 'Repeticiones',
    sha256: '921e47a608aac391506e3bc48fc933f3736846ad95c90e223a3835cb3f7e43b8',
  },
  {
    origenId: '0630',
    nombre: 'Escalador',
    descripcion:
      'Comienza en una posición de plancha alta con las manos justo debajo de los hombros y el cuerpo en línea recta. Activa el core y lleva la rodilla derecha hacia el pecho, luego cambia rápidamente y lleva la rodilla izquierda hacia el pecho. Continúa alternando las piernas con un movimiento de carrera, manteniendo las caderas bajas y el core activado. Mantén un ritmo constante y respira de forma regular durante todo el ejercicio. Repite el número de repeticiones deseado.',
    categoria: 'Cardio',
    material: null,
    unidad: 'Segundos',
    sha256: '6747d9f3c016786b2a09ba40efb089650dc264b4a354f9f8c7358055b4cca868',
  },
  {
    origenId: '0652',
    nombre: 'Dominada',
    descripcion:
      'Cuélgate de una barra de dominadas con las palmas hacia afuera y los brazos completamente extendidos. Activa el core y junta los omóplatos. Tira de tu cuerpo hacia la barra flexionando los codos y llevando el pecho hacia la barra. Haz una pausa en la parte alta del movimiento y luego baja lentamente el cuerpo de vuelta a la posición inicial. Repite el número de repeticiones deseado.',
    categoria: 'Espalda',
    material: null,
    unidad: 'Repeticiones',
    sha256: '44ba2083c82e73f581487a278c2cb9667a9002e52af0191b528515f047bb2f71',
  },
  {
    origenId: '0662',
    nombre: 'Flexión de brazos',
    descripcion:
      'Comienza en una posición de plancha alta con las manos un poco más separadas que la anchura de los hombros y los pies juntos. Activa el core y baja el cuerpo hacia el suelo flexionando los codos, manteniendo el cuerpo en línea recta. Haz una pausa cuando el pecho esté justo por encima del suelo y luego empújate de vuelta a la posición inicial estirando los brazos. Repite el número de repeticiones deseado.',
    categoria: 'Pecho',
    material: null,
    unidad: 'Repeticiones',
    sha256: '3e75f3fd8acaa41d6bf47e7d3e448de4584f5b6aabb28ce2c1ef91074189b0fb',
  },
  {
    origenId: '0872',
    nombre: 'Abdominal inverso',
    descripcion:
      'Túmbate boca arriba con los brazos extendidos a los lados del cuerpo. Flexiona las rodillas y levanta los pies del suelo, llevando los muslos perpendiculares al suelo. Contrae el abdomen y eleva las caderas del suelo, llevando las rodillas hacia el pecho. Haz una pausa por un momento en la parte superior, luego baja lentamente las caderas de vuelta a la posición inicial. Repite el número de repeticiones deseado.',
    categoria: 'Core',
    material: null,
    unidad: 'Repeticiones',
    sha256: '1682bc06e6bebe4faf60b3a1604b466f9754679517dd05750981835acabac4e3',
  },
  {
    origenId: '1460',
    nombre: 'Zancada caminando',
    descripcion:
      'Ponte de pie con los pies separados a la altura de los hombros. Da un paso adelante con la pierna derecha, bajando el cuerpo a una posición de zancada. Mantén el torso erguido y la rodilla delantera alineada con el tobillo. Empújate con el pie derecho y lleva el pie izquierdo hacia adelante, entrando en una posición de zancada con la pierna izquierda. Continúa alternando las piernas y avanzando, manteniendo un ritmo controlado y constante. Repite el número de repeticiones deseado.',
    categoria: 'Piernas',
    material: null,
    unidad: 'Repeticiones',
    sha256: 'eb8e2f03677be11e1c2dbaf473ad7f30716061bc35f6417034fd425217354d9e',
  },
  {
    origenId: '0405',
    nombre: 'Press de hombros sentado con mancuernas',
    descripcion:
      'Siéntate en un banco con una mancuerna en cada mano, apoyadas en los muslos. Sube las mancuernas hasta la altura de los hombros, con las palmas hacia adelante. Presiona las mancuernas hacia arriba hasta que los brazos queden completamente extendidos por encima de la cabeza. Haz una pausa por un momento en la parte superior, luego baja lentamente las mancuernas de vuelta a la altura de los hombros. Repite el número de repeticiones deseado.',
    categoria: 'Hombros',
    material: 'Mancuernas',
    unidad: 'Repeticiones',
    sha256: '47a26d030467e5efe120139b7ac289e88b13d6b9ca34356d7857319ebc410d0a',
  },
  {
    origenId: '1160',
    nombre: 'Salto con flexión y extensión',
    descripcion:
      'Comienza de pie con los pies separados a la altura de los hombros. Baja el cuerpo hacia una posición de sentadilla flexionando las rodillas y colocando las manos en el suelo frente a ti. Lleva los pies hacia atrás de una patada hasta una posición de flexión de brazos. Realiza una flexión de brazos, manteniendo el cuerpo en línea recta. Salta con los pies de vuelta a la posición de sentadilla. Salta hacia arriba explosivamente, llevando los brazos por encima de la cabeza. Aterriza suavemente y baja de inmediato a una posición de sentadilla para comenzar la siguiente repetición.',
    categoria: 'Cardio',
    material: null,
    unidad: 'Repeticiones',
    sha256: 'f632d49879dbd521e80249dd5a68999b295f4717280552c990f1be190c4da25e',
  },
  {
    origenId: '1512',
    nombre: 'Estiramiento de cuádriceps en cuadrupedia',
    descripcion:
      'Comienza apoyado sobre manos y rodillas, con las manos justo debajo de los hombros y las rodillas justo debajo de las caderas. Extiende una pierna hacia atrás, manteniendo la rodilla flexionada y el pie en flexión. Baja lentamente las caderas hacia el suelo, sintiendo un estiramiento en los cuádriceps. Mantén esta posición durante 20-30 segundos. Cambia de pierna y repite el estiramiento del otro lado.',
    categoria: 'Movilidad',
    material: null,
    unidad: 'Segundos',
    sha256: '93bca5a0c3994bb7cf01f0f94608e7832b9438f664ccfeb9e0bebbbb30444946',
  },
  {
    origenId: '1271',
    nombre: 'Estiramiento de pecho y hombro anterior',
    descripcion:
      'Ponte de pie con la espalda recta y los pies separados a la altura de los hombros. Extiende los brazos rectos frente a ti a la altura de los hombros. Cruza los brazos frente a tu cuerpo, con el brazo derecho sobre el brazo izquierdo. Entrelaza los dedos y presiona las palmas entre sí. Aprieta suavemente los omóplatos entre sí y empuja las manos hacia adelante, sintiendo un estiramiento en el pecho y la parte delantera de los hombros. Mantén el estiramiento durante 20-30 segundos, luego suelta. Repite el número de repeticiones deseado.',
    categoria: 'Movilidad',
    material: null,
    unidad: 'Segundos',
    sha256: 'c435236ddb9602b8d11230cb44f16f1a830ef06595cda03d6964be7b2ffde58b',
  },
];
