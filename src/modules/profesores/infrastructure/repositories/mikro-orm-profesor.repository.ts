import { getEstadoPerfilParaBaja } from '../../../../common/domain/perfiles/estado-perfil-para-baja.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { getEstadoAlumnoParaBaja } from '../../../alumnos/domain/interfaces/estado-alumno-para-baja.js';
import { isDeepStrictEqual } from 'node:util';
import {
  FlushMode,
  LockMode,
  raw,
  TransactionContext,
  UniqueConstraintViolationException,
} from '@mikro-orm/core';
import { Transactional } from '@mikro-orm/decorators/legacy';
import {
  getAuditoriaBaja,
  getAuditoriaEdicion,
} from '../../../../common/domain/auditoria/auditoria-baja.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { ConflictoEstadoError } from '../../../../common/domain/errors/conflicto-estado.error.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { PaginationQueryHelper } from '../../../../common/infrastructure/queries/pagination-query-helper.js';
import { PartialMatchQueryHelper } from '../../../../common/infrastructure/queries/partial-match-query-helper.js';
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

  findByIdIncluyendoBaja(
    id: number,
    refrescar = false,
  ): Promise<Profesor | null> {
    return this.profesores.findOne(id, {
      filters: false,
      refresh: refrescar,
      disableIdentityMap: true,
      flushMode: FlushMode.COMMIT,
    });
  }

  findActivoByUsuarioId(usuarioId: number): Promise<Profesor | null> {
    return this.profesores.findOne({ usuario: usuarioId, activo: true });
  }
  findByIdParaBaja(id: number): Promise<Profesor | null> {
    return this.findByIdIncluyendoBaja(id);
  }

  // El fork padre es privado: ni la UoW de la petición ni sus objetos reciben el merge.
  @Transactional({
    context: (self: MikroOrmProfesorRepository) =>
      self.profesores.getEntityManager().fork().getRepository(Profesor),
    clear: true,
    flushMode: FlushMode.COMMIT,
  })
  async deactivateWithUsuarioAndDeasignacion(
    profesor: Profesor,
    usuario: Usuario,
    alumnos: readonly Alumno[],
    esperado: Parameters<
      IProfesorRepository['deactivateWithUsuarioAndDeasignacion']
    >[3],
  ): Promise<boolean> {
    const em = TransactionContext.getEntityManager(
      this.profesores.getEntityManager().name,
    );
    if (!em)
      throw new Error('Falta el contexto transaccional de baja de profesor.');

    const lock = {
      filters: false,
      lockMode: LockMode.PESSIMISTIC_WRITE,
    } as const;
    const perfil = await em.findOne(Profesor, profesor.id, lock);
    if (
      perfil === null ||
      perfil.usuarioId !== usuario.id ||
      !isDeepStrictEqual(getEstadoPerfilParaBaja(perfil), esperado.profesor)
    )
      return false;

    const cuenta = await em.findOne(Usuario, usuario.id, lock);
    if (
      cuenta === null ||
      !isDeepStrictEqual(getAuditoriaBaja(cuenta), esperado.usuario)
    )
      return false;

    // El profesor se bloquea antes de leer el conjunto; el escritor de
    // asignaciones debe tomar ese mismo bloqueo y revalidar su actividad.
    const asignados = await em.find(
      Alumno,
      { profesorAsignado: perfil.id },
      {
        ...lock,
        orderBy: { id: 'asc' },
      },
    );
    if (
      !isDeepStrictEqual(
        asignados.map(getEstadoAlumnoParaBaja),
        esperado.alumnos,
      )
    )
      return false;

    const cambios = new Map(alumnos.map((alumno) => [alumno.id, alumno]));
    for (const asignado of asignados) {
      const cambio = cambios.get(asignado.id);
      if (!cambio) throw new Error('Falta una desasignación preparada.');
      Object.assign(asignado, {
        profesorAsignado: cambio.profesorAsignado,
        ...getAuditoriaEdicion(cambio),
      });
    }

    Object.assign(perfil, {
      activo: profesor.activo,
      ...getAuditoriaBaja(profesor),
    });
    Object.assign(cuenta, getAuditoriaBaja(usuario));
    return true;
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

  @Transactional({
    context: (self: MikroOrmProfesorRepository) => self.profesores,
    clear: true,
    flushMode: FlushMode.COMMIT,
  })
  async reactivateWithUsuario(
    profesor: Profesor,
    usuario: Usuario,
  ): Promise<void> {
    const em = this.profesores.getEntityManager();
    const vigente = await em.findOne(Profesor, profesor.id, {
      filters: false,
      lockMode: LockMode.PESSIMISTIC_WRITE,
    });
    if (vigente === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'PROFESOR_NO_ENCONTRADO',
        'El profesor no existe.',
      );
    }

    if (vigente.estaActivo()) {
      throw new ConflictoEstadoError();
    }
    const cuenta = await em.findOne(Usuario, vigente.usuarioId, {
      filters: false,
      lockMode: LockMode.PESSIMISTIC_WRITE,
    });
    if (cuenta === null || cuenta.id !== usuario.id) {
      throw new ErrorSemantico(
        'no_encontrado',
        'USUARIO_NO_ENCONTRADO',
        'El usuario no existe.',
      );
    }

    em.assign(vigente, {
      activo: profesor.activo,
      deletedAt: profesor.deletedAt,
      deletedById: profesor.deletedById,
      updatedAt: profesor.updatedAt,
      updatedById: profesor.updatedById,
    });
    if (!cuenta.estaActivo()) {
      em.assign(cuenta, {
        deletedAt: usuario.deletedAt,
        deletedById: usuario.deletedById,
        updatedAt: usuario.updatedAt,
        updatedById: usuario.updatedById,
      });
    }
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
