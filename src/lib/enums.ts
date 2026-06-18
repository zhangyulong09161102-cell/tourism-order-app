// 订单状态 — 精简为 3 个核心状态
export enum OrderStatus {
  待处理 = '待处理',
  已核销 = '已核销',
  已取消 = '已取消',
}

// 产品类型
export enum ProductCategory {
  雨林徒步 = '雨林徒步',
  景区门票 = '景区门票',
  一日游 = '一日游',
  套票 = '套票',
  其他 = '其他',
}

// 处理方式
export enum FulfillmentType {
  需要报团 = '需要报团',
  需要出票 = '需要出票',
  需要预约 = '需要预约',
  需要发给对接人确认 = '需要发给对接人确认',
  只记录 = '只记录',
}

// 出行方式
export enum TravelMode {
  拼团 = '拼团',
  小团 = '小团',
  独立团 = '独立团',
  自驾 = '自驾',
  独立自驾 = '独立自驾',
  包车独立 = '包车独立',
  拼团自驾 = '拼团自驾',
  大巴集合点 = '大巴集合点',
  不适用 = '不适用',
}

// 证件类型
export enum IdType {
  身份证 = '身份证',
  护照 = '护照',
  其他 = '其他',
}

// 状态颜色映射（3 个核心状态）
export const STATUS_COLORS: Record<OrderStatus, string> = {
  [OrderStatus.待处理]: 'bg-yellow-100 text-yellow-700',
  [OrderStatus.已核销]: 'bg-teal-100 text-teal-700',
  [OrderStatus.已取消]: 'bg-gray-100 text-gray-500',
};

// 重新导出 Order (类型) 等以便同一命名空间中使用
export type { Order, Tourist, Settings, ParseResult, DashboardStats, SearchQuery } from './types';
