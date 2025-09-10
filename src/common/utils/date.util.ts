import { DateTime } from 'luxon';

// Default to Kuala Lumpur timezone (GMT+8)
export const DEFAULT_TIMEZONE = 'Asia/Kuala_Lumpur';

export const startOfDay = (date: Date, openTime: string): Date => {
    const [hour, minute] = openTime.split(':').map(Number);
    return DateTime.fromJSDate(date)
        .setZone(DEFAULT_TIMEZONE)
        .set({ hour, minute, second: 0, millisecond: 0 })
        .toJSDate();
};

export const endOfDay = (date: Date, closeTime: string): Date => {
    const [hour, minute] = closeTime.split(':').map(Number);
    return DateTime.fromJSDate(date)
        .setZone(DEFAULT_TIMEZONE)
        .set({ hour, minute, second: 0, millisecond: 0 })
        .toJSDate();
};

export const parseTime = (date: string, hhmm: string): Date => {
    return DateTime.fromISO(`${date}T${hhmm}:00`, { zone: DEFAULT_TIMEZONE }).toJSDate();
};

export const formatTime = (date: Date): string => {
    return DateTime.fromJSDate(date).setZone(DEFAULT_TIMEZONE).toFormat('HH:mm');
};

export const addMinutes = (date: Date, mins: number): Date => {
    return DateTime.fromJSDate(date).setZone(DEFAULT_TIMEZONE).plus({ minutes: mins }).toJSDate();
};

export const isWithinBreak = (start: Date, end: Date, breaks: { day: string; start: string; end: string }[], date: string): boolean => {
    return breaks.some(b => {
        const bStart = parseTime(date, b.start);
        const bEnd = parseTime(date, b.end);
        return start < bEnd && end > bStart;
    });
};