import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { LoggerModule } from 'nestjs-pino';
import { GlobalExceptionFilter } from './common/presentation/global-exception.filter.js';
import { buildPinoHttpOptions } from './common/presentation/logging/pino-options.js';
import mikroOrmConfig from './mikro-orm.config.js';
import { AlumnosModule } from './modules/alumnos/alumnos.module.js';
import { EntrenamientosModule } from './modules/entrenamientos/entrenamientos.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CatalogoModule } from './modules/catalogo/catalogo.module.js';
import { PlanesModule } from './modules/planes/planes.module.js';
import { SeguimientoModule } from './modules/seguimiento/seguimiento.module.js';

@Module({
  imports: [
    LoggerModule.forRoot({ pinoHttp: buildPinoHttpOptions() }),
    MikroOrmModule.forRoot(mikroOrmConfig),
    AuthModule,
    CatalogoModule,
    AlumnosModule,
    EntrenamientosModule,
    PlanesModule,
    SeguimientoModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
})
export class AppModule {}
