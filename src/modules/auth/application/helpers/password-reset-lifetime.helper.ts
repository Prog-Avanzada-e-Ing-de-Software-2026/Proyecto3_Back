export function formatLifetime(seconds: number): string {
  if (seconds === 1) return '1 segundo';
  if (seconds === 60) return '1 minuto';
  if (seconds % 60 === 0) return `${seconds / 60} minutos`;
  return `${seconds} segundos`;
}
