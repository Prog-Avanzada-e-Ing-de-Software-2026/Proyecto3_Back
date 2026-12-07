import { Inject, Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { exigirActor } from '../../../../common/domain/validaciones.js';
import { FindUsuarioByIdUseCase } from '../../../auth/application/use-cases/find-usuario-by-id.use-case.js';
import type { IProfesorRepository } from '../../domain/interfaces/profesor.repository.interface.js';
import { PROFESOR_REPOSITORY } from '../../profesores.repository-tokens.js';
import {
  DEACTIVATE_PROFESOR_TRANSACTION,
  type IDeactivateProfesorTransaction,
} from './deactivate-profesor.transaction.interface.js';

@Injectable()
export class DeactivateProfesorUseCase {
  constructor(
    @Inject(PROFESOR_REPOSITORY)
    private readonly profesores: Pick<
      IProfesorRepository,
      'findByIdIncluyendoBaja'
    >,
    @Inject(FindUsuarioByIdUseCase)
    private readonly usuarios: Pick<FindUsuarioByIdUseCase, 'execute'>,
    @Inject(DEACTIVATE_PROFESOR_TRANSACTION)
    private readonly transaccion: IDeactivateProfesorTransaction,
  ) {}

  async execute(id: number, actorId: number): Promise<void> {
    const actor = exigirActor(actorId);
    const profesor = await this.profesores.findByIdIncluyendoBaja(id);
    if (profesor === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'PROFESOR_NO_ENCONTRADO',
        'El profesor indicado no existe.',
      );
    }

    profesor.asegurarPuedeDarseDeBaja();
    const usuario = await this.usuarios.execute(profesor.usuarioId);
    if (usuario === null || !usuario.estaActivo()) {
      // Otra baja puede haber confirmado después de la primera lectura.
      const vigente = await this.profesores.findByIdIncluyendoBaja(id, true);
      vigente?.asegurarPuedeDarseDeBaja();
      throw new ErrorSemantico(
        'no_encontrado',
        'USUARIO_NO_ENCONTRADO',
        'El usuario vinculado no existe o está dado de baja.',
      );
    }

    await this.transaccion.commit(profesor, usuario, actor, new Date());
  }
}
