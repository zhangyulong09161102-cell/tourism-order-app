'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useOrderStore } from '@/lib/store';
import { Order } from '@/lib/types';
import { OrderStatus, STATUS_COLORS } from '@/lib/enums';
import { formatDateWithWeekday, getToday, getTomorrow } from '@/lib/date-utils';

type TabKey = 'pending' | 'checked' | 'all';

interface DateGroup {
  date: string;
  dateText: string;
  orders: Order[];
  isToday: boolean;
  isTomorrow: boolean;
}

export default function OrdersPage() {
  const { orders, loadOrders } = useOrderStore();
  const [tab, setTab] = useState<TabKey>('pending');
  const [searchKeyword, setSearchKeyword] = useState('');

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const today = getToday();
  const tomorrow = getTomorrow();

  // 按日期分组订单
  const dateGroups = useMemo<DateGroup[]>(() => {
    let filtered = [...orders];

    // 关键词搜索
    if (searchKeyword) {
      const kw = searchKeyword.toLowerCase();
      filtered = filtered.filter(order =>
        order.productName.toLowerCase().includes(kw) ||
        order.contactPhone.includes(kw) ||
        (order.contactName || '').toLowerCase().includes(kw)
      );
    }

    // Tab 筛选
    if (tab === 'pending') {
      // 待处理：状态为待处理 且 日期为今日或明日
      filtered = filtered.filter(
        o => o.status === OrderStatus.待处理 && (o.useDate === today || o.useDate === tomorrow)
      );
    } else if (tab === 'checked') {
      // 已核销：状态为已核销
      filtered = filtered.filter(o => o.status === OrderStatus.已核销);
    }

    // 按日期分组
    const groups = new Map<string, DateGroup>();
    for (const order of filtered) {
      const date = order.useDate;
      if (!groups.has(date)) {
        const dateObj = new Date(date);
        const m = dateObj.getMonth() + 1;
        const d = dateObj.getDate();
        const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
        const w = weekdays[dateObj.getDay()];
        groups.set(date, {
          date,
          dateText: `${m}月${d}日 周${w}`,
          orders: [],
          isToday: date === today,
          isTomorrow: date === tomorrow,
        });
      }
      groups.get(date)!.orders.push(order);
    }

    // 转换为数组并按日期排序
    return Array.from(groups.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [orders, tab, searchKeyword, today, tomorrow]);

  // Tab 名称和统计
  const pendingCount = orders.filter(
    o => o.status === OrderStatus.待处理 && (o.useDate === today || o.useDate === tomorrow)
  ).length;
  const checkedCount = orders.filter(o => o.status === OrderStatus.已核销).length;
  const allCount = orders.length;

  return (
    <div className="page-container">
      {/* 头部 */}
      <div className="flex items-center gap-4 mb-4">
        <Link href="/" className="text-2xl">←</Link>
        <h1 className="text-xl font-bold">订单管理</h1>
      </div>

      {/* 搜索框 */}
      <div className="mb-4">
        <input
          type="text"
          className="input"
          placeholder="搜索产品名称、电话、联系人..."
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
        />
      </div>

      {/* Tab 切换 */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <button
          onClick={() => setTab('pending')}
          className={`py-2.5 rounded-xl text-sm font-medium ${
            tab === 'pending'
              ? 'bg-gradient-to-br from-yellow-500 to-orange-500 text-white shadow-md'
              : 'bg-white text-gray-700 border border-gray-200'
          }`}
        >
          待处理 ({pendingCount})
        </button>
        <button
          onClick={() => setTab('checked')}
          className={`py-2.5 rounded-xl text-sm font-medium ${
            tab === 'checked'
              ? 'bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-md'
              : 'bg-white text-gray-700 border border-gray-200'
          }`}
        >
          已核销 ({checkedCount})
        </button>
        <button
          onClick={() => setTab('all')}
          className={`py-2.5 rounded-xl text-sm font-medium ${
            tab === 'all'
              ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md'
              : 'bg-white text-gray-700 border border-gray-200'
          }`}
        >
          全部 ({allCount})
        </button>
      </div>

      {/* 按日期分组的订单列表 */}
      <div className="space-y-4 pb-24">
        {dateGroups.length > 0 ? (
          dateGroups.map(group => (
            <div key={group.date} className="bg-white rounded-2xl p-3 shadow-sm">
              {/* 日期标题 */}
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-gray-900">{group.dateText}</span>
                  {group.isToday && (
                    <span className="px-2 py-0.5 bg-red-100 text-red-600 text-xs rounded-full font-medium">
                      今天
                    </span>
                  )}
                  {group.isTomorrow && (
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-600 text-xs rounded-full font-medium">
                      明天
                    </span>
                  )}
                </div>
                <span className="text-sm text-gray-500">{group.orders.length}单</span>
              </div>

              {/* 订单列表 */}
              <div className="space-y-2">
                {group.orders.map(order => (
                  <Link
                    key={order.id}
                    href={`/order/${order.id}`}
                    className="block bg-gray-50 hover:bg-gray-100 rounded-xl p-3 transition-colors"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className="font-semibold text-gray-900 text-sm">
                          {order.productName}
                        </div>
                      </div>
                      <span className={`badge ${STATUS_COLORS[order.status]}`}>
                        {order.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-sm text-gray-600">
                      <span className="flex items-center gap-1">
                        <span>👥</span>
                        {order.totalCount}人
                      </span>
                      <span className="flex items-center gap-1">
                        <span>📞</span>
                        <span>{order.contactName}</span>
                      </span>
                      <span className="text-gray-400 text-xs">{order.contactPhone}</span>
                    </div>

                    {order.travelMode && (
                      <div className="mt-2">
                        <span className="text-xs bg-white px-2 py-1 rounded-full text-gray-600 border border-gray-200">
                          {order.travelMode}
                        </span>
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-16">
            <div className="text-5xl mb-3">📭</div>
            <div className="text-gray-500 mb-4">暂无订单</div>
            <Link
              href="/add"
              className="inline-flex px-6 py-2.5 bg-gradient-to-br from-emerald-500 to-green-600 text-white rounded-xl font-medium shadow-md shadow-emerald-500/30"
            >
              + 新增订单
            </Link>
          </div>
        )}
      </div>

      {/* 底部导航（4个+中间新增） */}
      <nav className="navbar">
        <div className="flex justify-around items-center">
          <Link href="/" className="navbar-item">
            <span className="text-xl">🏠</span>
            <span className="text-xs">首页</span>
          </Link>
          <Link href="/orders" className="navbar-item active">
            <span className="text-xl">📋</span>
            <span className="text-xs">订单</span>
          </Link>
          <Link
            href="/add"
            className="navbar-item flex flex-col items-center"
            style={{ marginTop: '-20px' }}
          >
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center shadow-lg shadow-emerald-500/40 mb-1">
              <span className="text-2xl text-white">+</span>
            </div>
            <span className="text-xs text-emerald-600 font-medium">新增订单</span>
          </Link>
          <Link href="/checkin" className="navbar-item">
            <span className="text-xl">✔️</span>
            <span className="text-xs">待核销</span>
          </Link>
          <Link href="/settings" className="navbar-item">
            <span className="text-xl">⚙️</span>
            <span className="text-xs">设置</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
