'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useOrderStore } from '@/lib/store';
import { Order } from '@/lib/types';
import { OrderStatus, STATUS_COLORS } from '@/lib/enums';
import { formatDate, formatDateWithWeekday, getToday, getTomorrow, getDayAfterTomorrow, getFutureDays, isToday, isTomorrow, isDayAfterTomorrow } from '@/lib/date-utils';

type DateFilterType = 'today' | 'tomorrow' | 'dayAfterTomorrow' | 'week' | 'custom';

export default function DatePage() {
  const { orders, loadOrders } = useOrderStore();

  // 日期筛选
  const [dateFilter, setDateFilter] = useState<DateFilterType>('today');
  const [customDate, setCustomDate] = useState('');
  const [selectedDate, setSelectedDate] = useState(getToday());

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // 根据筛选类型获取目标日期
  const getTargetDates = useMemo((): string[] => {
    switch (dateFilter) {
      case 'today':
        return [getToday()];
      case 'tomorrow':
        return [getTomorrow()];
      case 'dayAfterTomorrow':
        return [getDayAfterTomorrow()];
      case 'week':
        return getFutureDays(7);
      case 'custom':
        return customDate ? [customDate] : [];
      default:
        return [];
    }
  }, [dateFilter, customDate]);

  // 按日期和产品类型分组的订单
  const groupedOrders = useMemo(() => {
    const filtered = orders.filter(order => getTargetDates.includes(order.useDate));

    // 按日期分组
    const byDate: Record<string, Order[]> = {};
    for (const date of getTargetDates) {
      byDate[date] = [];
    }

    filtered.forEach(order => {
      if (byDate[order.useDate]) {
        byDate[order.useDate].push(order);
      }
    });

    // 每个日期内按产品类型分组，再按产品名称排序
    Object.keys(byDate).forEach(date => {
      byDate[date].sort((a, b) => {
        if (a.productCategory !== b.productCategory) {
          return a.productCategory.localeCompare(b.productCategory);
        }
        return a.productName.localeCompare(b.productName);
      });
    });

    return byDate;
  }, [orders, getTargetDates]);

  // 计算订单数量
  const totalOrders = useMemo(() => {
    return Object.values(groupedOrders).reduce((sum, arr) => sum + arr.length, 0);
  }, [groupedOrders]);

  return (
    <div className="page-container">
      {/* 头部 */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/" className="text-2xl">←</Link>
        <h1 className="text-xl font-bold">出发日订单</h1>
      </div>

      {/* 日期筛选快捷按钮 */}
      <div className="flex gap-2 mb-4 overflow-x-auto hide-scrollbar pb-1">
        <button
          onClick={() => setDateFilter('today')}
          className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${
            dateFilter === 'today'
              ? 'bg-emerald-500 text-white'
              : 'bg-white border border-gray-200 text-gray-600'
          }`}
        >
          今天
        </button>
        <button
          onClick={() => setDateFilter('tomorrow')}
          className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${
            dateFilter === 'tomorrow'
              ? 'bg-emerald-500 text-white'
              : 'bg-white border border-gray-200 text-gray-600'
          }`}
        >
          明天
        </button>
        <button
          onClick={() => setDateFilter('dayAfterTomorrow')}
          className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${
            dateFilter === 'dayAfterTomorrow'
              ? 'bg-emerald-500 text-white'
              : 'bg-white border border-gray-200 text-gray-600'
          }`}
        >
          后天
        </button>
        <button
          onClick={() => setDateFilter('week')}
          className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${
            dateFilter === 'week'
              ? 'bg-emerald-500 text-white'
              : 'bg-white border border-gray-200 text-gray-600'
          }`}
        >
          未来7天
        </button>
        <button
          onClick={() => setDateFilter('custom')}
          className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap ${
            dateFilter === 'custom'
              ? 'bg-emerald-500 text-white'
              : 'bg-white border border-gray-200 text-gray-600'
          }`}
        >
          自定义
        </button>
      </div>

      {/* 自定义日期选择 */}
      {dateFilter === 'custom' && (
        <div className="mb-4">
          <input
            type="date"
            className="input"
            value={customDate}
            onChange={(e) => setCustomDate(e.target.value)}
          />
        </div>
      )}

      {/* 订单统计 */}
      <div className="text-sm text-gray-500 mb-4">
        共 {totalOrders} 个订单
      </div>

      {/* 按日期分组显示订单 */}
      <div className="space-y-6">
        {getTargetDates.map(date => {
          const dateOrders = groupedOrders[date] || [];
          if (dateOrders.length === 0) return null;

          // 按产品类型分组
          const byCategory: Record<string, Order[]> = {};
          dateOrders.forEach(order => {
            const category = order.productCategory;
            if (!byCategory[category]) {
              byCategory[category] = [];
            }
            byCategory[category].push(order);
          });

          return (
            <div key={date}>
              {/* 日期标题 */}
              <div className="sticky top-0 bg-white py-2 mb-3 z-10">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    isToday(date) ? 'bg-emerald-100 text-emerald-700' :
                    isTomorrow(date) ? 'bg-blue-100 text-blue-700' :
                    isDayAfterTomorrow(date) ? 'bg-indigo-100 text-indigo-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {isToday(date) ? '今天' : isTomorrow(date) ? '明天' : isDayAfterTomorrow(date) ? '后天' : ''}
                  </span>
                  <span className="font-semibold text-gray-900">
                    {formatDateWithWeekday(date)}
                  </span>
                  <span className="text-sm text-gray-500">
                    ({dateOrders.length}个订单)
                  </span>
                </div>
              </div>

              {/* 按产品类型分组 */}
              <div className="space-y-4">
                {Object.entries(byCategory).map(([category, categoryOrders]) => (
                  <div key={category} className="ml-4 border-l-2 border-emerald-200 pl-4">
                    <div className="text-sm font-medium text-gray-600 mb-2">
                      {category}
                    </div>
                    <div className="space-y-2">
                      {categoryOrders.map(order => (
                        <Link
                          key={order.id}
                          href={`/order/${order.id}`}
                          className="block p-3 bg-white rounded-xl border border-gray-100"
                        >
                          <div className="flex justify-between items-start">
                            <div className="font-medium text-gray-900">
                              {order.productName}
                              {order.groupType && (
                                <span className="ml-2 text-xs text-gray-500">
                                  ({order.groupType})
                                </span>
                              )}
                            </div>
                            <span className={`badge ${STATUS_COLORS[order.status]}`}>
                              {order.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                            <span>👥{order.totalCount}人</span>
                            <span>{order.contactName}</span>
                            <span className="text-gray-400">{order.contactPhone}</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {totalOrders === 0 && (
          <div className="text-center py-12 text-gray-400">
            <div className="text-5xl mb-3">📭</div>
            <div className="text-gray-500">该日期暂无订单</div>
            <Link href="/add" className="btn btn-primary mt-4">
              新增订单
            </Link>
          </div>
        )}
      </div>

      {/* 底部导航 */}
      <nav className="navbar">
        <div className="flex justify-around">
          <Link href="/" className="navbar-item">
            <span className="text-xl">🏠</span>
            <span className="text-xs">首页</span>
          </Link>
          <Link href="/analytics" className="navbar-item">
            <span className="text-xl">📊</span>
            <span className="text-xs">分析</span>
          </Link>
          <Link href="/checkin" className="navbar-item">
            <span className="text-xl">✔️</span>
            <span className="text-xs">待核销</span>
          </Link>
          <Link href="/orders" className="navbar-item">
            <span className="text-xl">📋</span>
            <span className="text-xs">订单</span>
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
