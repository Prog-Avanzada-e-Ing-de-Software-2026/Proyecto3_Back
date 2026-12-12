import { JwtService } from '@nestjs/jwt';
import { Alumno } from '../../src/modules/alumnos/domain/entities/alumno.entity.js';
import { NOMBRES_PERMISO } from '../../src/modules/auth/domain/catalogos.js';
import { Permiso } from '../../src/modules/auth/domain/entities/permiso.entity.js';
import { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import { leerConfiguracionSesion } from '../../src/modules/auth/infrastructure/config/jwt-config.js';
import { CategoriaEjercicio } from '../../src/modules/catalogo/categorias-ejercicio/domain/entities/categoria-ejercicio.entity.js';
import { Ejercicio } from '../../src/modules/catalogo/ejercicios/domain/entities/ejercicio.entity.js';
import { ObjetivoPlan } from '../../src/modules/catalogo/objetivos-plan/domain/entities/objetivo-plan.entity.js';
import { Unidad } from '../../src/modules/catalogo/unidades/domain/entities/unidad.entity.js';
import { EjercicioRealizado } from '../../src/modules/entrenamientos/domain/entities/ejercicio-realizado.entity.js';
import { Entrenamiento } from '../../src/modules/entrenamientos/domain/entities/entrenamiento.entity.js';
import { Serie } from '../../src/modules/entrenamientos/domain/value-objects/serie.vo.js';
import { Plan } from '../../src/modules/planes/domain/entities/plan.entity.js';
import { Profesor } from '../../src/modules/profesores/domain/entities/profesor.entity.js';
import type { EntornoPostgres } from './postgres.js';
export const alta = new Date('2026-01-01T10:00:00Z');
export const CLAVE_FOTO = 'ejercicios/sentadilla.png';

export async function prepararDatosEntrenamientos(entorno: EntornoPostgres) {
  const em = entorno.orm.em.fork();
  const permiso = em.create(Permiso, {
    nombre: NOMBRES_PERMISO.ENTRENAMIENTO_CONSULTAR,
    createdAt: alta,
  });
  const permisoCatalogo = em.create(Permiso, {
    nombre: NOMBRES_PERMISO.EJERCICIO_CONSULTAR,
    createdAt: alta,
  });
  const permisoCrear = em.create(Permiso, {
    nombre: NOMBRES_PERMISO.ENTRENAMIENTO_CREAR,
    createdAt: alta,
  });
  const permisoConsultarPlan = em.create(Permiso, {
    nombre: NOMBRES_PERMISO.PLAN_CONSULTAR,
    createdAt: alta,
  });
  const rolAlumno = em.create(Rol, {
    nombre: 'Alumno',
    permisos: [permiso, permisoCatalogo, permisoCrear, permisoConsultarPlan],
    createdAt: alta,
  });
  const rolSinPermiso = em.create(Rol, {
    nombre: 'Sin permiso',
    createdAt: alta,
  });
  const crearUsuario = (nombre: string, rol: Rol) => {
    const usuario = Usuario.crear({
      email: `${nombre}@gym.test`,
      passwordHash: 'hash',
      rol,
    });
    usuario.createdAt = alta;
    return usuario;
  };

  const rolProfesor = em.create(Rol, {
    nombre: 'Profesor',
    permisos: [permiso, permisoCrear],
    createdAt: alta,
  });
  const crearProfesor = (nombre: string, numeroDocumento: string) => {
    const perfil = Profesor.crear({
      usuario: crearUsuario(nombre, rolProfesor),
      nombre,
      fechaNacimiento: '1980-01-01',
      numeroDocumento,
      numeroTelefono: '123',
      fechaIngreso: alta,
    });
    perfil.createdAt = alta;
    em.persist(perfil);
    return perfil;
  };
  const profesor = crearProfesor('Profesor', '100');

  const crearAlumno = (
    nombre: string,
    numeroDocumento: string,
    rol = rolAlumno,
  ) => {
    const perfil = Alumno.crear({
      usuario: crearUsuario(nombre, rol),
      nombre,
      fechaNacimiento: '2000-01-01',
      numeroDocumento,
      numeroTelefono: '456',
      fechaIngreso: alta,
    });
    perfil.createdAt = alta;
    em.persist(perfil);
    return perfil;
  };
  const alumno = crearAlumno('Alumno', '200');
  alumno.profesorAsignado = profesor;
  const sinProfesor = crearAlumno('SinProfesor', '201');
  const sinPermiso = crearAlumno('SinPermiso', '202', rolSinPermiso);
  const baja = crearAlumno('Baja', '203');
  baja.profesorAsignado = profesor;

  const objetivo = em.create(ObjetivoPlan, {
    nombre: 'Fuerza',
    createdAt: alta,
  });
  const planPara = (
    titular: Alumno,
    autor = profesor,
    numeroPlan = 1,
    fechaDesde = '2026-01-01',
    fechaHasta = '2026-12-31',
  ) =>
    em.create(Plan, {
      fechaDesde,
      fechaHasta,
      fechaRegistro: alta,
      numeroPlan,
      alumno: titular,
      profesor: autor,
      objetivo,
      createdAt: alta,
    });
  const plan = planPara(alumno);
  const planSinProfesor = planPara(sinProfesor);
  const planBaja = planPara(baja);
  const categoria = em.create(CategoriaEjercicio, {
    nombre: 'Fuerza',
    createdAt: alta,
  });
  const unidad = em.create(Unidad, { nombre: 'Repeticiones', createdAt: alta });
  const crearEjercicio = (nombre: string, foto: string | null = null) =>
    em.create(Ejercicio, { nombre, categoria, unidad, foto, createdAt: alta });
  const ejercicio = crearEjercicio('Sentadilla', CLAVE_FOTO);
  const sinFoto = crearEjercicio('Fondos');
  await em.flush();
  baja.darDeBaja();
  baja.deletedAt = alta;
  baja.deletedById = profesor.usuario.id;
  await em.flush();

  // Cada sesión pertenece al dueño del plan y puede compartir fecha con otra.
  const sesion = (
    fecha: string,
    asociado = plan,
    comentario: string | null = null,
  ) =>
    em.create(Entrenamiento, {
      fecha: new Date(fecha),
      comentario,
      plan: asociado,
      alumno: asociado.alumno,
      createdAt: alta,
    });

  const registrar = (
    entrenamiento: Entrenamiento,
    catalogo: Ejercicio,
    series: { cantidad: number; peso: number | null }[],
  ) => {
    const ejercicioRealizado = em.create(EjercicioRealizado, {
      entrenamiento,
      ejercicio: catalogo,
      createdAt: alta,
    });

    for (const serie of series) {
      em.create(Serie, { ...serie, ejercicioRealizado, createdAt: alta });
    }
  };

  return {
    em,
    profesor,
    alumno,
    sinProfesor,
    sinPermiso,
    baja,
    plan,
    planSinProfesor,
    planBaja,
    ejercicio,
    sinFoto,
    sesion,
    registrar,
    crearProfesor,
    crearAlumno,
    crearEjercicio,
    planPara,
    permisoCrear,
    permisoConsultarPlan,
  };
}

// El JWT de prueba pasa por el guard real. El permiso se resuelve desde PostgreSQL.
export async function cookie(usuario: Usuario): Promise<string> {
  const { secretoAccess } = leerConfiguracionSesion();
  const jwt = await new JwtService().signAsync(
    { sub: usuario.id, tipo: 'access' },
    { secret: secretoAccess },
  );
  return `access=${jwt}`;
}
