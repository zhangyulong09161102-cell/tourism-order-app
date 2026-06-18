import { ValidationResult, ValidationError, Order, Tourist } from './types';
import { isDateBeforeToday } from './date-utils';

// 校验手机号
export function validatePhone(phone: string): ValidationResult {
  const errors: ValidationError[] = [];
  
  if (!phone) {
    errors.push({
      field: 'contactPhone',
      message: '联系电话不能为空',
      type: 'error',
    });
    return { valid: false, errors };
  }
  
  // 去掉空格和横杠
  const cleaned = phone.replace(/[\s-]/g, '');
  
  if (!/^1[3-9]\d{9}$/.test(cleaned)) {
    errors.push({
      field: 'contactPhone',
      message: `手机号格式错误：${cleaned}（应为11位数字）`,
      type: 'error',
    });
  }
  
  return { valid: errors.length === 0, errors };
}

// 校验身份证
export function validateIdCard(idCard: string): ValidationResult {
  const errors: ValidationError[] = [];
  
  if (!idCard) {
    errors.push({
      field: 'idNumber',
      message: '身份证号不能为空',
      type: 'error',
    });
    return { valid: false, errors };
  }
  
  // 去掉空格
  const cleaned = idCard.replace(/\s/g, '').toUpperCase();
  
  // 检查长度
  if (cleaned.length !== 18) {
    errors.push({
      field: 'idNumber',
      message: `身份证号长度错误：${cleaned.length}位（应为18位）`,
      type: 'error',
    });
    return { valid: false, errors };
  }
  
  // 检查格式：前17位为数字，最后一位可为数字或X
  if (!/^\d{17}[\dXx]$/.test(cleaned)) {
    errors.push({
      field: 'idNumber',
      message: `身份证号格式错误：${cleaned}`,
      type: 'error',
    });
  }
  
  return { valid: errors.length === 0, errors };
}

// 校验日期
export function validateDate(dateStr: string, dateConfirmed: boolean): ValidationResult {
  const errors: ValidationError[] = [];
  
  if (!dateStr) {
    errors.push({
      field: 'useDate',
      message: '日期不能为空',
      type: 'error',
    });
    return { valid: false, errors };
  }
  
  // 检查日期格式
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    errors.push({
      field: 'useDate',
      message: `日期格式错误：${dateStr}（应为 YYYY-MM-DD）`,
      type: 'error',
    });
    return { valid: false, errors };
  }
  
  // 检查日期是否早于今天
  if (isDateBeforeToday(dateStr)) {
    errors.push({
      field: 'useDate',
      message: `日期异常：${dateStr} 早于今天，请手动确认`,
      type: 'warning',
    });
  }
  
  // 如果日期未确认，添加警告
  if (!dateConfirmed) {
    errors.push({
      field: 'dateConfirmed',
      message: '日期尚未确认，请点击确认',
      type: 'warning',
    });
  }
  
  return { valid: errors.filter(e => e.type === 'error').length === 0, errors };
}

// 校验人数
export function validateCount(totalCount: number, tourists: Tourist[]): ValidationResult {
  const errors: ValidationError[] = [];
  
  if (!totalCount || totalCount <= 0) {
    errors.push({
      field: 'totalCount',
      message: '人数必须大于0',
      type: 'error',
    });
    return { valid: false, errors };
  }
  
  if (tourists.length === 0) {
    errors.push({
      field: 'tourists',
      message: '游客信息不能为空',
      type: 'error',
    });
    return { valid: false, errors };
  }
  
  if (totalCount !== tourists.length) {
    errors.push({
      field: 'totalCount',
      message: `人数不一致：填写${totalCount}人，实际识别${tourists.length}位游客`,
      type: 'error',
    });
  }
  
  return { valid: errors.length === 0, errors };
}

// 校验游客列表
export function validateTourists(tourists: Tourist[]): ValidationResult {
  const errors: ValidationError[] = [];
  
  for (let i = 0; i < tourists.length; i++) {
    const tourist = tourists[i];
    
    if (!tourist.name) {
      errors.push({
        field: `tourist_${i}_name`,
        message: `第${i + 1}位游客姓名为空`,
        type: 'error',
      });
    }
    
    const idResult = validateIdCard(tourist.idNumber);
    if (!idResult.valid) {
      errors.push(...idResult.errors.map(e => ({
        ...e,
        field: `tourist_${i}_idNumber`,
        message: `第${i + 1}位游客：${e.message}`,
      })));
    }
  }
  
  return { valid: errors.length === 0, errors };
}

// 校验完整订单
export function validateOrder(order: Partial<Order>, checkCopy: boolean = false): ValidationResult {
  const errors: ValidationError[] = [];
  
  // 必填字段校验
  if (!order.productName) {
    errors.push({ field: 'productName', message: '产品名称不能为空', type: 'error' });
  }
  
  if (!order.useDate) {
    errors.push({ field: 'useDate', message: '日期不能为空', type: 'error' });
  }
  
  // 日期校验
  if (order.useDate) {
    const dateResult = validateDate(order.useDate, order.dateConfirmed || false);
    errors.push(...dateResult.errors);
  }
  
  // 手机号校验
  if (order.contactPhone) {
    const phoneResult = validatePhone(order.contactPhone);
    errors.push(...phoneResult.errors);
  } else {
    errors.push({ field: 'contactPhone', message: '联系电话不能为空', type: 'error' });
  }
  
  // 人数校验
  if (order.totalCount !== undefined && order.tourists) {
    const countResult = validateCount(order.totalCount, order.tourists);
    errors.push(...countResult.errors);
  }
  
  // 游客校验
  if (order.tourists && order.tourists.length > 0) {
    const touristResult = validateTourists(order.tourists);
    errors.push(...touristResult.errors);
  }
  
  // 如果要复制微信信息，需要更严格校验
  if (checkCopy) {
    // 日期未确认不允许复制
    if (!order.dateConfirmed) {
      errors.push({
        field: 'dateConfirmed',
        message: '日期尚未确认，不允许复制微信信息',
        type: 'error',
      });
    }
    
    // 手机号错误不允许复制
    if (order.contactPhone) {
      const phoneResult = validatePhone(order.contactPhone);
      if (!phoneResult.valid) {
        errors.push({
          field: 'contactPhone',
          message: '手机号错误，不允许复制微信信息',
          type: 'error',
        });
      }
    }
    
    // 人数不一致不允许复制
    if (order.totalCount !== undefined && order.tourists) {
      if (order.totalCount !== order.tourists.length) {
        errors.push({
          field: 'totalCount',
          message: '人数不一致，不允许复制微信信息',
          type: 'error',
        });
      }
    }
    
    // 游客身份证错误不允许复制
    if (order.tourists) {
      for (let i = 0; i < order.tourists.length; i++) {
        const idResult = validateIdCard(order.tourists[i].idNumber);
        if (!idResult.valid) {
          errors.push({
            field: 'tourist_id',
            message: `第${i + 1}位游客身份证错误，不允许复制微信信息`,
            type: 'error',
          });
        }
      }
    }
  }
  
  return { 
    valid: errors.filter(e => e.type === 'error').length === 0, 
    errors,
  };
}

// 检查是否可以复制微信信息
export function canCopyWechatMessage(order: Partial<Order>): ValidationResult {
  return validateOrder(order, true);
}
