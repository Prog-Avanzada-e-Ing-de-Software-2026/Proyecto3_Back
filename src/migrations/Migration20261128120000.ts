import { Migration } from '@mikro-orm/migrations';

/**
 * Retira los índices que ninguna consulta implementada justifica: el filtro de
 * ejercicios por material o unidad, el de planes por objetivo y la lectura
 * ordenada de los días de un plan.
 */
export class Migration20261128120000 extends Migration {
  override name = 'Migration20261128120000';

  override up(): void | Promise<void> {
    this.addSql(`drop index if exists "ejercicio_material_id_index";`);
    this.addSql(`drop index if exists "ejercicio_unidad_id_index";`);
    this.addSql(`drop index if exists "plan_objetivo_id_index";`);
    this.addSql(`drop index if exists "dia_del_plan_plan_orden_index";`);
  }

  override down(): void | Promise<void> {
    this.addSql(`create index "ejercicio_material_id_index" on "ejercicio" ("material_id");`);
    this.addSql(`create index "ejercicio_unidad_id_index" on "ejercicio" ("unidad_id");`);
    this.addSql(`create index "plan_objetivo_id_index" on "plan" ("objetivo_id");`);
    this.addSql(`create index "dia_del_plan_plan_orden_index" on "dia_del_plan" ("plan_id", "orden");`);
  }
}
