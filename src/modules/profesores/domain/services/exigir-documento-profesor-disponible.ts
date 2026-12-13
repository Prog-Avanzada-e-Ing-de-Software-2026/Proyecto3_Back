import { normalizarTextoObligatorio } from '../../../../common/domain/validaciones.js';
import { ProfesorDocumentoDuplicadoError } from '../errors/profesor-documento-duplicado.error.js';
import type { IProfesorRepository } from '../interfaces/profesor.repository.interface.js';

export async function exigirDocumentoProfesorDisponible(
  numeroDocumento: string,
  profesores: IProfesorRepository,
  exceptoId?: number,
): Promise<string> {
  const documento = normalizarTextoObligatorio(
    numeroDocumento,
    'NUMERO_DOCUMENTO',
  );
  if (
    await profesores.existsByNumeroDocumentoIncluyendoBaja(documento, exceptoId)
  ) {
    throw new ProfesorDocumentoDuplicadoError();
  }

  return documento;
}
