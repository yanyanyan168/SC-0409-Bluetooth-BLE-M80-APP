# M80-APP 文件导航

项目根目录：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base
```

这份文档给 APP 新手使用：想改某个界面或功能时，先看这里找到对应文件。

## 1. 入口和页面切换

### APP 总入口

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\App.tsx
```

主要负责：

- APP 启动后调用 `boot()` 初始化全局状态。
- 管理内部页面切换：主页、历史记录、系统设置。
- 左下角设置按钮入口。
- 记录页/设置页顶部返回栏。

如果你想改：

- 左下角设置按钮位置或样式，改 `App.tsx`。
- 是否显示底部菜单栏，改 `App.tsx`。
- 记录页/设置页返回按钮样式，改 `App.tsx`。

## 2. 首页和测试界面

### 实时测试主页

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\screens\TestScreen.tsx
```

主要负责：

- 首页顶部标题。
- 右上角蓝牙状态入口。
- 中间圆环显示。
- 同步时间按钮。
- 下半屏最近 5 条记录。
- 打开蓝牙弹窗。

如果你想改：

- 首页布局，改 `TestScreen.tsx`。
- 同步时间按钮位置/样式，改 `TestScreen.tsx`。
- 最近记录显示样式，改 `TestScreen.tsx`。
- 右上角蓝牙状态按钮，改 `TestScreen.tsx`。

### 圆环和状态显示

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\components\ProgressRing.tsx
```

主要负责：

- 进度圆环。
- 圈内百分比。
- 圈内测试结果。
- 状态文字：等待吹气、吹气中、分析中、吹气不足/失败、测试完成。
- 结果颜色：绿、黄、红。

设备状态对应关系：

```text
0x01 等待吹气：进度 0
0x02 吹气中：显示吹气进度
0x03 分析中：显示分析中
0x04 吹气失败：显示吹气不足/失败，进度归 0
0x05 完成：显示测试完成，等待或显示结果
```

如果你想改：

- 圆环大小、线宽、颜色，改 `ProgressRing.tsx`。
- 圈内字体大小，改 `ProgressRing.tsx` 底部 `styles`。
- 状态文案，改 `statusTextMap`。
- 结果颜色阈值，优先看 `src/utils/units.ts`。

## 3. 蓝牙搜索、连接和断开

### 蓝牙弹窗

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\components\BluetoothModal.tsx
```

主要负责：

- 点击右上角蓝牙状态后弹出的设备列表。
- 显示“正在搜索设备”。
- 显示可连接设备列表。
- 点击设备连接。
- 已连接时点击断开。
- 关闭弹窗。

如果你想改：

- 弹窗样式，改 `BluetoothModal.tsx`。
- 搜索中文字，改 `useAppStore.ts` 里的 `I18N.bt.searching`。
- 连接中/已连接/断开文案，改 `useAppStore.ts` 里的 `I18N.bt`。

### BLE 底层适配器

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\bluetooth\BleUartAdapter.ts
```

主要负责：

- 调用手机 BLE 能力。
- 扫描设备。
- 连接设备。
- 监听通知。
- 写入命令。
- 断开连接。

当前 UUID：

```text
服务 UUID：0000FD00-0000-1000-8000-00805F9B34FB
READ：    0000FD01-0000-1000-8000-00805F9B34FB
WRITE：   0000FD02-0000-1000-8000-00805F9B34FB
NOTIFY：  0000FD03-0000-1000-8000-00805F9B34FB
```

如果你想改：

- BLE UUID，改 `BleUartAdapter.ts`。
- 扫描策略，改 `startScan()`。
- 写入方式，改 `write()`。
- 通知接收，改 `connect()` 里的 `monitorCharacteristicForService()`。

### 蓝牙类型定义

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\bluetooth\types.ts
```

主要负责：

- 定义 BLE 适配器接口。
- 定义服务/读/写/通知 UUID 结构。

一般不常改，除非 BLE 适配层要扩展新能力。

## 4. 全局状态和业务逻辑

### Zustand 全局 Store

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\store\useAppStore.ts
```

这是最重要的业务文件。

主要负责：

- 全局语言。
- 当前单位。
- 蓝牙扫描状态。
- 当前连接设备。
- 测试进度状态。
- 最新测试结果。
- 最近记录。
- 长期记录。
- 自动同步时间。
- 手动同步时间。
- 收到设备回包后的处理。

关键逻辑：

- `boot()`：APP 启动初始化。
- `startScan()`：开始搜索蓝牙设备。
- `connectDevice()`：连接设备，连接成功后自动同步时间。
- `disconnectDevice()`：断开连接并复位显示。
- `syncTime()`：发送 0x01 时间同步帧，等待 0x01 回显。
- `bindReceiver()`：处理设备通知回包。

设备回包处理：

```text
0x01：同步时间回显，认为同步成功
0x05：流程状态和进度
0x04：实时测试结果，保存记录，显示 3 秒后回到准备态
```

如果你想改：

- 多语言文案，改 `I18N`。
- 蓝牙搜索超时时间，改 `startScan()` 里的 `12000`。
- 同步时间超时时间，改 `syncTime()` 里的 `3000`。
- 测试完成后结果保留时间，改 `resultResetTimer` 的 `3000`。
- 最近记录最多显示几条，改 `slice(0, 5)`。

## 5. 协议解析和组包

### 协议帧定义

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\protocol\frames.ts
```

主要负责：

- 定义每种功能码的帧长度。
- 生成 0x01 时间同步帧。
- 把合法帧解析成对象。

当前帧长：

```text
0x01：10 字节
0x04：5 字节
0x05：6 字节
```

如果设备协议变了，优先检查这个文件。

### 粘包/半包解析器

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\protocol\frameParser.ts
```

主要负责：

- BLE notify 可能一次收到半帧或多帧。
- 这里做缓存、拆包、CRC 校验。
- 校验通过后再交给 `frames.ts` 解析。

一般不要轻易改，除非协议帧格式变化。

### CRC 校验

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\utils\crc16.ts
```

主要负责：

- Modbus CRC16 计算。
- 给发送帧补 CRC。
- 校验接收帧 CRC。

一般不要改，除非设备端 CRC 算法变化。

## 6. 记录和导出

### 历史记录页面

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\screens\RecordsScreen.tsx
```

主要负责：

- 显示全部历史记录。
- 导出 CSV 内容。
- 清空记录。

如果你想改历史记录列表样式，改这里。

### 记录存储服务

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\services\recordService.ts
```

主要负责：

- 从手机本地读取记录。
- 保存记录。
- 清空记录。
- 生成 CSV 文本。

记录只来自 0x04 实时测试结果，不从设备 0x02 查询历史。

## 7. 设置页面

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\screens\SettingsScreen.tsx
```

主要负责：

- 单位切换。
- 中文/英文切换。

如果你想增加新的设置项，改这里，并在 `useAppStore.ts` 增加对应状态。

## 8. 单位换算和颜色

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\utils\units.ts
```

主要负责：

- 原始结果换算成显示值。
- 根据结果返回颜色：green/yellow/red。

如果客户要求修改阈值或单位换算公式，优先改这里。

## 9. 时间格式

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\utils\time.ts
```

主要负责：

- 最近记录时间显示。
- 历史记录时间显示。

如果想改日期格式，改这里。

## 10. 颜色主题

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\theme\colors.ts
```

主要负责：

- 页面背景色。
- 圆环颜色。
- 卡片颜色。
- 成功/警告/失败颜色。

如果想统一换 UI 色系，优先改这里。

## 11. 类型定义

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\src\types\index.ts
```

主要负责：

- 设备信息类型。
- 协议帧类型。
- 记录类型。
- 单位类型。

如果新增协议帧或记录字段，需要同步改这里。

## 12. Android 原生配置

### Android 权限、应用名、入口 Activity

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\android\app\src\main\AndroidManifest.xml
```

主要负责：

- 蓝牙权限。
- 定位权限。
- 应用入口 Activity。
- 应用显示名引用。

### Android 打包和签名

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\android\app\build.gradle
```

主要负责：

- Android applicationId。
- 版本号。
- APK 名称。
- release 签名配置。
- ABI 分包。
- R8 和资源压缩。

### Android 应用名

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\android\app\src\main\res\values\strings.xml
```

当前应用名：

```text
M80-APP
```

### Android 图标

目录：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\android\app\src\main\res\mipmap-*
```

如果换 Android 图标，需要替换这些目录里的 `ic_launcher.png` 和 `ic_launcher_round.png`。

## 13. iOS 原生配置

### iOS 权限和显示名

文件：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\ios\D9000Base\Info.plist
```

主要负责：

- iOS 应用显示名。
- 蓝牙权限说明。
- 定位权限说明。
- 后台蓝牙模式。

### iOS 图标

目录：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\ios\D9000Base\Images.xcassets\AppIcon.appiconset
```

如果换 iOS 图标，需要重新生成这里的多尺寸 PNG。

## 14. 常用命令

类型检查：

```bash
npm run typecheck
```

运行测试：

```bash
npm test -- --runInBand
```

生成 Android release APK：

```bash
npm run apkRelease
```

当前 APK 输出目录：

```text
D:\CODEX TEMP\Bluetooth APP\D9000Base\android\app\build\outputs\apk\release
```

## 15. 给新手的安全建议

- 想改界面，优先改 `src/screens` 和 `src/components`。
- 想改 BLE 协议，优先改 `src/protocol`，不要先动底层适配器。
- 想改蓝牙 UUID，改 `src/bluetooth/BleUartAdapter.ts`。
- 想改文案，优先改 `src/store/useAppStore.ts` 里的 `I18N`。
- 想改颜色，优先改 `src/theme/colors.ts`。
- 每次改完先运行 `npm run typecheck`，确认没有破坏编译。
