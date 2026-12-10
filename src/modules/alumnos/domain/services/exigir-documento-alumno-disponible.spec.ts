import { expect, it, vi } from 'vitest';
import { AlumnoDocumentoDuplicadoError } from '../errors/alumno-documento-duplicado.error.js';
import type { IAlumnoRepository } from '../interfaces/alumno.repository.interface.js';
import { exigirDocumentoAlumnoDisponible } from './exigir-documento-alumno-disponible.js';

function armarRepositorio(documentoOcupado: boolean) {
  return {
    existsByNumeroDocumentoIncluyendoBaja: vi.fn(async () => documentoOcupado),
    createWithUsuario: async () => 'creado' as const,
    updateWithUsuario: async () => false,
    findByIdParaBaja: async () => null,
    findByIdParaEdicion: async () => null,
    findByIdParaReactivacion: async () => null,
    findByIdParaAsignacion: async () => null,
    assignProfesor: async () => false,
    findAllAsignadosIncluyendoBaja: async () => [],
    deactivateWithUsuario: async () => false,
    reactivateWithUsuario: async () => false,
    findById: async () => null,
    listarAsignados: async () => ({
      items: [],
      page: 1,
      limit: 10,
      totalPages: 0,
    }),
    listAlumnosNomina: async () => ({ items: [], total: 0 }),
    findByIdIncluyendoBaja: async () => null,
    findActivoByUsuarioId: async () => null,
  } satisfies IAlumnoRepository;
}

it('[ALUM-MOD-05] [HU-18] [RN-25] consulta el documento normalizado incluyendo bajas y rechaza duplicados', async () => {
  const alumnos = armarRepositorio(true);

  await expect(
    exigirDocumentoAlumnoDisponible(' 0123456 ', alumnos),
  ).rejects.toThrow(AlumnoDocumentoDuplicadoError);
  expect(
    alumnos.existsByNumeroDocumentoIncluyendoBaja,
  ).toHaveBeenCalledExactlyOnceWith('0123456', undefined);
});

it('[ALUM-MOD-07] [HU-18] [RN-25] admite el documento propio al excluir el id del alumno editado', async () => {
  const alumnos = armarRepositorio(false);

  await expect(
    exigirDocumentoAlumnoDisponible(' 0123456 ', alumnos, 42),
  ).resolves.toBe('0123456');
  expect(
    alumnos.existsByNumeroDocumentoIncluyendoBaja,
  ).toHaveBeenCalledExactlyOnceWith('0123456', 42);
});
