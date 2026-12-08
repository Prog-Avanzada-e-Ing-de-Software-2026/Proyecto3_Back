import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import type { IUsuarioRepository } from '../../domain/interfaces/usuario.repository.interface.js';

export async function exigirEmailDisponible(
  email: string,
  usuarios: IUsuarioRepository,
  exceptoId?: number,
): Promise<void> {
  const registrado = await usuarios.findByEmailIncluyendoBaja(email);
  if (
    registrado !== null &&
    (exceptoId === undefined || registrado.id !== exceptoId)
  ) {
    throw new ErrorSemantico(
      'conflicto',
      'USUARIO_DUPLICADO',
      'El email ya pertenece a otro usuario.',
    );
  }
}
