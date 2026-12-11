import { MikroOrmModule } from '@mikro-orm/nestjs';
import { forwardRef, Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
// oxlint-disable-next-line import/no-cycle -- Nest resolves this module pair through forwardRef on both sides.
import { ProfesoresModule } from '../profesores/profesores.module.js';
import { ALUMNO_REPOSITORY } from './alumnos.repository-tokens.js';
import { AssignProfesorUseCase } from './application/use-cases/assign-profesor.use-case.js';
import { CreateAlumnoUseCase } from './application/use-cases/create-alumno.use-case.js';
import { DeactivateAlumnoUseCase } from './application/use-cases/deactivate-alumno.use-case.js';
import { FindAlumnoActivoByUsuarioIdUseCase } from './application/use-cases/find-alumno-activo-by-usuario-id.use-case.js';
import { ReadMiPerfilAlumnoUseCase } from './application/use-cases/read-mi-perfil-alumno.use-case.js';
import { FindAlumnoByIdUseCase } from './application/use-cases/find-alumno-by-id.use-case.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from './application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { FindAlumnosAsignadosIncluyendoBajaUseCase } from './application/use-cases/find-alumnos-asignados-incluyendo-baja.use-case.js';
import { ListAlumnosAsignadosUseCase } from './application/use-cases/list-alumnos-asignados.use-case.js';
import { ListAlumnosNominaUseCase } from './application/use-cases/list-alumnos-nomina.use-case.js';
import { ReactivateAlumnoUseCase } from './application/use-cases/reactivate-alumno.use-case.js';
import { UpdateAlumnoUseCase } from './application/use-cases/update-alumno.use-case.js';
import { Alumno } from './domain/entities/alumno.entity.js';
import { MikroOrmAlumnoRepository } from './infrastructure/repositories/mikro-orm-alumno.repository.js';
import { AlumnosController } from './presentation/alumnos.controller.js';

@Module({
  imports: [
    MikroOrmModule.forFeature([Alumno]),
    forwardRef(() => ProfesoresModule),
    AuthModule,
  ],
  controllers: [AlumnosController],
  providers: [
    AssignProfesorUseCase,
    CreateAlumnoUseCase,
    DeactivateAlumnoUseCase,
    FindAlumnoByIdUseCase,
    FindAlumnoByIdIncluyendoBajaUseCase,
    FindAlumnosAsignadosIncluyendoBajaUseCase,
    FindAlumnoActivoByUsuarioIdUseCase,
    ReadMiPerfilAlumnoUseCase,
    ListAlumnosAsignadosUseCase,
    ListAlumnosNominaUseCase,
    ReactivateAlumnoUseCase,
    UpdateAlumnoUseCase,
    { provide: ALUMNO_REPOSITORY, useClass: MikroOrmAlumnoRepository },
  ],
  exports: [
    FindAlumnoActivoByUsuarioIdUseCase,
    FindAlumnoByIdUseCase,
    FindAlumnoByIdIncluyendoBajaUseCase,
    FindAlumnosAsignadosIncluyendoBajaUseCase,
  ],
})
export class AlumnosModule {}
