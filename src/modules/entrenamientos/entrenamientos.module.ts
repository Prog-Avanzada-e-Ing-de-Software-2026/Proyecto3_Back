import { MikroOrmModule } from '@mikro-orm/nestjs';
import { forwardRef, Module } from '@nestjs/common';
import { ResolveActorPerfilHelper } from '../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { ObjectStorageModule } from '../../common/infrastructure/storage/object-storage.module.js';
import { AlumnosModule } from '../alumnos/alumnos.module.js';
import { EjerciciosModule } from '../catalogo/ejercicios/ejercicios.module.js';
// oxlint-disable-next-line import/no-cycle -- excepción puntual resuelta con forwardRef en ambos módulos.
import { PlanesModule } from '../planes/planes.module.js';
import { ProfesoresModule } from '../profesores/profesores.module.js';
import { CreateEntrenamientoUseCase } from './application/use-cases/create-entrenamiento.use-case.js';
import { ExistsEntrenamientosByPlanUseCase } from './application/use-cases/exists-entrenamientos-by-plan.use-case.js';
import { FindUltimaCargaUseCase } from './application/use-cases/find-ultima-carga.use-case.js';
import { FindEntrenamientoByIdUseCase } from './application/use-cases/find-entrenamiento-by-id.use-case.js';
import { ListEntrenamientosUseCase } from './application/use-cases/list-entrenamientos.use-case.js';
import { Entrenamiento } from './domain/entities/entrenamiento.entity.js';
import { ENTRENAMIENTO_REPOSITORY } from './domain/interfaces/entrenamiento.repository.interface.js';
import { ConsultaEntrenamientosValidator } from './domain/services/consulta-entrenamientos.validator.js';
import { MikroOrmEntrenamientoRepository } from './infrastructure/repositories/mikro-orm-entrenamiento.repository.js';
import { ListFechasEntrenamientosUseCase } from './application/use-cases/list-fechas-entrenamientos.use-case.js';
import { ListSeriesEjercicioUseCase } from './application/use-cases/list-series-ejercicio.use-case.js';
import { EntrenamientosController } from './presentation/entrenamientos.controller.js';

@Module({
  imports: [
    AlumnosModule,
    ProfesoresModule,
    EjerciciosModule,
    forwardRef(() => PlanesModule),
    ObjectStorageModule,
    MikroOrmModule.forFeature([Entrenamiento]),
  ],
  controllers: [EntrenamientosController],
  providers: [
    ListFechasEntrenamientosUseCase,
    ListSeriesEjercicioUseCase,
    CreateEntrenamientoUseCase,
    ResolveActorPerfilHelper,
    FindUltimaCargaUseCase,
    ConsultaEntrenamientosValidator,
    ListEntrenamientosUseCase,
    FindEntrenamientoByIdUseCase,
    ExistsEntrenamientosByPlanUseCase,
    {
      provide: ENTRENAMIENTO_REPOSITORY,
      useClass: MikroOrmEntrenamientoRepository,
    },
  ],
  exports: [
    ListFechasEntrenamientosUseCase,
    ListSeriesEjercicioUseCase,
    ExistsEntrenamientosByPlanUseCase,
  ],
})
export class EntrenamientosModule {}
