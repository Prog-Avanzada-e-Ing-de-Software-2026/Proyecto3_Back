import { Inject, Injectable } from '@nestjs/common';
import { fechaHoyArgentina } from '../../../../common/application/tiempo/fecha-hoy-argentina.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { FindProfesorActivoByUsuarioIdUseCase } from '../../../profesores/application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import { clasificarAlumnoSeguimiento } from '../../domain/services/clasificar-alumno-seguimiento.js';
import type {
  AlumnosSeguimientoResult,
  ItemAlumnoSeguimiento,
} from '../results/alumnos-seguimiento.result.js';
import type { IAlumnosSeguimientoReader } from './alumnos-seguimiento.query.interface.js';
import type { SeguimientoQueryDto } from '../../presentation/dto/seguimiento-query.dto.js';
import { ALUMNOS_SEGUIMIENTO_READER } from '../../planes.repository-tokens.js';

function sumarDiasISO(fecha: string, dias: number): string {
  const [a, m, d] = fecha.split('-').map(Number);
  const f = new Date(Date.UTC(a, m - 1, d));
  f.setUTCDate(f.getUTCDate() + dias);
  return f.toISOString().slice(0, 10);
}

@Injectable()
export class ListAlumnosSeguimientoUseCase {
  constructor(
    private readonly profesorActivo: FindProfesorActivoByUsuarioIdUseCase,
    @Inject(ALUMNOS_SEGUIMIENTO_READER)
    private readonly reader: IAlumnosSeguimientoReader,
  ) {}

  async execute(
    dto: SeguimientoQueryDto,
    actorId: number,
  ): Promise<AlumnosSeguimientoResult> {
    const profesor = await this.profesorActivo.execute(actorId);
    if (profesor === null) {
      throw new ErrorSemantico(
        'prohibido',
        'PROFESOR_NO_ACTIVO',
        'La operación requiere un perfil de profesor activo.',
      );
    }

    const hoy = fechaHoyArgentina();
    const fechaLimite = sumarDiasISO(hoy, dto.dias);
    const filas = await this.reader.buscar(profesor.id, hoy);

    const items: ItemAlumnoSeguimiento[] = [];
    for (const fila of filas) {
      const clasificacion = clasificarAlumnoSeguimiento(
        {
          fechaFinVigente: fila.fechaFinVigente,
          fechaInicioSiguientePlan: fila.fechaInicioSiguientePlan,
        },
        fechaLimite,
      );
      if (clasificacion !== null) {
        items.push({
          alumno: { id: fila.alumnoId, nombre: fila.alumnoNombre },
          estado: clasificacion.estado,
          fechaFin: clasificacion.fechaFin,
        });
      }
    }

    return { items };
  }
}
