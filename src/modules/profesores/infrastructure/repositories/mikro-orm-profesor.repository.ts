import { getEstadoPerfilParaBaja } from '../../../../common/domain/perfiles/estado-perfil-para-baja.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { getEstadoAlumnoParaBaja } from '../../../alumnos/domain/interfaces/estado-alumno-para-baja.js';
import { isDeepStrictEqual } from 'node:util';
import {
  FlushMode,
  LockMode,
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
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { Profesor } from '../../domain/entities/profesor.entity.js';
import { ProfesorDocumentoDuplicadoError } from '../../domain/errors/profesor-documento-duplicado.error.js';
import type { IProfesorRepository } from '../../domain/interfaces/profesor.repository.interface.js';

@Injectable()
export class MikroOrmProfesorRepository implements IProfesorRepository {
  constructor(
    @InjectRepository(Profesor)
    private readonly profesores: EntityRepository<Profesor>,
  ) {}

  findByIdIncluyendoBaja(
    id: number,
    refrescar = false,
  ): Promise<Profesor | null> {
    return this.profesores.findOne(id, { refresh: refrescar });
  }

  findActivoByUsuarioId(usuarioId: number): Promise<Profesor | null> {
    return this.profesores.findOne({ usuario: usuarioId, activo: true });
  }
  findByIdParaBaja(id: number): Promise<Profesor | null> {
    return this.profesores.findOne(id, {
      filters: false,
      disableIdentityMap: true,
      flushMode: FlushMode.COMMIT,
    });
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
    try {
      await this.persistAlta(profesor);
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
}
