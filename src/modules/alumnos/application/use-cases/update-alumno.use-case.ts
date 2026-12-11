import { Inject, Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { exigirActor } from '../../../../common/domain/validaciones.js';
import { PrepareUsuarioEmailUseCase } from '../../../auth/application/use-cases/prepare-usuario-email.use-case.js';
import { ALUMNO_REPOSITORY } from '../../alumnos.repository-tokens.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';
import { exigirDocumentoAlumnoDisponible } from '../../domain/services/exigir-documento-alumno-disponible.js';
import type { UpdateAlumnoDto } from '../../presentation/dto/update-alumno.dto.js';
import type { AlumnoModificadoResult } from '../results/alumno-modificado.result.js';

@Injectable()
export class UpdateAlumnoUseCase {
  constructor(
    @Inject(ALUMNO_REPOSITORY)
    private readonly alumnos: IAlumnoRepository,
    private readonly prepareUsuarioEmail: PrepareUsuarioEmailUseCase,
  ) {}

  async execute(
    id: number,
    dto: UpdateAlumnoDto,
    actorId: number,
  ): Promise<AlumnoModificadoResult> {
    const actor = exigirActor(actorId);
    const alumno = await this.alumnos.findByIdIncluyendoBajaAislado(id);
    if (alumno === null) {
      throw this.alumnoNoEncontrado();
    }

    const numeroDocumento = await exigirDocumentoAlumnoDisponible(
      dto.numeroDocumento,
      this.alumnos,
      alumno.id,
    );
    const { fechaIngreso } = dto;
    alumno.modificarDatos({
      nombre: dto.nombre,
      fechaNacimiento: dto.fechaNacimiento,
      numeroDocumento,
      numeroTelefono: dto.numeroTelefono,
      fechaIngreso:
        fechaIngreso === undefined
          ? alumno.fechaIngreso
          : new Date(fechaIngreso),
      observaciones: dto.observaciones,
    });

    const email = await this.prepareUsuarioEmail.execute(
      alumno.usuarioId,
      dto.email,
    );
    alumno.updatedAt = new Date();
    alumno.updatedById = actor;

    const actualizado = await this.alumnos.updateWithUsuario(
      alumno,
      email,
      fechaIngreso !== undefined,
      dto.observaciones !== undefined,
    );
    if (!actualizado) {
      throw this.alumnoNoEncontrado();
    }
    return { id, mensaje: 'El alumno fue modificado correctamente.' };
  }

  private alumnoNoEncontrado(): ErrorSemantico {
    return new ErrorSemantico(
      'no_encontrado',
      'ALUMNO_NO_ENCONTRADO',
      'El alumno no existe.',
    );
  }
}
