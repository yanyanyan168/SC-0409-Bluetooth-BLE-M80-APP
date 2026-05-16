import AsyncStorage from '@react-native-async-storage/async-storage';
import type {LocalRecord} from '@/types';

const RECORD_KEY = 'd9000.records';

export async function loadRecords(): Promise<LocalRecord[]> {
  // 长期记录保存在手机本地 AsyncStorage，和主页 recentRecords 显示层分开。
  const raw = await AsyncStorage.getItem(RECORD_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as LocalRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveRecords(records: LocalRecord[]): Promise<void> {
  // 当前记录量很小，直接整表写入即可；如果未来记录很多，再考虑分页/数据库。
  await AsyncStorage.setItem(RECORD_KEY, JSON.stringify(records));
}

export async function clearRecordsStorage(): Promise<void> {
  await AsyncStorage.removeItem(RECORD_KEY);
}

export function buildRecordsCsv(records: LocalRecord[]): string {
  // 目前导出为 CSV 文本，由 RecordsScreen 弹窗显示，后续可接入分享/文件保存。
  const header = 'time,device,raw,unit,value,color';
  const rows = records.map(record => [
    record.timestamp,
    record.deviceName,
    String(record.rawResult),
    record.unit,
    record.valueText,
    record.color,
  ].join(','));

  return [header, ...rows].join('\n');
}
