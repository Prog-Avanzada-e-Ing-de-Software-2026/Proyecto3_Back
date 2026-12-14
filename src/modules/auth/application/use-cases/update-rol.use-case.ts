import { Inject, Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { normalizarTextoObligatorio } from '../../../../common/domain/validaciones.js';
import { ROL_REPOSITORY } from '../../auth.repository-tokens.js';
import { NOMBRES_ROL_REQUERIDOS } from '../../domain/catalogos.js';
import type { IRolRepository } from '../../domain/interfaces/rol.repository.interface.js';
import { exigirNombreEditable } from '../../domain/services/nombres-requeridos.js';
import type { UpdateRolDto } from '../../presentation/dto/update-rol.dto.js';
import { toRolResumen } from '../mappers/rol.mapper.js';
import type { RolResumen } from '../results/rol-resumen.result.js';

/**
 * Edición de un rol del catálogo.
 *
 * No toca la asignación de permisos: eso es una operación propia, para que una
 * edición de nombre o descripción no pueda alterar quién puede qué.
 */
@Injectable()
export class UpdateRolUseCase {
  constructor(@Inject(ROL_REPOSITORY) private readonly roles: IRolRepository) {}

  async execute(
    id: number,
    dto: UpdateRolDto,
    actorId?: number | null,
  ): Promise<RolResumen> {
    const rol = await this.roles.findById(id);

    if (rol === null) {
      throw new ErrorSemantico('no_encontrado', 'ROL_NO_ENCONTRADO', 'El rol no existe.');
    }

    if (dto.nombre === undefined && dto.descripcion === undefined) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'SIN_CAMBIOS',
        'La edición requiere al menos un campo.',
      );
    }

    if (dto.nombre !== undefined) {
      const nombre = normalizarTextoObligatorio(dto.nombre, 'NOMBRE');

      exigirNombreEditable(rol.nombre, nombre, NOMBRES_ROL_REQUERIDOS);

      if (await this.roles.existeNombre(nombre, rol.id)) {
        throw new ErrorSemantico('conflicto', 'ROL_DUPLICADO', `El rol ${nombre} ya existe.`);
      }

      rol.nombre = nombre;
    }

    if (dto.descripcion !== undefined) {
      rol.descripcion = dto.descripcion;
    }

    rol.updatedAt = new Date();
    rol.updatedById = actorId ?? null;

    await this.roles.save(rol);

    return toRolResumen(rol);
  }
}
