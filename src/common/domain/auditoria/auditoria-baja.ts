interface AuditoriaEdicion {
  updatedAt: Date | null;
  updatedById: number | null;
}

interface AuditoriaBaja extends AuditoriaEdicion {
  deletedAt: Date | null;
  deletedById: number | null;
}

export function getAuditoriaEdicion({
  updatedAt,
  updatedById,
}: AuditoriaEdicion) {
  return { updatedAt, updatedById };
}

export function getAuditoriaBaja(entidad: AuditoriaBaja) {
  return {
    ...getAuditoriaEdicion(entidad),
    deletedAt: entidad.deletedAt,
    deletedById: entidad.deletedById,
  };
}
