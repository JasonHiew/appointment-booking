import { Migration } from '@mikro-orm/migrations';

export class Migration20250910145656 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table "appointment_config" ("id" serial primary key, "slot_duration_minutes" int not null default 30, "max_slots_per_appointment" int not null default 1, "open_time" varchar(255) not null default '09:00', "close_time" varchar(255) not null default '18:00', "working_days" jsonb not null, "holidays" jsonb null, "breaks" jsonb null);`);

    this.addSql(`alter table "appointment" add column "start_time" timestamptz not null, add column "duration" int not null, add column "slots_booked" int not null;`);
    this.addSql(`create index "appointment_start_time_index" on "appointment" ("start_time");`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "appointment_config" cascade;`);

    this.addSql(`drop index "appointment_start_time_index";`);
    this.addSql(`alter table "appointment" drop column "start_time", drop column "duration", drop column "slots_booked";`);
  }

}
