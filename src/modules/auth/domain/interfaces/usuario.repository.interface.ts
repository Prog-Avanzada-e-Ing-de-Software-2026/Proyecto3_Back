import type { Usuario } from '../entities/usuario.entity.js';

/**
 * Puerto de persistencia de `Usuario` para autenticación.
 *
 * Las lecturas habituales excluyen los usuarios dados de baja: el filtro lo
 * aplica esta implementación. La unicidad del email y la reactivación usan
 * lecturas explícitas que incluyen las bajas.
 */
export interface IUsuarioRepository {
  save(usuario: Usuario): Promise<void>;

  findByEmail(email: string): Promise<Usuario | null>;

  findByEmailIncluyendoBaja(email: string): Promise<Usuario | null>;

  findById(id: number, lecturaAislada?: boolean): Promise<Usuario | null>;
  findByIdIncluyendoBaja(
    id: number,
    lecturaAislada?: boolean,
  ): Promise<Usuario | null>;

  issuePasswordReset(
    email: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<string | null>;

  canConfirmPasswordReset(tokenHash: string): Promise<boolean>;

  // El caso de uso aplica el cambio y su auditoría después de revalidar el token bajo bloqueo.
  confirmPasswordReset(
    tokenHash: string,
    apply: (usuario: Usuario, momento: Date) => void,
  ): Promise<boolean>;
}
