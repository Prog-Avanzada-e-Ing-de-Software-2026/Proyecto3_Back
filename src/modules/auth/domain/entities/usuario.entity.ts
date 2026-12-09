import {
  Check,
  Entity,
  ManyToOne,
  PrimaryKey,
  Property,
  Unique,
} from '@mikro-orm/decorators/legacy';
import { ErrorSemantico } from '../../../../common/domain/errors/error-semantico.js';
import {
  normalizarTextoObligatorio,
  normalizarEmail,
} from '../../../../common/domain/validaciones.js';
import type { Permiso } from './permiso.entity.js';
import { Rol } from './rol.entity.js';
import type { CrearUsuarioInput } from './usuario.input.js';

/**
 * Identidad de acceso. El estado activo se deriva de la baja lógica y los
 * permisos efectivos de su rol; ninguno de los dos se persiste.
 */
@Entity({ tableName: 'usuario' })
@Check({
  name: 'usuario_token_restauracion_par_check',
  expression:
    '(token_restauracion_hash IS NULL) = (token_restauracion_vence_en IS NULL)',
})
@Unique({
  name: 'usuario_token_restauracion_hash_unique',
  properties: ['tokenRestauracionHash'],
  where: 'token_restauracion_hash IS NOT NULL',
})
export class Usuario {
  @PrimaryKey({ type: 'integer' })
  id!: number;

  @Property({ type: 'text', unique: true })
  email!: string;

  @Property({ type: 'text' })
  passwordHash!: string;

  @Property({ type: 'text', nullable: true, hidden: true })
  tokenRestauracionHash: string | null = null;

  @Property({ columnType: 'timestamptz', nullable: true, hidden: true })
  tokenRestauracionVenceEn: Date | null = null;

  @ManyToOne(() => Rol, {
    fieldName: 'rol_id',
    deleteRule: 'restrict',
  })
  rol!: Rol;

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

  static crear(datos: CrearUsuarioInput): Usuario {
    if (datos.rol === undefined || datos.rol === null) {
      throw new ErrorSemantico(
        'entrada_invalida',
        'ROL_REQUERIDO',
        'El usuario requiere un rol.',
      );
    }

    const usuario = new Usuario();
    usuario.email = normalizarEmail(datos.email);
    usuario.passwordHash = normalizarTextoObligatorio(
      datos.passwordHash,
      'CREDENCIAL',
    );
    usuario.rol = datos.rol;

    return usuario;
  }

  estaActivo(): boolean {
    return this.deletedAt === null;
  }

  emitirRestauracion(tokenHash: string, venceEn: Date): void {
    this.tokenRestauracionHash = tokenHash;
    this.tokenRestauracionVenceEn = venceEn;
  }

  tieneRestauracionVigente(tokenHash: string, momento: Date): boolean {
    return (
      this.tokenRestauracionHash === tokenHash &&
      this.tokenRestauracionVenceEn !== null &&
      this.tokenRestauracionVenceEn > momento
    );
  }

  restaurarContrasena(passwordHash: string): void {
    this.passwordHash = normalizarTextoObligatorio(passwordHash, 'CREDENCIAL');
    this.tokenRestauracionHash = null;
    this.tokenRestauracionVenceEn = null;
  }

  permisosEfectivos(): Permiso[] {
    return this.rol.permisos
      .getItems()
      .filter((permiso) => permiso.estaActivo());
  }

  get rolId(): number {
    return this.rol.id;
  }
}
