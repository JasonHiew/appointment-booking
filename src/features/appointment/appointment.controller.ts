import { Body, Controller, Delete, Get, Post } from "@nestjs/common";
import { AppointmentService } from "./appointment.service";
import { CreateAppointmentDto, DeleteAppointmentDto } from "./dto";

@Controller("appointment")
export class AppointmentController {
    constructor(
        private readonly appointmentService: AppointmentService,
    ) { }

    @Get()
    async listAppointments() {
        return this.appointmentService.listAppointments();
    }

    @Post()
    async createAppointment(@Body() createAppointmentDto: CreateAppointmentDto) {
        return this.appointmentService.createAppointment(createAppointmentDto);
    }

    @Delete()
    async deleteAppointment(@Body() deleteAppointmentDto: DeleteAppointmentDto) {
        return this.appointmentService.deleteAppointment(deleteAppointmentDto);
    }
}