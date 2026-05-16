import type {DisplayResult, ResultColor, UnitType} from '@/types';

function formatFixed(value: number, digits: number): string {
  return value.toFixed(digits);
}

export function getResultColor(rawResult: number, unit: UnitType): ResultColor {
  // 颜色阈值按当前产品需求配置；如果法规/客户要求变化，优先改这里。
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
  // 设备原始结果统一从这里换算成当前显示单位，页面不要各自写换算公式。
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
  // 同时返回显示文本和颜色，方便记录保存时固定住当次显示效果。
  return {
    unit,
    valueText: formatResult(rawResult, unit),
    color: getResultColor(rawResult, unit),
  };
}
