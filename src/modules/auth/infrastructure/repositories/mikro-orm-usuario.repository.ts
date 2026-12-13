import { Injectable } from '@nestjs/common';
import { FlushMode, LockMode, TransactionContext } from '@mikro-orm/core';
import type { FilterQuery } from '@mikro-orm/core';
import { InjectRepository } from '@mikro-orm/nestjs';
import { Transactional } from '@mikro-orm/decorators/legacy';
import type { EntityRepository } from '@mikro-orm/postgresql';
import { Rol } from '../../domain/entities/rol.entity.js';
import { Usuario } from '../../domain/entities/usuario.entity.js';
import type { IUsuarioRepository } from '../../domain/interfaces/usuario.repository.interface.js';

const RESTAURACION_LOG_CONTEXT = { enabled: false };

/**
 * Adaptador MikroORM del puerto de `Usuario`.
 *
 * Las lecturas habituales aplican el filtro de baja lógica del ORM. Cargan el
 * rol con sus permisos para que las reglas de acceso puedan evaluarse fuera de
 * la unidad de trabajo.
 */
@Injectable()
export class MikroOrmUsuarioRepository implements IUsuarioRepository {
  constructor(
    @InjectRepository(Usuario)
    private readonly repositorio: EntityRepository<Usuario>,
  ) {}

  @Transactional({
    context: (self: MikroOrmUsuarioRepository) => self.repositorio,
  })
  async save(usuario: Usuario): Promise<void> {
    this.repositorio.getEntityManager().persist(usuario);
  }

  async findByEmail(email: string): Promise<Usuario | null> {
    return this.repositorio.findOne(
      { email },
      { populate: ['rol', 'rol.permisos'] },
    );
  }

  async findByEmailIncluyendoBaja(email: string): Promise<Usuario | null> {
    return this.repositorio.findOne(
      { email },
      { populate: ['rol', 'rol.permisos'], filters: false },
    );
  }

  async findById(id: number, lecturaAislada = false): Promise<Usuario | null> {
    return this.repositorio.findOne(
      { id },
      {
        populate: ['rol', 'rol.permisos'],
        ...(lecturaAislada && {
          disableIdentityMap: true,
          flushMode: FlushMode.COMMIT,
        }),
      },
    );
  }

  findByIdIncluyendoBaja(
    id: number,
    lecturaAislada = false,
  ): Promise<Usuario | null> {
    return this.repositorio.findOne(id, {
      filters: false,
      disableIdentityMap: true,
      ...(lecturaAislada && { flushMode: FlushMode.COMMIT }),
    });
  }

  async issuePasswordReset(
    email: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<string | null> {
    return this.protectResetDetails(() =>
      this.withLockedResetAccount({ email }, null, (usuario) => {
        usuario.emitirRestauracion(tokenHash, expiresAt);
        return usuario.email;
      }),
    );
  }

  async canConfirmPasswordReset(tokenHash: string): Promise<boolean> {
    return this.protectResetDetails(async () => {
      const total = await this.repositorio.count(
        {
          tokenRestauracionHash: tokenHash,
          tokenRestauracionVenceEn: { $gt: new Date(Date.now()) },
          rol: { deletedAt: null },
        },
        {
          loggerContext: RESTAURACION_LOG_CONTEXT,
          flushMode: FlushMode.COMMIT,
        },
      );

      return total !== 0;
    });
  }

  async confirmPasswordReset(
    tokenHash: string,
    apply: (usuario: Usuario, momento: Date) => void,
  ): Promise<boolean> {
    return this.protectResetDetails(() =>
      this.withLockedResetAccount(
        { tokenRestauracionHash: tokenHash },
        false,
        (usuario) => {
          const momento = new Date(Date.now());
          if (!usuario.tieneRestauracionVigente(tokenHash, momento)) {
            return false;
          }

          apply(usuario, momento);
          return true;
        },
      ),
    );
  }

  @Transactional({
    context: (self: MikroOrmUsuarioRepository) => self.repositorio,
    propagation: 'requires_new',
    clear: true,
    flushMode: FlushMode.COMMIT,
    loggerContext: RESTAURACION_LOG_CONTEXT,
  })
  private async withLockedResetAccount<T>(
    criterio: FilterQuery<Usuario>,
    inhabilitado: T,
    apply: (usuario: Usuario) => T,
  ): Promise<T> {
    // El contexto de la transacción también es explícito para repositorios que usan un fork sin RequestContext.
    const em = TransactionContext.getEntityManager(
      this.repositorio.getEntityManager().name,
    );
    if (em === undefined) {
      throw new Error('Falta el contexto transaccional de restauración.');
    }

    // Ambos comandos toman primero Usuario y después Rol; las lecturas de Rol no se bloquean entre sí.
    const usuario = await em.findOne(Usuario, criterio, {
      lockMode: LockMode.PESSIMISTIC_WRITE,
    });
    if (usuario === null || !usuario.estaActivo()) {
      return inhabilitado;
    }

    const rol = await em.findOne(Rol, usuario.rolId, {
      lockMode: LockMode.PESSIMISTIC_READ,
    });
    if (rol === null || !rol.estaActivo()) {
      return inhabilitado;
    }

    return apply(usuario);
  }

  private async protectResetDetails<T>(
    operation: () => Promise<T>,
  ): Promise<T> {
    try {
      return await operation();
    } catch {
      // Una excepción del driver puede contener parámetros SQL o la fila rechazada.
      throw new Error('No se pudo persistir la restauración de contraseña.');
    }
  }
}
