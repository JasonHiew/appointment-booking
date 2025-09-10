import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class AppointmentConfig {
    @PrimaryKey()
    id!: number;

    @Property()
    slotDurationMinutes: number = 30;  // minimum 5

    @Property()
    maxSlotsPerAppointment: number = 1; // 1..5

    @Property({ type: 'json' })
    workingHours!: { day: string; openTime: string; closeTime: string }[];

    @Property({ type: 'json' })
    breaks!: { day: string; start: string; end: string }[];

    @Property({ type: 'json' })
    holidays!: string[];
}
