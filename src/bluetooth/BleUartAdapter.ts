import {Buffer} from 'buffer';
import {BleManager, Device, Subscription} from 'react-native-ble-plx';
import type {DeviceInfo} from '@/types';
import type {BleUartProfile, BluetoothAdapter} from '@/bluetooth/types';

function toBaseUuid(shortUuid: string): string {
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

    const state = await this.manager.state();
    if (state !== 'PoweredOn') {
      onError?.('请确认手机蓝牙已开启');
      throw new Error('Bluetooth is not powered on');
    }

    // Some UART modules do not advertise FD00, so scan broadly and let the store filter by name.
    this.manager.startDeviceScan(null, {allowDuplicates: false}, (error, device) => {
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

    const device = await this.manager.connectToDevice(deviceId, {autoConnect: false});
    await device.discoverAllServicesAndCharacteristics();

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
      await this.connectedDevice.writeCharacteristicWithResponseForService(
        this.profile.serviceUuid,
        this.profile.writeCharacteristicUuid,
        payload,
      );
    } catch {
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
