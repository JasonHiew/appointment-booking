import { ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

@ValidatorConstraint({ async: false })
export class UniqueDays implements ValidatorConstraintInterface {
  validate(value: { day: string }[]): boolean {
    if (!Array.isArray(value)) return false;

    const seen = new Set<string>();
    for (const item of value) {
      if (seen.has(item.day)) {
        return false;
      }
      seen.add(item.day);
    }
    return true;
  }

  defaultMessage(): string {
    return 'Days must be unique within the array';
  }
}
