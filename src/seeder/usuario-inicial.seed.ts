import type { INestApplicationContext } from '@nestjs/common';
import { CreateUsuarioInicialUseCase } from '../modules/auth/application/use-cases/create-usuario-inicial.use-case.js';
import { LONGITUD_MINIMA_CREDENCIAL } from '../modules/auth/domain/credencial.js';

function exigirVariable(nombre: string): string {
  const valor = process.env[nombre]?.trim() ?? '';

  if (valor.length === 0) {
    throw new Error(`${nombre} es obligatoria para ejecutar el seed usuario-inicial.`);
  }

  return valor;
}

/**
 * Carga inicial del administrador.
 *
 * Sin este usuario la aplicación no tiene por dónde empezar porque las altas
 * requieren una sesión autorizada.
 */
export async function runUsuarioInicial(app: INestApplicationContext): Promise<void> {
  const email = exigirVariable('ADMIN_INICIAL_EMAIL');
  const password = exigirVariable('ADMIN_INICIAL_PASSWORD');

  if (password.length < LONGITUD_MINIMA_CREDENCIAL) {
    throw new Error(
      `ADMIN_INICIAL_PASSWORD debe tener al menos ${LONGITUD_MINIMA_CREDENCIAL} caracteres.`,
    );
  }

  await app.get(CreateUsuarioInicialUseCase).execute(email, password);
}
