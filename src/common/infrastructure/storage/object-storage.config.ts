export function readObjectStorageConfig(
  // Record representa nombres de variables de entorno y sus valores; los ausentes son undefined.
  // Readonly impide asignar propiedades mediante este parámetro en tiempo de compilación.
  environment: Readonly<Record<string, string | undefined>> = process.env,
) {
  const names = [
    'AWS_ENDPOINT_URL_S3',
    'AWS_ACCESS_KEY_ID',
    'AWS_SECRET_ACCESS_KEY',
    'AWS_REGION',
    'S3_BUCKET',
  ] as const;
  const invalid = names.filter((name) => !environment[name]?.trim());
  const endpoint = environment.AWS_ENDPOINT_URL_S3;
  if (endpoint?.trim()) {
    const url = URL.parse(endpoint);
    if (!url || !['http:', 'https:'].includes(url.protocol)) {
      invalid.push('AWS_ENDPOINT_URL_S3');
    }
  }
  if (invalid.length > 0) {
    throw new Error(
      `Invalid object storage configuration: ${invalid.join(', ')}`,
    );
  }
  return {
    endpoint: environment.AWS_ENDPOINT_URL_S3!,
    accessKeyId: environment.AWS_ACCESS_KEY_ID!,
    secretAccessKey: environment.AWS_SECRET_ACCESS_KEY!,
    region: environment.AWS_REGION!,
    bucket: environment.S3_BUCKET!,
  };
}
