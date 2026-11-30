import { Migration } from '@mikro-orm/migrations';

export class Migration20261130010000 extends Migration {
  override up(): void {
    this.addSql(
      `alter table "entrenamiento" drop column "nro_semana", drop column "nro_dia_plan";`,
    );
  }

  override down(): void {
    // La relación al plan no permite reconstruir la semana y el día históricos.
    this.addSql(`lock table "entrenamiento" in access exclusive mode;`);
    this.addSql(`do $$ begin
      if exists (select 1 from "entrenamiento") then
        raise exception 'Cannot restore entrenamiento week/day columns while rows exist; restore a backup instead.';
      end if;
    end $$;`);
    this.addSql(
      `alter table "entrenamiento" add column "nro_semana" integer not null, add column "nro_dia_plan" integer not null;`,
    );
  }
}
