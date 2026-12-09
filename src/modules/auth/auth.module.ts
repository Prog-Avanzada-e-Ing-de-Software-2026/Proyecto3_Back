import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { MailModule } from '../../common/infrastructure/mail/mail.module.js';
import { PASSWORD_RESET_CONFIG } from './application/services/password-reset-config.interface.js';
import { PASSWORD_RESET_DISPATCHER } from './application/services/password-reset-dispatcher.interface.js';
import { ConfirmPasswordResetUseCase } from './application/use-cases/confirm-password-reset.use-case.js';
import { CreatePermisoUseCase } from './application/use-cases/create-permiso.use-case.js';
import { CreateRolUseCase } from './application/use-cases/create-rol.use-case.js';
import { CreateUsuarioInicialUseCase } from './application/use-cases/create-usuario-inicial.use-case.js';
import { CreateUsuarioUseCase } from './application/use-cases/create-usuario.use-case.js';
import { FindPermisoByIdUseCase } from './application/use-cases/find-permiso-by-id.use-case.js';
import { FindPermisoByNombreUseCase } from './application/use-cases/find-permiso-by-nombre.use-case.js';
import { FindRolByIdUseCase } from './application/use-cases/find-rol-by-id.use-case.js';
import { FindRolByNombreUseCase } from './application/use-cases/find-rol-by-nombre.use-case.js';
import { FindUsuarioByIdUseCase } from './application/use-cases/find-usuario-by-id.use-case.js';
import { FindUsuarioByIdIncluyendoBajaUseCase } from './application/use-cases/find-usuario-by-id-incluyendo-baja.use-case.js';
import { ListPermisosUseCase } from './application/use-cases/list-permisos.use-case.js';
import { ListRolesUseCase } from './application/use-cases/list-roles.use-case.js';
import { LoginUseCase } from './application/use-cases/login.use-case.js';
import { PrepareUsuarioEmailUseCase } from './application/use-cases/prepare-usuario-email.use-case.js';
import { ReadSesionUseCase } from './application/use-cases/read-sesion.use-case.js';
import { ReplaceRolPermisosUseCase } from './application/use-cases/replace-rol-permisos.use-case.js';
import { RequestPasswordResetUseCase } from './application/use-cases/request-password-reset.use-case.js';
import { UpdatePermisoUseCase } from './application/use-cases/update-permiso.use-case.js';
import { UpdateRolUseCase } from './application/use-cases/update-rol.use-case.js';
import {
  PASSWORD_HASHER,
  PERMISO_REPOSITORY,
  ROL_REPOSITORY,
  USUARIO_REPOSITORY,
} from './auth.repository-tokens.js';
import { Permiso } from './domain/entities/permiso.entity.js';
import { Rol } from './domain/entities/rol.entity.js';
import { Usuario } from './domain/entities/usuario.entity.js';
import {
  ALGORITMO_FIRMA,
  CONFIGURACION_SESION,
  leerConfiguracionSesion,
} from './infrastructure/config/jwt-config.js';
import { readPasswordResetConfig } from './infrastructure/config/password-reset.config.js';
import { MikroOrmPermisoRepository } from './infrastructure/repositories/mikro-orm-permiso.repository.js';
import { MikroOrmRolRepository } from './infrastructure/repositories/mikro-orm-rol.repository.js';
import { MikroOrmUsuarioRepository } from './infrastructure/repositories/mikro-orm-usuario.repository.js';
import { Argon2PasswordHasher } from './infrastructure/services/argon2-password-hasher.js';
import { PasswordResetDispatcher } from './infrastructure/services/password-reset-dispatcher.js';
import { AuthController } from './presentation/auth.controller.js';
import { PermisosController } from './presentation/permisos.controller.js';
import { RolesController } from './presentation/roles.controller.js';
import { AuthGuard } from './presentation/auth.guard.js';
import { SesionService } from './presentation/sesion.service.js';

/**
 * Composition root del módulo de identidad, autenticación y autorización.
 *
 * El guard se registra acá como `APP_GUARD` y aplica a toda la aplicación: el
 * default es cerrado y cada módulo abre lo que necesita con `@Public()`.
 */
@Module({
  imports: [
    MikroOrmModule.forFeature([Usuario, Rol, Permiso]),
    MailModule,
    // Sin secreto global: `SesionService` pasa el secreto del tipo en cada
    // firma y en cada verificación.
    JwtModule.register({ signOptions: { algorithm: ALGORITMO_FIRMA } }),
  ],
  controllers: [AuthController, RolesController, PermisosController],
  providers: [
    ConfirmPasswordResetUseCase,
    CreatePermisoUseCase,
    CreateRolUseCase,
    CreateUsuarioInicialUseCase,
    CreateUsuarioUseCase,
    FindPermisoByIdUseCase,
    FindPermisoByNombreUseCase,
    FindRolByIdUseCase,
    FindRolByNombreUseCase,
    FindUsuarioByIdUseCase,
    FindUsuarioByIdIncluyendoBajaUseCase,
    ListPermisosUseCase,
    ListRolesUseCase,
    LoginUseCase,
    PrepareUsuarioEmailUseCase,
    ReadSesionUseCase,
    ReplaceRolPermisosUseCase,
    RequestPasswordResetUseCase,
    UpdatePermisoUseCase,
    UpdateRolUseCase,
    {
      provide: CONFIGURACION_SESION,
      useFactory: () => leerConfiguracionSesion(),
    },
    {
      provide: PASSWORD_RESET_CONFIG,
      useFactory: () => readPasswordResetConfig(),
    },
    { provide: PASSWORD_RESET_DISPATCHER, useClass: PasswordResetDispatcher },
    SesionService,
    { provide: PERMISO_REPOSITORY, useClass: MikroOrmPermisoRepository },
    { provide: ROL_REPOSITORY, useClass: MikroOrmRolRepository },
    { provide: USUARIO_REPOSITORY, useClass: MikroOrmUsuarioRepository },
    { provide: PASSWORD_HASHER, useClass: Argon2PasswordHasher },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
  exports: [
    CreateUsuarioUseCase,
    FindUsuarioByIdIncluyendoBajaUseCase,
    FindUsuarioByIdUseCase,
    PrepareUsuarioEmailUseCase,
  ],
})
export class AuthModule {}
