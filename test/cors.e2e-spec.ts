import { Controller, Get } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterEach, describe, expect, it } from 'vitest';
import { buildCorsOptions } from '../src/cors.config.js';

@Controller('api/test')
class CorsTestController {
  @Get()
  get() {
    return { ok: true };
  }
}

describe('CORS (e2e)', () => {
  let app: INestApplication<App> | undefined;

  async function iniciarApp(entorno: NodeJS.ProcessEnv) {
    const module = await Test.createTestingModule({
      controllers: [CorsTestController],
    }).compile();
    app = module.createNestApplication();
    app.enableCors(buildCorsOptions(entorno));
    await app.init();
    return request(app.getHttpServer());
  }

  afterEach(async () => {
    await app?.close();
  });

  it.each([
    'http://localhost:4200',
    'http://127.0.0.1:5173',
    'http://[::1]:3001',
  ])('permite %s en desarrollo sin configurar orígenes', async (origen) => {
    const api = await iniciarApp({});
    await api
      .get('/api/test')
      .set('Origin', origen)
      .expect(200, { ok: true })
      .expect('Access-Control-Allow-Origin', origen)
      .expect('Access-Control-Allow-Credentials', 'true');
  });

  it('permite el preflight de un origen agregado y rechaza los no declarados', async () => {
    const api = await iniciarApp({
      NODE_ENV: 'production',
      CORS_ALLOWED_ORIGINS:
        ' https://app.example.test/, https://admin.example.test:8443 ',
    });
    for (const origen of [
      'https://app.example.test',
      'https://admin.example.test:8443',
    ]) {
      await api
        .options('/api/test')
        .set('Origin', origen)
        .set('Access-Control-Request-Method', 'GET')
        .expect(204)
        .expect('Access-Control-Allow-Origin', origen)
        .expect('Access-Control-Allow-Credentials', 'true')
        .expect('Vary', /Origin/i);
    }

    for (const origen of [
      'http://localhost:4200',
      'https://app.example.test.evil.test',
      'null',
    ]) {
      const response = await api
        .get('/api/test')
        .set('Origin', origen)
        .expect(200);
      expect(response.headers['access-control-allow-origin']).toBeUndefined();
    }
  });

  it('conserva las solicitudes sin Origin y no habilita orígenes por defecto en producción', async () => {
    const api = await iniciarApp({ NODE_ENV: 'production' });
    const sinOrigen = await api.get('/api/test').expect(200, { ok: true });
    const conOrigen = await api
      .get('/api/test')
      .set('Origin', 'https://app.example.test')
      .expect(200, { ok: true });
    expect(sinOrigen.headers['access-control-allow-origin']).toBeUndefined();
    expect(conOrigen.headers['access-control-allow-origin']).toBeUndefined();
  });

  it.each([
    '*',
    'https://*.example.test',
    'https://%2A.example.test',
    'https://app.example.test/path',
    'https://user@app.example.test',
    'no-es-una-url',
  ])('rechaza un origen de configuración inválido: %s', (valor) => {
    expect(() => buildCorsOptions({ CORS_ALLOWED_ORIGINS: valor })).toThrow(
      'CORS_ALLOWED_ORIGINS',
    );
  });
});
