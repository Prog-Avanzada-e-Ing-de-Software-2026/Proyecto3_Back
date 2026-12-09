import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Module } from '@nestjs/common';
import { FindPlanVigenteByAlumnoIdUseCase } from './application/use-cases/find-plan-vigente-by-alumno-id.use-case.js';
import { Plan } from './domain/entities/plan.entity.js';
import { MikroOrmPlanRepository } from './infrastructure/repositories/mikro-orm-plan.repository.js';
import { PLAN_REPOSITORY } from './planes.repository-tokens.js';

/**
 * Expone la resolución del plan vigente de un alumno sin depender de
 * `PlanesModule`. Entrenamientos necesita ese caso de uso mientras Planes
 * necesita la comprobación de entrenamientos por plan, así que ambos consumen
 * este contrato acotado en lugar de importarse mutuamente.
 */
@Module({
  imports: [MikroOrmModule.forFeature([Plan])],
  providers: [
    FindPlanVigenteByAlumnoIdUseCase,
    { provide: PLAN_REPOSITORY, useClass: MikroOrmPlanRepository },
  ],
  exports: [FindPlanVigenteByAlumnoIdUseCase, PLAN_REPOSITORY],
})
export class PlanesVigenteModule {}
