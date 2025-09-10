import { DateTime } from 'luxon';

// Default to Kuala Lumpur timezone (GMT+8)
export const DEFAULT_TIMEZONE = 'Asia/Kuala_Lumpur';

export const startOfDay = (date: Date): Date => {
    const startOfDay = DateTime.fromJSDate(date).setZone(DEFAULT_TIMEZONE).startOf('day');
    return startOfDay.toJSDate();
};