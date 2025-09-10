import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class AppointmentConfig {
    @PrimaryKey()
    id!: number;

    @Property()
    slotDurationMinutes: number = 30;  // minimum 5

    @Property()
    maxSlotsPerAppointment: number = 1; // 1..5

    @Property()
    openTime: string = '09:00'; // "HH:mm"

    @Property()
    closeTime: string = '18:00';

    // stored as array of numbers: [1,2,3,4,5] (Mon–Fri)
    @Property({ type: 'json' })
    workingDays: number[] = [1, 2, 3, 4, 5];

    // optional advanced config
    @Property({ type: 'json', nullable: true })
    holidays?: string[]; // ["2025-12-25", "2025-01-01"]

    @Property({ type: 'json', nullable: true })
    breaks?: { start: string; end: string }[]; // e.g. [{ start: "13:00", end: "14:00" }]
}
