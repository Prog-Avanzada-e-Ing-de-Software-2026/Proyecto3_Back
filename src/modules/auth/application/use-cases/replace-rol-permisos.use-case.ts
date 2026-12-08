import { Inject, Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { ROL_REPOSITORY } from '../../auth.repository-tokens.js';
import type { Permiso } from '../../domain/entities/permiso.entity.js';
import type { Rol } from '../../domain/entities/rol.entity.js';
import type { IRolRepository } from '../../domain/interfaces/rol.repository.interface.js';
import type { ReplaceRolPermisosDto } from '../../presentation/dto/replace-rol-permisos.dto.js';
import { resolverPermisos } from '../services/resolver-permisos.js';
import { FindPermisoByNombreUseCase } from './find-permiso-by-nombre.use-case.js';
import { toRolResumen } from '../mappers/rol.mapper.js';
import type { RolResumen } from '../results/rol-resumen.result.js';

/**
 * Reemplaza el conjunto de permisos de un rol.
 *
 * El conjunto pedido se valida completo antes de tocar el agregado: un permiso
 * inexistente o repetido deja al rol como estaba.
 */
@Injectable()
export class ReplaceRolPermisosUseCase {
  constructor(
    @Inject(ROL_REPOSITORY) private readonly roles: IRolRepository,
    private readonly buscarPermiso: FindPermisoByNombreUseCase,
  ) {}

  async execute(
    id: number,
    dto: ReplaceRolPermisosDto,
    actorId?: number | null,
  ): Promise<RolResumen> {
    const rol = await this.roles.findById(id);

    if (rol === null) {
      throw new ErrorSemantico('no_encontrado', 'ROL_NO_ENCONTRADO', 'El rol no existe.');
    }

    const solicitados = await resolverPermisos(dto.permisos, this.buscarPermiso);

    this.aplicarConjunto(rol, solicitados);
    // Un proceso interno sin actor —la carga inicial— no escribe la auditoría de
    // edición: la base exige completar `updatedAt` y `updatedById` juntos, y el
    // seed no puede inventar un usuario. Una operación con actor sí la escribe.
    if (typeof actorId === 'number') {
      rol.updatedAt = new Date();
      rol.updatedById = actorId;
    }

    await this.roles.save(rol);

    return toRolResumen(rol);
  }

  private aplicarConjunto(rol: Rol, solicitados: Permiso[]): void {
    const deseados = new Set(solicitados.map((permiso) => permiso.nombre));

    for (const permiso of rol.permisos.getItems()) {
      if (!deseados.has(permiso.nombre)) {
        rol.quitarPermiso(permiso);
      }
    }

    for (const permiso of solicitados) {
      if (!rol.permisos.contains(permiso)) {
        rol.asignarPermiso(permiso);
      }
    }
  }
}
