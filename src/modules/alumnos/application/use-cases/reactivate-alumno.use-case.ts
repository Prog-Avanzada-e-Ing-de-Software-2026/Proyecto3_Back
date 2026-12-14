import { Inject, Injectable } from '@nestjs/common';
import { getAuditoriaBaja } from '../../../../common/domain/auditoria/auditoria-baja.js';
import { ConflictoEstadoError } from '../../../../common/domain/errors/conflicto-estado.error.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { exigirActor } from '../../../../common/domain/validaciones.js';
import { FindUsuarioByIdIncluyendoBajaUseCase } from '../../../auth/application/use-cases/find-usuario-by-id-incluyendo-baja.use-case.js';
import { getEstadoAlumnoParaReactivacion } from '../helpers/estado-alumno-para-reactivacion.helper.js';
import { ALUMNO_REPOSITORY } from '../../alumnos.repository-tokens.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';
import type { AlumnoReactivadoResult } from '../results/alumno-reactivado.result.js';

@Injectable()
export class ReactivateAlumnoUseCase {
  constructor(
    @Inject(ALUMNO_REPOSITORY)
    private readonly alumnos: Pick<
      IAlumnoRepository,
      'findByIdIncluyendoBajaAisladoConProfesor' | 'reactivateWithUsuario'
    >,
    @Inject(FindUsuarioByIdIncluyendoBajaUseCase)
    private readonly usuarios: Pick<
      FindUsuarioByIdIncluyendoBajaUseCase,
      'execute'
    >,
  ) {}

  async execute(id: number, actorId: number): Promise<AlumnoReactivadoResult> {
    const actor = exigirActor(actorId);
    const instante = new Date();
    const edicion = { updatedAt: instante, updatedById: actor };
    const sinBaja = { deletedAt: null, deletedById: null };

    // Reintenta una vez si el estado de las entidades
    // cambia entre la lectura y la persistencia.
    // Cada intento vuelve a evaluar las reglas de dominio.
    for (let intento = 0; intento < 2; ++intento) {
      const alumno = await this.findPerfilParaReactivar(id);
      const esperadoAlumno = getEstadoAlumnoParaReactivacion(alumno);
      alumno.reactivar();

      const usuario = await this.usuarios.execute(alumno.usuarioId, {
        lecturaAislada: true,
      });
      if (usuario === null) {
        throw new ErrorSemantico(
          'no_encontrado',
          'USUARIO_NO_ENCONTRADO',
          'El usuario no existe.',
        );
      }

      const esperado = {
        alumno: esperadoAlumno,
        usuario: getAuditoriaBaja(usuario),
      };
      Object.assign(alumno, sinBaja, edicion);
      if (!usuario.estaActivo()) Object.assign(usuario, sinBaja, edicion);

      if (await this.alumnos.reactivateWithUsuario(alumno, usuario, esperado))
        return { id, mensaje: 'El alumno fue reactivado correctamente.' };
    }

    (await this.findPerfilParaReactivar(id)).reactivar();
    throw new ConflictoEstadoError();
  }

  private async findPerfilParaReactivar(id: number) {
    const alumno =
      await this.alumnos.findByIdIncluyendoBajaAisladoConProfesor(id);
    if (alumno === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'ALUMNO_NO_ENCONTRADO',
        'El alumno indicado no existe.',
      );
    }
    return alumno;
  }
}
