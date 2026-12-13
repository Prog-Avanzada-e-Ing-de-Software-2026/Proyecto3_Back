import { Module } from '@nestjs/common';
import { ResolveActorPerfilHelper } from '../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { AlumnosModule } from '../alumnos/alumnos.module.js';
import { ProfesoresModule } from '../profesores/profesores.module.js';
import { EjerciciosModule } from '../catalogo/ejercicios/ejercicios.module.js';
import { EntrenamientosModule } from '../entrenamientos/entrenamientos.module.js';
import { ListAsistenciasUseCase } from './application/use-cases/list-asistencias.use-case.js';
import { FindRecordUseCase } from './application/use-cases/find-record.use-case.js';
import { GetEvolucionUseCase } from './application/use-cases/get-evolucion.use-case.js';
import { SeguimientoController } from './presentation/seguimiento.controller.js';
import { AuthorizeSeguimientoService } from './application/services/authorize-seguimiento.service.js';

@Module({
  imports: [
    AlumnosModule,
    ProfesoresModule,
    EjerciciosModule,
    EntrenamientosModule,
  ],
  controllers: [SeguimientoController],
  providers: [
    ResolveActorPerfilHelper,
    AuthorizeSeguimientoService,
    ListAsistenciasUseCase,
    FindRecordUseCase,
    GetEvolucionUseCase,
  ],
})
export class SeguimientoModule {}
