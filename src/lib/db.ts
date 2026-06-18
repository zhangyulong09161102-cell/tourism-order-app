import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Order, Settings } from './types';

interface TourismDB extends DBSchema {
  orders: {
    key: string;
    value: Order;
    indexes: {
      'by-status': string;
      'by-date': string;
      'by-created': string;
    };
  };
  deletedOrders: {
    key: string;
    value: Order;
    indexes: {
      'by-deleted': string;
    };
  };
  settings: {
    key: string;
    value: Settings;
  };
}

const DB_NAME = 'tourism-order-db';
const DB_VERSION = 1;

let dbInstance: IDBPDatabase<TourismDB> | null = null;

export async function initDB(): Promise<IDBPDatabase<TourismDB>> {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<TourismDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('orders')) {
        const orderStore = db.createObjectStore('orders', { keyPath: 'id' });
        orderStore.createIndex('by-status', 'status');
        orderStore.createIndex('by-date', 'useDate');
        orderStore.createIndex('by-created', 'createdAt');
      }

      if (!db.objectStoreNames.contains('deletedOrders')) {
        const deletedStore = db.createObjectStore('deletedOrders', { keyPath: 'id' });
        deletedStore.createIndex('by-deleted', 'deletedAt');
      }

      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'id' });
      }
    },
  });

  return dbInstance;
}

export async function getDB(): Promise<IDBPDatabase<TourismDB>> {
  return initDB();
}

export async function getAllOrders(): Promise<Order[]> {
  const db = await getDB();
  return db.getAll('orders');
}

export async function getOrderById(id: string): Promise<Order | undefined> {
  const db = await getDB();
  return db.get('orders', id);
}

export async function getOrdersByStatus(status: string): Promise<Order[]> {
  const db = await getDB();
  return db.getAllFromIndex('orders', 'by-status', status);
}

export async function getOrdersByDate(date: string): Promise<Order[]> {
  const db = await getDB();
  return db.getAllFromIndex('orders', 'by-date', date);
}

export async function saveOrder(order: Order): Promise<void> {
  const db = await getDB();
  await db.put('orders', order);
}

export async function updateOrder(order: Order): Promise<void> {
  const db = await getDB();
  await db.put('orders', order);
}

export async function deleteOrder(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('orders', id);
}

// 回收箱相关
export async function getAllDeletedOrders(): Promise<Order[]> {
  const db = await getDB();
  return db.getAll('deletedOrders');
}

export async function moveToDeleted(order: Order, deletedAt: string): Promise<void> {
  const db = await getDB();
  const deletedOrder = { ...order, deletedAt };
  await db.put('deletedOrders', deletedOrder);
  await db.delete('orders', order.id);
}

export async function restoreOrder(order: Order): Promise<void> {
  const db = await getDB();
  // 移除 deletedAt 字段
  const { deletedAt, ...restoredOrder } = order as Order & { deletedAt?: string };
  await db.put('orders', restoredOrder);
  await db.delete('deletedOrders', order.id);
}

export async function permanentlyDeleteOrder(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('deletedOrders', id);
}

export async function getSettings(): Promise<Settings | undefined> {
  const db = await getDB();
  const all = await db.getAll('settings');
  return all[0];
}

export async function saveSettings(settings: Settings): Promise<void> {
  const db = await getDB();
  await db.put('settings', { ...settings, id: 'default' } as Settings & { id: string });
}

export async function clearAllData(): Promise<void> {
  const db = await getDB();
  await db.clear('orders');
  await db.clear('deletedOrders');
  await db.clear('settings');
}