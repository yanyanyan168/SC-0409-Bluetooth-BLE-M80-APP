import AsyncStorage from '@react-native-async-storage/async-storage';
import type {LocalRecord} from '@/types';

const RECORD_KEY = 'd9000.records';

export async function loadRecords(): Promise<LocalRecord[]> {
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
  await AsyncStorage.setItem(RECORD_KEY, JSON.stringify(records));
}

export async function clearRecordsStorage(): Promise<void> {
  await AsyncStorage.removeItem(RECORD_KEY);
}

export function buildRecordsCsv(records: LocalRecord[]): string {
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
