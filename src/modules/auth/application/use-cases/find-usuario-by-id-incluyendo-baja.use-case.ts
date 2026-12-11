import { Inject, Injectable } from '@nestjs/common';
import { USUARIO_REPOSITORY } from '../../auth.repository-tokens.js';
import type { Usuario } from '../../domain/entities/usuario.entity.js';
import type { IUsuarioRepository } from '../../domain/interfaces/usuario.repository.interface.js';

@Injectable()
export class FindUsuarioByIdIncluyendoBajaUseCase {
  constructor(
    @Inject(USUARIO_REPOSITORY) private readonly usuarios: IUsuarioRepository,
  ) {}

  execute(
    id: number,
    opciones?: { lecturaAislada: true },
  ): Promise<Usuario | null> {
    return opciones
      ? this.usuarios.findByIdIncluyendoBaja(id, opciones.lecturaAislada)
      : this.usuarios.findByIdIncluyendoBaja(id);
  }
}
