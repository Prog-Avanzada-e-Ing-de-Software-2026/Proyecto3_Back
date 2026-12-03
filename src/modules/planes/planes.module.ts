import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Module } from '@nestjs/common';
import { ObjectStorageModule } from '../../common/infrastructure/storage/object-storage.module.js';
import { AlumnosModule } from '../alumnos/alumnos.module.js';
import { EjerciciosModule } from '../catalogo/ejercicios/ejercicios.module.js';
import { ObjetivosPlanModule } from '../catalogo/objetivos-plan/objetivos-plan.module.js';
import { ProfesoresModule } from '../profesores/profesores.module.js';
import { CreatePlanUseCase } from './application/use-cases/create-plan.use-case.js';
import { Plan } from './domain/entities/plan.entity.js';
import { MikroOrmPlanRepository } from './infrastructure/repositories/mikro-orm-plan.repository.js';
import { PLAN_REPOSITORY } from './planes.repository-tokens.js';
import { PlanesController } from './presentation/planes.controller.js';

@Module({
  imports: [
    MikroOrmModule.forFeature([Plan]),
    ObjectStorageModule,
    AlumnosModule,
    ProfesoresModule,
    EjerciciosModule,
    ObjetivosPlanModule,
  ],
  controllers: [PlanesController],
  providers: [
    CreatePlanUseCase,
    { provide: PLAN_REPOSITORY, useClass: MikroOrmPlanRepository },
  ],
})
export class PlanesModule {}
