import { Entity, Property } from "@mikro-orm/core";

import { CustomBaseEntity } from "./CustomBaseEntity";

@Entity()
export class Appointment extends CustomBaseEntity {
    @Property()
    title!: string;
}