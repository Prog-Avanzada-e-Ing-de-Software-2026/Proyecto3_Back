import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Module } from '@nestjs/common';
import { ExistsEntrenamientosByPlanUseCase } from './application/use-cases/exists-entrenamientos-by-plan.use-case.js';
import { Entrenamiento } from './domain/entities/entrenamiento.entity.js';
import { ENTRENAMIENTO_REPOSITORY } from './domain/interfaces/entrenamiento.repository.interface.js';
import { MikroOrmEntrenamientoRepository } from './infrastructure/repositories/mikro-orm-entrenamiento.repository.js';

/**
 * Expone la comprobación de entrenamientos por plan sin depender de
 * `PlanesModule`. El módulo completo de entrenamientos consume planes, así que
 * `PlanesModule` importa este contrato acotado en lugar del módulo completo
 * para evitar un ciclo entre módulos.
 */
@Module({
  imports: [MikroOrmModule.forFeature([Entrenamiento])],
  providers: [
    ExistsEntrenamientosByPlanUseCase,
    {
      provide: ENTRENAMIENTO_REPOSITORY,
      useClass: MikroOrmEntrenamientoRepository,
    },
  ],
  exports: [ExistsEntrenamientosByPlanUseCase, ENTRENAMIENTO_REPOSITORY],
})
export class EntrenamientosPlanModule {}
