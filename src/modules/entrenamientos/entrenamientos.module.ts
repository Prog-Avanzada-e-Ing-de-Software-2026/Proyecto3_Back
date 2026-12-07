import { Module } from '@nestjs/common';
import { ResolveActorPerfilHelper } from '../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { ObjectStorageModule } from '../../common/infrastructure/storage/object-storage.module.js';
import { AlumnosModule } from '../alumnos/alumnos.module.js';
import { EjerciciosModule } from '../catalogo/ejercicios/ejercicios.module.js';
import { PlanesModule } from '../planes/planes.module.js';
import { ProfesoresModule } from '../profesores/profesores.module.js';
import { CreateEntrenamientoUseCase } from './application/use-cases/create-entrenamiento.use-case.js';
import { FindUltimaCargaUseCase } from './application/use-cases/find-ultima-carga.use-case.js';
import { FindEntrenamientoByIdUseCase } from './application/use-cases/find-entrenamiento-by-id.use-case.js';
import { ListEntrenamientosUseCase } from './application/use-cases/list-entrenamientos.use-case.js';
import { ConsultaEntrenamientosValidator } from './domain/services/consulta-entrenamientos.validator.js';
import { EntrenamientosPlanModule } from './entrenamientos-plan.module.js';
import { EntrenamientosController } from './presentation/entrenamientos.controller.js';

@Module({
  imports: [
    AlumnosModule,
    ProfesoresModule,
    EjerciciosModule,
    PlanesModule,
    ObjectStorageModule,
    EntrenamientosPlanModule,
  ],
  controllers: [EntrenamientosController],
  providers: [
    CreateEntrenamientoUseCase,
    ResolveActorPerfilHelper,
    FindUltimaCargaUseCase,
    ConsultaEntrenamientosValidator,
    ListEntrenamientosUseCase,
    FindEntrenamientoByIdUseCase,
  ],
})
export class EntrenamientosModule {}
