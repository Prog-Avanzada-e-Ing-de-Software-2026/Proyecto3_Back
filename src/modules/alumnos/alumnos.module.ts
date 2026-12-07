import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ProfesoresModule } from '../profesores/profesores.module.js';
import { ALUMNO_REPOSITORY } from './alumnos.repository-tokens.js';
import { DEACTIVATE_ALUMNO_TRANSACTION } from './application/use-cases/deactivate-alumno.transaction.interface.js';
import { DeactivateAlumnoUseCase } from './application/use-cases/deactivate-alumno.use-case.js';
import { FindAlumnoActivoByUsuarioIdUseCase } from './application/use-cases/find-alumno-activo-by-usuario-id.use-case.js';
import { ReadMiPerfilAlumnoUseCase } from './application/use-cases/read-mi-perfil-alumno.use-case.js';
import { FindAlumnoByIdUseCase } from './application/use-cases/find-alumno-by-id.use-case.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from './application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { ListAlumnosAsignadosUseCase } from './application/use-cases/list-alumnos-asignados.use-case.js';
import { Alumno } from './domain/entities/alumno.entity.js';
import { MikroOrmAlumnoRepository } from './infrastructure/repositories/mikro-orm-alumno.repository.js';
import { MikroOrmDeactivateAlumnoTransaction } from './infrastructure/transactions/mikro-orm-deactivate-alumno.transaction.js';
import { AlumnosController } from './presentation/alumnos.controller.js';

@Module({
  imports: [MikroOrmModule.forFeature([Alumno]), ProfesoresModule, AuthModule],
  controllers: [AlumnosController],
  providers: [
    DeactivateAlumnoUseCase,
    FindAlumnoByIdUseCase,
    FindAlumnoByIdIncluyendoBajaUseCase,
    FindAlumnoActivoByUsuarioIdUseCase,
    ReadMiPerfilAlumnoUseCase,
    ListAlumnosAsignadosUseCase,
    { provide: ALUMNO_REPOSITORY, useClass: MikroOrmAlumnoRepository },
    {
      provide: DEACTIVATE_ALUMNO_TRANSACTION,
      useClass: MikroOrmDeactivateAlumnoTransaction,
    },
  ],
  exports: [
    FindAlumnoActivoByUsuarioIdUseCase,
    FindAlumnoByIdUseCase,
    FindAlumnoByIdIncluyendoBajaUseCase,
  ],
})
export class AlumnosModule {}
