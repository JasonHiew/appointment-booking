import { EntityManager } from '@mikro-orm/postgresql';
import {
    Injectable,
    InternalServerErrorException,
    NotFoundException,
} from '@nestjs/common';
import { DateTime } from 'luxon';
import { Appointment } from 'src/entities/Appointment';
import { CreateAppointmentDto, DeleteAppointmentDto, ListAvailableSlotsDto, UpdateAppointmentConfigDto } from './dto';
import { AppointmentConfig } from 'src/entities/AppointmentConfig';
import { DEFAULT_TIMEZONE, startOfDay } from 'src/common/dto/utils/date.util';

const DEFAULT_CONFIG = {
    slotDurationMinutes: 30,
    maxSlotsPerAppointment: 1,
    openTime: '09:00',
    closeTime: '18:00',
    workingDays: [1, 2, 3, 4, 5],
    holidays: [],
    breaks: [],
};

@Injectable()
export class AppointmentService {
    constructor(
        private em: EntityManager,
    ) { }

    async createAppointment(createAppointmentDto: CreateAppointmentDto) {
        try {
            const appointment = this.em.create(Appointment, createAppointmentDto);
            await this.em.persistAndFlush(appointment);
            return appointment;
        } catch (error) {
            throw new InternalServerErrorException('Error creating appointment');
        }
    }

    async listAppointments() {
        try {
            return await this.em.find(Appointment, {});
        } catch (error) {
            throw new InternalServerErrorException('Error listing appointments');
        }
    }

    async listAvailableSlots(listAvailableSlotsDto: ListAvailableSlotsDto) {
        try {
            const { date } = listAvailableSlotsDto;
            const day = startOfDay(new Date(date)); // Start of the day as a Date object
            const config = await this.getConfig();

            // Return empty array if the date is an off day
            if (await this.isOffDay(day)) {
                return [];
            }

            // Return empty array if the date is a holiday
            if (config.holidays?.includes(DateTime.fromJSDate(day).toFormat('yyyy-MM-dd'))) { // Compare only the date part
                return [];
            }

            // Fetch all appointments for the given day in a single query
            const startOfDayDate = day;
            const endOfDayDate = new Date(day);
            endOfDayDate.setHours(23, 59, 59, 999);

            const appointments = await this.em.find(Appointment, {
                startTime: { $gte: startOfDayDate, $lte: endOfDayDate },
            });

            // Generate available slots
            const slots = this.generateSlotsForDate(day, {
                openTime: config.openTime,
                closeTime: config.closeTime,
                slotDurationMinutes: config.slotDurationMinutes,
            });

            // Check availability for each slot in memory
            const availableSlots = slots.map((slot) => {
                const slotStart = new Date(slot.start);
                const slotEnd = new Date(slotStart.getTime() + config.slotDurationMinutes * 60 * 1000); // Calculate end time dynamically

                // Check if the slot is during a break
                const isDuringBreak = config.breaks?.some((breakTime) => {
                    const breakStart = DateTime.fromISO(`${DateTime.fromJSDate(day).toFormat('yyyy-MM-dd')}T${breakTime.start}`);
                    const breakEnd = DateTime.fromISO(`${DateTime.fromJSDate(day).toFormat('yyyy-MM-dd')}T${breakTime.end}`);
                    return slotStart < breakEnd.toJSDate() && slotEnd > breakStart.toJSDate();
                });

                // Check if the slot conflicts with any existing appointments
                const isAvailable = !appointments.some((appointment) => {
                    const appointmentStart = new Date(appointment.startTime);
                    const appointmentEnd = new Date(appointment.startTime.getTime() + config.slotDurationMinutes * 60 * 1000);
                    return slotStart < appointmentEnd && slotEnd > appointmentStart;
                });

                // Determine available slots based on conditions
                const availableSlotsCount = isDuringBreak || !isAvailable ? 0 : config.maxSlotsPerAppointment;

                return {
                    date: DateTime.fromJSDate(day).toFormat('yyyy-MM-dd'), // Extract the date part
                    time: DateTime.fromISO(slot.start).toFormat('HH:mm'), // Format time as HH:mm
                    available_slots: availableSlotsCount,
                };
            });

            return availableSlots;
        } catch (error) {
            throw new InternalServerErrorException('Error listing available slots');
        }
    }

    async deleteAppointment(deleteAppointmentDto: DeleteAppointmentDto) {
        try {
            const appointment = await this.em.findOneOrFail(Appointment, { uuid: deleteAppointmentDto.uuid });
            await this.em.removeAndFlush(appointment);
        } catch (error) {
            if (error.name === 'NotFoundError') {
                throw new NotFoundException(`Appointment with UUID ${deleteAppointmentDto.uuid} not found`);
            }
            throw new InternalServerErrorException('Error deleting appointment');
        }
    }

    // #region Appointment Config
    // Currently we ignore the fact that anybody can change the config
    // Ideally, this should be restricted to admins only using proper authentication and authorization
    async getConfig() {
        try {
            // assume single-row config (id=1)
            let config = await this.em.findOne(AppointmentConfig, { id: 1 });
            if (!config) {
                config = this.em.create(AppointmentConfig, DEFAULT_CONFIG);
                await this.em.persistAndFlush(config);
            }
            return config;
        } catch (error) {
            throw new InternalServerErrorException('Error getting appointment config');
        }
    }

    async resetConfig() {
        try {
            const config = await this.getConfig();
            this.em.assign(config, DEFAULT_CONFIG);
            await this.em.persistAndFlush(config);
            return config;
        } catch (error) {
            throw new InternalServerErrorException('Error resetting appointment config');
        }
    }

    async updateConfig(updateAppointmentConfigDto: UpdateAppointmentConfigDto) {
        try {
            const config = await this.getConfig();

            // Filter out undefined values from the DTO
            const filteredDto = Object.fromEntries(
                Object.entries(updateAppointmentConfigDto).filter(([_, value]) => value !== undefined)
            );

            // Merge with existing config
            const updatedConfig = {
                ...config,
                ...filteredDto,
            };

            this.em.assign(config, updatedConfig);
            await this.em.persistAndFlush(config);
            return config;
        } catch {
            throw new InternalServerErrorException('Error updating appointment config');
        }
    }
    // #endregion


    // #region Additional business logic for appointments
    async isOffDay(date: Date): Promise<boolean> {
        const config = await this.getConfig();
        const dayOfWeek = date.getDay();
        console.log(dayOfWeek)
        console.log(!config.workingDays.includes(dayOfWeek));
        return !config.workingDays.includes(dayOfWeek);
    }

    generateSlotsForDate(date: Date, cfg: { openTime: string; closeTime: string; slotDurationMinutes: number; }) {
        const slots: { start: string; end: string }[] = [];
        const day = DateTime.fromJSDate(date).setZone(DEFAULT_TIMEZONE).startOf('day'); // Start of the day in the configured timezone
        const openTime = day.set({ hour: parseInt(cfg.openTime.split(':')[0]), minute: parseInt(cfg.openTime.split(':')[1]) });
        const closeTime = day.set({ hour: parseInt(cfg.closeTime.split(':')[0]), minute: parseInt(cfg.closeTime.split(':')[1]) });

        let currentSlot = openTime;

        while (currentSlot < closeTime) {
            const nextSlot = currentSlot.plus({ minutes: cfg.slotDurationMinutes });

            if (nextSlot > closeTime) {
                break; // Stop if the next slot exceeds the close time
            }

            slots.push({
                start: currentSlot.toISO(), // ISO string with timezone
                end: nextSlot.toISO(), // ISO string with timezone
            });

            currentSlot = nextSlot; // Move to the next slot
        }

        return slots;
    }
    // #endregion
}
