export const ALLOWED_DEVICE_NAMES = ['M80', 'M90', 'D9000'];

export function isAllowedDeviceName(name?: string | null): boolean {
  if (!name) {
    return false;
  }

  const normalized = name.trim().toUpperCase();
  return ALLOWED_DEVICE_NAMES.some(deviceName => normalized.includes(deviceName));
}
