import { ErrorSemantico } from './error-semantico.js';

export class ConflictoEstadoError extends ErrorSemantico {
  constructor() {
    super(
      'conflicto',
      'CONFLICTO',
      'La operación entra en conflicto con el estado actual.',
    );
  }
}
