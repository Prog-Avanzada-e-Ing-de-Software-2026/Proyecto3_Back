import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DEACTIVATE_PROFESOR_TRANSACTION } from './application/use-cases/deactivate-profesor.transaction.interface.js';
import { DeactivateProfesorUseCase } from './application/use-cases/deactivate-profesor.use-case.js';
import { FindProfesorActivoByUsuarioIdUseCase } from './application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import { Profesor } from './domain/entities/profesor.entity.js';
import { MikroOrmProfesorRepository } from './infrastructure/repositories/mikro-orm-profesor.repository.js';
import { MikroOrmDeactivateProfesorTransaction } from './infrastructure/transactions/mikro-orm-deactivate-profesor.transaction.js';
import { ProfesoresController } from './presentation/profesores.controller.js';
import { PROFESOR_REPOSITORY } from './profesores.repository-tokens.js';

@Module({
  imports: [MikroOrmModule.forFeature([Profesor]), AuthModule],
  controllers: [ProfesoresController],
  providers: [
    DeactivateProfesorUseCase,
    {
      provide: DEACTIVATE_PROFESOR_TRANSACTION,
      useClass: MikroOrmDeactivateProfesorTransaction,
    },
    FindProfesorActivoByUsuarioIdUseCase,
    { provide: PROFESOR_REPOSITORY, useClass: MikroOrmProfesorRepository },
  ],
  exports: [FindProfesorActivoByUsuarioIdUseCase],
})
export class ProfesoresModule {}
