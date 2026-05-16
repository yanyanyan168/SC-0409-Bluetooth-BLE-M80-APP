# D9000 BLE App

本工程根据 `D9000_APP需求说明_V1.1.md` 创建，当前为 React Native + TypeScript + BLE 串口透传架构骨架。

## 当前范围

- BLE 设备扫描、连接、断开抽象
- 协议帧 `0x01`、`0x04`、`0x05`
- 实时测试页、记录页、设置页
- 本地记录保存与 CSV 导出预留
- Mock BLE 流程，便于在 UUID 未定前联调 UI 和状态机

## 已确认的下位机 GATT

- Service UUID: `FD00`
- Write Characteristic: `FD02`
- Notify Characteristic: `FD03`
- 业务协议仍然是串口透传字节流，上层继续按 `0x01/0x04/0x05 + CRC16` 解析

## 暂未接入

- Android 原生权限清单和 Gradle 工程
- iOS 原生工程
- `0x02` 历史记录查询
- `0xFF` 休眠唤醒

## 下一步

1. 生成 React Native 原生 Android 工程。
2. 安装依赖并接通 `react-native-ble-plx`。
3. 用真实设备联调 `0x05` 进度帧与 `0x04` 结果帧。
