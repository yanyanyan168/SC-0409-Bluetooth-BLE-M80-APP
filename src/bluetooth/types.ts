import type {DeviceInfo} from '@/types';

// 一个 BLE 串口透传方案至少要知道 3 个 UUID：
// 1. 服务 UUID
// 2. 通知特征值 UUID（设备 -> 手机）
// 3. 写入特征值 UUID（手机 -> 设备）
export interface BleUartProfile {
  serviceUuid: string;
  readCharacteristicUuid?: string;
  notifyCharacteristicUuid: string;
  writeCharacteristicUuid: string;
}

// 统一蓝牙适配层接口。
// 上层 store 只依赖这些方法，不关心底层 BLE 库的实现细节。
export interface BluetoothAdapter {
  startScan(onDevice: (device: DeviceInfo) => void, onError?: (message: string) => void): Promise<void>;
  stopScan(): Promise<void>;
  connect(deviceId: string): Promise<DeviceInfo>;
  disconnect(): Promise<void>;
  write(data: Uint8Array): Promise<void>;
  setReceiveHandler(handler: ((data: Uint8Array) => void) | null): void;
  setDisconnectHandler(handler: (() => void) | null): void;
  getConnectedDevice(): DeviceInfo | null;
  getProfile(): BleUartProfile | null;
}
