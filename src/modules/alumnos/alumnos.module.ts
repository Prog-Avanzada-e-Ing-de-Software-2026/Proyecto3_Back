import { AlumnosLecturaModule } from './alumnos-lectura.module.js';
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ProfesoresModule } from '../profesores/profesores.module.js';
import { DeactivateAlumnoUseCase } from './application/use-cases/deactivate-alumno.use-case.js';
import { FindAlumnoActivoByUsuarioIdUseCase } from './application/use-cases/find-alumno-activo-by-usuario-id.use-case.js';
import { ReadMiPerfilAlumnoUseCase } from './application/use-cases/read-mi-perfil-alumno.use-case.js';
import { FindAlumnoByIdUseCase } from './application/use-cases/find-alumno-by-id.use-case.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from './application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { ListAlumnosAsignadosUseCase } from './application/use-cases/list-alumnos-asignados.use-case.js';
import { AlumnosController } from './presentation/alumnos.controller.js';

@Module({
  imports: [AlumnosLecturaModule, ProfesoresModule, AuthModule],
  controllers: [AlumnosController],
  providers: [
    DeactivateAlumnoUseCase,
    FindAlumnoByIdUseCase,
    FindAlumnoByIdIncluyendoBajaUseCase,
    FindAlumnoActivoByUsuarioIdUseCase,
    ReadMiPerfilAlumnoUseCase,
    ListAlumnosAsignadosUseCase,
  ],
  exports: [
    FindAlumnoActivoByUsuarioIdUseCase,
    FindAlumnoByIdUseCase,
    FindAlumnoByIdIncluyendoBajaUseCase,
  ],
})
export class AlumnosModule {}
