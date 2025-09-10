import { defineConfig } from '@mikro-orm/postgresql';
import { Appointment } from './entities/Appointment';
import { AppointmentConfig } from './entities/AppointmentConfig';
import configuration from './config/configuration';

const config = configuration();

export default defineConfig({
    dbName: config.database?.name,
    user: config.database?.user,
    password: config.database.password,
    host: config.database.host,
    port: config.database.port,
    entities: [Appointment, AppointmentConfig],
    debug: true,
})
