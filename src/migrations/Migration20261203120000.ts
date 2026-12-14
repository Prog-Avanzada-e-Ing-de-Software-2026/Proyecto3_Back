import { Migration } from '@mikro-orm/migrations';

/**
 * Alta de planes: comentario opcional y garantías de integridad del agregado
 * frente a altas concurrentes.
 *
 * La numeración por alumno y el no solapamiento de períodos se sostienen en la
 * base además de la transacción de la aplicación. Ambas reglas excluyen los
 * planes dados de baja, por eso el índice y la restricción son parciales.
 */
export class Migration20261203120000 extends Migration {
  override up(): void {
    this.addSql(`alter table "plan" add column "comentario" text null;`);

    this.addSql(`create extension if not exists "btree_gist";`);
    this.addSql(
      `alter table "plan" add constraint "plan_alumno_periodo_exclude"
        exclude using gist (
          "alumno_id" with =,
          daterange("fecha_desde", "fecha_hasta", '[]') with &&
        ) where ("deleted_at" is null);`,
    );
    this.addSql(
      `create unique index "plan_alumno_numero_unique" on "plan" ("alumno_id", "numero_plan") where "deleted_at" is null;`,
    );
  }

  override down(): void {
    this.addSql(`drop index "plan_alumno_numero_unique";`);
    this.addSql(`alter table "plan" drop constraint "plan_alumno_periodo_exclude";`);
    this.addSql(`alter table "plan" drop column "comentario";`);
    // `btree_gist` no se elimina: puede estar en uso por otras restricciones.
  }
}
