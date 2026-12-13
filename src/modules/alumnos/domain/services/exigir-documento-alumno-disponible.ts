import { normalizarTextoObligatorio } from '../../../../common/domain/validaciones.js';
import { AlumnoDocumentoDuplicadoError } from '../errors/alumno-documento-duplicado.error.js';
import type { IAlumnoRepository } from '../interfaces/alumno.repository.interface.js';

export async function exigirDocumentoAlumnoDisponible(
  numeroDocumento: string,
  alumnos: IAlumnoRepository,
  excluirAlumnoId?: number,
): Promise<string> {
  const documento = normalizarTextoObligatorio(
    numeroDocumento,
    'NUMERO_DOCUMENTO',
  );
  if (
    await alumnos.existsByNumeroDocumentoIncluyendoBaja(
      documento,
      excluirAlumnoId,
    )
  ) {
    throw new AlumnoDocumentoDuplicadoError();
  }
  return documento;
}
