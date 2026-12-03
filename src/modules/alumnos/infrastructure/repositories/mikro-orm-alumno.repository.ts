import { InjectRepository } from '@mikro-orm/nestjs';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { Alumno } from '../../domain/entities/alumno.entity.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';

@Injectable()
export class MikroOrmAlumnoRepository implements IAlumnoRepository {
  constructor(
    @InjectRepository(Alumno)
    private readonly alumnos: EntityRepository<Alumno>,
  ) {}

  findById(id: number): Promise<Alumno | null> {
    return this.alumnos.findOne(id, { populate: ['profesorAsignado'] });
  }

  findByIdIncluyendoBaja(id: number): Promise<Alumno | null> {
    return this.alumnos.findOne(id, {
      populate: ['profesorAsignado'],
      filters: false,
    });
  }

  findActivoByUsuarioId(usuarioId: number): Promise<Alumno | null> {
    return this.alumnos.findOne(
      { usuario: usuarioId, activo: true },
      {
        populate: ['profesorAsignado'],
      },
    );
  }
}
