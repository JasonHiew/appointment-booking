import { Migration } from '@mikro-orm/migrations';

export class Migration20250910175652 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "appointment" drop column "slots_booked";`);

    this.addSql(`alter table "appointment_config" drop column "open_time", drop column "close_time";`);

    this.addSql(`alter table "appointment_config" alter column "holidays" type jsonb using ("holidays"::jsonb);`);
    this.addSql(`alter table "appointment_config" alter column "holidays" set not null;`);
    this.addSql(`alter table "appointment_config" alter column "breaks" type jsonb using ("breaks"::jsonb);`);
    this.addSql(`alter table "appointment_config" alter column "breaks" set not null;`);
    this.addSql(`alter table "appointment_config" rename column "working_days" to "working_hours";`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "appointment" add column "slots_booked" int not null;`);

    this.addSql(`alter table "appointment_config" add column "open_time" varchar(255) not null default '09:00', add column "close_time" varchar(255) not null default '18:00';`);
    this.addSql(`alter table "appointment_config" alter column "breaks" type jsonb using ("breaks"::jsonb);`);
    this.addSql(`alter table "appointment_config" alter column "breaks" drop not null;`);
    this.addSql(`alter table "appointment_config" alter column "holidays" type jsonb using ("holidays"::jsonb);`);
    this.addSql(`alter table "appointment_config" alter column "holidays" drop not null;`);
    this.addSql(`alter table "appointment_config" rename column "working_hours" to "working_days";`);
  }

}
