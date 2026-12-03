import { Inject, Injectable } from '@nestjs/common';
import { ResolveActorPerfilHelper } from '../../../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { ResolveFotoUrl } from '../../../../common/application/storage/resolve-foto-url.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import {
  ENTRENAMIENTO_REPOSITORY,
  type IEntrenamientoRepository,
} from '../../domain/interfaces/entrenamiento.repository.interface.js';
import { ConsultaEntrenamientosValidator } from '../../domain/services/consulta-entrenamientos.validator.js';
import {
  toEjercicioRealizado,
  toEntrenamientoDetalle,
} from '../mappers/entrenamiento-lectura.mapper.js';
import type { EntrenamientoDetalleResult } from '../results/entrenamiento-detalle.result.js';

@Injectable()
export class FindEntrenamientoByIdUseCase {
  constructor(
    private readonly resolveActor: ResolveActorPerfilHelper,
    private readonly validator: ConsultaEntrenamientosValidator,
    @Inject(ENTRENAMIENTO_REPOSITORY)
    private readonly entrenamientos: IEntrenamientoRepository,
    private readonly fotoUrl: ResolveFotoUrl,
  ) {}

  async execute(
    entrenamientoId: number,
    usuarioId: number,
  ): Promise<EntrenamientoDetalleResult> {
    const actor = await this.resolveActor.resolve(usuarioId);
    const detalle = await this.entrenamientos.findDetalle(entrenamientoId);
    if (!detalle) {
      throw new ErrorSemantico(
        'no_encontrado',
        'ENTRENAMIENTO_NO_ENCONTRADO',
        'No se encontró el entrenamiento solicitado.',
      );
    }

    // El titular ya viene cargado en el detalle. Se valida el acceso antes de firmar fotos.
    this.validator.asegurarPuedeConsultar(actor, detalle.alumno);
    const ejercicios = await Promise.all(
      detalle.ejerciciosRealizados.getItems().map(async (realizado) => {
        const foto = await this.fotoUrl.execute(realizado.ejercicio.foto);
        return toEjercicioRealizado(realizado, foto);
      }),
    );
    return toEntrenamientoDetalle(detalle, ejercicios);
  }
}
