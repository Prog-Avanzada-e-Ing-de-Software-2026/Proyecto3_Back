import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';

export class AlumnoDocumentoDuplicadoError extends ErrorSemantico {
  constructor() {
    super(
      'conflicto',
      'ALUMNO_DOCUMENTO_DUPLICADO',
      'Ya existe un alumno con ese número de documento.',
    );
  }
}
