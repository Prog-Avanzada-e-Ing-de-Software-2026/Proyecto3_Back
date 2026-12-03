import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Module } from '@nestjs/common';
import { FindObjetivoPlanByIdUseCase } from './application/use-cases/find-objetivo-plan-by-id.use-case.js';
import { ListObjetivosPlanUseCase } from './application/use-cases/list-objetivos-plan.use-case.js';
import { ObjetivoPlan } from './domain/entities/objetivo-plan.entity.js';
import { MikroOrmObjetivosPlanRepository } from './infrastructure/repositories/mikro-orm-objetivos-plan.repository.js';
import { OBJETIVOS_PLAN_REPOSITORY } from './objetivos-plan.repository-tokens.js';
import { ObjetivosPlanController } from './presentation/objetivos-plan.controller.js';

@Module({
  imports: [MikroOrmModule.forFeature([ObjetivoPlan])],
  controllers: [ObjetivosPlanController],
  providers: [
    FindObjetivoPlanByIdUseCase,
    ListObjetivosPlanUseCase,
    {
      provide: OBJETIVOS_PLAN_REPOSITORY,
      useClass: MikroOrmObjetivosPlanRepository,
    },
  ],
  exports: [FindObjetivoPlanByIdUseCase],
})
export class ObjetivosPlanModule {}
