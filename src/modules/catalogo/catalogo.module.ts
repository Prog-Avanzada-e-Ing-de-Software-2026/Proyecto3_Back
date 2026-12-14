import { Module } from '@nestjs/common';
import { EjerciciosModule } from './ejercicios/ejercicios.module.js';
import { ObjetivosPlanModule } from './objetivos-plan/objetivos-plan.module.js';

@Module({ imports: [EjerciciosModule, ObjetivosPlanModule] })
export class CatalogoModule {}
