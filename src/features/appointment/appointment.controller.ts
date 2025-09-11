import { Body, Controller, Delete, Get, Post, Put, Query } from "@nestjs/common";
import { AppointmentService } from "./appointment.service";
import { CreateAppointmentDto, DeleteAppointmentDto, ListAvailableSlotsDto, UpdateAppointmentConfigDto } from "./dto";

@Controller("appointment")
export class AppointmentController {
    constructor(
        private readonly appointmentService: AppointmentService,
    ) { }

    @Get()
    async listAppointments() {
        return this.appointmentService.listAppointments();
    }

    @Get('slots')
    async listAvailableSlots(@Query() listAvailableSlotsDto: ListAvailableSlotsDto) {
        return this.appointmentService.listAvailableSlots(listAvailableSlotsDto);
    }

    @Post()
    async createAppointment(@Body() createAppointmentDto: CreateAppointmentDto) {
        return this.appointmentService.createAppointment(createAppointmentDto);
    }

    @Delete()
    async deleteAppointment(@Body() deleteAppointmentDto: DeleteAppointmentDto) {
        return this.appointmentService.deleteAppointment(deleteAppointmentDto);
    }

    @Delete('all')
    async deleteAllAppointments() {
        return this.appointmentService.deleteAllAppointments();
    }

    // #region Appointment config
    @Get('config')
    async getConfig() {
        return this.appointmentService.getConfig();
    }

    @Put('config')
    async updateConfig(@Body() updateAppointmentConfigDto: UpdateAppointmentConfigDto) {
        return this.appointmentService.updateConfig(updateAppointmentConfigDto);
    }

    @Get('config/reset')
    async resetConfig() {
        return this.appointmentService.resetConfig();
    }
    // #endregion
}