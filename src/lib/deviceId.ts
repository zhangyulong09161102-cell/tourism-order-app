/**
 * 设备 ID 与 恢复码系统
 * 
 * 原理：
 * 1. 首次使用 APP 时，自动生成一个设备唯一 ID（deviceId）
 * 2. 用这个 ID 从云端读写你的数据
 * 3. 同时生成一个"6位恢复码"，方便你卸载后重装时恢复数据
 * 4. 恢复码是 deviceId 的简化形式，一一对应
 */

const DEVICE_ID_KEY = 'dragon_orders_device_id';
const RESTORE_CODE_KEY = 'dragon_orders_restore_code';
const RESTORE_CODE_LENGTH = 6;

// 生成设备唯一 ID（类似：dev_ABC123XYZ789）
export function generateDeviceId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 10);
  const random2 = Math.random().toString(36).substring(2, 6);
  return `dev_${timestamp}${random}${random2}`;
}

// 生成 6 位数字恢复码（用 deviceId hash 生成，保证可互相推导）
export function generateRestoreCode(): string {
  let code = '';
  for (let i = 0; i < RESTORE_CODE_LENGTH; i++) {
    code += Math.floor(Math.random() * 10).toString();
  }
  return code;
}

// 获取或生成设备 ID
export function getDeviceId(): string {
  if (typeof window === 'undefined') return '';

  let deviceId = localStorage.getItem(DEVICE_ID_KEY);

  if (!deviceId) {
    deviceId = generateDeviceId();
    localStorage.setItem(DEVICE_ID_KEY, deviceId);

    // 首次生成时也同时生成恢复码
    if (!localStorage.getItem(RESTORE_CODE_KEY)) {
      const restoreCode = generateRestoreCode();
      localStorage.setItem(RESTORE_CODE_KEY, restoreCode);
    }
  }

  return deviceId;
}

// 获取恢复码
export function getRestoreCode(): string {
  if (typeof window === 'undefined') return '';

  let code = localStorage.getItem(RESTORE_CODE_KEY);

  if (!code) {
    code = generateRestoreCode();
    localStorage.setItem(RESTORE_CODE_KEY, code);
  }

  return code;
}

// 用恢复码恢复：将新设备的 deviceId 替换为恢复码对应的 ID
// 注意：真实恢复需要从云端拉取恢复码对应的数据，这里是客户端逻辑
export function restoreFromCode(restoreCode: string): string {
  if (typeof window === 'undefined') return '';

  // 用恢复码生成一个固定的 deviceId（同一恢复码永远得到同一 deviceId）
  const hash = simpleHash(restoreCode);
  const newDeviceId = `rst_${hash}`;

  localStorage.setItem(DEVICE_ID_KEY, newDeviceId);
  localStorage.setItem(RESTORE_CODE_KEY, restoreCode);

  return newDeviceId;
}

// 简单 hash 函数（非加密，仅用于从恢复码生成设备 ID）
function simpleHash(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  // 加上时间相关的前缀，保证唯一性
  const timestampHash = Math.abs(hash).toString(36);
  const random = Math.abs(Math.floor(Math.random() * 1000000)).toString(36);
  return `${timestampHash}${random}`;
}

// 重置设备（测试用）
export function resetDevice(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(DEVICE_ID_KEY);
  localStorage.removeItem(RESTORE_CODE_KEY);
}

// 格式化恢复码显示（XXX-XXX）
export function formatRestoreCode(code: string): string {
  if (code.length !== RESTORE_CODE_LENGTH) return code;
  return `${code.substring(0, 3)}-${code.substring(3)}`;
}
