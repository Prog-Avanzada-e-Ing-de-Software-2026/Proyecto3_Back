import { MikroOrmModule } from '@mikro-orm/nestjs';
import { forwardRef, Module } from '@nestjs/common';
// oxlint-disable-next-line import/no-cycle -- Nest resolves this module pair through forwardRef on both sides.
import { AlumnosModule } from '../alumnos/alumnos.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { CreateProfesorUseCase } from './application/use-cases/create-profesor.use-case.js';
import { DeactivateProfesorUseCase } from './application/use-cases/deactivate-profesor.use-case.js';
import { FindProfesorActivoByUsuarioIdUseCase } from './application/use-cases/find-profesor-activo-by-usuario-id.use-case.js';
import { FindProfesorByIdIncluyendoBajaUseCase } from './application/use-cases/find-profesor-by-id-incluyendo-baja.use-case.js';
import { ListProfesoresUseCase } from './application/use-cases/list-profesores.use-case.js';
import { ReactivateProfesorUseCase } from './application/use-cases/reactivate-profesor.use-case.js';
import { UpdateProfesorUseCase } from './application/use-cases/update-profesor.use-case.js';
import { Profesor } from './domain/entities/profesor.entity.js';
import { MikroOrmProfesorRepository } from './infrastructure/repositories/mikro-orm-profesor.repository.js';
import { ProfesoresController } from './presentation/profesores.controller.js';
import { PROFESOR_REPOSITORY } from './profesores.repository-tokens.js';

@Module({
  imports: [
    MikroOrmModule.forFeature([Profesor]),
    AuthModule,
    forwardRef(() => AlumnosModule),
  ],
  controllers: [ProfesoresController],
  providers: [
    CreateProfesorUseCase,
    DeactivateProfesorUseCase,
    FindProfesorActivoByUsuarioIdUseCase,
    FindProfesorByIdIncluyendoBajaUseCase,
    ListProfesoresUseCase,
    ReactivateProfesorUseCase,
    UpdateProfesorUseCase,
    { provide: PROFESOR_REPOSITORY, useClass: MikroOrmProfesorRepository },
  ],
  exports: [
    FindProfesorActivoByUsuarioIdUseCase,
    FindProfesorByIdIncluyendoBajaUseCase,
  ],
})
export class ProfesoresModule {}
