import type {DisplayResult, ResultColor, UnitType} from '@/types';

function formatFixed(value: number, digits: number): string {
  return value.toFixed(digits);
}

export function getResultColor(rawResult: number, unit: UnitType): ResultColor {
  switch (unit) {
    case 'mg/100mL':
      if (rawResult >= 80) {
        return 'red';
      }
      if (rawResult >= 20) {
        return 'yellow';
      }
      return 'green';
    case '%BAC':
      if (rawResult >= 80) {
        return 'red';
      }
      if (rawResult >= 30) {
        return 'yellow';
      }
      return 'green';
    case 'mg/L':
      if (rawResult >= 50) {
        return 'red';
      }
      if (rawResult >= 30) {
        return 'yellow';
      }
      return 'green';
    case 'g/L':
      if (rawResult >= 80) {
        return 'red';
      }
      if (rawResult >= 30) {
        return 'yellow';
      }
      return 'green';
    default:
      return 'green';
  }
}

export function formatResult(rawResult: number, unit: UnitType): string {
  switch (unit) {
    case 'mg/100mL':
      return String(rawResult);
    case '%BAC':
      return formatFixed(rawResult / 1000, 3);
    case 'mg/L':
      return formatFixed(rawResult / 200, 2);
    case 'g/L':
      return formatFixed(rawResult / 100, 2);
    default:
      return String(rawResult);
  }
}

export function buildDisplayResult(rawResult: number, unit: UnitType): DisplayResult {
  return {
    unit,
    valueText: formatResult(rawResult, unit),
    color: getResultColor(rawResult, unit),
  };
}
