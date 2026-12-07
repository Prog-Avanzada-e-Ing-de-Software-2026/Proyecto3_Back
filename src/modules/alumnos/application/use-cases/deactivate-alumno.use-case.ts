import { Inject, Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { exigirActor } from '../../../../common/domain/validaciones.js';
import { FindUsuarioByIdUseCase } from '../../../auth/application/use-cases/find-usuario-by-id.use-case.js';
import { ALUMNO_REPOSITORY } from '../../alumnos.repository-tokens.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';
import {
  DEACTIVATE_ALUMNO_TRANSACTION,
  type IDeactivateAlumnoTransaction,
} from './deactivate-alumno.transaction.interface.js';

@Injectable()
export class DeactivateAlumnoUseCase {
  constructor(
    @Inject(ALUMNO_REPOSITORY)
    private readonly alumnos: Pick<IAlumnoRepository, 'findByIdIncluyendoBaja'>,
    @Inject(FindUsuarioByIdUseCase)
    private readonly usuarios: Pick<FindUsuarioByIdUseCase, 'execute'>,
    @Inject(DEACTIVATE_ALUMNO_TRANSACTION)
    private readonly transaccion: IDeactivateAlumnoTransaction,
  ) {}

  async execute(id: number, actorId: number): Promise<void> {
    const actor = exigirActor(actorId);
    const alumno = await this.alumnos.findByIdIncluyendoBaja(id);

    if (alumno === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'ALUMNO_NO_ENCONTRADO',
        'El alumno indicado no existe.',
      );
    }

    alumno.asegurarPuedeDarseDeBaja();
    const usuario = await this.usuarios.execute(alumno.usuarioId);

    if (usuario === null || !usuario.estaActivo()) {
      // Otra baja puede haber confirmado después de la primera lectura del perfil.
      const vigente = await this.alumnos.findByIdIncluyendoBaja(id, true);
      vigente?.asegurarPuedeDarseDeBaja();
      throw new ErrorSemantico(
        'no_encontrado',
        'USUARIO_NO_ENCONTRADO',
        'El usuario vinculado no existe o está dado de baja.',
      );
    }

    const ahora = new Date();
    const auditoria = {
      updatedAt: ahora,
      updatedById: actor,
      deletedAt: ahora,
      deletedById: actor,
    };
    alumno.darDeBaja();
    Object.assign(alumno, auditoria);
    Object.assign(usuario, auditoria);

    await this.transaccion.commit(alumno, usuario);
  }
}
