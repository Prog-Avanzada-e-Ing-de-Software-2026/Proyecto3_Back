import { Injectable } from '@nestjs/common';
import {
  FlushMode,
  LockMode,
  raw,
  UniqueConstraintViolationException,
} from '@mikro-orm/core';
import { Transactional } from '@mikro-orm/decorators/legacy';
import { InjectRepository } from '@mikro-orm/nestjs';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { PaginationQueryHelper } from '../../../../common/infrastructure/queries/pagination-query-helper.js';
import { PartialMatchQueryHelper } from '../../../../common/infrastructure/queries/partial-match-query-helper.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import { Profesor } from '../../domain/entities/profesor.entity.js';
import { ProfesorDocumentoDuplicadoError } from '../../domain/errors/profesor-documento-duplicado.error.js';
import type { ListProfesoresQuery } from '../../domain/interfaces/list-profesores.query.js';
import type { ProfesorNominaData } from '../../domain/interfaces/profesor-nomina.js';
import type { IProfesorRepository } from '../../domain/interfaces/profesor.repository.interface.js';

@Injectable()
export class MikroOrmProfesorRepository implements IProfesorRepository {
  constructor(
    @InjectRepository(Profesor)
    private readonly profesores: EntityRepository<Profesor>,
  ) {}

  findActivoById(id: number): Promise<Profesor | null> {
    // La edición se prepara fuera de la unidad de trabajo que la guarda.
    return this.profesores.findOne(
      { id, activo: true },
      { disableIdentityMap: true },
    );
  }

  findActivoByUsuarioId(usuarioId: number): Promise<Profesor | null> {
    return this.profesores.findOne({ usuario: usuarioId, activo: true });
  }

  async listProfesores(
    query: ListProfesoresQuery,
  ): Promise<{ items: ProfesorNominaData[]; total: number }> {
    const nombre = PartialMatchQueryHelper.buildPartialMatchCondition<Profesor>(
      query.nombre,
      ['nombre'],
    );
    // El conteo por Profesor conserva una fila por perfil al paginar.
    const cantidadAlumnos = raw(`(
      select count(*)::int
      from alumno
      where alumno.profesor_asignado_id = profesor.id
        and alumno.activo = true
        and alumno.deleted_at is null
    )`).as('cantidadAlumnos');

    const builder = this.profesores
      .createQueryBuilder('profesor')
      .innerJoin('profesor.usuario', 'usuario')
      .where({
        ...nombre,
        ...(query.activo === undefined ? {} : { activo: query.activo }),
      })
      .select([
        'profesor.id',
        'profesor.nombre',
        'profesor.activo',
        raw('profesor.numero_documento').as('numeroDocumento'),
        raw('profesor.numero_telefono').as('numeroTelefono'),
        raw("to_char(profesor.fecha_nacimiento, 'YYYY-MM-DD')").as(
          'fechaNacimiento',
        ),
        raw('usuario.email').as('email'),
        cantidadAlumnos,
      ])
      .orderBy({ 'profesor.nombre': 'asc', 'profesor.id': 'asc' });

    const paginada = PaginationQueryHelper.applyPagination(builder, query);
    const items = await paginada.execute<ProfesorNominaData[]>('all', false);
    const total = await paginada.getCount();
    return { items, total };
  }

  async existsByNumeroDocumentoIncluyendoBaja(
    numeroDocumento: string,
    exceptoId?: number,
  ): Promise<boolean> {
    const cantidad = await this.profesores.count(
      {
        numeroDocumento,
        ...(exceptoId === undefined ? {} : { id: { $ne: exceptoId } }),
      },
      { filters: false },
    );
    return cantidad > 0;
  }

  async createWithUsuario(profesor: Profesor): Promise<void> {
    await this.translateIdentityConflict(() => this.persistAlta(profesor));
  }

  async updateWithUsuario(
    profesor: Profesor,
    email: string,
    actualizarFechaIngreso: boolean,
  ): Promise<boolean> {
    return this.translateIdentityConflict(() =>
      this.persistEdicion(profesor, email, actualizarFechaIngreso),
    );
  }

  private async translateIdentityConflict<T>(
    operation: () => Promise<T>,
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (
        error instanceof UniqueConstraintViolationException &&
        'constraint' in error
      ) {
        switch (error.constraint) {
          case 'profesor_numero_documento_unique':
            throw new ProfesorDocumentoDuplicadoError();
          case 'usuario_email_unique':
            throw new ErrorSemantico(
              'conflicto',
              'USUARIO_DUPLICADO',
              'El email ya pertenece a otro usuario.',
            );
        }
      }
      throw error;
    }
  }

  @Transactional({
    context: (self: MikroOrmProfesorRepository) => self.profesores,
  })
  private async persistAlta(profesor: Profesor): Promise<void> {
    this.profesores.getEntityManager().persist([profesor.usuario, profesor]);
  }

  @Transactional({
    context: (self: MikroOrmProfesorRepository) => self.profesores,
    clear: true,
    flushMode: FlushMode.COMMIT,
  })
  private async persistEdicion(
    profesor: Profesor,
    email: string,
    actualizarFechaIngreso: boolean,
  ): Promise<boolean> {
    const em = this.profesores.getEntityManager();
    const vigente = await em.findOne(
      Profesor,
      { id: profesor.id, activo: true },
      { lockMode: LockMode.PESSIMISTIC_WRITE },
    );
    if (vigente === null) {
      return false;
    }

    const usuario = await em.findOne(Usuario, vigente.usuarioId, {
      lockMode: LockMode.PESSIMISTIC_WRITE,
    });
    if (usuario === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'USUARIO_NO_ENCONTRADO',
        'El usuario no existe.',
      );
    }

    em.assign(vigente, {
      nombre: profesor.nombre,
      fechaNacimiento: profesor.fechaNacimiento,
      numeroDocumento: profesor.numeroDocumento,
      numeroTelefono: profesor.numeroTelefono,
      ...(actualizarFechaIngreso
        ? { fechaIngreso: profesor.fechaIngreso }
        : {}),
      updatedAt: profesor.updatedAt,
      updatedById: profesor.updatedById,
    });

    if (usuario.email !== email) {
      em.assign(usuario, {
        email,
        updatedAt: profesor.updatedAt,
        updatedById: profesor.updatedById,
      });
    }

    return true;
  }
}
