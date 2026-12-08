import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';

export class ProfesorDocumentoDuplicadoError extends ErrorSemantico {
  constructor() {
    super(
      'conflicto',
      'PROFESOR_DOCUMENTO_DUPLICADO',
      'El número de documento ya está registrado para otro profesor.',
    );
  }
}
