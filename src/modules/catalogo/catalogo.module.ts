import { Module } from '@nestjs/common';
import { EjerciciosModule } from './ejercicios/ejercicios.module.js';

@Module({ imports: [EjerciciosModule] })
export class CatalogoModule {}
