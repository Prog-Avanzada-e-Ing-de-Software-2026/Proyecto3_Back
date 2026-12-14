import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Module } from '@nestjs/common';
import { ObjectStorageModule } from '../../../common/infrastructure/storage/object-storage.module.js';
import { FindEjercicioByIdUseCase } from './application/use-cases/find-ejercicio-by-id.use-case.js';
import { FindEjerciciosByIdsUseCase } from './application/use-cases/find-ejercicios-by-ids.use-case.js';
import { ListEjerciciosUseCase } from './application/use-cases/list-ejercicios.use-case.js';
import { Ejercicio } from './domain/entities/ejercicio.entity.js';
import { EJERCICIOS_REPOSITORY } from './ejercicios.repository-tokens.js';
import { MikroOrmEjerciciosRepository } from './infrastructure/repositories/mikro-orm-ejercicios.repository.js';
import { EjerciciosController } from './presentation/ejercicios.controller.js';

@Module({
  imports: [MikroOrmModule.forFeature([Ejercicio]), ObjectStorageModule],
  controllers: [EjerciciosController],
  exports: [FindEjercicioByIdUseCase, FindEjerciciosByIdsUseCase],
  providers: [
    FindEjercicioByIdUseCase,
    FindEjerciciosByIdsUseCase,
    ListEjerciciosUseCase,
    { provide: EJERCICIOS_REPOSITORY, useClass: MikroOrmEjerciciosRepository },
  ],
})
export class EjerciciosModule {}
