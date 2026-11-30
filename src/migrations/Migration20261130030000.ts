import { Migration } from '@mikro-orm/migrations';

export class Migration20261130030000 extends Migration {
  override up(): void {
    this.addSql(`drop index "plan_alumno_numero_index";`);
    this.addSql(`drop index "plan_alumno_fecha_desde_index";`);
    this.addSql(`create index "plan_alumno_id_index" on "plan" ("alumno_id");`);
  }

  override down(): void {
    this.addSql(`drop index "plan_alumno_id_index";`);
    this.addSql(
      `create index "plan_alumno_numero_index" on "plan" ("alumno_id", "numero_plan");`,
    );
    this.addSql(
      `create index "plan_alumno_fecha_desde_index" on "plan" ("alumno_id", "fecha_desde");`,
    );
  }
}
