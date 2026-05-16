// 粘包/半包解析器。
// BLE 串口透传经常一次上报多个包，或者把一个包拆成几段通知，所以这里要做缓冲。
import {getFrameLength, parseKnownFrame} from '@/protocol/frames';
import {isValidFrame} from '@/utils/crc16';
import type {ParsedFrame} from '@/types';

export class FrameParser {
  // 按字节缓存尚未解析完成的数据。
  private buffer: number[] = [];

  // 推入一段新收到的字节流，返回本次成功解析出的完整协议帧列表。
  push(chunk: ArrayLike<number>): ParsedFrame[] {
    for (let i = 0; i < chunk.length; i += 1) {
      this.buffer.push(chunk[i] & 0xff);
    }

    const frames: ParsedFrame[] = [];

    while (this.buffer.length > 0) {
      const code = this.buffer[0];
      const frameLength = getFrameLength(code);

      // 首字节不是已知功能码时，丢掉 1 字节继续找包头。
      if (!frameLength) {
        this.buffer.shift();
        continue;
      }

      // 当前缓存还不够一整帧，先等下一次通知再说。
      if (this.buffer.length < frameLength) {
        break;
      }

      const candidate = Uint8Array.from(this.buffer.slice(0, frameLength));

      // CRC 不对时，说明包头错位或中间有脏数据，同样丢 1 字节重找。
      if (!isValidFrame(candidate)) {
        this.buffer.shift();
        continue;
      }

      const parsed = parseKnownFrame(candidate);
      this.buffer.splice(0, frameLength);
      if (parsed) {
        frames.push(parsed);
      }
    }

    return frames;
  }

  // 断开连接或切设备时清空缓存，避免上一连接的残留字节污染新会话。
  reset(): void {
    this.buffer = [];
  }
}
