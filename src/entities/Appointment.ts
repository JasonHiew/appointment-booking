import { Entity, Index, Property } from "@mikro-orm/core";

import { CustomBaseEntity } from "./CustomBaseEntity";

@Entity()
@Index({ properties: ['startTime'] }) // Index to reduce query times
export class Appointment extends CustomBaseEntity {
    @Property()
    title!: string;

    // start timestamp of the slot
    @Property()
    startTime!: Date;

    // duration in minutes (usually equal to slot duration * numberOfSlotsBooked)
    @Property()
    duration!: number;

    // how many slots this appointment uses (1..maxSlotsPerAppointment)
    @Property()
    slotsBooked!: number;
}