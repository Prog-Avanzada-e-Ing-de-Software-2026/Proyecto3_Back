import { beforeAll, describe, expect, it } from 'vitest';
import { initOrmMetadata } from '../../../../../test/support/orm-metadata.js';
import { Alumno } from '../../../alumnos/domain/entities/alumno.entity.js';
import { Profesor } from '../entities/profesor.entity.js';
import { DeactivateProfesorDomainService } from './deactivate-profesor.domain-service.js';

beforeAll(initOrmMetadata);

describe('DeactivateProfesorDomainService', () => {
  it('[PROF-BAJA-01] [HU-21] [RN-27] desasigna únicamente a sus alumnos sin alterar su estado ni auditoría', () => {
    const profesor = Object.assign(new Profesor(), { id: 1 });
    const otroProfesor = Object.assign(new Profesor(), { id: 2 });
    const fecha = new Date('2026-01-01T00:00:00Z');
    const auditoria = {
      createdAt: fecha,
      createdById: 1,
      updatedAt: fecha,
      updatedById: 2,
      deletedAt: fecha,
      deletedById: 2,
    };
    const activo = Object.assign(new Alumno(), { profesorAsignado: profesor });
    const inactivo = Object.assign(new Alumno(), {
      activo: false,
      profesorAsignado: profesor,
      ...auditoria,
    });
    const ajeno = Object.assign(new Alumno(), {
      profesorAsignado: otroProfesor,
    });

    expect(
      DeactivateProfesorDomainService.ejecutar(profesor, [
        activo,
        inactivo,
        ajeno,
      ]),
    ).toEqual([activo, inactivo]);
    expect(profesor).toMatchObject({
      activo: false,
      deletedAt: null,
      updatedAt: null,
    });
    expect(activo).toMatchObject({
      profesorAsignado: null,
      activo: true,
      updatedAt: null,
      deletedAt: null,
    });
    expect(inactivo).toMatchObject({
      profesorAsignado: null,
      activo: false,
      ...auditoria,
    });
    expect(ajeno.profesorAsignado).toBe(otroProfesor);
  });

  it('[PROF-BAJA-01] [HU-21] permite dar de baja a un profesor sin alumnos', () => {
    const profesor = new Profesor();

    expect(DeactivateProfesorDomainService.ejecutar(profesor, [])).toEqual([]);
    expect(profesor.estaActivo()).toBe(false);
  });

  it('[RN-27] no desasigna alumnos si el profesor ya está dado de baja', () => {
    const profesor = Object.assign(new Profesor(), { id: 1, activo: false });
    const alumno = Object.assign(new Alumno(), { profesorAsignado: profesor });

    expect(() =>
      DeactivateProfesorDomainService.ejecutar(profesor, [alumno]),
    ).toThrow('El profesor ya está dado de baja.');
    expect(alumno.profesorAsignado).toBe(profesor);
  });
});
