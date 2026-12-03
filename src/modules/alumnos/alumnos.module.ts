import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Module } from '@nestjs/common';
import { ProfesoresModule } from '../profesores/profesores.module.js';
import {
  ALUMNO_REPOSITORY,
  ALUMNOS_ASIGNADOS_READER,
} from './alumnos.repository-tokens.js';
import { FindAlumnoActivoByUsuarioIdUseCase } from './application/use-cases/find-alumno-activo-by-usuario-id.use-case.js';
import { ReadMiPerfilAlumnoUseCase } from './application/use-cases/read-mi-perfil-alumno.use-case.js';
import { FindAlumnoByIdUseCase } from './application/use-cases/find-alumno-by-id.use-case.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from './application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';
import { ListAlumnosAsignadosUseCase } from './application/use-cases/list-alumnos-asignados.use-case.js';
import { Alumno } from './domain/entities/alumno.entity.js';
import { MikroOrmAlumnosAsignadosReader } from './infrastructure/queries/mikro-orm-alumnos-asignados.reader.js';
import { MikroOrmAlumnoRepository } from './infrastructure/repositories/mikro-orm-alumno.repository.js';
import { AlumnosController } from './presentation/alumnos.controller.js';

@Module({
  imports: [MikroOrmModule.forFeature([Alumno]), ProfesoresModule],
  controllers: [AlumnosController],
  providers: [
    FindAlumnoByIdUseCase,
    FindAlumnoByIdIncluyendoBajaUseCase,
    FindAlumnoActivoByUsuarioIdUseCase,
    ReadMiPerfilAlumnoUseCase,
    ListAlumnosAsignadosUseCase,
    { provide: ALUMNO_REPOSITORY, useClass: MikroOrmAlumnoRepository },
    {
      provide: ALUMNOS_ASIGNADOS_READER,
      useClass: MikroOrmAlumnosAsignadosReader,
    },
  ],
  exports: [
    FindAlumnoActivoByUsuarioIdUseCase,
    FindAlumnoByIdUseCase,
    FindAlumnoByIdIncluyendoBajaUseCase,
  ],
})
export class AlumnosModule {}
