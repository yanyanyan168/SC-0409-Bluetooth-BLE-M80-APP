import {Buffer} from 'buffer';
import {BleManager, Device, ScanMode, Subscription} from 'react-native-ble-plx';
import type {DeviceInfo} from '@/types';
import type {BleUartProfile, BluetoothAdapter} from '@/bluetooth/types';

function toBaseUuid(shortUuid: string): string {
  // 固件给的是 16 bit UUID，这里统一展开成 BLE 标准 128 bit UUID。
  return `0000${shortUuid.toUpperCase()}-0000-1000-8000-00805F9B34FB`;
}

function base64ToBytes(base64: string): Uint8Array {
  return Uint8Array.from(Buffer.from(base64, 'base64'));
}

function bytesToBase64(data: Uint8Array): string {
  return Buffer.from(data).toString('base64');
}

export class BleUartAdapter implements BluetoothAdapter {
  private readonly manager = new BleManager();
  // 固件真实 GATT：FD00 服务，FD01 读，FD02 写，FD03 通知。
  // 当前业务只需要 FD02 写命令、FD03 收回包，FD01 先登记备用。
  private readonly profile: BleUartProfile = {
    serviceUuid: toBaseUuid('FD00'),
    readCharacteristicUuid: toBaseUuid('FD01'),
    notifyCharacteristicUuid: toBaseUuid('FD03'),
    writeCharacteristicUuid: toBaseUuid('FD02'),
  };

  private receiver: ((data: Uint8Array) => void) | null = null;
  private disconnectHandler: (() => void) | null = null;
  private connectedDevice: Device | null = null;
  private notifySubscription: Subscription | null = null;
  private disconnectSubscription: Subscription | null = null;

  async startScan(onDevice: (device: DeviceInfo) => void, onError?: (message: string) => void): Promise<void> {
    await this.stopScan();

    // 手机蓝牙未打开时，直接把友好提示交给 UI 层显示。
    const state = await this.manager.state();
    if (state !== 'PoweredOn') {
      onError?.('请确认手机蓝牙已开启');
      throw new Error('Bluetooth is not powered on');
    }

    // 固件广播里不一定带 FD00 服务 UUID，所以这里广泛扫描，再由 store 按 M80/M90/D9000 名称过滤。
    // Android 前台搜索使用低延迟模式，能更快收到附近设备广播；不加 UUID 过滤，避免固件未广播 FD00 时搜不到。
    this.manager.startDeviceScan(null, {allowDuplicates: false, scanMode: ScanMode.LowLatency}, (error, device) => {
      if (error) {
        onError?.(error.message || '蓝牙搜索失败');
        return;
      }
      if (!device) {
        return;
      }

      onDevice({
        id: device.id,
        name: device.name ?? device.localName ?? 'Unknown',
        localName: device.localName,
        rssi: device.rssi,
      });
    });
  }

  async stopScan(): Promise<void> {
    this.manager.stopDeviceScan();
  }

  async connect(deviceId: string): Promise<DeviceInfo> {
    await this.stopScan();
    await this.disconnect();

    // 连接后必须先发现服务/特征值，否则后续 monitor/write 可能找不到 FD02/FD03。
    const device = await this.manager.connectToDevice(deviceId, {autoConnect: false});
    await device.discoverAllServicesAndCharacteristics();

    // 监听 FD03：设备所有协议回包都会通过 notify 推给 APP。
    this.notifySubscription = device.monitorCharacteristicForService(
      this.profile.serviceUuid,
      this.profile.notifyCharacteristicUuid,
      (error, characteristic) => {
        if (error || !characteristic?.value) {
          return;
        }
        this.receiver?.(base64ToBytes(characteristic.value));
      },
    );

    this.disconnectSubscription = this.manager.onDeviceDisconnected(device.id, () => {
      this.cleanupConnection();
      this.disconnectHandler?.();
    });

    this.connectedDevice = device;
    return {
      id: device.id,
      name: device.name ?? device.localName ?? 'Unknown',
      localName: device.localName,
      rssi: device.rssi,
    };
  }

  async disconnect(): Promise<void> {
    if (!this.connectedDevice) {
      this.cleanupConnection();
      return;
    }

    const device = this.connectedDevice;
    this.cleanupConnection();
    await device.cancelConnection();
  }

  async write(data: Uint8Array): Promise<void> {
    if (!this.connectedDevice) {
      throw new Error('BLE device is not connected');
    }

    const payload = bytesToBase64(data);

    try {
      // 固件 FD02 支持 WRITE，优先使用带响应写，便于 Android BLE 栈确认写入。
      await this.connectedDevice.writeCharacteristicWithResponseForService(
        this.profile.serviceUuid,
        this.profile.writeCharacteristicUuid,
        payload,
      );
    } catch {
      // 兼容少数 BLE 栈/固件声明差异：带响应写失败时再尝试无响应写。
      await this.connectedDevice.writeCharacteristicWithoutResponseForService(
        this.profile.serviceUuid,
        this.profile.writeCharacteristicUuid,
        payload,
      );
    }
  }

  setReceiveHandler(handler: ((data: Uint8Array) => void) | null): void {
    this.receiver = handler;
  }

  setDisconnectHandler(handler: (() => void) | null): void {
    this.disconnectHandler = handler;
  }

  getConnectedDevice(): DeviceInfo | null {
    if (!this.connectedDevice) {
      return null;
    }

    return {
      id: this.connectedDevice.id,
      name: this.connectedDevice.name ?? this.connectedDevice.localName ?? 'Unknown',
      localName: this.connectedDevice.localName,
      rssi: this.connectedDevice.rssi,
    };
  }

  getProfile(): BleUartProfile | null {
    return this.profile;
  }

  private cleanupConnection(): void {
    this.notifySubscription?.remove();
    this.notifySubscription = null;
    this.disconnectSubscription?.remove();
    this.disconnectSubscription = null;
    this.connectedDevice = null;
  }
}
