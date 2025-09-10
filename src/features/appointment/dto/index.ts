import { Type } from "class-transformer";
import { ArrayMinSize, IsArray, IsDateString, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Matches, Max, Min, ValidateNested } from "class-validator";
import { BaseDto } from "src/common/dto/base.dto";

class Break {
    @IsString()
    start!: string;

    @IsString()
    end!: string;
}

export class ListAvailableSlotsDto extends BaseDto {
    @IsDateString()
    @IsNotEmpty()
    date: string;
}
export class CreateAppointmentDto extends BaseDto {
    @IsString()
    @IsNotEmpty()
    title: string;

    @IsDateString()
    @IsNotEmpty()
    startTime: string;

    @IsNumber()
    @IsNotEmpty()
    duration: number;

    @IsNumber()
    @IsNotEmpty()
    slotsBooked: number;
}

export class DeleteAppointmentDto extends BaseDto {
    @IsUUID()
    @IsNotEmpty()
    uuid: string;
}

export class UpdateAppointmentConfigDto {
    @IsOptional()
    @IsNumber()
    @Min(5)
    @Max(120)
    slotDurationMinutes?: number;

    @IsOptional()
    @IsNumber()
    @Min(1)
    @Max(5)
    maxSlotsPerAppointment?: number;

    @IsOptional()
    @IsString()
    openTime?: string; // e.g. "09:00"

    @IsOptional()
    @IsString()
    closeTime?: string; // e.g. "18:00"

    @IsOptional()
    @IsArray()
    @ArrayMinSize(1)
    workingDays?: number[]; // e.g. [1,2,3,4,5]

    @IsOptional()
    @IsArray()
    holidays?: string[]; // e.g. ["2025-12-25"]

    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => Break)
    breaks?: Break[]; // e.g. [{ start: "13:00", end: "14:00" }, { start: "16:30", end: "17:00" }]
}