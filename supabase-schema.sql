-- ================================================
-- 龙哥订单助手 - Supabase 数据库表结构
-- 运行方式：在 Supabase 控制台 → SQL Editor → 运行此脚本
-- ================================================

-- 1. 创建订单表（orders）- 字段名与本地 Order 类型保持一致
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 产品信息
  product_category TEXT,
  product_name TEXT,
  fulfillment_type TEXT,
  travel_mode TEXT,
  group_type TEXT,
  
  -- 日期
  use_date TEXT NOT NULL,
  use_date_text TEXT,
  date_confirmed BOOLEAN DEFAULT FALSE,
  
  -- 人数
  total_count INTEGER DEFAULT 1,
  
  -- 联系信息
  contact_name TEXT,
  contact_phone TEXT,
  
  -- 游客列表（JSON 数组）
  tourists JSONB DEFAULT '[]',
  
  -- 位置信息
  hotel_location TEXT,
  meeting_location TEXT,
  departure_time TEXT,
  meeting_time TEXT,
  car_plate_number TEXT,
  
  -- 对接信息
  supplier TEXT,
  
  -- 特殊要求
  customer_requirements TEXT,
  requirement_tags TEXT[],
  
  -- 其他
  note TEXT,
  
  -- 状态
  status TEXT DEFAULT '待处理',
  
  -- 核销相关
  checkin_note TEXT,
  checked_in_at TIMESTAMPTZ,
  
  -- 软删除
  is_deleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  
  -- 时间戳
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  copied_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  confirmed_at TIMESTAMPTZ
);

-- 2. 创建设置表（settings）
CREATE TABLE IF NOT EXISTS settings (
  id TEXT PRIMARY KEY DEFAULT 'user_settings',
  products JSONB DEFAULT '[]',
  suppliers JSONB DEFAULT '[]',
  group_types JSONB DEFAULT '[]',
  requirement_tags JSONB DEFAULT '[]',
  travel_modes JSONB DEFAULT '["拼团", "小团", "独立团", "独立自驾", "拼团自驾", "大巴集合点"]',
  hotel_locations JSONB DEFAULT '[]',
  meeting_locations JSONB DEFAULT '[]',
  default_departure_time TEXT DEFAULT '07:30',
  default_meeting_time TEXT DEFAULT '08:00',
  wechat_templates JSONB DEFAULT '{}',
  alarm_enabled BOOLEAN DEFAULT FALSE,
  alarm_time TEXT DEFAULT '09:00',
  sound_enabled BOOLEAN DEFAULT TRUE,
  vibration_enabled BOOLEAN DEFAULT TRUE,
  notification_enabled BOOLEAN DEFAULT TRUE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 创建已通知记录表（用于去重）
CREATE TABLE IF NOT EXISTS notified_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL,
  notify_type TEXT NOT NULL,
  notified_at TIMESTAMPTZ DEFAULT NOW()
);

-- ================================================
-- 启用 RLS（行级安全）—— 单用户模式允许所有操作
-- ================================================

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE notified_records ENABLE ROW LEVEL SECURITY;

-- 单用户模式：允许所有操作（无需登录验证）
CREATE POLICY "允许所有订单操作" ON orders FOR ALL USING (true);
CREATE POLICY "允许所有设置操作" ON settings FOR ALL USING (true);
CREATE POLICY "允许所有通知记录操作" ON notified_records FOR ALL USING (true);

-- ================================================
-- 启用实时订阅
-- ================================================

ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE settings;

-- ================================================
-- 创建索引加速查询
-- ================================================

CREATE INDEX IF NOT EXISTS idx_orders_use_date ON orders(use_date);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_is_deleted ON orders(is_deleted);
CREATE INDEX IF NOT EXISTS idx_notified_records_order_id ON notified_records(order_id);

-- ================================================
-- 初始化默认设置（如果不存在）
-- ================================================

INSERT INTO settings (id, products, travel_modes, wechat_templates)
VALUES (
  'user_settings',
  '[]',
  '["拼团", "小团", "独立团", "独立自驾", "拼团自驾", "大巴集合点"]',
  '{"reportGroup": "", "issueTicket": "", "reservation": "", "recordOnly": ""}'
)
ON CONFLICT (id) DO NOTHING;

-- ================================================
-- 完成！运行此脚本后即可使用云端同步功能
-- ================================================
