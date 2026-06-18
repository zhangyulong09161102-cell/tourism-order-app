// Supabase 客户端配置
import { createClient, SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// 浏览器端使用公开密钥（安全）
export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey)

// 导出类型，方便复用
export type { SupabaseClient }
