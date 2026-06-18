import { Order, Settings, ParseResult } from './types';
import { create } from 'zustand';
import { supabase } from './supabase';
import {
  getAllOrders,
  saveOrder as dbSaveOrder,
  updateOrder as dbUpdateOrder,
  deleteOrder as dbDeleteOrder,
  moveToDeleted as dbMoveToDeleted,
  restoreOrder as dbRestoreOrder,
  permanentlyDeleteOrder as dbPermanentlyDeleteOrder,
  getAllDeletedOrders as dbGetDeletedOrders,
  getSettings as dbGetSettings,
  saveSettings as dbSaveSettings,
} from './db';

interface OrderStore {
  orders: Order[];
  deletedOrders: Order[];
  settings: Settings;
  currentDraft: ParseResult | null;
  isLoading: boolean;
  // 云端状态
  cloudConnected: boolean;
  lastCloudBackup: string | null;
  // 订单操作
  loadOrders: () => Promise<void>;
  addOrder: (order: Order) => Promise<void>;
  updateOrder: (order: Order) => Promise<void>;
  deleteOrder: (id: string) => Promise<void>;
  moveToDeleted: (order: Order) => Promise<void>;
  restoreOrder: (order: Order) => Promise<void>;
  permanentlyDeleteOrder: (id: string) => Promise<void>;
  loadDeletedOrders: () => Promise<void>;
  setDraft: (draft: ParseResult | null) => void;
  // 设置操作
  loadSettings: () => Promise<void>;
  updateSettings: (settings: Settings) => Promise<void>;
  // 云端操作
  backupToCloud: () => Promise<boolean>;
  restoreFromCloud: () => Promise<boolean>;
  checkCloud: () => Promise<boolean>;
}

const defaultSettings: Settings = {
  products: [],
  suppliers: [],
  groupTypes: [],
  requirementTags: [],
  travelModes: ['拼团', '小团', '独立团', '独立自驾', '拼团自驾', '大巴集合点'],
  hotelLocations: [],
  meetingLocations: [],
  defaultDepartureTime: '07:30',
  defaultMeetingTime: '08:00',
  wechatTemplates: {
    reportGroup: '',
    issueTicket: '',
    reservation: '',
    recordOnly: '',
  },
  alarmEnabled: false,
  alarmTime: '09:00',
  soundEnabled: true,
  vibrationEnabled: true,
  notificationEnabled: true,
};

// Supabase Storage bucket 名称
const BUCKET_NAME = 'dragon-orders';

function getBackupFilename(): string {
  try {
    // 动态引入，避免服务端环境问题
    const { getRestoreCode } = require('./deviceId');
    const code = getRestoreCode();
    return `backup_${code}.json`;
  } catch {
    return 'backup.json';
  }
}

interface CloudBackupData {
  orders: Order[];
  deletedOrders: Order[];
  settings: Settings;
  timestamp: string;
  version: number;
  restoreCode?: string;
}

let backupInProgress = false;

export const useOrderStore = create<OrderStore>((set, get) => ({
  orders: [],
  deletedOrders: [],
  settings: defaultSettings,
  currentDraft: null,
  isLoading: false,
  cloudConnected: false,
  lastCloudBackup: null,

  // ========== 云端操作 ==========

  // 检查云端是否可用（bucket 是否存在）
  checkCloud: async (): Promise<boolean> => {
    try {
      const { data } = await supabase.storage.listBuckets();
      const bucket = data?.find((b: any) => b.name === BUCKET_NAME);
      const connected = !!bucket;
      set({ cloudConnected: connected });
      return connected;
    } catch {
      set({ cloudConnected: false });
      return false;
    }
  },

  // 备份到云端
  backupToCloud: async (): Promise<boolean> => {
    if (backupInProgress) return false;
    backupInProgress = true;

    try {
      const { orders, deletedOrders, settings } = get();

      const backupFile = getBackupFilename();

      const backupData: CloudBackupData = {
        orders,
        deletedOrders,
        settings,
        timestamp: new Date().toISOString(),
        version: Date.now(),
        restoreCode: backupFile.replace('backup_', '').replace('.json', ''),
      };

      const jsonBlob = new Blob([JSON.stringify(backupData)], {
        type: 'application/json',
      });

      const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(backupFile, jsonBlob, {
          cacheControl: '0',
          upsert: true,
        });

      if (error) {
        console.error('云端备份失败:', error);
        set({ cloudConnected: false });
        return false;
      }

      set({
        cloudConnected: true,
        lastCloudBackup: backupData.timestamp,
      });
      return true;
    } catch (error) {
      console.error('云端备份异常:', error);
      set({ cloudConnected: false });
      return false;
    } finally {
      backupInProgress = false;
    }
  },

  // 从云端恢复
  restoreFromCloud: async (): Promise<boolean> => {
    try {
      const backupFile = getBackupFilename();
      const { data, error } = await supabase.storage
        .from(BUCKET_NAME)
        .download(backupFile);

      if (error || !data) {
        console.error('从云端恢复失败:', error);
        set({ cloudConnected: false });
        return false;
      }

      const text = await data.text();
      const backupData: CloudBackupData = JSON.parse(text);

      // 恢复到本地
      set({
        orders: backupData.orders || [],
        deletedOrders: backupData.deletedOrders || [],
        settings: { ...defaultSettings, ...(backupData.settings || {}) },
        cloudConnected: true,
        lastCloudBackup: backupData.timestamp,
      });

      // 同步到本地数据库
      for (const order of backupData.orders || []) {
        await dbSaveOrder(order);
      }
      if (backupData.settings) {
        await dbSaveSettings(backupData.settings);
      }

      return true;
    } catch (error) {
      console.error('从云端恢复异常:', error);
      set({ cloudConnected: false });
      return false;
    }
  },

  // ========== 订单操作 ==========

  loadOrders: async () => {
    set({ isLoading: true });
    try {
      const orders = await getAllOrders();
      set({ orders });
    } finally {
      set({ isLoading: false });
    }
  },

  addOrder: async (order: Order) => {
    await dbSaveOrder(order);
    set((state) => ({ orders: [...state.orders, order] }));
    // 自动备份到云端
    setTimeout(() => get().backupToCloud(), 500);
  },

  updateOrder: async (order: Order) => {
    await dbUpdateOrder(order);
    set((state) => ({
      orders: state.orders.map((o) => (o.id === order.id ? order : o)),
    }));
    setTimeout(() => get().backupToCloud(), 500);
  },

  deleteOrder: async (id: string) => {
    await dbDeleteOrder(id);
    set((state) => ({
      orders: state.orders.filter((o) => o.id !== id),
    }));
    setTimeout(() => get().backupToCloud(), 500);
  },

  moveToDeleted: async (order: Order) => {
    const deletedAt = new Date().toISOString();
    await dbMoveToDeleted(order, deletedAt);
    set((state) => ({
      orders: state.orders.filter((o) => o.id !== order.id),
      deletedOrders: [...state.deletedOrders, { ...order, deletedAt }],
    }));
    setTimeout(() => get().backupToCloud(), 500);
  },

  restoreOrder: async (order: Order) => {
    await dbRestoreOrder(order);
    const { deletedAt, ...restored } = order as Order & { deletedAt?: string };
    set((state) => ({
      deletedOrders: state.deletedOrders.filter((o) => o.id !== order.id),
      orders: [...state.orders, restored as Order],
    }));
    setTimeout(() => get().backupToCloud(), 500);
  },

  permanentlyDeleteOrder: async (id: string) => {
    await dbPermanentlyDeleteOrder(id);
    set((state) => ({
      deletedOrders: state.deletedOrders.filter((o) => o.id !== id),
    }));
    setTimeout(() => get().backupToCloud(), 500);
  },

  loadDeletedOrders: async () => {
    try {
      const deletedOrders = await dbGetDeletedOrders();
      set({ deletedOrders });
    } catch {
      set({ deletedOrders: [] });
    }
  },

  setDraft: (draft: ParseResult | null) => {
    set({ currentDraft: draft });
  },

  // ========== 设置操作 ==========

  loadSettings: async () => {
    try {
      const settings = await dbGetSettings();
      if (settings) {
        set({ settings: { ...defaultSettings, ...settings } });
      } else {
        set({ settings: defaultSettings });
      }
    } catch {
      set({ settings: defaultSettings });
    }
  },

  updateSettings: async (newSettings: Settings) => {
    await dbSaveSettings(newSettings);
    set({ settings: newSettings });
    setTimeout(() => get().backupToCloud(), 500);
  },
}));
