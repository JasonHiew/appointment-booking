import { EntityManager } from '@mikro-orm/postgresql';
import {
    BadRequestException,
    HttpException,
    Injectable,
    InternalServerErrorException,
    NotFoundException,
} from '@nestjs/common';
import { DateTime } from 'luxon';
import { Appointment } from 'src/entities/Appointment';
import {
    CreateAppointmentDto,
    DeleteAppointmentDto,
    ListAvailableSlotsDto,
    UpdateAppointmentConfigDto,
} from './dto';
import { AppointmentConfig } from 'src/entities/AppointmentConfig';
import {
    addMinutes,
    DEFAULT_TIMEZONE,
    endOfDay,
    formatTime,
    isWithinBreak,
    startOfDay,
} from 'src/common/utils/date.util';

const DEFAULT_APPOINTMENT_CONFIG = {
    slotDurationMinutes: 30,
    maxSlotsPerAppointment: 1,
    workingHours: [
        { day: 'Monday', openTime: '09:00', closeTime: '18:00' },
        { day: 'Tuesday', openTime: '09:00', closeTime: '18:00' },
        { day: 'Wednesday', openTime: '09:00', closeTime: '18:00' },
        { day: 'Thursday', openTime: '09:00', closeTime: '18:00' },
        { day: 'Friday', openTime: '09:00', closeTime: '16:00' },
    ],
    breaks: [
        { day: 'Monday', start: '12:00', end: '13:00' },
        { day: 'Tuesday', start: '12:00', end: '13:00' },
        { day: 'Wednesday', start: '12:00', end: '13:00' },
        { day: 'Thursday', start: '12:00', end: '13:00' },
        { day: 'Friday', start: '10:00', end: '10:30' },
    ],
    holidays: ['2025-01-01', '2025-12-25'],
};

@Injectable()
export class AppointmentService {
    constructor(private em: EntityManager) { }

    // #region Appointment CRUD
    async createAppointment(createAppointmentDto: CreateAppointmentDto) {
        try {
            console.log({ createAppointmentDto });
            const config = await this.getConfig();
            // Parse the input time in the local timezone
            const inputDateTime = DateTime.fromISO(createAppointmentDto.startTime, { zone: DEFAULT_TIMEZONE });

            // Convert to a proper Date object that will be stored correctly
            const startTime = inputDateTime.toJSDate();

            // Validate appointment
            await this.validateAppointment(createAppointmentDto.startTime, createAppointmentDto.duration, config);

            const appointment = this.em.create(Appointment, {
                ...createAppointmentDto,
                startTime
            });

            await this.em.persistAndFlush(appointment);
            return {
                uuid: appointment.uuid,
                createdAt: DateTime.fromJSDate(appointment.createdAt)
                    .setZone(DEFAULT_TIMEZONE),
                updatedAt: DateTime.fromJSDate(appointment.updatedAt)
                    .setZone(DEFAULT_TIMEZONE),
                title: appointment.title,
                startTime: DateTime.fromJSDate(appointment.startTime)
                    .setZone(DEFAULT_TIMEZONE),
                duration: appointment.duration,
                timezone: DEFAULT_TIMEZONE
            };
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            } else {
                throw new InternalServerErrorException('Error creating appointment');
            }
        }
    }

    async listAppointments() {
        try {
            const appointments = await this.em.find(Appointment, {});

            return appointments.map(appointment => {
                return {
                    uuid: appointment.uuid,
                    createdAt: DateTime.fromJSDate(appointment.createdAt)
                        .setZone(DEFAULT_TIMEZONE),
                    updatedAt: DateTime.fromJSDate(appointment.updatedAt)
                        .setZone(DEFAULT_TIMEZONE),
                    title: appointment.title,
                    startTime: DateTime.fromJSDate(appointment.startTime)
                        .setZone(DEFAULT_TIMEZONE),
                    duration: appointment.duration,
                    timezone: DEFAULT_TIMEZONE
                };
            });
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            } else {
                throw new InternalServerErrorException('Error listing appointments');
            }
        }
    }

    async listAvailableSlots(listAvailableSlotsDto: ListAvailableSlotsDto) {
        try {
            const { date } = listAvailableSlotsDto;
            const config = await this.getConfig();

            // Always use explicit timezone when creating DateTime objects
            const localDate = DateTime.fromISO(date, { zone: DEFAULT_TIMEZONE });
            const dayName = localDate.toFormat('cccc');

            // 1. Holiday check
            if (config.holidays.includes(date)) {
                return []; // No slots on holidays
            }

            // 2. Working hours for this day
            const hours = config.workingHours.find((w) => w.day === dayName);
            if (!hours) {
                return []; // Closed that day
            }

            // Consistently create dates with timezone
            const open = startOfDay(localDate.toJSDate(), hours.openTime);
            const close = endOfDay(localDate.toJSDate(), hours.closeTime);


            // 3. Generate slots
            const slots: { date: string; time: string; available_slots: number }[] = [];
            const slotDuration = config.slotDurationMinutes;

            for (let cursor = open; cursor < close; cursor = addMinutes(cursor, slotDuration)) {
                const slotEnd = addMinutes(cursor, slotDuration);

                // Check if the slot is inside a break
                const breaks = config.breaks.filter((b) => b.day === dayName);
                const isDuringBreak = isWithinBreak(cursor, slotEnd, breaks, date);

                slots.push({
                    date,
                    time: formatTime(cursor),
                    available_slots: isDuringBreak ? 0 : config.maxSlotsPerAppointment, // Set to 0 if during a break
                });
            }

            // 4. Apply booked appointments - use UTC date range to query
            const utcStartOfDay = DateTime.fromISO(date).startOf('day').toJSDate();
            const utcEndOfDay = DateTime.fromISO(date).endOf('day').toJSDate();


            const appointments = await this.em.find(Appointment, {
                startTime: {
                    $gte: utcStartOfDay,
                    $lt: utcEndOfDay,
                },
            });


            // Calculate which slots are affected by each appointment
            for (const appt of appointments) {
                // Convert appointment time to the proper timezone
                const apptStartUtc = DateTime.fromJSDate(appt.startTime);
                const apptStartLocal = apptStartUtc.setZone(DEFAULT_TIMEZONE);

                const appointmentDuration = appt.duration * config.slotDurationMinutes; // Convert slots to minutes
                const apptEndLocal = apptStartLocal.plus({ minutes: appointmentDuration });

                // Find all slots that overlap with this appointment
                slots.forEach((s) => {
                    const slotTime = s.time;
                    const slotStartLocal = DateTime.fromISO(`${date}T${slotTime}`, { zone: DEFAULT_TIMEZONE });
                    const slotEndLocal = slotStartLocal.plus({ minutes: slotDuration });

                    // Check if the appointment overlaps with this slot
                    const overlaps = slotStartLocal < apptEndLocal && apptStartLocal < slotEndLocal;

                    if (overlaps) {
                        s.available_slots = Math.max(0, s.available_slots - 1);
                    }
                });
            }

            return slots;
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            } else {
                throw new InternalServerErrorException('Error generating appointment slots');
            }
        }
    }

    async deleteAppointment(deleteAppointmentDto: DeleteAppointmentDto) {
        try {
            const appointment = await this.em.findOne(Appointment, {
                uuid: deleteAppointmentDto.uuid,
            });

            if (!appointment) {
                throw new NotFoundException(`Appointment with UUID ${deleteAppointmentDto.uuid} not found`);
            }

            await this.em.removeAndFlush(appointment);
            return { message: `Appointment ${deleteAppointmentDto.uuid} deleted successfully` };
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            } else {
                throw new InternalServerErrorException('Error deleting appointment');
            }
        }
    }

    async deleteAllAppointments() {
        try {
            const count = await this.em.nativeDelete(Appointment, {});

            return { message: `Successfully deleted all ${count} appointments` };
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            } else {
                throw new InternalServerErrorException('Error deleting appointments');
            }
        }
    }
    // #endregion

    // #region Appointment Config
    async getConfig() {
        try {
            let config = await this.em.findOne(AppointmentConfig, { id: 1 });
            if (!config) {
                config = this.em.create(AppointmentConfig, DEFAULT_APPOINTMENT_CONFIG);
                await this.em.persistAndFlush(config);
            }
            return config;
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            } else {
                throw new InternalServerErrorException('Error getting appointment config');
            }
        }
    }

    async resetConfig() {
        try {
            const config = await this.getConfig();
            this.em.assign(config, DEFAULT_APPOINTMENT_CONFIG);
            await this.em.persistAndFlush(config);
            return config;
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            } else {
                throw new InternalServerErrorException('Error resetting appointment config');
            }
        }
    }

    async updateConfig(updateAppointmentConfigDto: UpdateAppointmentConfigDto) {
        try {
            const config = await this.getConfig();

            const filteredDto = Object.fromEntries(
                Object.entries(updateAppointmentConfigDto).filter(([_, value]) => value !== undefined),
            );

            this.em.assign(config, filteredDto);
            await this.em.persistAndFlush(config);
            return config;
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            } else {
                throw new InternalServerErrorException('Error updating appointment config');
            }
        }
    }
    // #endregion

    // #region Additional appointment logic
    private async validateAppointment(startTimeStr: string, duration: number, config: AppointmentConfig) {
        const startTime = DateTime.fromISO(startTimeStr, { zone: DEFAULT_TIMEZONE });
        const date = startTime.toFormat('yyyy-MM-dd');
        const dayName = startTime.toFormat('cccc');

        // 1. Check if it's a holiday
        if (config.holidays.includes(date)) {
            throw new BadRequestException('Cannot book on holidays');
        }

        // 2. Check working hours
        const hours = config.workingHours.find((w) => w.day === dayName);
        if (!hours) {
            throw new BadRequestException(`No working hours for ${dayName}`);
        }

        // Get the start and end of the working day
        const workdayStart = DateTime.fromISO(`${date}T${hours.openTime}`, { zone: DEFAULT_TIMEZONE });
        const workdayEnd = DateTime.fromISO(`${date}T${hours.closeTime}`, { zone: DEFAULT_TIMEZONE });

        // Check if appointment is within working hours
        if (startTime < workdayStart || startTime >= workdayEnd) {
            throw new BadRequestException('Appointment outside working hours');
        }

        // Calculate end time
        const slotDuration = config.slotDurationMinutes;
        const appointmentDuration = duration * slotDuration;
        const endTime = startTime.plus({ minutes: appointmentDuration });

        // Check if appointment extends beyond working hours
        if (endTime > workdayEnd) {
            throw new BadRequestException('Appointment extends beyond working hours');
        }

        // 3. Check for breaks
        const breaks = config.breaks.filter((b) => b.day === dayName);
        for (const breakItem of breaks) {
            const breakStart = DateTime.fromISO(`${date}T${breakItem.start}`, { zone: DEFAULT_TIMEZONE });
            const breakEnd = DateTime.fromISO(`${date}T${breakItem.end}`, { zone: DEFAULT_TIMEZONE });

            // Check if appointment overlaps with a break
            if (startTime < breakEnd && endTime > breakStart) {
                throw new BadRequestException('Appointment overlaps with a break');
            }
        }

        // 4. Check if any slots are already fully booked
        const slots = await this.listAvailableSlots({ date });

        // Create array of times that the appointment spans
        const appointmentTimes: string[] = [];
        let currentTime = startTime;

        for (let i = 0; i < duration; i++) {
            appointmentTimes.push(currentTime.toFormat('HH:mm'));
            currentTime = currentTime.plus({ minutes: slotDuration });
        }

        // Check if any of these slots are already fully booked
        for (const time of appointmentTimes) {
            const slot = slots.find(s => s.time === time);
            if (!slot || slot.available_slots <= 0) {
                throw new BadRequestException(`No available slots at ${time}`);
            }
        }
    }
    // #endregion
}