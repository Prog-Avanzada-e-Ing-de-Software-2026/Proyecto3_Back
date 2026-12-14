import { Migration } from '@mikro-orm/migrations';

export class Migration20261203140000 extends Migration {
  override up(): void {
    this.addSql(
      'alter table "usuario" add column "token_restauracion_hash" text null, add column "token_restauracion_vence_en" timestamptz null;',
    );
    this.addSql(
      'alter table "usuario" add constraint "usuario_token_restauracion_par_check" check ((token_restauracion_hash is null) = (token_restauracion_vence_en is null));',
    );
    this.addSql(
      'create unique index "usuario_token_restauracion_hash_unique" on "usuario" ("token_restauracion_hash") where token_restauracion_hash is not null;',
    );
  }

  override down(): void {
    this.addSql('drop index "usuario_token_restauracion_hash_unique";');
    this.addSql(
      'alter table "usuario" drop constraint "usuario_token_restauracion_par_check";',
    );
    this.addSql(
      'alter table "usuario" drop column "token_restauracion_hash", drop column "token_restauracion_vence_en";',
    );
  }
}
