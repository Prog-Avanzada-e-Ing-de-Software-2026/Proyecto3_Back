import { Inject, Injectable } from '@nestjs/common';
import { exigirActor } from '../../../../common/domain/validaciones.js';
import { CreateUsuarioUseCase } from '../../../auth/application/use-cases/create-usuario.use-case.js';
import { NOMBRES_ROL } from '../../../auth/domain/catalogos.js';
import { Profesor } from '../../domain/entities/profesor.entity.js';
import type { IProfesorRepository } from '../../domain/interfaces/profesor.repository.interface.js';
import { exigirDocumentoProfesorDisponible } from '../../domain/services/exigir-documento-profesor-disponible.js';
import type { CreateProfesorDto } from '../../presentation/dto/create-profesor.dto.js';
import { PROFESOR_REPOSITORY } from '../../profesores.repository-tokens.js';
import type { ProfesorRegistradoResult } from '../results/profesor-registrado.result.js';

@Injectable()
export class CreateProfesorUseCase {
  constructor(
    @Inject(PROFESOR_REPOSITORY)
    private readonly profesores: IProfesorRepository,
    private readonly createUsuario: CreateUsuarioUseCase,
  ) {}

  async execute(
    dto: CreateProfesorDto,
    actorId: number,
  ): Promise<ProfesorRegistradoResult> {
    const actor = exigirActor(actorId);
    const numeroDocumento = await exigirDocumentoProfesorDisponible(
      dto.numeroDocumento,
      this.profesores,
    );

    // Identidad comprueba la unicidad global del email, incluso para usuarios dados de baja.
    const usuario = await this.createUsuario.execute(
      {
        email: dto.email,
        password: numeroDocumento,
        rolNombre: NOMBRES_ROL.PROFESOR,
      },
      actor,
    );
    const profesor = Profesor.crear({
      nombre: dto.nombre,
      numeroDocumento,
      numeroTelefono: dto.numeroTelefono,
      fechaNacimiento: dto.fechaNacimiento,
      fechaIngreso:
        dto.fechaIngreso === undefined
          ? usuario.createdAt
          : new Date(dto.fechaIngreso),
      usuario,
    });
    profesor.createdAt = usuario.createdAt;
    profesor.createdById = actor;

    await this.profesores.createWithUsuario(profesor);

    return {
      id: profesor.id,
      mensaje: 'El profesor fue registrado correctamente.',
    };
  }
}
