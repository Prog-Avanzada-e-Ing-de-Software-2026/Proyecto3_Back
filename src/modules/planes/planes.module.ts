import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Module } from '@nestjs/common';
import { ResolveActorPerfilHelper } from '../../common/application/perfiles/resolve-actor-perfil.helper.js';
import { ObjectStorageModule } from '../../common/infrastructure/storage/object-storage.module.js';
import { AlumnosModule } from '../alumnos/alumnos.module.js';
import { EjerciciosModule } from '../catalogo/ejercicios/ejercicios.module.js';
import { ObjetivosPlanModule } from '../catalogo/objetivos-plan/objetivos-plan.module.js';
import { EntrenamientosPlanModule } from '../entrenamientos/entrenamientos-plan.module.js';
import { ProfesoresModule } from '../profesores/profesores.module.js';
import { CreatePlanUseCase } from './application/use-cases/create-plan.use-case.js';
import { DeletePlanUseCase } from './application/use-cases/delete-plan.use-case.js';
import { FindPlanVigenteByAlumnoIdUseCase } from './application/use-cases/find-plan-vigente-by-alumno-id.use-case.js';
import { GetPlanDetalleUseCase } from './application/use-cases/get-plan-detalle.use-case.js';
import { GetPlanVigenteUseCase } from './application/use-cases/get-plan-vigente.use-case.js';
import { ListPlanesUseCase } from './application/use-cases/list-planes.use-case.js';
import { UpdatePlanUseCase } from './application/use-cases/update-plan.use-case.js';
import { Plan } from './domain/entities/plan.entity.js';
import { ConsultaPlanesValidator } from './domain/services/consulta-planes.validator.js';
import { MikroOrmPlanRepository } from './infrastructure/repositories/mikro-orm-plan.repository.js';
import { PLAN_REPOSITORY } from './planes.repository-tokens.js';
import { PlanesController } from './presentation/planes.controller.js';

@Module({
  imports: [
    MikroOrmModule.forFeature([Plan]),
    ObjectStorageModule,
    AlumnosModule,
    ProfesoresModule,
    EjerciciosModule,
    ObjetivosPlanModule,
    EntrenamientosPlanModule,
  ],
  controllers: [PlanesController],
  providers: [
    ResolveActorPerfilHelper,
    ConsultaPlanesValidator,
    CreatePlanUseCase,
    ListPlanesUseCase,
    GetPlanVigenteUseCase,
    FindPlanVigenteByAlumnoIdUseCase,
    GetPlanDetalleUseCase,
    DeletePlanUseCase,
    UpdatePlanUseCase,
    { provide: PLAN_REPOSITORY, useClass: MikroOrmPlanRepository },
  ],
  exports: [FindPlanVigenteByAlumnoIdUseCase],
})
export class PlanesModule {}
