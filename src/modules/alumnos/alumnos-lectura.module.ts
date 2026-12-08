import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Module } from '@nestjs/common';
import { ALUMNO_REPOSITORY } from './alumnos.repository-tokens.js';
import { FindAlumnosAsignadosIncluyendoBajaUseCase } from './application/use-cases/find-alumnos-asignados-incluyendo-baja.use-case.js';
import { Alumno } from './domain/entities/alumno.entity.js';
import { MikroOrmAlumnoRepository } from './infrastructure/repositories/mikro-orm-alumno.repository.js';

@Module({
  imports: [MikroOrmModule.forFeature([Alumno])],
  providers: [
    FindAlumnosAsignadosIncluyendoBajaUseCase,
    { provide: ALUMNO_REPOSITORY, useClass: MikroOrmAlumnoRepository },
  ],
  exports: [ALUMNO_REPOSITORY, FindAlumnosAsignadosIncluyendoBajaUseCase],
})
export class AlumnosLecturaModule {}
