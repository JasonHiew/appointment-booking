import { Migration } from '@mikro-orm/migrations';

export class Migration20250910123203 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table "appointment" ("uuid" varchar(255) not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "title" varchar(255) not null, constraint "appointment_pkey" primary key ("uuid"));`);
  }

}
