const CRC_POLY = 0xA001;

export function crc16Modbus(data: ArrayLike<number>, length: number = data.length): number {
  // 设备协议使用 Modbus CRC16，小端附在帧尾：低字节在前，高字节在后。
  let crc = 0xffff;

  for (let i = 0; i < length; i += 1) {
    crc ^= data[i] & 0xff;

    for (let bit = 0; bit < 8; bit += 1) {
      if (crc & 0x0001) {
        crc = (crc >> 1) ^ CRC_POLY;
      } else {
        crc >>= 1;
      }
    }
  }

  return crc & 0xffff;
}

export function appendCrc(payload: number[]): Uint8Array {
  // 所有 APP 主动发送的帧都从这里补 CRC，避免各处重复写校验逻辑。
  const crc = crc16Modbus(payload);
  return Uint8Array.from([...payload, crc & 0xff, (crc >> 8) & 0xff]);
}

export function isValidFrame(frame: ArrayLike<number>): boolean {
  if (frame.length < 3) {
    return false;
  }

  // 接收帧必须先通过 CRC 校验，后续解析层才会认为它是合法回包。
  const expected = crc16Modbus(frame, frame.length - 2);
  const low = frame[frame.length - 2] & 0xff;
  const high = frame[frame.length - 1] & 0xff;
  return low === (expected & 0xff) && high === ((expected >> 8) & 0xff);
}
