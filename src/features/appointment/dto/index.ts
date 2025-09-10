import { Type } from "class-transformer";
import { ArrayMinSize, IsArray, IsDateString, IsEnum, IsInt, IsNotEmpty, IsNumber, IsObject, IsOptional, IsString, IsUUID, Matches, Max, Min, Validate, ValidateNested } from "class-validator";
import { BaseDto } from "src/common/dto/base.dto";
import { UniqueDays } from "src/common/validator/unique-days.validator";

export enum Weekday {
    Monday = 'Monday',
    Tuesday = 'Tuesday',
    Wednesday = 'Wednesday',
    Thursday = 'Thursday',
    Friday = 'Friday',
    Saturday = 'Saturday',
    Sunday = 'Sunday',
}
export class WorkingHourConfig {
    @IsEnum(Weekday)
    day: Weekday;

    @IsString()
    openTime: string;

    @IsString()
    closeTime: string;
}

export class BreakConfig {
    @IsEnum(Weekday)
    day: Weekday;

    @IsString()
    start: string;

    @IsString()
    end: string;
}

export class ListAvailableSlotsDto {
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
    @Min(1)
    duration: number;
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
    slotDurationMinutes?: number;

    @IsOptional()
    @IsNumber()
    @Min(1)
    @Max(5)
    maxSlotsPerAppointment?: number;

    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => WorkingHourConfig)
    @Validate(UniqueDays, { message: 'Duplicate days are not allowed in workingHours' })
    workingHours?: WorkingHourConfig[];

    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => BreakConfig)
    @Validate(UniqueDays, { message: 'Duplicate days are not allowed in breaks' })
    breaks?: BreakConfig[];

    @IsOptional()
    @IsArray()
    @IsDateString({}, { each: true })
    holidays?: string[];
}