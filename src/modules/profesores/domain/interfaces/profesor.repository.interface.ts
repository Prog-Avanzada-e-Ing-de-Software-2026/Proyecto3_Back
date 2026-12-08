import type { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import type {
  EstadoCuentaParaBaja,
  EstadoPerfilParaBaja,
} from '../../../../common/domain/perfiles/estado-perfil-para-baja.js';
import type { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import type { EstadoAlumnoParaBaja } from '../../../alumnos/domain/interfaces/estado-alumno-para-baja.js';
import type { Profesor } from '../entities/profesor.entity.js';
import type { ListProfesoresQuery } from './list-profesores.query.js';
import type { ProfesorNominaData } from './profesor-nomina.js';

export interface IProfesorRepository {
  findActivoById(id: number): Promise<Profesor | null>;
  findByIdParaBaja(id: number): Promise<Profesor | null>;

  // False si cambió el estado leído y no se guardó nada.
  deactivateWithUsuarioAndDeasignacion(
    profesor: Profesor,
    usuario: Usuario,
    alumnos: readonly Alumno[],
    esperado: {
      profesor: EstadoPerfilParaBaja;
      usuario: EstadoCuentaParaBaja;
      alumnos: readonly EstadoAlumnoParaBaja[];
    },
  ): Promise<boolean>;

  findByIdIncluyendoBaja(
    id: number,
    refrescar?: boolean,
  ): Promise<Profesor | null>;
  findActivoByUsuarioId(usuarioId: number): Promise<Profesor | null>;
  existsByNumeroDocumentoIncluyendoBaja(
    numeroDocumento: string,
    exceptoId?: number,
  ): Promise<boolean>;
  createWithUsuario(profesor: Profesor): Promise<void>;
  updateWithUsuario(
    profesor: Profesor,
    email: string,
    actualizarFechaIngreso: boolean,
  ): Promise<boolean>;
  reactivateWithUsuario(profesor: Profesor, usuario: Usuario): Promise<void>;
  listProfesores(
    query: ListProfesoresQuery,
  ): Promise<{ items: ProfesorNominaData[]; total: number }>;
  //el repositorio realiza un mapeo inicial, para evitar tener que traer todos los alumnos a fin de obtener su cantidad
}
