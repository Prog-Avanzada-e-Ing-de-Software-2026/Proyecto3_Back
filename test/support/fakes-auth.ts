import type { Permiso } from '../../src/modules/auth/domain/entities/permiso.entity.js';
import type { Rol } from '../../src/modules/auth/domain/entities/rol.entity.js';
import { Usuario } from '../../src/modules/auth/domain/entities/usuario.entity.js';
import type { IPermisoRepository } from '../../src/modules/auth/domain/interfaces/permiso.repository.interface.js';
import type { IRolRepository } from '../../src/modules/auth/domain/interfaces/rol.repository.interface.js';
import type { IUsuarioRepository } from '../../src/modules/auth/domain/interfaces/usuario.repository.interface.js';

/**
 * Dobles en memoria de los puertos de `auth`.
 *
 * Las pruebas de aplicación necesitan el puerto completo aunque cada caso use
 * una parte: así un método nuevo en el puerto no obliga a tocar cada spec.
 */
export class PermisoRepositoryFalso implements IPermisoRepository {
  readonly guardados: Permiso[] = [];
  private proximoId = 1;

  async save(permiso: Permiso): Promise<void> {
    if (permiso.id === undefined) {
      permiso.id = this.proximoId++;
    }

    this.guardados.push(permiso);
  }

  async findByNombre(nombre: string): Promise<Permiso | null> {
    return (
      this.guardados.find(
        (permiso) => permiso.nombre.toLowerCase() === nombre.toLowerCase(),
      ) ?? null
    );
  }

  async findById(id: number): Promise<Permiso | null> {
    return this.guardados.find((permiso) => permiso.id === id) ?? null;
  }

  async findAll(): Promise<Permiso[]> {
    return [...this.guardados];
  }

  async existeNombre(nombre: string, exceptoId?: number): Promise<boolean> {
    return this.guardados.some(
      (permiso) =>
        permiso.nombre.toLowerCase() === nombre.toLowerCase() &&
        (exceptoId === undefined || permiso.id !== exceptoId),
    );
  }

  precargar(...permisos: Permiso[]): void {
    this.guardados.push(...permisos);

    for (const permiso of permisos) {
      if (typeof permiso.id === 'number') {
        this.proximoId = Math.max(this.proximoId, permiso.id + 1);
      }
    }
  }
}

export class RolRepositoryFalso implements IRolRepository {
  readonly guardados: Rol[] = [];
  private proximoId = 1;

  async save(rol: Rol): Promise<void> {
    if (rol.id === undefined) {
      rol.id = this.proximoId++;
    }

    this.guardados.push(rol);
  }

  async findByNombre(nombre: string): Promise<Rol | null> {
    return (
      this.guardados.find(
        (rol) => rol.nombre.toLowerCase() === nombre.toLowerCase(),
      ) ?? null
    );
  }

  async findById(id: number): Promise<Rol | null> {
    return this.guardados.find((rol) => rol.id === id) ?? null;
  }

  async findAll(): Promise<Rol[]> {
    return [...this.guardados];
  }

  async existeNombre(nombre: string, exceptoId?: number): Promise<boolean> {
    return this.guardados.some(
      (rol) =>
        rol.nombre.toLowerCase() === nombre.toLowerCase() &&
        (exceptoId === undefined || rol.id !== exceptoId),
    );
  }

  precargar(...roles: Rol[]): void {
    this.guardados.push(...roles);

    for (const rol of roles) {
      if (typeof rol.id === 'number') {
        this.proximoId = Math.max(this.proximoId, rol.id + 1);
      }
    }
  }
}

export class UsuarioRepositoryFalso implements IUsuarioRepository {
  private readonly usuarios: Usuario[];

  constructor(usuarios: Usuario[] = []) {
    this.usuarios = [...usuarios];
  }

  precargar(...usuarios: Usuario[]): void {
    this.usuarios.push(...usuarios);
  }

  async save(usuario: Usuario): Promise<void> {
    if (usuario.id === undefined) {
      usuario.id = this.usuarios.length + 1;
    }

    this.usuarios.push(usuario);
  }

  async findByEmail(email: string): Promise<Usuario | null> {
    return (
      this.usuarios.find(
        (usuario) => usuario.email === email && usuario.estaActivo(),
      ) ?? null
    );
  }

  async findByEmailIncluyendoBaja(email: string): Promise<Usuario | null> {
    return this.usuarios.find((usuario) => usuario.email === email) ?? null;
  }

  async findById(id: number): Promise<Usuario | null> {
    return (
      this.usuarios.find(
        (usuario) => usuario.id === id && usuario.estaActivo(),
      ) ?? null
    );
  }

  async findByIdIncluyendoBaja(id: number): Promise<Usuario | null> {
    return this.usuarios.find((usuario) => usuario.id === id) ?? null;
  }

  async issuePasswordReset(
    email: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<string | null> {
    const usuario = this.usuarios.find(
      (cuenta) =>
        cuenta.email === email &&
        cuenta.estaActivo() &&
        cuenta.rol.estaActivo(),
    );
    if (usuario === undefined) {
      return null;
    }
    if (
      this.usuarios.some(
        (cuenta) =>
          cuenta !== usuario && cuenta.tokenRestauracionHash === tokenHash,
      )
    ) {
      throw new Error('No se pudo persistir la restauración de contraseña.');
    }

    usuario.emitirRestauracion(tokenHash, expiresAt);
    return usuario.email;
  }

  async canConfirmPasswordReset(tokenHash: string): Promise<boolean> {
    return (
      this.findEligibleReset(tokenHash, new Date(Date.now())) !== undefined
    );
  }

  async confirmPasswordReset(
    tokenHash: string,
    apply: (usuario: Usuario, momento: Date) => void,
  ): Promise<boolean> {
    const momento = new Date(Date.now());
    const usuario = this.findEligibleReset(tokenHash, momento);
    if (usuario === undefined) {
      return false;
    }

    const candidato = Object.assign(new Usuario(), usuario);
    apply(candidato, momento);
    Object.assign(usuario, candidato);
    return true;
  }

  private findEligibleReset(
    tokenHash: string,
    momento: Date,
  ): Usuario | undefined {
    return this.usuarios.find(
      (cuenta) =>
        cuenta.estaActivo() &&
        cuenta.rol.estaActivo() &&
        cuenta.tieneRestauracionVigente(tokenHash, momento),
    );
  }
}
