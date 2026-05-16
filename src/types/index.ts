export type UnitType = 'mg/100mL' | '%BAC' | 'mg/L' | 'g/L';
export type ResultColor = 'green' | 'yellow' | 'red';
export type ProgressStateCode = 0x01 | 0x02 | 0x03 | 0x04 | 0x05;
// APP 显示态额外增加 0x00：表示还没收到本轮 0x05/0x01，界面停在“等待吹气”。
export type DisplayStateCode = 0x00 | ProgressStateCode;

export interface DeviceInfo {
  id: string;
  name: string;
  localName?: string | null;
  rssi?: number | null;
}

export interface ProgressFrame {
  code: 0x05;
  state: ProgressStateCode;
  percent: number;
  seq: number;
}

export interface ResultFrame {
  code: 0x04;
  rawResult: number;
}

export interface TimeEchoFrame {
  code: 0x01;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export type ParsedFrame = ProgressFrame | ResultFrame | TimeEchoFrame;

export interface DisplayResult {
  unit: UnitType;
  valueText: string;
  color: ResultColor;
}

export interface LocalRecord {
  id: string;
  timestamp: string;
  rawResult: number;
  unit: UnitType;
  valueText: string;
  color: ResultColor;
  deviceName: string;
}

export interface TestRecord {
  id: string;
  timestamp: number;
  rawResult: number;
  unitAtTest: UnitType;
}
