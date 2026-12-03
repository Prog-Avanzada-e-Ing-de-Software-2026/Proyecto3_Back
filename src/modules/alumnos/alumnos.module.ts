import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Module } from '@nestjs/common';
import { ALUMNO_REPOSITORY } from './alumnos.repository-tokens.js';
import { FindAlumnoActivoByUsuarioIdUseCase } from './application/use-cases/find-alumno-activo-by-usuario-id.use-case.js';
import { ReadMiPerfilAlumnoUseCase } from './application/use-cases/read-mi-perfil-alumno.use-case.js';
import { FindAlumnoByIdUseCase } from './application/use-cases/find-alumno-by-id.use-case.js';
import { Alumno } from './domain/entities/alumno.entity.js';
import { MikroOrmAlumnoRepository } from './infrastructure/repositories/mikro-orm-alumno.repository.js';
import { AlumnosController } from './presentation/alumnos.controller.js';

@Module({
  imports: [MikroOrmModule.forFeature([Alumno])],
  controllers: [AlumnosController],
  providers: [
    FindAlumnoByIdUseCase,
    FindAlumnoActivoByUsuarioIdUseCase,
    ReadMiPerfilAlumnoUseCase,
    { provide: ALUMNO_REPOSITORY, useClass: MikroOrmAlumnoRepository },
  ],
  exports: [FindAlumnoActivoByUsuarioIdUseCase, FindAlumnoByIdUseCase],
})
export class AlumnosModule {}
