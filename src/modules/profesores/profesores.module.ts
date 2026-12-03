import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Module } from '@nestjs/common';
import { FindProfesorActivoByUsuarioIdUseCase } from './application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import { Profesor } from './domain/entities/profesor.entity.js';
import { MikroOrmProfesorRepository } from './infrastructure/repositories/mikro-orm-profesor.repository.js';
import { PROFESOR_REPOSITORY } from './profesores.repository-tokens.js';

@Module({
  imports: [MikroOrmModule.forFeature([Profesor])],
  providers: [
    FindProfesorActivoByUsuarioIdUseCase,
    { provide: PROFESOR_REPOSITORY, useClass: MikroOrmProfesorRepository },
  ],
  exports: [FindProfesorActivoByUsuarioIdUseCase],
})
export class ProfesoresModule {}
