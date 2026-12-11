import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import type { EntityManager } from '@mikro-orm/postgresql';
import { GlobalExceptionFilter } from '../../src/common/presentation/global-exception.filter.js';
import { crearValidationPipe } from '../../src/common/presentation/validation/validation-pipe.js';
import { AlumnosModule } from '../../src/modules/alumnos/alumnos.module.js';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { AuthModule } from '../../src/modules/auth/auth.module.js';
import { NOMBRES_PERMISO } from '../../src/modules/auth/domain/catalogos.js';
import { Permiso } from '../../src/modules/auth/domain/entities/permiso.entity.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { leerConfiguracionSesion } from '../../src/modules/auth/infrastructure/config/jwt-config.js';
import { CategoriaEjercicio } from '../../src/modules/catalogo/categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import { Ejercicio } from '../../src/modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { ObjetivoPlan } from '../../src/modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { Unidad } from '../../src/modules/catalogo/unidades/domain/entities/unidad.entity.js';
import { EntrenamientosModule } from '../../src/modules/entrenamientos/entrenamientos.module.js';
import { EjercicioRealizado } from '../../src/modules/entrenamientos/domain/entities/ejercicio-realizado.entity.js';
import { Entrenamiento } from '../../src/modules/entrenamientos/domain/entities/entrenamiento.entity.js';
import { Serie } from '../../src/modules/entrenamientos/domain/value-objects/serie.vo.js';
import { Plan } from '../../src/modules/planes/domain/entities/plan.entity.js';
import { PlanesModule } from '../../src/modules/planes/planes.module.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import { ProfesoresModule } from '../../src/modules/profesores/profesores.module.js';
import { fechaHoyArgentina } from '../../src/common/application/tiempo/fecha-hoy-argentina.js';
import type { EntornoPostgres } from './postgres.js';
import { configuracionOrm } from './postgres.js';

/** Instante de auditoría compartido por los fixtures de baja. */
export const ALTA = new Date('2026-01-01T10:00:00Z');

/**
 * Escenario común de las suites de baja de personas.
 *
 * Un profesor con un alumno activo y otro inactivo asignados, un segundo
 * profesor con un alumno propio y un alumno activo sin profesor. El alumno
 * principal conserva un plan vigente, uno histórico y un entrenamiento con
 * ejercicio y serie para verificar la conservación del historial.
 */
export async function crearEscenarioBaja(em: EntityManager) {
  const permiso = (nombre: string) =>
    em.create(Permiso, { nombre, createdAt: ALTA });

  const alumnoEliminar = permiso(NOMBRES_PERMISO.ALUMNO_ELIMINAR);
  const profesorEliminar = permiso(NOMBRES_PERMISO.PROFESOR_ELIMINAR);
  const alumnoConsultar = permiso(NOMBRES_PERMISO.ALUMNO_CONSULTAR);
  const entrenamientoConsultar = permiso(
    NOMBRES_PERMISO.ENTRENAMIENTO_CONSULTAR,
  );
  const entrenamientoCrear = permiso(NOMBRES_PERMISO.ENTRENAMIENTO_CREAR);
  const planConsultar = permiso(NOMBRES_PERMISO.PLAN_CONSULTAR);
  const planCrear = permiso(NOMBRES_PERMISO.PLAN_CREAR);

  const rolAdmin = em.create(Rol, {
    nombre: 'Administrador',
    permisos: [
      alumnoEliminar,
      profesorEliminar,
      permiso(NOMBRES_PERMISO.ALUMNO_ASIGNAR),
      permiso(NOMBRES_PERMISO.ALUMNO_CONSULTAR_NOMINA),
      permiso(NOMBRES_PERMISO.ALUMNO_REACTIVAR),
      permiso(NOMBRES_PERMISO.PROFESOR_CONSULTAR),
      permiso(NOMBRES_PERMISO.PROFESOR_REACTIVAR),
    ],
    createdAt: ALTA,
  });
  const rolProfesor = em.create(Rol, {
    nombre: 'Profesor',
    permisos: [
      alumnoConsultar,
      entrenamientoConsultar,
      planConsultar,
      planCrear,
    ],
    createdAt: ALTA,
  });
  const rolAlumno = em.create(Rol, {
    nombre: 'Alumno',
    permisos: [entrenamientoConsultar, entrenamientoCrear, planConsultar],
    createdAt: ALTA,
  });
  const rolSinPermiso = em.create(Rol, {
    nombre: 'Sin permiso',
    createdAt: ALTA,
  });

  const crearUsuario = (
    nombre: string,
    rol: Rol,
    email = `${nombre}@gym.test`,
  ) => {
    const usuario = Usuario.crear({
      email,
      passwordHash: 'hash',
      rol,
    });
    usuario.createdAt = ALTA;
    em.persist(usuario);
    return usuario;
  };

  const admin = crearUsuario('admin-baja', rolAdmin);
  const otroAdmin = crearUsuario('otro-admin-baja', rolAdmin);

  const crearProfesor = (
    nombre: string,
    documento: string,
    rol: Rol = rolProfesor,
    email = `${nombre}@gym.test`,
  ) => {
    const perfil = Profesor.crear({
      usuario: crearUsuario(nombre, rol, email),
      nombre,
      fechaNacimiento: '1980-01-01',
      numeroDocumento: documento,
      numeroTelefono: '123',
      fechaIngreso: ALTA,
    });
    perfil.createdAt = ALTA;
    em.persist(perfil);
    return perfil;
  };
  const profesor = crearProfesor('Profesor', '100');
  const otroProfesor = crearProfesor('OtroProfesor', '101');
  const profesorSinAlumnos = crearProfesor('ProfesorSinAlumnos', '102');
  const profesorInactivo = crearProfesor('ProfesorInactivo', '103');

  const crearAlumno = (
    nombre: string,
    documento: string,
    asignadoA: Profesor | null = profesor,
    rol: Rol = rolAlumno,
  ) => {
    const perfil = Alumno.crear({
      usuario: crearUsuario(nombre, rol),
      nombre,
      fechaNacimiento: '2000-01-01',
      numeroDocumento: documento,
      numeroTelefono: '456',
      fechaIngreso: ALTA,
      profesorAsignado: asignadoA,
    });
    perfil.createdAt = ALTA;
    em.persist(perfil);
    return perfil;
  };
  const alumno = crearAlumno('Alumno', '200');
  const alumnoInactivo = crearAlumno('AlumnoInactivo', '201');
  const alumnoAjeno = crearAlumno('AlumnoAjeno', '202', otroProfesor);
  const alumnoSinProfesor = crearAlumno('AlumnoSinProfesor', '203', null);
  const alumnoSinPermiso = crearAlumno(
    'AlumnoSinPermiso',
    '204',
    profesor,
    rolSinPermiso,
  );

  const objetivo = em.create(ObjetivoPlan, {
    nombre: 'Fuerza',
    createdAt: ALTA,
  });
  const categoria = em.create(CategoriaEjercicio, {
    nombre: 'General',
    createdAt: ALTA,
  });
  const unidad = em.create(Unidad, { nombre: 'Repeticiones', createdAt: ALTA });
  const crearEjercicio = (nombre: string) =>
    em.create(Ejercicio, {
      nombre,
      categoria,
      unidad,
      foto: null,
      createdAt: ALTA,
    });
  const movilidad = crearEjercicio('Movilidad');
  const core = crearEjercicio('Core');
  const fuerza = crearEjercicio('Sentadilla');

  const hoy = fechaHoyArgentina();
  const desde = sumarDias(hoy, -7);
  const hasta = sumarDias(hoy, 20);
  const planVigente = em.create(Plan, {
    fechaDesde: desde,
    fechaHasta: hasta,
    fechaRegistro: ALTA,
    numeroPlan: 1,
    alumno,
    profesor,
    objetivo,
    createdAt: ALTA,
  });
  const planHistorico = em.create(Plan, {
    fechaDesde: '2025-01-01',
    fechaHasta: '2025-12-31',
    fechaRegistro: ALTA,
    numeroPlan: 2,
    alumno,
    profesor,
    objetivo,
    createdAt: ALTA,
  });
  const entrenamiento = em.create(Entrenamiento, {
    fecha: new Date('2026-04-01T10:00:00Z'),
    comentario: null,
    plan: planVigente,
    alumno,
    createdAt: ALTA,
  });
  const ejercicioRealizado = em.create(EjercicioRealizado, {
    entrenamiento,
    ejercicio: fuerza,
    createdAt: ALTA,
  });
  em.create(Serie, {
    cantidad: 3,
    peso: 40,
    ejercicioRealizado,
    createdAt: ALTA,
  });

  await em.flush();

  const bajaPrevia = {
    deletedAt: ALTA,
    deletedById: admin.id,
    updatedAt: ALTA,
    updatedById: admin.id,
  };
  alumnoInactivo.darDeBaja();
  Object.assign(alumnoInactivo, bajaPrevia);
  profesorInactivo.darDeBaja();
  Object.assign(profesorInactivo, bajaPrevia);
  await em.flush();

  return {
    admin,
    otroAdmin,
    profesor,
    otroProfesor,
    profesorSinAlumnos,
    profesorInactivo,
    alumno,
    alumnoInactivo,
    alumnoAjeno,
    alumnoSinProfesor,
    alumnoSinPermiso,
    objetivo,
    ejercicios: { movilidad, core, fuerza },
    planVigente,
    planHistorico,
    entrenamiento,
    ejercicioRealizado,
    crearProfesor,
    crearAlumno,
  };
}

/** Firma el JWT de acceso como lo haría el login, sin pasar por el hash. */
export async function cookieDe(usuario: Usuario): Promise<string> {
  const { secretoAccess } = leerConfiguracionSesion();
  const jwt = await new JwtService().signAsync(
    { sub: usuario.id, tipo: 'access' },
    { secret: secretoAccess },
  );
  return `access=${jwt}`;
}

export function sumarDias(fecha: string, dias: number): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const resultado = new Date(Date.UTC(anio, mes - 1, dia));
  resultado.setUTCDate(resultado.getUTCDate() + dias);
  return resultado.toISOString().slice(0, 10);
}

/**
 * Inicializa la aplicación NestJS con los módulos que exponen los endpoints
 * usados por las suites de baja. El almacenamiento se configura con valores
 * locales: solo se firman URLs, no se sube ni se lee ningún objeto.
 */
export async function iniciarAplicacionDeBaja(
  entorno: EntornoPostgres,
): Promise<INestApplication> {
  const modulo = await Test.createTestingModule({
    imports: [
      MikroOrmModule.forRoot(
        configuracionOrm(entorno.container, { allowGlobalContext: false }),
      ),
      AuthModule,
      AlumnosModule,
      ProfesoresModule,
      EntrenamientosModule,
      PlanesModule,
    ],
  }).compile();

  const app = modulo.createNestApplication();
  app.use(cookieParser());
  app.useGlobalPipes(crearValidationPipe());
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.setGlobalPrefix('api');
  await app.init();
  return app;
}
