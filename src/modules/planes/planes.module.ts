import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Module } from '@nestjs/common';
import { ResolveActorPerfilHelper } from '../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { ObjectStorageModule } from '../../common/infrastructure/storage/object-storage.module.js';
import { AlumnosModule } from '../alumnos/alumnos.module.js';
import { EjerciciosModule } from '../catalogo/ejercicios/ejercicios.module.js';
import { ObjetivosPlanModule } from '../catalogo/objetivos-plan/objetivos-plan.module.js';
import { ProfesoresModule } from '../profesores/profesores.module.js';
import { ListAlumnosSeguimientoUseCase } from './application/use-cases/list-alumnos-seguimiento.use-case.js';
import { CreatePlanUseCase } from './application/use-cases/create-plan.use-case.js';
import { GetPlanDetalleUseCase } from './application/use-cases/get-plan-detalle.use-case.js';
import { GetPlanVigenteUseCase } from './application/use-cases/get-plan-vigente.use-case.js';
import { ListPlanesUseCase } from './application/use-cases/list-planes.use-case.js';
import { Plan } from './domain/entities/plan.entity.js';
import { ConsultaPlanesValidator } from './domain/services/consulta-planes.validator.js';
import { MikroOrmAlumnosSeguimientoReader } from './infrastructure/queries/mikro-orm-alumnos-seguimiento.reader.js';
import { MikroOrmPlanRepository } from './infrastructure/repositories/mikro-orm-plan.repository.js';
import { ALUMNOS_SEGUIMIENTO_READER, PLAN_REPOSITORY } from './planes.repository-tokens.js';
import { PlanesController } from './presentation/planes.controller.js';

@Module({
  imports: [
    MikroOrmModule.forFeature([Plan]),
    ObjectStorageModule,
    AlumnosModule,
    ProfesoresModule,
    EjerciciosModule,
    ObjetivosPlanModule,
  ],
  controllers: [PlanesController],
  providers: [
    ResolveActorPerfilHelper,
    ConsultaPlanesValidator,
    CreatePlanUseCase,
    ListPlanesUseCase,
    GetPlanVigenteUseCase,
    GetPlanDetalleUseCase,
    ListAlumnosSeguimientoUseCase,
    { provide: PLAN_REPOSITORY, useClass: MikroOrmPlanRepository },
    { provide: ALUMNOS_SEGUIMIENTO_READER, useClass: MikroOrmAlumnosSeguimientoReader },
  ],
})
export class PlanesModule {}
