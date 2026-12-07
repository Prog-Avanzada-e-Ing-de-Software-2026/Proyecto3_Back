import { FlushMode, LockMode, TransactionContext } from '@mikro-orm/core';
import { Transactional } from '@mikro-orm/decorators/legacy';
import { InjectRepository } from '@mikro-orm/nestjs';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import type { IDeactivateAlumnoTransaction } from '../../application/use-cases/deactivate-alumno.transaction.interface.js';
import { Alumno } from '../../domain/entities/alumno.entity.js';

function auditoriaDeBaja({
  updatedAt,
  updatedById,
  deletedAt,
  deletedById,
}: Alumno | Usuario) {
  return { updatedAt, updatedById, deletedAt, deletedById };
}

@Injectable()
export class MikroOrmDeactivateAlumnoTransaction implements IDeactivateAlumnoTransaction {
  constructor(
    @InjectRepository(Alumno)
    private readonly alumnos: EntityRepository<Alumno>,
  ) {}

  // Leemos filas persistidas, no entidades que el caso de uso ya modificó.
  @Transactional({
    context: (self: MikroOrmDeactivateAlumnoTransaction) => self.alumnos,
    clear: true,
    flushMode: FlushMode.COMMIT,
  })
  async commit(alumno: Alumno, usuario: Usuario): Promise<void> {
    const em = TransactionContext.getEntityManager(
      this.alumnos.getEntityManager().name,
    );
    if (em === undefined)
      throw new Error('Falta el contexto transaccional de baja de alumno.');

    const perfil = await em.findOne(Alumno, alumno.id, {
      filters: false,
      lockMode: LockMode.PESSIMISTIC_WRITE,
    });
    if (perfil === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'ALUMNO_NO_ENCONTRADO',
        'El alumno indicado no existe.',
      );
    }
    perfil.asegurarPuedeDarseDeBaja();

    const cuenta = await em.findOne(Usuario, perfil.usuarioId, {
      filters: false,
      lockMode: LockMode.PESSIMISTIC_WRITE,
    });
    if (cuenta === null || cuenta.id !== usuario.id || !cuenta.estaActivo()) {
      throw new ErrorSemantico(
        'no_encontrado',
        'USUARIO_NO_ENCONTRADO',
        'El usuario vinculado no existe o está dado de baja.',
      );
    }

    Object.assign(perfil, {
      activo: alumno.activo,
      ...auditoriaDeBaja(alumno),
    });
    Object.assign(cuenta, auditoriaDeBaja(usuario));
  }
}
