import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { CreateProfesorUseCase } from './application/use-cases/create-profesor.use-case.js';
import { FindProfesorActivoByUsuarioIdUseCase } from './application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import { ListProfesoresUseCase } from './application/use-cases/list-profesores.use-case.js';
import { UpdateProfesorUseCase } from './application/use-cases/update-profesor.use-case.js';
import { Profesor } from './domain/entities/profesor.entity.js';
import { MikroOrmProfesorRepository } from './infrastructure/repositories/mikro-orm-profesor.repository.js';
import { ProfesoresController } from './presentation/profesores.controller.js';
import { PROFESOR_REPOSITORY } from './profesores.repository-tokens.js';

@Module({
  imports: [MikroOrmModule.forFeature([Profesor]), AuthModule],
  controllers: [ProfesoresController],
  providers: [
    CreateProfesorUseCase,
    FindProfesorActivoByUsuarioIdUseCase,
    ListProfesoresUseCase,
    UpdateProfesorUseCase,
    { provide: PROFESOR_REPOSITORY, useClass: MikroOrmProfesorRepository },
  ],
  exports: [FindProfesorActivoByUsuarioIdUseCase],
})
export class ProfesoresModule {}
