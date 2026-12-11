import { Collection } from '@mikro-orm/core';
import {
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryKey,
  Property,
} from '@mikro-orm/decorators/legacy';
import type { ActorConPerfil } from '../../../../common/domain/perfiles/actor-con-perfil.type.js';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import {
  exigirFechaCalendario,
  exigirMomento,
  normalizarTextoObligatorio,
} from '../../../../common/domain/validaciones.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
// oxlint-disable-next-line import/no-cycle -- el profesor declara la colección inversa de solo lectura sobre esta relación.
import { Profesor } from '../../../profesores/domain/entities/profesor.entity.js';
// oxlint-disable-next-line import/no-cycle -- los planes y entrenamientos declaran el lado propietario de la relación.
import { Plan } from '../../../planes/domain/entities/plan.entity.js';
// oxlint-disable-next-line import/no-cycle -- los planes y entrenamientos declaran el lado propietario de la relación.
import { Entrenamiento } from '../../../entrenamientos/domain/entities/entrenamiento.entity.js';
import type { CrearAlumnoInput, DatosAlumnoInput } from './alumno.input.js';

/**
 * Perfil de alumno. Su identidad de acceso vive en `Usuario`; el estado activo
 * es un atributo del dominio que se mantiene coherente con la baja lógica.
 */
@Entity({ tableName: 'alumno' })
@Index({
  name: 'alumno_profesor_asignado_index',
  properties: ['profesorAsignado'],
})
export class Alumno {
  @PrimaryKey({ type: 'integer' })
  id!: number;

  @Property({ type: 'text' })
  nombre!: string;

  @Property({ columnType: 'date' })
  fechaNacimiento!: string;

  @Property({ type: 'text', unique: true })
  numeroDocumento!: string;

  @Property({ type: 'text' })
  numeroTelefono!: string;

  @Property({ columnType: 'timestamptz' })
  fechaIngreso!: Date;

  @Property({ type: 'text', nullable: true })
  observaciones: string | null = null;

  @Property({ type: 'boolean', default: true })
  activo: boolean = true;

  @ManyToOne({
    entity: () => Profesor,
    fieldName: 'profesor_asignado_id',
    nullable: true,
    deleteRule: 'restrict',
  })
  profesorAsignado: Profesor | null = null;

  @OneToOne(() => Usuario, {
    fieldName: 'usuario_id',
    owner: true,
    deleteRule: 'restrict',
    // La baja de la cuenta no debe ocultar el perfil al consultar al Alumno.
    filters: { bajaLogica: false },
  })
  usuario!: Usuario;

  @OneToMany(() => Plan, (plan) => plan.alumno)
  planes = new Collection<Plan>(this);

  @OneToMany(() => Entrenamiento, (entrenamiento) => entrenamiento.alumno)
  entrenamientos = new Collection<Entrenamiento>(this);

  @Property({ columnType: 'timestamptz' })
  createdAt!: Date;

  @Property({ columnType: 'integer', nullable: true })
  createdById: number | null = null;

  @Property({ columnType: 'timestamptz', nullable: true })
  updatedAt: Date | null = null;

  @Property({ columnType: 'integer', nullable: true })
  updatedById: number | null = null;

  @Property({ columnType: 'timestamptz', nullable: true })
  deletedAt: Date | null = null;

  @Property({ columnType: 'integer', nullable: true })
  deletedById: number | null = null;

  static crear(datos: CrearAlumnoInput): Alumno {
    if (datos.usuario === undefined || datos.usuario === null) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'USUARIO_REQUERIDO',
        'El alumno requiere un usuario.',
      );
    }

    const alumno = new Alumno();

    // Reutiliza el comportamiento de edición para centralizar
    // las validaciones de los datos personales del alumno.
    alumno.modificarDatos(datos);
    alumno.activo = true;
    if (datos.profesorAsignado) {
      alumno.asignarProfesor(datos.profesorAsignado);
    }
    alumno.usuario = datos.usuario;

    return alumno;
  }

  /**
   * Centraliza la validación y modificación de los datos
   * personales del alumno, reutilizando el mismo comportamiento
   * de dominio tanto en el alta como en la edición.
   */
  modificarDatos(datos: DatosAlumnoInput): void {
    const nombre = normalizarTextoObligatorio(datos.nombre, 'NOMBRE');
    const fechaNacimiento = exigirFechaCalendario(
      datos.fechaNacimiento,
      'FECHA_NACIMIENTO',
    );
    const numeroDocumento = normalizarTextoObligatorio(
      datos.numeroDocumento,
      'NUMERO_DOCUMENTO',
    );
    const numeroTelefono = normalizarTextoObligatorio(
      datos.numeroTelefono,
      'NUMERO_TELEFONO',
    );
    const fechaIngreso = exigirMomento(datos.fechaIngreso);

    this.nombre = nombre;
    this.fechaNacimiento = fechaNacimiento;
    this.numeroDocumento = numeroDocumento;
    this.numeroTelefono = numeroTelefono;
    this.fechaIngreso = fechaIngreso;
    if (datos.observaciones !== undefined) {
      this.observaciones = datos.observaciones;
    }
  }

  estaActivo(): boolean {
    return this.activo;
  }

  puedeRegistrarEntrenamiento(): boolean {
    return this.estaActivo();
  }

  estaAsignadoA(profesorId: number): boolean {
    return this.profesorAsignado?.id === profesorId;
  }

  asignarProfesor(profesor: Profesor): void {
    if (!this.estaActivo()) {
      throw new ErrorSemantico(
        'conflicto',
        'ALUMNO_INACTIVO',
        'El alumno no está activo.',
      );
    }

    profesor.asegurarPuedeRecibirAlumnos();
    this.profesorAsignado = profesor;
  }

  desasignarProfesor(): void {
    this.profesorAsignado = null;
  }

  /**
   * Solo el profesor asignado al alumno puede crear, modificar o eliminar su
   * plan. Decisión pura del dominio; la aplicación traduce el rechazo a HTTP.
   */
  puedeAlterarPlan(profesor: Profesor): boolean {
    return this.estaAsignadoA(profesor.id);
  }

  /**
   * Elegibilidad para recibir un plan de `profesorId`: activo, no dado de baja
   * lógica y asignado a ese profesor. El caso de uso traduce el resultado al
   * error semántico correspondiente.
   */
  elegibilidadParaPlan(profesorId: number): 'ok' | 'no_activo' | 'no_asignado' {
    if (!this.estaActivo()) return 'no_activo';
    if (!this.estaAsignadoA(profesorId)) return 'no_asignado';
    return 'ok';
  }

  /** Predicado compartido (RN-35): alumno titular o profesor asignado. */
  puedeSerConsultadoPor(actor: ActorConPerfil): boolean {
    if (actor.tipo === 'alumno') return this.id === actor.id;
    return this.estaAsignadoA(actor.id);
  }
  darDeBaja(): void {
    this.asegurarPuedeDarseDeBaja();
    this.activo = false;
  }

  asegurarPuedeDarseDeBaja(): void {
    if (!this.estaActivo()) {
      throw new ErrorSemantico(
        'conflicto',
        'ALUMNO_YA_DADO_DE_BAJA',
        'El alumno ya está dado de baja.',
      );
    }
  }

  reactivar(): void {
    if (this.estaActivo()) {
      throw new ErrorSemantico(
        'conflicto',
        'ALUMNO_ACTIVO',
        'El alumno no está dado de baja.',
      );
    }

    if (this.profesorAsignado !== null && !this.profesorAsignado.estaActivo()) {
      this.desasignarProfesor();
    }

    this.activo = true;
  }

  get usuarioId(): number {
    return this.usuario.id;
  }

  get profesorAsignadoId(): number | null {
    return this.profesorAsignado?.id ?? null;
  }
}
