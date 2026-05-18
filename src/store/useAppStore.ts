// 应用全局状态管理 (使用 Zustand)
import {PermissionsAndroid, Platform} from 'react-native';
import {create} from 'zustand';
import {BleUartAdapter} from '@/bluetooth/BleUartAdapter';
import {FrameParser} from '@/protocol/frameParser';
import {buildTimeSyncFrame} from '@/protocol/frames';
import {isAllowedDeviceName} from '@/constants/devices';
import {buildDisplayResult} from '@/utils/units';
import {buildRecordsCsv, clearRecordsStorage, loadRecords, saveRecords} from '@/services/recordService';
import type {DeviceInfo, DisplayStateCode, LocalRecord, ResultColor, TestRecord, UnitType} from '@/types';

const adapter = new BleUartAdapter();
const parser = new FrameParser();

export type AppLanguage = 'zh' | 'en';
export type SyncStatus = 'idle' | 'syncing' | 'success' | 'failed';

// 全局多语言字典
export const I18N = {
  zh: {
    appName: '酒精智检',
    tabs: { connection: '设备连接', test: '实时测试', records: '历史记录', settings: '系统设置' },
    settings: { unit: '显示单位', language: '语言设置', desc: '实现说明', desc1: '应用通过 BLE 串口透传接收设备数据。', desc2: '测试流程由设备端控制，应用只显示进度并保存结果。' },
    records: { title: '最近记录', all: '全部记录', empty: '暂无测试记录', time: '时间：', export: '导出记录', clear: '清空', success: '导出完成', msg: 'CSV 内容已生成。' },
    bt: { unconnected: '未连接', scanning: '搜索中', connected: '已连接', disconnect: '点击断开连接', connecting: '连接中', title: '选择设备', close: '关闭', empty: '未发现可连接设备', rssi: '信号', searching: '正在搜索设备', retry: '重新搜索', timeout: '未搜索到设备，请确认设备已开机、手机定位已开启，并靠近设备重试。', targetTitle: '可连接设备', nearbyTitle: '附近其它设备', nearbyHint: '仅用于确认手机正在扫描，请连接 M80 / M90 / D9000。', unknownDevice: '未知设备' },
    sync: { btn: '同步时间', loading: '同步中...', success: '同步完成', failed: '同步失败', connectFirst: '请先连接设备' },
    actions: { settings: '设置', back: '返回' }
  },
  en: {
    appName: 'AlcoSmart',
    tabs: { connection: 'Connect', test: 'Test', records: 'Records', settings: 'Settings' },
    settings: { unit: 'Display Unit', language: 'Language', desc: 'Information', desc1: 'The app receives device data through BLE UART passthrough.', desc2: 'The device controls the test flow; the app displays progress and saves results.' },
    records: { title: 'Recent Records', all: 'All Records', empty: 'No records yet', time: 'Time: ', export: 'Export', clear: 'Clear', success: 'Export Ready', msg: 'CSV content has been generated.' },
    bt: { unconnected: 'Disconnected', scanning: 'Scanning', connected: 'Connected', disconnect: 'Tap to disconnect', connecting: 'Connecting', title: 'Select Device', close: 'Close', empty: 'No supported devices found', rssi: 'RSSI', searching: 'Searching devices', retry: 'Scan again', timeout: 'No device found. Turn on Bluetooth/location, power on the device, and try again nearby.', targetTitle: 'Connectable devices', nearbyTitle: 'Other nearby devices', nearbyHint: 'For scan feedback only. Please connect M80 / M90 / D9000.', unknownDevice: 'Unknown device' },
    sync: { btn: 'Sync Time', loading: 'Syncing...', success: 'Success', failed: 'Failed', connectFirst: 'Please connect device first' },
    actions: { settings: 'Settings', back: 'Back' }
  }
};

interface AppState {
  unit: UnitType;
  language: AppLanguage;
  devices: DeviceInfo[];
  nearbyDevices: DeviceInfo[]; // 附近其它 BLE 设备：只用于证明手机正在扫描，不允许点击连接
  scanning: boolean;
  scanMessage: string | null;
  connectedDevice: DeviceInfo | null;
  connectionState: 'idle' | 'scanning' | 'connected';
  progressState: DisplayStateCode; // APP 显示态：0x00 等待；设备 0x05 状态：0x01 请吹气、0x02 吹气中、0x03 分析中、0x04 失败、0x05 完成
  progressPercent: number; // 设备 0x05 上报的吹气进度百分比
  latestRawResult: number | null; // 最近一次 0x04 测试结果；为空时圆环显示进度
  latestDisplayValue: string;
  latestColor: ResultColor;
  records: LocalRecord[];
  recentRecords: TestRecord[]; // 主页显示的最近 5 条
  syncStatus: SyncStatus;

  boot: () => Promise<void>;
  startScan: () => Promise<void>;
  stopScan: () => Promise<void>;
  connectDevice: (device: DeviceInfo) => Promise<void>;
  disconnectDevice: () => Promise<void>;
  syncTime: () => Promise<void>;
  changeUnit: (unit: UnitType) => void;
  setLanguage: (lang: AppLanguage) => void;
  clearRecords: () => Promise<void>;
  exportRecords: () => Promise<string>;
}

let syncTimer: NodeJS.Timeout | null = null;
let scanTimer: NodeJS.Timeout | null = null;
let resultResetTimer: NodeJS.Timeout | null = null;
let stateTimeoutTimer: NodeJS.Timeout | null = null;
let analyzingStartedAt = 0;
let hasShownAnalyzingInCycle = false;
let pendingSync: {
  promise: Promise<void>;
  resolve: () => void;
  reject: (error: Error) => void;
} | null = null;

async function ensureBlePermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }

  if (Platform.Version >= 31) {
    // Android 12+ 蓝牙扫描/连接是独立权限；部分国产 ROM 仍要求定位权限同时存在。
    const permissions = [
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
    ];
    const result = await PermissionsAndroid.requestMultiple(permissions);
    return permissions.every(permission => result[permission] === PermissionsAndroid.RESULTS.GRANTED);
  }

  const permission = PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION;
  const result = await PermissionsAndroid.request(permission);
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

function clearSyncTimer(): void {
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
}

function clearScanTimer(): void {
  if (scanTimer) {
    clearTimeout(scanTimer);
    scanTimer = null;
  }
}

function clearResultResetTimer(): void {
  if (resultResetTimer) {
    clearTimeout(resultResetTimer);
    resultResetTimer = null;
  }
}

function clearStateTimeoutTimer(): void {
  if (stateTimeoutTimer) {
    clearTimeout(stateTimeoutTimer);
    stateTimeoutTimer = null;
  }
}

function resetTestDisplay(set: (partial: Partial<AppState>) => void): void {
  // 一轮测试结束后回到准备态，避免旧结果挡住下一轮 0x02 进度。
  clearResultResetTimer();
  clearStateTimeoutTimer();
  analyzingStartedAt = 0;
  hasShownAnalyzingInCycle = false;
  set({
    progressState: 0x00,
    progressPercent: 0,
    latestRawResult: null,
    latestDisplayValue: '--',
    latestColor: 'green',
  });
}

function scheduleStateTimeout(set: (partial: Partial<AppState>) => void): void {
  // 收到本轮 0x05/0x01 后，如果任一状态卡住 1 分钟，就自动回到“等待吹气”。
  clearStateTimeoutTimer();
  stateTimeoutTimer = setTimeout(() => {
    resetTestDisplay(set);
  }, 60000);
}

function sortBySignalStrength(devices: DeviceInfo[]): DeviceInfo[] {
  // RSSI 越接近 0 信号越强；没有 RSSI 的设备排到后面。
  return [...devices].sort((a, b) => (b.rssi ?? -999) - (a.rssi ?? -999));
}

function finishSyncSuccess(set: (partial: Partial<AppState>) => void): void {
  // 只有解析器已经校验 CRC 且收到 0x01 回显，才认为同步时间成功。
  clearSyncTimer();
  pendingSync?.resolve();
  pendingSync = null;
  set({syncStatus: 'success'});
  setTimeout(() => set({syncStatus: 'idle'}), 2000);
}

function finishSyncFailed(set: (partial: Partial<AppState>) => void, error: Error): void {
  // 同步失败只更新状态，不主动断开蓝牙，避免影响已建立的连接。
  clearSyncTimer();
  pendingSync?.reject(error);
  pendingSync = null;
  set({syncStatus: 'failed'});
  setTimeout(() => set({syncStatus: 'idle'}), 2000);
}

function bindReceiver(get: () => AppState, set: (partial: Partial<AppState>) => void): (chunk: Uint8Array) => void {
  // 所有 BLE notify 字节都会进这里：先由 FrameParser 处理粘包/半包，再按功能码更新 UI。
  return (chunk: Uint8Array) => {
    const frames = parser.push(chunk);
    frames.forEach(frame => {
      // 0x01 同步时间响应
      if (frame.code === 0x01) {
        finishSyncSuccess(set);
      }

      // 0x05 进度状态
      if (frame.code === 0x05) {
        const currentState = get();
        if (currentState.latestRawResult !== null && frame.state !== 0x01) {
          // 设备偶发迟到状态帧时，不允许覆盖刚显示出的 0x04 测试结果。
          return;
        }

        // 新状态到来说明可能进入下一轮测试，先清掉上一轮结果显示。
        clearResultResetTimer();
        clearStateTimeoutTimer();
        if (frame.state === 0x01) {
          // 新一轮准备开始，清掉上一轮的分析标记，保证下一次 100% 仍可进入“分析中”。
          analyzingStartedAt = 0;
          hasShownAnalyzingInCycle = false;
        }
        if (frame.state === 0x03) {
          analyzingStartedAt = Date.now();
          hasShownAnalyzingInCycle = true;
        }

        const isTerminalState = frame.state === 0x04 || frame.state === 0x05;
        const shouldFillAnalyzing = frame.percent >= 100 && !isTerminalState && !hasShownAnalyzingInCycle;
        if (shouldFillAnalyzing) {
          // 设备进度到 100% 代表吹气结束；若固件没有单独上报 0x03，这里只在 100% 节点补“分析中”。
          analyzingStartedAt = Date.now();
          hasShownAnalyzingInCycle = true;
        }
        const shouldKeepAnalyzing = hasShownAnalyzingInCycle && frame.state !== 0x01 && !isTerminalState;
        const displayState: DisplayStateCode = shouldKeepAnalyzing ? 0x03 : frame.state;

        set({
          // 同一轮一旦进入“分析中”，后续 100% 进度帧不能再把文字覆盖回“吹气中”。
          progressState: displayState,
          progressPercent: frame.state === 0x01 ? 0 : frame.percent,
          latestRawResult: null,
          latestDisplayValue: '--',
          latestColor: 'green',
        });
        if (frame.state !== 0x05) {
          scheduleStateTimeout(set);
        }
      }

      // 0x04 测试结果
      if (frame.code === 0x04) {
        const state = get();
        const now = Date.now();
        const last = state.recentRecords[0];

        // 重复结果帧直接忽略，避免已经完成后又被拉回“分析中”。
        if (last && last.rawResult === frame.rawResult && (now - last.timestamp) < 1500) {
          return;
        }

        clearResultResetTimer();
        clearStateTimeoutTimer();

        const newRecord: TestRecord = {
          id: `${now}`,
          timestamp: now,
          rawResult: frame.rawResult,
          unitAtTest: state.unit,
        };

        const nextRecent = [newRecord, ...state.recentRecords].slice(0, 5);

        // 同时保存到持久化记录中 (recordService)
        const display = buildDisplayResult(frame.rawResult, state.unit);
        const fullRecord: LocalRecord = {
          id: `${now}`,
          timestamp: new Date(now).toISOString(),
          rawResult: frame.rawResult,
          unit: state.unit,
          valueText: display.valueText,
          color: display.color,
          deviceName: state.connectedDevice?.name ?? 'Unknown',
        };
        const nextFull = [fullRecord, ...state.records];
        void saveRecords(nextFull);

        set({
          latestRawResult: frame.rawResult,
          latestDisplayValue: display.valueText,
          latestColor: display.color,
          progressState: 0x05,
          progressPercent: 100,
          recentRecords: nextRecent,
          records: nextFull
        });

        // 结果保留 3 秒后自动回准备态，确保下一轮进度能从 0 开始显示。
        resultResetTimer = setTimeout(() => {
          resetTestDisplay(set);
        }, 3000);
      }
    });
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  unit: 'mg/100mL',
  language: 'zh',
  devices: [],
  nearbyDevices: [],
  scanning: false,
  scanMessage: null,
  connectedDevice: null,
  connectionState: 'idle',
  progressState: 0x00,
  progressPercent: 0,
  latestRawResult: null,
  latestDisplayValue: '--',
  latestColor: 'green',
  records: [],
  recentRecords: [],
  syncStatus: 'idle',

  boot: async () => {
    // App 启动入口：加载持久化记录，并把 BLE 接收/断开回调绑定到全局 store。
    const records = await loadRecords();
    set({records});
    const receiver = bindReceiver(get, partial => set(partial));
    adapter.setReceiveHandler(receiver);
    adapter.setDisconnectHandler(() => {
      parser.reset();
      clearSyncTimer();
      clearResultResetTimer();
      clearStateTimeoutTimer();
      analyzingStartedAt = 0;
      hasShownAnalyzingInCycle = false;
      pendingSync?.reject(new Error('BLE disconnected'));
      pendingSync = null;
      set({
        connectedDevice: null,
        connectionState: 'idle',
        scanning: false,
        scanMessage: null,
        nearbyDevices: [],
        progressState: 0x00,
        progressPercent: 0,
        latestRawResult: null,
        latestDisplayValue: '--',
        latestColor: 'green',
        syncStatus: 'idle',
      });
    });
  },

  startScan: async () => {
    // 扫描只负责找设备；真正的名称过滤在回调里做，避免底层依赖广播服务 UUID。
    clearScanTimer();
    const granted = await ensureBlePermissions();
    if (!granted) {
      set({scanning: false, scanMessage: '请允许蓝牙和定位权限后重试', connectionState: get().connectedDevice ? 'connected' : 'idle'});
      throw new Error('Bluetooth permission denied');
    }

    set({scanning: true, scanMessage: null, connectionState: 'scanning', devices: [], nearbyDevices: []});
    try {
      await adapter.startScan(device => {
        const displayName = device.name === 'Unknown' ? device.localName ?? device.name : device.name;
        const normalizedDevice = {...device, name: displayName};
        if (isAllowedDeviceName(displayName) || isAllowedDeviceName(device.localName)) {
          const current = get().devices;
          if (current.some(item => item.id === device.id)) return;
          set({devices: sortBySignalStrength([...current, normalizedDevice]), scanMessage: null});
          // 命中目标后继续短暂搜索，让用户能看到列表稳定刷新；3 秒后自动停扫。
          clearScanTimer();
          scanTimer = setTimeout(() => {
            void get().stopScan();
          }, 3000);
          return;
        }

        const currentNearby = get().nearbyDevices;
        if (currentNearby.some(item => item.id === device.id)) return;
        // 其它设备只展示少量，帮助用户确认“手机正在扫描”，避免列表被耳机/手环刷屏。
        set({nearbyDevices: sortBySignalStrength([...currentNearby, normalizedDevice]).slice(0, 5)});
      }, message => {
        set({scanMessage: message});
      });
      scanTimer = setTimeout(() => {
        // 防止搜索弹窗无限转圈：12 秒没扫到就停止，并给用户明确提示。
        if (get().devices.length === 0) {
          set({scanMessage: String(I18N[get().language].bt.timeout)});
        }
        void get().stopScan();
      }, 12000);
    } catch (error) {
      clearScanTimer();
      set({scanning: false, scanMessage: error instanceof Error ? error.message : '蓝牙搜索失败', connectionState: get().connectedDevice ? 'connected' : 'idle'});
      throw error;
    }
  },

  stopScan: async () => {
    clearScanTimer();
    await adapter.stopScan();
    set({scanning: false, connectionState: get().connectedDevice ? 'connected' : 'idle'});
  },

  connectDevice: async (device: DeviceInfo) => {
    clearScanTimer();
    const connected = await adapter.connect(device.id);
    set({connectedDevice: connected, connectionState: 'connected'});
    try {
      // 每次连接成功都自动同步一次手机当前时间，失败也不影响蓝牙连接。
      await get().syncTime();
    } catch {
      set({syncStatus: 'failed'});
      setTimeout(() => set({syncStatus: 'idle'}), 2000);
    }
  },

  disconnectDevice: async () => {
    await adapter.disconnect();
    parser.reset();
    clearScanTimer();
    clearSyncTimer();
    clearResultResetTimer();
    clearStateTimeoutTimer();
    analyzingStartedAt = 0;
    hasShownAnalyzingInCycle = false;
    pendingSync?.reject(new Error('BLE disconnected'));
    pendingSync = null;
    set({
      connectedDevice: null,
      connectionState: 'idle',
      nearbyDevices: [],
      progressState: 0x00,
      progressPercent: 0,
      latestRawResult: null,
      latestDisplayValue: '--',
      latestColor: 'green',
      syncStatus: 'idle',
    });
  },

  syncTime: async () => {
    const state = get();
    if (state.connectionState !== 'connected') {
      throw new Error('connectFirst');
    }
    if (state.syncStatus === 'syncing' && pendingSync) {
      // 同步中禁止重复发送 0x01，直接复用当前等待中的 Promise。
      return pendingSync.promise;
    }

    set({ syncStatus: 'syncing' });

    let resolveSync: () => void = () => {};
    let rejectSync: (error: Error) => void = () => {};
    const promise = new Promise<void>((resolve, reject) => {
      resolveSync = resolve;
      rejectSync = reject;
    });
    pendingSync = {promise, resolve: resolveSync, reject: rejectSync};

    // 发送 0x01 配置设备时间帧，等待设备合法 0x01 回显。
    await adapter.write(buildTimeSyncFrame(new Date()));

    clearSyncTimer();
    syncTimer = setTimeout(() => {
      if (get().syncStatus === 'syncing') {
        finishSyncFailed(set, new Error('Time sync timeout'));
      }
    }, 3000);

    return promise;
  },

  changeUnit: (unit: UnitType) => {
    const latestRawResult = get().latestRawResult;
    const display = latestRawResult !== null ? buildDisplayResult(latestRawResult, unit) : null;
    set({
      unit,
      latestDisplayValue: display?.valueText ?? '--',
      latestColor: display?.color ?? 'green'
    });
  },

  setLanguage: (language: AppLanguage) => set({language}),
  clearRecords: async () => { await clearRecordsStorage(); set({records: [], recentRecords: []}); },
  exportRecords: async () => buildRecordsCsv(get().records),
}));
