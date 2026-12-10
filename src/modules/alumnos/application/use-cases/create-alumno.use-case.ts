import { Inject, Injectable } from '@nestjs/common';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import { exigirActor } from '../../../../common/domain/validaciones.js';
import { CreateUsuarioUseCase } from '../../../auth/application/use-cases/create-usuario.use-case.js';
import { NOMBRES_ROL } from '../../../auth/domain/catalogos.js';
import { FindProfesorByIdIncluyendoBajaUseCase } from '../../../profesores/application/use-cases/find-profesor-by-id-incluyendo-baja.use-case.js';
import { ALUMNO_REPOSITORY } from '../../alumnos.repository-tokens.js';
import { Alumno } from '../../domain/entities/alumno.entity.js';
import { getEstadoProfesorParaAltaAlumno } from '../helpers/estado-profesor-para-alta-alumno.helper.js';
import type { IAlumnoRepository } from '../../domain/interfaces/alumno.repository.interface.js';
import { exigirDocumentoAlumnoDisponible } from '../../domain/services/exigir-documento-alumno-disponible.js';
import type { CreateAlumnoDto } from '../../presentation/dto/create-alumno.dto.js';
import type { AlumnoRegistradoResult } from '../results/alumno-registrado.result.js';

@Injectable()
export class CreateAlumnoUseCase {
  constructor(
    @Inject(ALUMNO_REPOSITORY)
    private readonly alumnos: IAlumnoRepository,
    private readonly crearUsuario: CreateUsuarioUseCase,
    private readonly buscarProfesor: FindProfesorByIdIncluyendoBajaUseCase,
  ) {}

  async execute(
    dto: CreateAlumnoDto,
    actorId: number,
  ): Promise<AlumnoRegistradoResult> {
    const actor = exigirActor(actorId);
    const numeroDocumento = await exigirDocumentoAlumnoDisponible(
      dto.numeroDocumento,
      this.alumnos,
    );
    const profesor = await this.buscarProfesor.execute(dto.profesorId);
    if (profesor === null) {
      throw new ErrorSemantico(
        'no_encontrado',
        'PROFESOR_NO_ENCONTRADO',
        'El profesor no existe.',
      );
    }
    // Corta antes de crear el usuario y hashear la contraseña cuando el
    // profesor no puede recibir alumnos. La invariante se repite en
    // Alumno.crear(), que es su dueño, y ambas comparten el mismo método.
    profesor.asegurarPuedeRecibirAlumnos();
    const esperado = getEstadoProfesorParaAltaAlumno(profesor);

    const usuario = await this.crearUsuario.execute(
      {
        email: dto.email,
        password: numeroDocumento,
        rolNombre: NOMBRES_ROL.ALUMNO,
      },
      actor,
    );
    const alumno = Alumno.crear({
      nombre: dto.nombre,
      numeroDocumento,
      numeroTelefono: dto.numeroTelefono,
      fechaNacimiento: dto.fechaNacimiento,
      fechaIngreso:
        dto.fechaIngreso === undefined
          ? usuario.createdAt
          : new Date(dto.fechaIngreso),
      observaciones: dto.observaciones,
      profesorAsignado: profesor,
      usuario,
    });
    alumno.createdAt = usuario.createdAt;
    alumno.createdById = actor;

    const resultado = await this.alumnos.createWithUsuario(alumno, esperado);
    switch (resultado) {
      case 'profesor_no_encontrado':
        throw new ErrorSemantico(
          'no_encontrado',
          'PROFESOR_NO_ENCONTRADO',
          'El profesor no existe.',
        );
      case 'profesor_estado_modificado':
        throw new ErrorSemantico(
          'conflicto',
          'PROFESOR_INACTIVO',
          'El profesor no está activo.',
        );
      case 'creado':
        return {
          id: alumno.id,
          mensaje: 'El alumno fue registrado correctamente.',
        };
    }
  }
}
