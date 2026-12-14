import { randomUUID } from 'node:crypto';
import { CreateBucketCommand, S3Client } from '@aws-sdk/client-s3';
import { GenericContainer, Wait } from 'testcontainers';
import type { StartedTestContainer } from 'testcontainers';

// La imagen de Adobe provee el almacenamiento de prueba y emula la API de S3.
// Testcontainers gestiona el ciclo de vida del contenedor Docker.
const S3MOCK_IMAGE = 'adobe/s3mock:4.12.4';
const S3MOCK_PORT = 9090;
const REGION = 'us-east-1';
const CREDENCIALES = {
  accessKeyId: 's3mock-test',
  secretAccessKey: 's3mock-test-secret',
};

export interface EntornoS3Mock {
  container: StartedTestContainer;
  variables: {
    AWS_ENDPOINT_URL_S3: string;
    AWS_ACCESS_KEY_ID: string;
    AWS_SECRET_ACCESS_KEY: string;
    AWS_REGION: string;
    S3_BUCKET: string;
  };
}

export async function iniciarS3Mock(): Promise<EntornoS3Mock> {
  // S3Mock responde a /favicon.ico cuando el servidor HTTP ya acepta peticiones.
  // Esperar esa respuesta evita intentar crear el bucket mientras arranca.
  const container = await new GenericContainer(S3MOCK_IMAGE)
    .withExposedPorts(S3MOCK_PORT)
    .withWaitStrategy(Wait.forHttp('/favicon.ico', S3MOCK_PORT))
    .start();

  // El SDK se conecta al puerto que Docker asigna en el host, que puede variar en cada arranque.
  const endpoint = `http://${container.getHost()}:${container.getMappedPort(S3MOCK_PORT)}`;
  // Cada suite puede pedir su propio entorno y escribir objetos con las mismas claves.
  const bucket = `pruebas-${randomUUID()}`;
  const client = new S3Client({
    endpoint,
    region: REGION,
    credentials: CREDENCIALES,
    // El bucket va en la ruta para conservar el host del contenedor en las peticiones.
    forcePathStyle: true,
  });

  try {
    await client.send(new CreateBucketCommand({ Bucket: bucket }));
  } catch (error) {
    // La suite todavía no recibió el entorno, así que el helper se encarga de cerrarlo.
    await cerrarS3Mock({ container });
    throw error;
  } finally {
    // Este cliente solo prepara el bucket. El adaptador de Nest abre su propio cliente.
    client.destroy();
  }

  // La suite usa estas variables para configurar el adaptador S3 de la aplicación.
  return {
    container,
    variables: {
      AWS_ENDPOINT_URL_S3: endpoint,
      AWS_ACCESS_KEY_ID: CREDENCIALES.accessKeyId,
      AWS_SECRET_ACCESS_KEY: CREDENCIALES.secretAccessKey,
      AWS_REGION: REGION,
      S3_BUCKET: bucket,
    },
  };
}

export async function cerrarS3Mock({
  container,
}: Pick<EntornoS3Mock, 'container'>): Promise<void> {
  // Espera la parada efectiva antes de terminar el teardown de la suite.
  await container.stop({ timeout: 10_000 });
}
