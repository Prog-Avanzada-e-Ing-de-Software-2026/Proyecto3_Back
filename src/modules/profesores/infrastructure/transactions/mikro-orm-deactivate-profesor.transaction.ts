import { FlushMode, LockMode, TransactionContext } from '@mikro-orm/core';
import { Transactional } from '@mikro-orm/decorators/legacy';
import { InjectRepository } from '@mikro-orm/nestjs';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import type { IDeactivateProfesorTransaction } from '../../application/use-cases/deactivate-profesor.transaction.interface.js';
import { Profesor } from '../../domain/entities/profesor.entity.js';

@Injectable()
export class MikroOrmDeactivateProfesorTransaction implements IDeactivateProfesorTransaction {
  constructor(
    @InjectRepository(Profesor)
    private readonly profesores: EntityRepository<Profesor>,
  ) {}

  @Transactional({
    context: (self: MikroOrmDeactivateProfesorTransaction) => self.profesores,
    clear: true,
    flushMode: FlushMode.COMMIT,
  })
  async commit(
    profesor: Profesor,
    usuario: Usuario,
    actorId: number,
    fecha: Date,
  ): Promise<void> {
    const em = TransactionContext.getEntityManager(
      this.profesores.getEntityManager().name,
    );
    if (em === undefined) {
      throw new Error('Falta el contexto transaccional de baja de profesor.');
    }

    const lock = {
      filters: false,
      lockMode: LockMode.PESSIMISTIC_WRITE,
    } as const;
    const perfil = await em.findOne(Profesor, profesor.id, lock);
    if (perfil === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'PROFESOR_NO_ENCONTRADO',
        'El profesor indicado no existe.',
      );
    }
    perfil.asegurarPuedeDarseDeBaja();

    const cuenta = await em.findOne(Usuario, perfil.usuarioId, lock);
    if (cuenta === null || cuenta.id !== usuario.id || !cuenta.estaActivo()) {
      throw new ErrorSemantico(
        'no_encontrado',
        'USUARIO_NO_ENCONTRADO',
        'El usuario vinculado no existe o está dado de baja.',
      );
    }

    const alumnos = await em.find(
      Alumno,
      { profesorAsignado: perfil.id },
      {
        ...lock,
        orderBy: { id: 'asc' },
      },
    );
    const edicion = { updatedAt: fecha, updatedById: actorId };
    const baja = { ...edicion, deletedAt: fecha, deletedById: actorId };
    perfil.darDeBaja();
    Object.assign(perfil, baja);
    Object.assign(cuenta, baja);

    for (const alumno of alumnos) {
      if (alumno.profesorAsignadoId !== perfil.id) continue;
      alumno.profesorAsignado = null;
      Object.assign(alumno, edicion);
    }
  }
}
