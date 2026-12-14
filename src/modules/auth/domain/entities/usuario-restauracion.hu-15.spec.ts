import { beforeAll, expect, it } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { Rol } from './rol.entity.js';
import { Usuario } from './usuario.entity.js';

const vencimiento = Date.UTC(2026, 0, 2, 12);
const primerToken = 'hash-del-primer-token';
const segundoToken = 'hash-del-segundo-token';

beforeAll(() => initOrmMetadata());

function crearUsuario(): Usuario {
  return Usuario.crear({
    email: 'alumno@example.test',
    passwordHash: 'hash-de-contrasena-original',
    rol: Rol.crear({ nombre: 'Alumno' }),
  });
}

it('[AUTH-RESET-17] exige un hash coincidente y un instante estrictamente anterior al vencimiento', () => {
  const usuario = crearUsuario();
  const justoAntes = new Date(vencimiento - 1);

  expect(usuario.tieneRestauracionVigente(primerToken, justoAntes)).toBe(false);
  usuario.emitirRestauracion(primerToken, new Date(vencimiento));

  expect(usuario.tieneRestauracionVigente(primerToken, justoAntes)).toBe(true);
  expect(usuario.tieneRestauracionVigente(segundoToken, justoAntes)).toBe(
    false,
  );
  expect(
    usuario.tieneRestauracionVigente(primerToken, new Date(vencimiento)),
  ).toBe(false);
  expect(
    usuario.tieneRestauracionVigente(primerToken, new Date(vencimiento + 1)),
  ).toBe(false);
});

it('[AUTH-RESET-18] emite y reemplaza la restauración sin tocar la contraseña; al consumirla cambia solo la contraseña y el token', () => {
  const usuario = crearUsuario();
  const passwordHash = usuario.passwordHash;
  const datosDelUsuario = {
    id: 21,
    email: usuario.email,
    rol: usuario.rol,
    createdAt: new Date('2026-01-01T08:00:00.000Z'),
    createdById: 5,
    updatedAt: new Date('2026-01-01T09:00:00.000Z'),
    updatedById: 13,
    deletedAt: null,
    deletedById: null,
  };
  Object.assign(usuario, {
    ...datosDelUsuario,
    createdAt: new Date(datosDelUsuario.createdAt),
    updatedAt: new Date(datosDelUsuario.updatedAt),
  });

  usuario.emitirRestauracion(primerToken, new Date(vencimiento));
  expect(usuario).toMatchObject({
    ...datosDelUsuario,
    passwordHash,
    tokenRestauracionHash: primerToken,
    tokenRestauracionVenceEn: new Date(vencimiento),
  });

  const nuevoVencimiento = vencimiento + 60_000;
  usuario.emitirRestauracion(segundoToken, new Date(nuevoVencimiento));
  expect(usuario).toMatchObject({
    ...datosDelUsuario,
    passwordHash,
    tokenRestauracionHash: segundoToken,
    tokenRestauracionVenceEn: new Date(nuevoVencimiento),
  });
  expect(
    usuario.tieneRestauracionVigente(primerToken, new Date(vencimiento - 1)),
  ).toBe(false);

  const nuevoPasswordHash = 'hash-de-contrasena-restaurada';
  usuario.restaurarContrasena(nuevoPasswordHash);

  expect(usuario).toMatchObject({
    ...datosDelUsuario,
    passwordHash: nuevoPasswordHash,
    tokenRestauracionHash: null,
    tokenRestauracionVenceEn: null,
  });
  expect(
    usuario.tieneRestauracionVigente(segundoToken, new Date(vencimiento - 1)),
  ).toBe(false);
});
