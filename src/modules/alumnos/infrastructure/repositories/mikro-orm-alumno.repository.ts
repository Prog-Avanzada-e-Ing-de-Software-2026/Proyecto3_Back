import { getEstadoAlumnoParaBaja } from '../../application/helpers/estado-alumno-para-baja.helper.js';
import { getEstadoAlumnoParaAsignacion } from '../../application/helpers/estado-alumno-para-asignacion.helper.js';
import { isDeepStrictEqual } from 'node:util';
import {
  FlushMode,
  LockMode,
  raw,
  TransactionContext,
  UniqueConstraintViolationException,
} from '@mikro-orm/core';
import { Transactional } from '@mikro-orm/decorators/legacy';
import { getAuditoriaBaja } from '../../../../common/domain/auditoria/auditoria-baja.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { Rol } from '../../../auth/domain/entities/rol.entity.js';
import { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
import { AlumnoDocumentoDuplicadoError } from '../../domain/errors/alumno-documento-duplicado.error.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import { InjectRepository } from '@mikro-orm/nestjs';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import { toPage } from '../../../../common/application/pagination/pagination.mapper.js';
import { PaginationQueryHelper } from '../../../../common/infrastructure/queries/pagination-query-helper.js';
import { PartialMatchQueryHelper } from '../../../../common/infrastructure/queries/partial-match-query-helper.js';
import { Alumno } from '../../domain/entities/alumno.entity.js';
import type { AlumnoNominaData } from '../../domain/interfaces/alumno-nomina-data.interface.js';
import type {
  IAlumnoRepository,
  ResultadoPersistenciaAltaAlumno,
} from '../../domain/interfaces/alumno.repository.interface.js';
import type { BuscarAlumnosAsignadosQuery } from '../../domain/interfaces/alumnos-asignados.query.interface.js';
import type { ListAlumnosNominaQuery } from '../../domain/interfaces/list-alumnos-nomina.query.interface.js';

@Injectable()
export class MikroOrmAlumnoRepository implements IAlumnoRepository {
  constructor(
    @InjectRepository(Alumno)
    private readonly alumnos: EntityRepository<Alumno>,
  ) {}

  async existsByNumeroDocumentoIncluyendoBaja(
    numeroDocumento: string,
    excluirAlumnoId?: number,
  ): Promise<boolean> {
    return (
      (await this.alumnos.count(
        {
          numeroDocumento,
          ...(excluirAlumnoId === undefined
            ? {}
            : { id: { $ne: excluirAlumnoId } }),
        },
        { filters: false },
      )) > 0
    );
  }

  async createWithUsuario(
    alumno: Alumno,
    esperado: Parameters<IAlumnoRepository['createWithUsuario']>[1],
  ): Promise<ResultadoPersistenciaAltaAlumno> {
    return this.translateIdentityConflict(() =>
      this.persistAlta(alumno, esperado),
    );
  }

  async updateWithUsuario(
    alumno: Alumno,
    email: string,
    actualizarFechaIngreso: boolean,
    actualizarObservaciones: boolean,
  ): Promise<boolean> {
    return this.translateIdentityConflict(() =>
      this.persistEdicion(
        alumno,
        email,
        actualizarFechaIngreso,
        actualizarObservaciones,
      ),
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
          case 'alumno_numero_documento_unique':
            throw new AlumnoDocumentoDuplicadoError();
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

  // Transacción sobre un fork: no ensucia la UoW de la petición y funciona
  // fuera de HTTP.
  @Transactional({
    context: (self: MikroOrmAlumnoRepository) =>
      self.alumnos.getEntityManager().fork().getRepository(Alumno),
    clear: true, // descarta el mapa de identidad al cerrar
    flushMode: FlushMode.COMMIT, // un único flush, al confirmar
  })
  private async persistEdicion(
    alumno: Alumno, // intención de cambio, no fuente de verdad
    email: string, // ya resuelto por el caso de uso
    actualizarFechaIngreso: boolean, // el request trajo fechaIngreso
    actualizarObservaciones: boolean, // el request trajo observaciones
  ): Promise<boolean> {
    // EM del contexto transaccional que abrió el decorador
    const em = TransactionContext.getEntityManager(
      this.alumnos.getEntityManager().name,
    );
    if (!em)
      throw new Error('Falta el contexto transaccional de edición de alumno.');

    const lock = {
      filters: false, // incluye filas dadas de baja
      lockMode: LockMode.PESSIMISTIC_WRITE, // FOR UPDATE
    } as const;
    const vigente = await em.findOne(Alumno, alumno.id, lock); // relectura bloqueada
    if (vigente === null) {
      return false; // desapareció: el caso de uso lo traduce a 404
    }

    // Mismo lock para perfil y cuenta: se editan juntos
    const usuario = await em.findOne(Usuario, vigente.usuarioId, lock);
    if (usuario === null) {
      // Dato corrupto, no una carrera: hay FK y el filtro de baja está apagado
      throw new ErrorSemantico(
        'no_encontrado',
        'USUARIO_NO_ENCONTRADO',
        'El usuario no existe.',
      );
    }

    // Escribe sobre la entidad gestionada; el dirty check hace el resto
    em.assign(vigente, {
      nombre: alumno.nombre,
      fechaNacimiento: alumno.fechaNacimiento,
      numeroDocumento: alumno.numeroDocumento,
      numeroTelefono: alumno.numeroTelefono,
      // semántica PATCH: solo toca la columna si vino en el request
      ...(actualizarFechaIngreso ? { fechaIngreso: alumno.fechaIngreso } : {}),
      ...(actualizarObservaciones
        ? { observaciones: alumno.observaciones }
        : {}),
      updatedAt: alumno.updatedAt, // auditoría que completó el caso de uso
      updatedById: alumno.updatedById,
    });

    // Solo si cambió: evita marcar la fila sin motivo
    if (usuario.email !== email) {
      em.assign(usuario, {
        email,
        updatedAt: alumno.updatedAt, // misma auditoría que el perfil
        updatedById: alumno.updatedById,
      });
    }

    // Sin flush explícito: ocurre al commit, donde puede saltar el UNIQUE
    return true;
  }

  @Transactional({
    context: (self: MikroOrmAlumnoRepository) =>
      self.alumnos.getEntityManager().fork().getRepository(Alumno),
    clear: true,
    flushMode: FlushMode.COMMIT,
  })
  private async persistAlta(
    alumno: Alumno,
    esperado: Parameters<IAlumnoRepository['createWithUsuario']>[1],
  ): Promise<ResultadoPersistenciaAltaAlumno> {
    const em = TransactionContext.getEntityManager(
      this.alumnos.getEntityManager().name,
    );
    if (!em)
      throw new Error('Falta el contexto transaccional de alta de alumno.');

    if (!esperado.activo || alumno.profesorAsignadoId !== esperado.id)
      throw new Error(
        'El alta requiere una asignación activa y coherente con el estado esperado.',
      );

    // La baja toma este mismo bloqueo antes de leer a los alumnos asignados.
    const profesor = await em.findOne(Profesor, esperado.id, {
      filters: false,
      lockMode: LockMode.PESSIMISTIC_WRITE,
    });
    if (profesor === null) return 'profesor_no_encontrado';
    if (profesor.estaActivo() !== esperado.activo)
      return 'profesor_estado_modificado';

    // Reatacha la misma identidad; la asignación ya la decidió el dominio.
    alumno.profesorAsignado = profesor;
    alumno.usuario.rol = em.getReference(Rol, alumno.usuario.rol.id);
    em.persist([alumno.usuario, alumno]);
    return 'creado';
  }

  findById(id: number): Promise<Alumno | null> {
    return this.alumnos.findOne(
      { id, activo: true },
      { populate: ['profesorAsignado'] },
    );
  }

  findByIdIncluyendoBaja(
    id: number,
    refrescar = false,
  ): Promise<Alumno | null> {
    return this.alumnos.findOne(id, {
      populate: ['profesorAsignado'],
      filters: false,
      refresh: refrescar,
    });
  }

  async listarAsignados(
    query: BuscarAlumnosAsignadosQuery,
  ): Promise<Page<Alumno>> {
    const condicion =
      PartialMatchQueryHelper.buildPartialMatchCondition<Alumno>(query.nombre, [
        'nombre',
      ]);
    const qb = this.alumnos
      .createQueryBuilder('alumno')
      .where({ profesorAsignado: query.profesorId, ...condicion })
      .orderBy({ 'alumno.nombre': 'asc', 'alumno.id': 'asc' });

    if (!query.incluirInactivos) {
      qb.andWhere({ activo: true });
    }

    PaginationQueryHelper.applyPagination(qb, query);
    const [items, total] = await qb.getResultAndCount();

    return toPage(items, total, query);
  }

  async listAlumnosNomina(query: ListAlumnosNominaQuery) {
    const qb = this.alumnos
      .createQueryBuilder('alumno')
      .innerJoin('alumno.usuario', 'usuario')
      .leftJoin('alumno.profesorAsignado', 'profesor')
      .where(
        PartialMatchQueryHelper.buildPartialMatchCondition<Alumno>(
          query.nombre,
          ['nombre'],
        ),
      )
      .select([
        'alumno.id',
        'alumno.nombre',
        'alumno.activo',
        raw('??', ['alumno.numero_documento']).as('numeroDocumento'),
        raw('??', ['alumno.numero_telefono']).as('numeroTelefono'),
        raw("to_char(??, 'YYYY-MM-DD')", ['alumno.fecha_nacimiento']).as(
          'fechaNacimiento',
        ),
        raw('??', ['alumno.fecha_ingreso']).as('fechaIngreso'),
        raw('??', ['alumno.observaciones']).as('observaciones'),
        'usuario.email',
        raw('??', ['profesor.id']).as('profesorId'),
        raw('??', ['profesor.nombre']).as('profesorNombre'),
      ])
      .orderBy({ 'alumno.nombre': 'asc', 'alumno.id': 'asc' });

    if (query.activo !== undefined) {
      qb.andWhere({ activo: query.activo });
    }
    if (query.conProfesor !== undefined) {
      qb.andWhere({
        profesorAsignado: query.conProfesor ? { $ne: null } : null,
      });
    }

    PaginationQueryHelper.applyPagination(qb, query);
    const items = await qb.execute<AlumnoNominaData[]>('all', false);
    const total = await qb.getCount();
    return { items, total };
  }

  findActivoByUsuarioId(usuarioId: number): Promise<Alumno | null> {
    return this.alumnos.findOne(
      { usuario: usuarioId, activo: true },
      {
        populate: ['profesorAsignado'],
      },
    );
  }
  /**
   * Lectura aislada: recupera el alumno aunque esté dado de baja y lo mantiene
   * fuera del mapa de identidad, de modo que mutarlo no deje cambios pendientes
   * en la unidad de trabajo de la petición ni provoque autoflush. La escritura
   * confirma el estado al cerrar su propia transacción.
   */
  findByIdIncluyendoBajaAislado(id: number): Promise<Alumno | null> {
    return this.alumnos.findOne(id, {
      filters: false,
      disableIdentityMap: true,
      flushMode: FlushMode.COMMIT,
    });
  }

  /**
   * Variante que carga el Profesor asignado: reactivar y reasignar deciden a
   * partir de su estado de actividad.
   */
  findByIdIncluyendoBajaAisladoConProfesor(id: number): Promise<Alumno | null> {
    return this.alumnos.findOne(id, {
      populate: ['profesorAsignado'],
      filters: false,
      disableIdentityMap: true,
      flushMode: FlushMode.COMMIT,
    });
  }

  findAllAsignadosIncluyendoBaja(profesorId: number): Promise<Alumno[]> {
    return this.alumnos.find(
      { profesorAsignado: profesorId },
      {
        filters: false,
        disableIdentityMap: true,
        flushMode: FlushMode.COMMIT,
        orderBy: { id: 'asc' },
      },
    );
  }

  // El fork padre es privado: ni la UoW de la petición ni sus objetos reciben el merge.
  @Transactional({
    context: (self: MikroOrmAlumnoRepository) =>
      self.alumnos.getEntityManager().fork().getRepository(Alumno),
    clear: true,
    flushMode: FlushMode.COMMIT,
  })
  async deactivateWithUsuario(
    alumno: Alumno,
    usuario: Usuario,
    esperado: Parameters<IAlumnoRepository['deactivateWithUsuario']>[2],
  ): Promise<boolean> {
    const em = TransactionContext.getEntityManager(
      this.alumnos.getEntityManager().name,
    );
    if (!em)
      throw new Error('Falta el contexto transaccional de baja de alumno.');

    const lock = {
      filters: false,
      lockMode: LockMode.PESSIMISTIC_WRITE,
    } as const;
    const perfil = await em.findOne(Alumno, alumno.id, lock);
    if (
      perfil === null ||
      perfil.usuarioId !== usuario.id ||
      !isDeepStrictEqual(getEstadoAlumnoParaBaja(perfil), esperado.alumno)
    )
      return false;

    const cuenta = await em.findOne(Usuario, usuario.id, lock);
    if (
      cuenta === null ||
      !isDeepStrictEqual(getAuditoriaBaja(cuenta), esperado.usuario)
    )
      return false;

    Object.assign(perfil, {
      activo: alumno.activo,
      ...getAuditoriaBaja(alumno),
    });
    Object.assign(cuenta, getAuditoriaBaja(usuario));
    return true;
  }

  @Transactional({
    context: (self: MikroOrmAlumnoRepository) =>
      self.alumnos.getEntityManager().fork().getRepository(Alumno),
    clear: true,
    flushMode: FlushMode.COMMIT,
  })
  async reactivateWithUsuario(
    alumno: Alumno,
    usuario: Usuario,
    esperado: Parameters<IAlumnoRepository['reactivateWithUsuario']>[2],
  ): Promise<boolean> {
    const em = TransactionContext.getEntityManager(
      this.alumnos.getEntityManager().name,
    );
    if (!em)
      throw new Error(
        'Falta el contexto transaccional de reactivación de alumno.',
      );

    const lock = {
      filters: false,
      lockMode: LockMode.PESSIMISTIC_WRITE,
    } as const;

    let profesorVigente: Profesor | null = null;
    if (esperado.alumno.profesor !== null) {
      profesorVigente = await em.findOne(
        Profesor,
        esperado.alumno.profesor.id,
        lock,
      );
      if (
        profesorVigente === null ||
        profesorVigente.estaActivo() !== esperado.alumno.profesor.activo
      )
        return false;
    }

    const perfil = await em.findOne(Alumno, alumno.id, lock);
    if (
      perfil === null ||
      !isDeepStrictEqual(
        getEstadoAlumnoParaBaja(perfil),
        esperado.alumno.perfil,
      )
    )
      return false;

    const cuenta = await em.findOne(Usuario, perfil.usuarioId, lock);
    if (
      cuenta === null ||
      cuenta.id !== usuario.id ||
      !isDeepStrictEqual(getAuditoriaBaja(cuenta), esperado.usuario)
    )
      return false;

    Object.assign(perfil, {
      activo: alumno.activo,
      profesorAsignado:
        alumno.profesorAsignadoId === null ? null : profesorVigente,
      ...getAuditoriaBaja(alumno),
    });
    if (!cuenta.estaActivo()) Object.assign(cuenta, getAuditoriaBaja(usuario));
    return true;
  }

  @Transactional({
    context: (self: MikroOrmAlumnoRepository) =>
      self.alumnos.getEntityManager().fork().getRepository(Alumno),
    clear: true,
    flushMode: FlushMode.COMMIT,
  })
  async assignProfesor(
    alumno: Alumno,
    esperado: Parameters<IAlumnoRepository['assignProfesor']>[1],
  ): Promise<boolean> {
    const em = TransactionContext.getEntityManager(
      this.alumnos.getEntityManager().name,
    );
    if (!em)
      throw new Error(
        'Falta el contexto transaccional de asignación de profesor.',
      );

    const lock = {
      filters: false,
      lockMode: LockMode.PESSIMISTIC_WRITE,
    } as const;

    // La baja de profesor toma este mismo bloqueo antes de leer a sus alumnos.
    const profesor = await em.findOne(Profesor, esperado.profesor.id, lock);
    if (profesor === null || profesor.estaActivo() !== esperado.profesor.activo)
      return false;

    if (alumno.profesorAsignadoId !== profesor.id)
      throw new Error(
        'La asignación preparada no coincide con el profesor bloqueado.',
      );

    const perfil = await em.findOne(Alumno, alumno.id, {
      ...lock,
      populate: ['profesorAsignado'],
    });
    if (
      perfil === null ||
      !isDeepStrictEqual(
        getEstadoAlumnoParaAsignacion(perfil, profesor),
        esperado,
      )
    )
      return false;

    if (esperado.alumno.profesorAsignadoId === profesor.id) return true;

    em.assign(perfil, {
      profesorAsignado: profesor,
      updatedAt: alumno.updatedAt,
      updatedById: alumno.updatedById,
    });
    return true;
  }
}
