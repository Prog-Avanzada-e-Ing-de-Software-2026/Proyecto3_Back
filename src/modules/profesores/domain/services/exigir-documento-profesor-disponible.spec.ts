import { expect, it, vi } from 'vitest';
import { ProfesorDocumentoDuplicadoError } from '../errors/profesor-documento-duplicado.error.js';
import type { IProfesorRepository } from '../interfaces/profesor.repository.interface.js';
import { exigirDocumentoProfesorDisponible } from './exigir-documento-profesor-disponible.js';

function armarRepositorio(documentoOcupado: boolean) {
  return {
    findActivoById: async () => null,
    findByIdParaBaja: async () => null,
    deactivateWithUsuarioAndDeasignacion: async () => false,
    findByIdIncluyendoBaja: async () => null,
    findActivoByUsuarioId: async () => null,
    existsByNumeroDocumentoIncluyendoBaja: vi.fn(async () => documentoOcupado),
    createWithUsuario: async () => undefined,
    updateWithUsuario: async () => false,
    reactivateWithUsuario: async () => undefined,
    listProfesores: async () => ({ items: [], total: 0 }),
  } satisfies IProfesorRepository;
}

it('[PROF-ALTA-04][RN-25] consulta el documento normalizado incluyendo bajas y rechaza duplicados', async () => {
  const profesores = armarRepositorio(true);
  await expect(
    exigirDocumentoProfesorDisponible(' 0123456 ', profesores),
  ).rejects.toThrow(ProfesorDocumentoDuplicadoError);
  expect(
    profesores.existsByNumeroDocumentoIncluyendoBaja,
  ).toHaveBeenCalledExactlyOnceWith('0123456', undefined);
});

it('[RN-25] admite un documento disponible al excluir el id del propio profesor', async () => {
  const profesores = armarRepositorio(false);
  await expect(
    exigirDocumentoProfesorDisponible(' 0123456 ', profesores, 42),
  ).resolves.toBe('0123456');
  expect(
    profesores.existsByNumeroDocumentoIncluyendoBaja,
  ).toHaveBeenCalledExactlyOnceWith('0123456', 42);
});
