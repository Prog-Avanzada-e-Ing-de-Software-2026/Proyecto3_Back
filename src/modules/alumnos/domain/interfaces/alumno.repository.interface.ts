import type { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import type { EstadoCuentaParaBaja } from '../../../../common/domain/perfiles/estado-perfil-para-baja.js';
import type { EstadoAlumnoParaBajaHelper } from '../../application/helpers/estado-alumno-para-baja.helper.js';
import type { EstadoProfesorParaAltaAlumno } from '../../application/helpers/estado-profesor-para-alta-alumno.helper.js';
import type { EstadoReactivacionAlumno } from '../../application/helpers/estado-alumno-para-reactivacion.helper.js';
import type { EstadoAlumnoParaAsignacion } from '../../application/helpers/estado-alumno-para-asignacion.helper.js';
import type { Page } from '../../../../common/application/pagination/page.interface.js';
import type { Alumno } from '../entities/alumno.entity.js';
import type { BuscarAlumnosAsignadosQuery } from './alumnos-asignados.query.interface.js';
import type { AlumnoNominaData } from './alumno-nomina-data.interface.js';
import type { ListAlumnosNominaQuery } from './list-alumnos-nomina.query.interface.js';

export type ResultadoPersistenciaAltaAlumno =
  'creado' | 'profesor_no_encontrado' | 'profesor_estado_modificado';

export interface IAlumnoRepository {
  existsByNumeroDocumentoIncluyendoBaja(
    numeroDocumento: string,
    excluirAlumnoId?: number,
  ): Promise<boolean>;
  createWithUsuario(
    alumno: Alumno,
    esperado: EstadoProfesorParaAltaAlumno,
  ): Promise<ResultadoPersistenciaAltaAlumno>;

  updateWithUsuario(
    alumno: Alumno,
    email: string,
    actualizarFechaIngreso: boolean,
    actualizarObservaciones: boolean,
  ): Promise<boolean>;

  /**
   * Lectura aislada del perfil, incluso si está dado de baja: no entra en la
   * unidad de trabajo de la petición ni provoca autoflush antes de la escritura
   * transaccional.
   */
  findByIdIncluyendoBajaAislado(id: number): Promise<Alumno | null>;

  /** Variante de la lectura aislada que carga el Profesor asignado. */
  findByIdIncluyendoBajaAisladoConProfesor(id: number): Promise<Alumno | null>;

  assignProfesor(
    alumno: Alumno,
    esperado: EstadoAlumnoParaAsignacion,
  ): Promise<boolean>;

  findAllAsignadosIncluyendoBaja(profesorId: number): Promise<Alumno[]>;

  // False si cambió el estado leído y no se guardó nada.
  deactivateWithUsuario(
    alumno: Alumno,
    usuario: Usuario,
    esperado: {
      alumno: EstadoAlumnoParaBajaHelper;
      usuario: EstadoCuentaParaBaja;
    },
  ): Promise<boolean>;

  reactivateWithUsuario(
    alumno: Alumno,
    usuario: Usuario,
    esperado: EstadoReactivacionAlumno,
  ): Promise<boolean>;

  findById(alumnoId: number): Promise<Alumno | null>;
  listarAsignados(query: BuscarAlumnosAsignadosQuery): Promise<Page<Alumno>>;
  listAlumnosNomina(query: ListAlumnosNominaQuery): Promise<{
    items: AlumnoNominaData[];
    total: number;
  }>;
  /** Incluye los alumnos dados de baja; el nombre lo declara explícito. */
  findByIdIncluyendoBaja(
    alumnoId: number,
    refrescar?: boolean,
  ): Promise<Alumno | null>;
  /** Carga el profesor asignado, si existe. Las colecciones de planes y entrenamientos quedan sin cargar. */
  findActivoByUsuarioId(usuarioId: number): Promise<Alumno | null>;
}
