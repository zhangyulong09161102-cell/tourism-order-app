import { Order, Tourist } from './types';
import { FulfillmentType, ProductCategory, TravelMode, IdType } from './enums';
import { formatDateWithWeekday } from './date-utils';

function formatTouristInfo(tourist: Tourist): string {
  const idTypeName = tourist.idType === IdType.身份证 ? '身份证' : tourist.idType === IdType.护照 ? '护照' : '其他';
  return `${tourist.name} ${idTypeName} ${tourist.idNumber}`;
}

function getProductCategoryName(category: ProductCategory): string {
  const names: Record<ProductCategory, string> = {
    [ProductCategory.雨林徒步]: '雨林徒步',
    [ProductCategory.景区门票]: '景区门票',
    [ProductCategory.一日游]: '一日游',
    [ProductCategory.套票]: '套票',
    [ProductCategory.其他]: '其他',
  };
  return names[category] || '未知';
}

function getTravelModeName(mode: TravelMode): string {
  const names: Record<string, string> = {
    [TravelMode.拼团]: '拼团',
    [TravelMode.小团]: '小团',
    [TravelMode.独立团]: '独立团',
    [TravelMode.自驾]: '自驾',
    [TravelMode.独立自驾]: '独立自驾',
    [TravelMode.包车独立]: '包车独立',
    [TravelMode.拼团自驾]: '拼团自驾',
    [TravelMode.大巴集合点]: '大巴集合点',
    [TravelMode.不适用]: '不适用',
  };
  return names[mode] || mode || '未知';
}

export function generateWechatText(order: Order): string {
  return generateWechatMessage(order);
}

function getFulfillmentTypeName(type: FulfillmentType): string {
  const names: Record<FulfillmentType, string> = {
    [FulfillmentType.需要报团]: '需要报团',
    [FulfillmentType.需要出票]: '需要出票',
    [FulfillmentType.需要预约]: '需要预约',
    [FulfillmentType.需要发给对接人确认]: '需要发给对接人确认',
    [FulfillmentType.只记录]: '只记录',
  };
  return names[type] || '未知';
}

export function generateReportGroupTemplate(order: Order): string {
  const lines: string[] = [];

  lines.push('【报团确认】');
  lines.push('');
  lines.push(`📍 产品：${order.productName || getProductCategoryName(order.productCategory)}`);
  lines.push(`🗓 使用日期：${formatDateWithWeekday(order.useDate)}`);
  lines.push(`🚗 出行方式：${getTravelModeName(order.travelMode)}`);
  if (order.groupType) {
    lines.push(`👥 团型：${order.groupType}`);
  }
  lines.push(`👥 人数：${order.totalCount}人`);
  lines.push('');

  if (order.tourists.length > 0) {
    lines.push('【游客身份信息】');
    order.tourists.forEach((tourist, index) => {
      lines.push(`${index + 1}. ${formatTouristInfo(tourist)}`);
    });
    lines.push('');
  }

  lines.push('【集合信息】');
  if (order.hotelLocation) {
    lines.push(`🏨 酒店位置：${order.hotelLocation}`);
  }
  if (order.meetingLocation) {
    lines.push(`📍 集合地点：${order.meetingLocation}`);
  }
  if (order.departureTime) {
    lines.push(`🕐 出发时间：${order.departureTime}`);
  }
  if (order.meetingTime) {
    lines.push(`⏰ 集合时间：${order.meetingTime}`);
  }
  if (order.carPlateNumber) {
    lines.push(`🚐 车牌号：${order.carPlateNumber}`);
  }
  lines.push('');

  if (order.supplier) {
    lines.push(`🏢 对接方：${order.supplier}`);
  }

  if (order.customerRequirements || order.requirementTags.length > 0) {
    lines.push('');
    lines.push('【特殊要求】');
    if (order.requirementTags.length > 0) {
      lines.push(`🏷 标签：${order.requirementTags.join('、')}`);
    }
    if (order.customerRequirements) {
      lines.push(`📝 要求：${order.customerRequirements}`);
    }
  }

  lines.push('');
  lines.push('-------------------');
  lines.push(`📞 联系人：${order.contactName} ${order.contactPhone}`);
  lines.push('请回复确认，感谢配合！');

  return lines.join('\n');
}

export function generateIssueTicketTemplate(order: Order): string {
  const lines: string[] = [];

  lines.push('【出票确认】');
  lines.push('');
  lines.push(`🎫 产品：${order.productName || getProductCategoryName(order.productCategory)}`);
  lines.push(`🗓 使用日期：${formatDateWithWeekday(order.useDate)}`);
  lines.push(`👥 人数：${order.totalCount}人`);
  lines.push('');

  if (order.tourists.length > 0) {
    lines.push('【游客身份信息】');
    order.tourists.forEach((tourist, index) => {
      lines.push(`${index + 1}. ${formatTouristInfo(tourist)}`);
    });
    lines.push('');
  }

  if (order.meetingLocation) {
    lines.push(`📍 取票地点：${order.meetingLocation}`);
  }

  if (order.supplier) {
    lines.push(`🏢 供应商：${order.supplier}`);
  }

  if (order.customerRequirements || order.requirementTags.length > 0) {
    lines.push('');
    if (order.requirementTags.length > 0) {
      lines.push(`🏷 标签：${order.requirementTags.join('、')}`);
    }
    if (order.customerRequirements) {
      lines.push(`📝 要求：${order.customerRequirements}`);
    }
  }

  lines.push('');
  lines.push('-------------------');
  lines.push(`📞 联系人：${order.contactName} ${order.contactPhone}`);
  lines.push('请及时出票并回复确认！');

  return lines.join('\n');
}

export function generateReservationTemplate(order: Order): string {
  const lines: string[] = [];

  lines.push('【预约确认】');
  lines.push('');
  lines.push(`📍 产品：${order.productName || getProductCategoryName(order.productCategory)}`);
  lines.push(`🗓 预约日期：${formatDateWithWeekday(order.useDate)}`);
  if (order.departureTime) {
    lines.push(`🕐 预约时间：${order.departureTime}`);
  }
  lines.push(`👥 人数：${order.totalCount}人`);
  lines.push('');

  if (order.tourists.length > 0) {
    lines.push('【游客身份信息】');
    order.tourists.forEach((tourist, index) => {
      lines.push(`${index + 1}. ${formatTouristInfo(tourist)}`);
    });
    lines.push('');
  }

  if (order.hotelLocation) {
    lines.push(`🏨 酒店位置：${order.hotelLocation}`);
  }
  if (order.meetingLocation) {
    lines.push(`📍 预约地点：${order.meetingLocation}`);
  }
  if (order.meetingTime) {
    lines.push(`⏰ 预约时间：${order.meetingTime}`);
  }

  if (order.supplier) {
    lines.push(`🏢 供应商：${order.supplier}`);
  }

  if (order.customerRequirements || order.requirementTags.length > 0) {
    lines.push('');
    if (order.requirementTags.length > 0) {
      lines.push(`🏷 标签：${order.requirementTags.join('、')}`);
    }
    if (order.customerRequirements) {
      lines.push(`📝 要求：${order.customerRequirements}`);
    }
  }

  lines.push('');
  lines.push('-------------------');
  lines.push(`📞 联系人：${order.contactName} ${order.contactPhone}`);
  lines.push('请回复预约是否成功！');

  return lines.join('\n');
}

export function generateRecordOnlyTemplate(order: Order): string {
  const lines: string[] = [];

  lines.push('【订单记录】');
  lines.push('');
  lines.push(`📍 产品：${order.productName || getProductCategoryName(order.productCategory)}`);
  lines.push(`🗓 使用日期：${formatDateWithWeekday(order.useDate)}`);
  lines.push(`👥 人数：${order.totalCount}人`);
  lines.push('');

  if (order.tourists.length > 0) {
    lines.push('【游客身份信息】');
    order.tourists.forEach((tourist, index) => {
      lines.push(`${index + 1}. ${tourist.name} 身份证 ${tourist.idNumber}`);
    });
    lines.push('');
  }

  lines.push(`📞 联系人：${order.contactName} ${order.contactPhone}`);

  return lines.join('\n');
}

export function generateWechatMessage(order: Order): string {
  switch (order.fulfillmentType) {
    case FulfillmentType.需要报团:
      return generateReportGroupTemplate(order);
    case FulfillmentType.需要出票:
      return generateIssueTicketTemplate(order);
    case FulfillmentType.需要预约:
      return generateReservationTemplate(order);
    case FulfillmentType.需要发给对接人确认:
      return generateReportGroupTemplate(order);
    case FulfillmentType.只记录:
      return generateRecordOnlyTemplate(order);
    default:
      return generateRecordOnlyTemplate(order);
  }
}