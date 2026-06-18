import { OrderStatus, ProductCategory, FulfillmentType, TravelMode, IdType } from './enums';

// 游客身份信息
export interface Tourist {
  id: string;
  name: string;
  idType: IdType;
  idNumber: string;
}

// 订单
export interface Order {
  id: string;
  
  // 产品信息
  productCategory: ProductCategory;
  productName: string;
  fulfillmentType: FulfillmentType;
  travelMode: TravelMode;
  groupType: string;
  
  // 日期
  useDate: string;           // YYYY-MM-DD
  useDateText: string;       // 2026-06-15 周一
  dateConfirmed: boolean;
  
  // 人数
  totalCount: number;
  
  // 联系信息
  contactName: string;
  contactPhone: string;
  
  // 游客列表
  tourists: Tourist[];
  
  // 位置信息
  hotelLocation: string;
  meetingLocation: string;
  departureTime: string;     // HH:mm
  meetingTime: string;       // HH:mm
  carPlateNumber: string;
  
  // 对接信息
  supplier: string;
  
  // 特殊要求
  customerRequirements: string;
  requirementTags: string[];
  
  // 其他
  note: string;
  
  // 状态
  status: OrderStatus;
  
  // 时间戳
  createdAt: string;
  updatedAt: string;
  copiedAt?: string;
  sentAt?: string;
  confirmedAt?: string;
  checkedInAt?: string;      // 核销时间
  checkinNote?: string;      // 核销备注
  deletedAt?: string;        // 删除时间（软删除）
}

// 解析结果
export interface ParseResult {
  productName: string;
  productCategory: ProductCategory | null;
  fulfillmentType: FulfillmentType | null;
  travelMode: TravelMode | null;
  groupType: string;
  useDate: string | null;
  useDateText: string | null;
  totalCount: number | null;
  contactPhone: string | null;
  contactName: string | null;
  tourists: Tourist[];
  hotelLocation: string;
  meetingLocation: string;
  departureTime: string | null;
  meetingTime: string | null;
  customerRequirements: string;
  requirementTags: string[];
  note: string;
  rawText: string;
  warnings: string[];
}

// 设置
export interface Settings {
  products: { category: ProductCategory; names: string[] }[];
  suppliers: string[];
  groupTypes: string[];
  requirementTags: string[];
  travelModes: string[];                     // 自定义出行方式
  hotelLocations: string[];                  // 自定义常用酒店位置
  meetingLocations: string[];                // 自定义集合地点
  defaultDepartureTime: string;              // 默认出发时间 HH:mm
  defaultMeetingTime: string;                // 默认集合时间 HH:mm
  wechatTemplates: {
    reportGroup: string;
    issueTicket: string;
    reservation: string;
    recordOnly: string;
  };
  // 功能开关
  alarmEnabled: boolean;           // 闹钟开关
  alarmTime: string;               // 闹钟时间 HH:mm（默认 09:00）
  soundEnabled: boolean;           // 声音开关
  vibrationEnabled: boolean;       // 震动开关
  notificationEnabled: boolean;    // 浏览器通知开关
}

// 校验结果
export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

export interface ValidationError {
  field: string;
  message: string;
  type: 'error' | 'warning';
}

// 看板统计
export interface DashboardStats {
  todayOrders: number;
  tomorrowOrders: number;
  pendingInfoCount: number;
  pendingDateCount: number;
  pendingReportCount: number;
  pendingTicketCount: number;
  pendingReserveCount: number;
  sentToSupplierCount: number;
  confirmedCount: number;
}

// 搜索查询
export interface SearchQuery {
  date?: string;
  startDate?: string;
  endDate?: string;
  productName?: string;
  productCategory?: ProductCategory;
  phone?: string;
  contactName?: string;
  status?: OrderStatus;
  supplier?: string;
  tag?: string;
}

// 状态流转 — 精简为 3 个核心状态
export const STATUS_FLOWS: Record<FulfillmentType, OrderStatus[]> = {
  [FulfillmentType.需要报团]: [OrderStatus.待处理, OrderStatus.已核销, OrderStatus.已取消],
  [FulfillmentType.需要出票]: [OrderStatus.待处理, OrderStatus.已核销, OrderStatus.已取消],
  [FulfillmentType.需要预约]: [OrderStatus.待处理, OrderStatus.已核销, OrderStatus.已取消],
  [FulfillmentType.需要发给对接人确认]: [OrderStatus.待处理, OrderStatus.已核销, OrderStatus.已取消],
  [FulfillmentType.只记录]: [OrderStatus.待处理, OrderStatus.已核销],
};
