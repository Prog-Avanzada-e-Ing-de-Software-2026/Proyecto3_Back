import { Inject, Injectable } from '@nestjs/common';
import { getAuditoriaBaja } from '../../../../common/domain/auditoria/auditoria-baja.js';
import { ConflictoEstadoError } from '../../../../common/domain/errors/conflicto-estado.error.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { exigirActor } from '../../../../common/domain/validaciones.js';
import { FindUsuarioByIdUseCase } from '../../../auth/application/use-cases/find-usuario-by-id.use-case.js';
import { getEstadoPerfilParaBaja } from '../../../../common/domain/perfiles/estado-perfil-para-baja.js';
import { FindAlumnosAsignadosIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumnos-asignados-incluyendo-baja.use-case.js';
import { getEstadoAlumnoParaBaja } from '../../../alumnos/application/helpers/estado-alumno-para-baja.helper.js';
import { DeactivateProfesorDomainService } from '../../domain/services/deactivate-profesor.domain-service.js';
import { PROFESOR_REPOSITORY } from '../../profesores.repository-tokens.js';
import type { IProfesorRepository } from '../../domain/interfaces/profesor.repository.interface.js';

@Injectable()
export class DeactivateProfesorUseCase {
  constructor(
    @Inject(PROFESOR_REPOSITORY)
    private readonly profesores: Pick<
      IProfesorRepository,
      'findByIdParaBaja' | 'deactivateWithUsuarioAndDeasignacion'
    >,
    @Inject(FindUsuarioByIdUseCase)
    private readonly usuarios: Pick<FindUsuarioByIdUseCase, 'execute'>,
    @Inject(FindAlumnosAsignadosIncluyendoBajaUseCase)
    private readonly alumnos: Pick<
      FindAlumnosAsignadosIncluyendoBajaUseCase,
      'execute'
    >,
  ) {}

  async execute(id: number, actorId: number): Promise<void> {
    const actor = exigirActor(actorId);
    const instante = new Date();
    const edicion = { updatedAt: instante, updatedById: actor };
    const baja = { ...edicion, deletedAt: instante, deletedById: actor };

    // Repetir una vez solo si la escritura detecta un cambio en los datos leídos.
    for (let intento = 0; intento < 2; ++intento) {
      const profesor = await this.findPerfilParaBaja(id);
      const usuario = await this.usuarios.execute(profesor.usuarioId, {
        lecturaAislada: true,
      });
      if (usuario === null || !usuario.estaActivo()) {
        // La cuenta pudo quedar oculta cuando otra solicitud confirmó ambas bajas.
        const actual = await this.findPerfilParaBaja(id);
        if (actual.usuarioId !== profesor.usuarioId) continue;
        throw new ErrorSemantico(
          'no_encontrado',
          'USUARIO_NO_ENCONTRADO',
          'El usuario vinculado no existe o está dado de baja.',
        );
      }

      const asignados = await this.alumnos.execute(profesor.id);
      const esperado = {
        profesor: getEstadoPerfilParaBaja(profesor),
        usuario: getAuditoriaBaja(usuario),
        alumnos: asignados.map(getEstadoAlumnoParaBaja),
      };
      const desasignados = DeactivateProfesorDomainService.ejecutar(
        profesor,
        asignados,
      );
      for (const alumno of desasignados) Object.assign(alumno, edicion);
      Object.assign(profesor, baja);
      Object.assign(usuario, baja);

      if (
        await this.profesores.deactivateWithUsuarioAndDeasignacion(
          profesor,
          usuario,
          desasignados,
          esperado,
        )
      )
        return;
    }

    // Si una baja ganó durante el último intento, conserva su conflicto semántico.
    await this.findPerfilParaBaja(id);
    throw new ConflictoEstadoError();
  }

  private async findPerfilParaBaja(id: number) {
    const profesor = await this.profesores.findByIdParaBaja(id);
    if (profesor === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'PROFESOR_NO_ENCONTRADO',
        'El profesor indicado no existe.',
      );
    }
    profesor.asegurarPuedeDarseDeBaja();
    return profesor;
  }
}
