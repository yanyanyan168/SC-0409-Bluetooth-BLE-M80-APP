// 串口透传协议帧定义。
// 这一层不关心 BLE 还是经典蓝牙，只关心最终收发的字节内容。
import {appendCrc} from '@/utils/crc16';
import type {ParsedFrame, ProgressFrame, ResultFrame, TimeEchoFrame} from '@/types';

// 当前需求文档里已经明确的帧长。
export const FRAME_LENGTHS: Record<number, number> = {
  0x01: 10,
  0x04: 5,
  0x05: 6,
};

// 根据功能码返回固定帧长，给粘包/半包解析器使用。
export function getFrameLength(code: number): number | undefined {
  return FRAME_LENGTHS[code];
}

// 组 0x01 时间同步帧。
// 设备连接成功后，APP 先把手机当前时间下发给设备。
export function buildTimeSyncFrame(date: Date): Uint8Array {
  const year = date.getFullYear();
  // 年份按低字节在前发送，例如 2026 => EA 07，最后 appendCrc 会补 2 字节 CRC。
  return appendCrc([
    0x01,
    year & 0xff,
    (year >> 8) & 0xff,
    date.getMonth() + 1,
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
  ]);
}

// 把已经通过 CRC 校验的完整帧解析成上层更容易使用的对象。
export function parseKnownFrame(frame: Uint8Array): ParsedFrame | null {
  switch (frame[0]) {
    case 0x01:
      return {
        code: 0x01,
        year: frame[1] | (frame[2] << 8),
        month: frame[3],
        day: frame[4],
        hour: frame[5],
        minute: frame[6],
        second: frame[7],
      } satisfies TimeEchoFrame;
    case 0x04:
      // 0x04 是实时测试结果，当前协议结果值为小端 16 bit 原始值。
      return {
        code: 0x04,
        rawResult: frame[1] | (frame[2] << 8),
      } satisfies ResultFrame;
    case 0x05:
      // 0x05 是流程状态：frame[1] 状态，frame[2] 进度百分比，frame[3] 序号。
      return {
        code: 0x05,
        state: frame[1] as ProgressFrame['state'],
        percent: frame[2],
        seq: frame[3],
      } satisfies ProgressFrame;
    default:
      return null;
  }
}
