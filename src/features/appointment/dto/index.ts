import { IsNotEmpty, IsString, IsUUID } from "class-validator";
import { BaseDto } from "src/common/dto/base.dto";

export class CreateAppointmentDto extends BaseDto {
    @IsString()
    @IsNotEmpty()
    title: string;
}

export class DeleteAppointmentDto extends BaseDto {
    @IsUUID()
    @IsNotEmpty()
    uuid: string;
}