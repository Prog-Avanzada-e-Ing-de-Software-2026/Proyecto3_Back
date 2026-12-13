import { getAuditoriaBaja } from '../auditoria/auditoria-baja.js';

export function getEstadoPerfilParaBaja(
  perfil: Parameters<typeof getAuditoriaBaja>[0] & {
    id: number;
    usuarioId: number;
    activo: boolean;
  },
) {
  return {
    id: perfil.id,
    usuarioId: perfil.usuarioId,
    activo: perfil.activo,
    ...getAuditoriaBaja(perfil),
  };
}

export type EstadoPerfilParaBaja = ReturnType<typeof getEstadoPerfilParaBaja>;
export type EstadoCuentaParaBaja = ReturnType<typeof getAuditoriaBaja>;
