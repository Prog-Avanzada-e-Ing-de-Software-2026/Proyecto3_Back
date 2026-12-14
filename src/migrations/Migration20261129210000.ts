import { Migration } from '@mikro-orm/migrations';

const ASSOCIATIONS = [
  {
    table: 'plan_movilidad',
    owner: 'plan',
    column: 'plan_id',
    bloque: 'movilidad',
  },
  { table: 'plan_core', owner: 'plan', column: 'plan_id', bloque: 'core' },
  {
    table: 'dia_del_plan_ejercicio',
    owner: 'dia_del_plan',
    column: 'dia_del_plan_id',
    bloque: 'fuerza',
  },
] as const;

const MEMBERSHIPS = ASSOCIATIONS.map(
  ({ table, column, bloque }) =>
    `select ejercicio_planificado_id, ${column} as owner_id, '${bloque}' as bloque, '${table}' as tabla from ${table}`,
).join(' union all ');

export class Migration20261129210000 extends Migration {
  override up(): void {
    this.addSql(`do $$ begin
      if exists (select 1 from ejercicio_planificado where
        not ((bloque in ('movilidad', 'core') and plan_id is not null and dia_del_plan_id is null)
          or (bloque = 'fuerza' and dia_del_plan_id is not null and plan_id is null))) then
        raise exception 'Existen pertenencias incompatibles en ejercicio_planificado' using errcode = '23514';
      end if;
    end $$;`);

    for (const { table, owner, column, bloque } of ASSOCIATIONS) {
      this.addSql(`create table ${table} (
        ${column} integer not null references ${owner}(id) on delete cascade,
        ejercicio_planificado_id integer not null references ejercicio_planificado(id) on delete cascade,
        primary key (${column}, ejercicio_planificado_id),
        constraint ${table}_inclusion_unique unique (ejercicio_planificado_id)
      );`);
      this.addSql(`insert into ${table} (${column}, ejercicio_planificado_id)
        select ${column}, id from ejercicio_planificado where bloque = '${bloque}';`);
    }

    // La escritura sin cambio de valor serializa también transacciones con snapshot estable;
    // un bloqueo solo de lectura no evita compartir una inclusión bajo REPEATABLE READ.
    this
      .addSql(`create function check_ejercicio_planificado_membership() returns trigger
      language plpgsql set search_path = public, pg_temp as $$
      begin
        update ejercicio_planificado set orden = orden where id = new.ejercicio_planificado_id;
        if exists (select 1 from (${MEMBERSHIPS}) asociaciones
          where ejercicio_planificado_id = new.ejercicio_planificado_id
          and not (tg_op = 'UPDATE' and tabla = tg_table_name
            and ejercicio_planificado_id = old.ejercicio_planificado_id)) then
          raise exception 'El ejercicio planificado ya pertenece a una colección'
            using errcode = '23505', constraint = 'ejercicio_planificado_membership_unique';
        end if;
        return new;
      end $$;`);
    for (const { table } of ASSOCIATIONS) {
      this.addSql(`create trigger ${table}_membership
        before insert or update on ${table} for each row
        execute function check_ejercicio_planificado_membership();`);
    }

    this.addSql(`alter table ejercicio_planificado
      drop column bloque, drop column plan_id, drop column dia_del_plan_id;`);
  }

  override down(): void {
    this.addSql(`do $$ begin
      if exists (select 1 from ejercicio_planificado e left join (${MEMBERSHIPS}) a
        on a.ejercicio_planificado_id = e.id group by e.id having count(a.ejercicio_planificado_id) <> 1) then
        raise exception 'Existen pertenencias incompatibles para revertir ejercicio_planificado'
          using errcode = '23514';
      end if;
    end $$;`);
    this.addSql(`alter table ejercicio_planificado
      add column bloque text, add column plan_id integer, add column dia_del_plan_id integer;`);
    this.addSql(`update ejercicio_planificado e set bloque = a.bloque,
      plan_id = case when a.bloque <> 'fuerza' then a.owner_id end,
      dia_del_plan_id = case when a.bloque = 'fuerza' then a.owner_id end
      from (${MEMBERSHIPS}) a where a.ejercicio_planificado_id = e.id;`);
    this.addSql(`alter table ejercicio_planificado
      alter column bloque set not null,
      add constraint ejercicio_planificado_bloque_check check (bloque in ('movilidad', 'core', 'fuerza')),
      add constraint ejercicio_planificado_bloque_padre_check check ((plan_id is null) <> (dia_del_plan_id is null)),
      add constraint ejercicio_planificado_plan_id_foreign foreign key (plan_id) references plan(id) on delete cascade,
      add constraint ejercicio_planificado_dia_del_plan_id_foreign foreign key (dia_del_plan_id) references dia_del_plan(id) on delete cascade;`);
    this.addSql(
      `create index ejercicio_planificado_plan_bloque_index on ejercicio_planificado (plan_id, bloque);`,
    );
    this.addSql(
      `create index ejercicio_planificado_dia_del_plan_index on ejercicio_planificado (dia_del_plan_id);`,
    );
    for (const { table } of ASSOCIATIONS) this.addSql(`drop table ${table};`);
    this.addSql(`drop function check_ejercicio_planificado_membership();`);
  }
}
