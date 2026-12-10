import { Collection } from '@mikro-orm/core';
import {
  Entity,
  OneToMany,
  OneToOne,
  PrimaryKey,
  Property,
} from '@mikro-orm/decorators/legacy';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import {
  exigirFechaCalendario,
  exigirMomento,
  normalizarTextoObligatorio,
} from '../../../../common/domain/validaciones.js';
// oxlint-disable-next-line import/no-cycle -- la relación inversa de solo lectura cierra el ciclo del mapeo ORM, no una dependencia de módulo.
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
// oxlint-disable-next-line import/no-cycle -- el plan declara el lado propietario de la relación.
import { Plan } from '../../../planes/domain/entities/plan.entity.js';
import { Usuario } from '../../../auth/domain/entities/usuario.entity.js';
import type {
  CrearProfesorInput,
  DatosProfesorInput,
} from './profesor.input.js';

/**
 * Perfil de profesor. Su identidad de acceso vive en `Usuario`; el estado
 * activo es un atributo del dominio que se mantiene coherente con la baja
 * lógica, y la colección `alumnos` expone la relación inversa de solo lectura.
 */
@Entity({ tableName: 'profesor' })
export class Profesor {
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

  @Property({ type: 'boolean', default: true })
  activo: boolean = true;

  @OneToMany(() => Alumno, (alumno) => alumno.profesorAsignado)
  alumnos = new Collection<Alumno>(this);

  @OneToMany(() => Plan, (plan) => plan.profesor)
  planes = new Collection<Plan>(this);

  @OneToOne(() => Usuario, {
    fieldName: 'usuario_id',
    owner: true,
    deleteRule: 'restrict',
    // La baja de la cuenta no debe ocultar el perfil ni la autoría de sus planes.
    filters: { bajaLogica: false },
  })
  usuario!: Usuario;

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

  static crear(datos: CrearProfesorInput): Profesor {
    if (datos.usuario === undefined || datos.usuario === null) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'USUARIO_REQUERIDO',
        'El profesor requiere un usuario.',
      );
    }

    const profesor = new Profesor();
    profesor.modificarDatos(datos); //se reutiliza la misma validación de datos que para modificar, para no duplicar la lógica
    profesor.activo = true;
    profesor.usuario = datos.usuario;

    return profesor;
  }

  modificarDatos(datos: DatosProfesorInput): void {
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
  }

  estaActivo(): boolean {
    return this.activo;
  }

  asegurarPuedeRecibirAlumnos(): void {
    if (!this.estaActivo() || this.deletedAt !== null) {
      throw new ErrorSemantico(
        'conflicto',
        'PROFESOR_INACTIVO',
        'El profesor no está activo.',
      );
    }
  }

  asegurarPuedeDarseDeBaja(): void {
    if (!this.estaActivo()) {
      throw new ErrorSemantico(
        'conflicto',
        'PROFESOR_YA_DADO_DE_BAJA',
        'El profesor ya está dado de baja.',
      );
    }
  }

  darDeBaja(): void {
    this.asegurarPuedeDarseDeBaja();
    this.activo = false;
  }

  reactivar(): void {
    if (this.estaActivo()) {
      throw new ErrorSemantico(
        'conflicto',
        'PROFESOR_ACTIVO',
        'El profesor no está dado de baja.',
      );
    }

    this.activo = true;
  }

  get usuarioId(): number {
    return this.usuario.id;
  }
}
