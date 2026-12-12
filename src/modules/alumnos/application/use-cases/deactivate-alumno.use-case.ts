import { Inject, Injectable } from '@nestjs/common';
import { getAuditoriaBaja } from '../../../../common/domain/auditoria/auditoria-baja.js';
import { ConflictoEstadoError } from '../../../../common/domain/errors/conflicto-estado.error.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { exigirActor } from '../../../../common/domain/validaciones.js';
import { FindUsuarioByIdUseCase } from '../../../auth/application/use-cases/find-usuario-by-id.use-case.js';
import { getEstadoAlumnoParaBaja } from '../helpers/estado-alumno-para-baja.helper.js';
import { ALUMNO_REPOSITORY } from '../../alumnos.repository-tokens.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';

@Injectable()
export class DeactivateAlumnoUseCase {
  constructor(
    @Inject(ALUMNO_REPOSITORY)
    private readonly alumnos: Pick<
      IAlumnoRepository,
      'findByIdIncluyendoBajaAislado' | 'deactivateWithUsuario'
    >,
    @Inject(FindUsuarioByIdUseCase)
    private readonly usuarios: Pick<FindUsuarioByIdUseCase, 'execute'>,
  ) {}

  async execute(id: number, actorId: number): Promise<void> {
    const actor = exigirActor(actorId);
    const instante = new Date();
    const edicion = { updatedAt: instante, updatedById: actor };
    const baja = { ...edicion, deletedAt: instante, deletedById: actor };

    // Repetir una vez solo si la escritura detecta un cambio en los datos leídos.
    for (let intento = 0; intento < 2; ++intento) {
      const alumno = await this.findPerfilParaBaja(id);
      const usuario = await this.usuarios.execute(alumno.usuarioId, {
        lecturaAislada: true,
      });
      if (usuario === null || !usuario.estaActivo()) {
        // La cuenta pudo quedar oculta cuando otra solicitud confirmó ambas bajas.
        const actual = await this.findPerfilParaBaja(id);
        if (actual.usuarioId !== alumno.usuarioId) continue;
        throw new ErrorSemantico(
          'no_encontrado',
          'USUARIO_NO_ENCONTRADO',
          'El usuario vinculado no existe o está dado de baja.',
        );
      }

      const esperado = {
        alumno: getEstadoAlumnoParaBaja(alumno),
        usuario: getAuditoriaBaja(usuario),
      };
      alumno.darDeBaja();
      Object.assign(alumno, baja);
      Object.assign(usuario, baja);

      if (await this.alumnos.deactivateWithUsuario(alumno, usuario, esperado))
        return;
    }

    // Si una baja ganó durante el último intento, conserva su conflicto semántico.
    await this.findPerfilParaBaja(id);
    throw new ConflictoEstadoError();
  }

  private async findPerfilParaBaja(id: number) {
    const alumno = await this.alumnos.findByIdIncluyendoBajaAislado(id);
    if (alumno === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'ALUMNO_NO_ENCONTRADO',
        'El alumno indicado no existe.',
      );
    }
    alumno.asegurarPuedeDarseDeBaja();
    return alumno;
  }
}
