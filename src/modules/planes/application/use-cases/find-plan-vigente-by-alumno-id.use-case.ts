import { Inject, Injectable } from '@nestjs/common';
import type { Plan } from '../../domain/entities/plan.entity.js';
import type { IPlanRepository } from '../../domain/interfaces/plan.repository.interface.js';
import { PLAN_REPOSITORY } from '../../planes.repository-tokens.js';

/**
 * Resuelve el plan para registrar un entrenamiento. El registro ya identificó
 * al alumno activo a partir de la sesión y aporta la fecha argentina del alta.
 * Devuelve la entidad que el entrenamiento necesita para validar la asociación.
 */
@Injectable()
export class FindPlanVigenteByAlumnoIdUseCase {
  constructor(
    @Inject(PLAN_REPOSITORY) private readonly planes: IPlanRepository,
  ) {}

  execute(alumnoId: number, fecha: string): Promise<Plan | null> {
    return this.planes.findVigenteByAlumno(alumnoId, fecha);
  }
}
