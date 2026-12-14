import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { CookieOptions, Response } from 'express';
import { SesionInvalidaError } from '../domain/errors/sesion-invalida.error.js';
import {
  ALGORITMO_FIRMA,
  CONFIGURACION_SESION,
} from '../infrastructure/config/jwt-config.js';
import type { ConfiguracionSesion, TipoToken } from '../infrastructure/config/jwt-config.js';

export const COOKIE_ACCESS = 'access';
export const COOKIE_REFRESH = 'refresh';

interface ContenidoSesion {
  sub: number;
  tipo: TipoToken;
}

/**
 * Emite y verifica las dos cookies de sesión.
 *
 * El `access` viaja en todas las rutas; el `refresh` solo se envía a
 * `/api/auth`. Las dos son legibles por JavaScript por decisión del usuario: el
 * front las borra al cerrar sesión y usa el refresh contra `/refresh`. El costo
 * aceptado es que un XSS puede leerlas.
 *
 * Cada tipo se firma y se verifica con su propio secreto, así que un token
 * emitido para uno no vale para el otro aunque se manipule su contenido.
 */
@Injectable()
export class SesionService {
  constructor(
    private readonly jwt: JwtService,
    @Inject(CONFIGURACION_SESION) private readonly configuracion: ConfiguracionSesion,
  ) {}

  async establecer(respuesta: Response, usuarioId: number): Promise<void> {
    respuesta.cookie(COOKIE_ACCESS, await this.firmar(usuarioId, 'access'), this.opciones('access'));
    respuesta.cookie(
      COOKIE_REFRESH,
      await this.firmar(usuarioId, 'refresh'),
      this.opciones('refresh'),
    );
  }

  async renovarAcceso(respuesta: Response, usuarioId: number): Promise<void> {
    respuesta.cookie(COOKIE_ACCESS, await this.firmar(usuarioId, 'access'), this.opciones('access'));
  }

  /**
   * Verifica firma, vencimiento y tipo, y devuelve el identificador del usuario.
   *
   * La verificación usa el secreto del tipo esperado: una cookie de `access`
   * presentada como `refresh` falla en la firma antes de mirar el contenido.
   */
  async verificar(token: unknown, esperado: TipoToken): Promise<number> {
    if (typeof token !== 'string' || token.length === 0) {
      throw new SesionInvalidaError();
    }

    let contenido: ContenidoSesion;

    try {
      contenido = await this.jwt.verifyAsync<ContenidoSesion>(token, {
        secret: this.secreto(esperado),
        algorithms: [ALGORITMO_FIRMA],
      });
    } catch {
      throw new SesionInvalidaError();
    }

    if (contenido.tipo !== esperado || typeof contenido.sub !== 'number') {
      throw new SesionInvalidaError();
    }

    return contenido.sub;
  }

  private async firmar(usuarioId: number, tipo: TipoToken): Promise<string> {
    return this.jwt.signAsync(
      { sub: usuarioId, tipo },
      { secret: this.secreto(tipo), expiresIn: this.ttl(tipo) },
    );
  }

  private secreto(tipo: TipoToken): string {
    return tipo === 'access' ? this.configuracion.secretoAccess : this.configuracion.secretoRefresh;
  }

  private ttl(tipo: TipoToken): number {
    return tipo === 'access' ? this.configuracion.ttlAccess : this.configuracion.ttlRefresh;
  }

  private opciones(tipo: TipoToken): CookieOptions {
    return {
      httpOnly: false,
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: tipo === 'refresh' ? '/api/auth' : '/',
      maxAge: this.ttl(tipo) * 1000,
    };
  }
}
