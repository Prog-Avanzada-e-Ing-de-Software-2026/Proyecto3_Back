import { Injectable } from '@nestjs/common';
import { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { FindAlumnoByIdIncluyendoBajaUseCase } from '../../../alumnos/application/use-cases/find-alumno-by-id-incluyendo-baja.use-case.js';

@Injectable()
export class AuthorizeSeguimientoService {
  constructor(
    private readonly resolveActor: ResolveActorPerfilHelper,
    private readonly findAlumno: FindAlumnoByIdIncluyendoBajaUseCase,
  ) {}

  async authorize(alumnoId: number, usuarioId: number): Promise<void> {
    const actor = await this.resolveActor.resolve(usuarioId);
    const titular = await this.findAlumno.execute(alumnoId);
    if (!titular?.puedeSerConsultadoPor(actor)) {
      throw new ErrorSemantico(
        'prohibido',
        'SEGUIMIENTO_AJENO',
        'Solo podés consultar tu seguimiento o el de tus alumnos asignados.',
      );
    }
  }
}
