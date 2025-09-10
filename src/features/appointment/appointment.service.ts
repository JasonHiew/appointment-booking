import { EntityManager } from '@mikro-orm/postgresql';
import {
    Injectable,
    InternalServerErrorException,
    NotFoundException,
} from '@nestjs/common';
import { Appointment } from 'src/entities/Appointment';
import { CreateAppointmentDto, DeleteAppointmentDto } from './dto';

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
}
