import type { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import type { Profesor } from '../entities/profesor.entity.js';

export class DeactivateProfesorDomainService {
  static ejecutar(profesor: Profesor, alumnos: readonly Alumno[]): Alumno[] {
    profesor.darDeBaja();
    const desasignados: Alumno[] = [];

    for (const alumno of alumnos) {
      if (!alumno.estaAsignadoA(profesor.id)) continue;
      alumno.desasignarProfesor();
      desasignados.push(alumno);
    }

    return desasignados;
  }
}
