'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useOrderStore } from '@/lib/store';
import { OrderStatus, ProductCategory, STATUS_COLORS } from '@/lib/enums';
import { formatDateWithWeekday, getToday } from '@/lib/date-utils';
import { Order } from '@/lib/types';

type TabKey =
  | 'overview'
  | 'product'
  | 'category'
  | 'groupType'
  | 'month'
  | 'status'
  | 'supplier'
  | 'checkedIn';

function groupCount<T>(
  items: T[],
  keyFn: (item: T) => string
): { name: string; count: number }[] {
  const map = new Map<string, number>();
  items.forEach((it) => {
    const k = keyFn(it) || '未填写';
    map.set(k, (map.get(k) || 0) + 1);
  });
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

function BarList({
  items,
  colorFrom,
  colorTo,
  icon,
}: {
  items: { name: string; count: number }[];
  colorFrom: string;
  colorTo: string;
  icon: string;
}) {
  if (items.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        <div className="text-3xl mb-2">📭</div>
        <div className="text-sm">暂无数据</div>
      </div>
    );
  }
  const max = Math.max(...items.map((i) => i.count), 1);
  const total = items.reduce((s, i) => s + i.count, 0);
  return (
    <div className="space-y-3">
      <div className="text-xs text-gray-500">共 {total} 条记录</div>
      {items.map((it) => (
        <div key={it.name} className="bg-white rounded-2xl p-3 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-800">
              <span>{icon}</span>
              <span className="truncate">{it.name}</span>
            </div>
            <span className="text-sm font-bold text-gray-700">{it.count} 单</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${(it.count / max) * 100}%`,
                background: `linear-gradient(90deg, ${colorFrom}, ${colorTo})`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function SummaryCards({ orders }: { orders: Order[] }) {
  const today = getToday();
  const todayOrders = orders.filter((o) => o.useDate === today);
  const totalPeople = orders.reduce((s, o) => s + (o.totalCount || 0), 0);
  const checkedInOrders = orders.filter((o) => o.status === OrderStatus.已核销);
  const pendingCheckin = orders.filter(
    (o) => o.useDate === today && o.status === OrderStatus.待处理
  );
  const pendingInfo = orders.filter(
    (o) => o.status === OrderStatus.待处理
  );

  const cards = [
    { title: '订单总数', value: orders.length, icon: '📊', color: 'text-emerald-600' },
    { title: '今日订单', value: todayOrders.length, icon: '🌞', color: 'text-blue-600' },
    { title: '总人次数', value: totalPeople, icon: '👥', color: 'text-orange-600' },
    { title: '今日待核销', value: pendingCheckin.length, icon: '⏳', color: 'text-yellow-600' },
    { title: '已核销', value: checkedInOrders.length, icon: '✔️', color: 'text-teal-600' },
    { title: '待处理', value: pendingInfo.length, icon: '📝', color: 'text-red-600' },
  ];
  return (
    <div className="grid grid-cols-3 gap-3 mb-4">
      {cards.map((c) => (
        <div key={c.title} className="stat-card">
          <div className={`text-2xl font-bold ${c.color} flex items-center gap-1`}>
            <span className="text-lg">{c.icon}</span>
            {c.value}
          </div>
          <div className="stat-label">{c.title}</div>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const { orders, loadOrders } = useOrderStore();
  const [tab, setTab] = useState<TabKey>('overview');

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const tabs: { key: TabKey; label: string; icon: string }[] = [
    { key: 'overview', label: '总览', icon: '📊' },
    { key: 'product', label: '产品', icon: '🎯' },
    { key: 'category', label: '类型', icon: '🏷️' },
    { key: 'groupType', label: '团型', icon: '🧭' },
    { key: 'month', label: '月度', icon: '📅' },
    { key: 'status', label: '状态', icon: '📋' },
    { key: 'supplier', label: '对接人', icon: '👤' },
    { key: 'checkedIn', label: '已核销', icon: '✅' },
  ];

  const byProduct = useMemo(
    () => groupCount(orders, (o) => o.productName || '未填写产品'),
    [orders]
  );
  const byCategory = useMemo(
    () => groupCount(orders, (o) => o.productCategory || '未分类'),
    [orders]
  );
  const byGroupType = useMemo(
    () => groupCount(orders, (o) => o.groupType || '未分组'),
    [orders]
  );
  const byMonth = useMemo(
    () =>
      groupCount(orders, (o) => {
        if (!o.useDate) return '未知';
        return o.useDate.slice(0, 7);
      }),
    [orders]
  );
  const byStatus = useMemo(
    () => groupCount(orders, (o) => o.status || '未知'),
    [orders]
  );
  const bySupplier = useMemo(
    () => groupCount(orders, (o) => o.supplier || '未填写对接人'),
    [orders]
  );
  const checkedInOrders = useMemo(
    () => orders.filter((o) => o.status === OrderStatus.已核销),
    [orders]
  );
  const byCheckedInMonth = useMemo(
    () =>
      groupCount(checkedInOrders, (o) => {
        if (!o.useDate) return '未知';
        return o.useDate.slice(0, 7);
      }),
    [checkedInOrders]
  );

  const renderContent = () => {
    switch (tab) {
      case 'overview':
        return (
          <>
            <SummaryCards orders={orders} />
            <div className="grid grid-cols-2 gap-3">
              <StatMini
                title="产品最多"
                top={byProduct.slice(0, 3)}
                colorFrom="#10b981"
                colorTo="#059669"
              />
              <StatMini
                title="团型分布"
                top={byGroupType.slice(0, 3)}
                colorFrom="#6366f1"
                colorTo="#8b5cf6"
              />
              <StatMini
                title="类型分布"
                top={byCategory.slice(0, 3)}
                colorFrom="#f59e0b"
                colorTo="#ef4444"
              />
              <StatMini
                title="状态分布"
                top={byStatus.slice(0, 3)}
                colorFrom="#0ea5e9"
                colorTo="#6366f1"
              />
            </div>
          </>
        );
      case 'product':
        return (
          <BarList items={byProduct} colorFrom="#10b981" colorTo="#059669" icon="🎯" />
        );
      case 'category':
        return <BarList items={byCategory} colorFrom="#f59e0b" colorTo="#ef4444" icon="🏷️" />;
      case 'groupType':
        return <BarList items={byGroupType} colorFrom="#6366f1" colorTo="#8b5cf6" icon="🧭" />;
      case 'month':
        return (
          <BarList
            items={byMonth.map((i) => ({ name: `${i.name} 月`, count: i.count }))}
            colorFrom="#3b82f6"
            colorTo="#0ea5e9"
            icon="📅"
          />
        );
      case 'status':
        return (
          <BarList
            items={byStatus}
            colorFrom="#0ea5e9"
            colorTo="#6366f1"
            icon="📋"
          />
        );
      case 'supplier':
        return <BarList items={bySupplier} colorFrom="#ec4899" colorTo="#f43f5e" icon="👤" />;
      case 'checkedIn':
        return (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-teal-500 to-emerald-600 text-white rounded-2xl p-4 shadow-lg">
              <div className="text-sm opacity-90">累计核销订单</div>
              <div className="text-4xl font-bold mt-1">{checkedInOrders.length} 单</div>
              <div className="text-xs opacity-80 mt-2">
                核销人次数：{checkedInOrders.reduce((s, o) => s + (o.totalCount || 0), 0)}
              </div>
            </div>
            <div>
              <h3 className="font-semibold text-gray-800 mb-2">按月份核销分布</h3>
              <BarList
                items={byCheckedInMonth.map((i) => ({
                  name: `${i.name} 月`,
                  count: i.count,
                }))}
                colorFrom="#14b8a6"
                colorTo="#10b981"
                icon="✅"
              />
            </div>
            {checkedInOrders.length > 0 && (
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">最近核销订单</h3>
                <div className="space-y-2">
                  {checkedInOrders
                    .slice()
                    .sort((a, b) => (b.checkedInAt || '').localeCompare(a.checkedInAt || ''))
                    .slice(0, 10)
                    .map((o) => (
                      <Link
                        key={o.id}
                        href={`/order/${o.id}`}
                        className="bg-white rounded-2xl p-3 border border-gray-100 shadow-sm flex items-center justify-between active:scale-95 transition-transform"
                      >
                        <div>
                          <div className="text-sm font-medium text-gray-800">
                            {o.productName}
                          </div>
                          <div className="text-xs text-gray-500">
                            {o.useDate} · {o.totalCount || 0}人
                          </div>
                        </div>
                        <span className={`badge ${STATUS_COLORS[o.status]}`}>已核销</span>
                      </Link>
                    ))}
                </div>
              </div>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="page-container">
      {/* 头部 */}
      <div className="flex items-center gap-4 mb-5">
        <Link href="/" className="text-2xl">
          ←
        </Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">统计分析</h1>
          <p className="text-xs text-gray-500 mt-1">
            数据截至 {formatDateWithWeekday(getToday())}
          </p>
        </div>
      </div>

      {/* Tab 切换 */}
      <div className="flex gap-2 mb-4 overflow-x-auto hide-scrollbar pb-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-1 ${
              tab === t.key
                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {renderContent()}

      <div className="h-20" />

      {/* 底部导航 */}
      <nav className="navbar">
        <div className="flex justify-around">
          <Link href="/" className="navbar-item">
            <span className="text-xl">🏠</span>
            <span className="text-xs">首页</span>
          </Link>
          <Link href="/analytics" className="navbar-item active">
            <span className="text-xl">📊</span>
            <span className="text-xs">统计</span>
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

function StatMini({
  title,
  top,
  colorFrom,
  colorTo,
}: {
  title: string;
  top: { name: string; count: number }[];
  colorFrom: string;
  colorTo: string;
}) {
  if (top.length === 0) {
    return (
      <div className="stat-card">
        <div className="text-sm font-semibold text-gray-700 mb-1">{title}</div>
        <div className="text-xs text-gray-400">暂无数据</div>
      </div>
    );
  }
  const max = Math.max(...top.map((i) => i.count), 1);
  return (
    <div className="stat-card">
      <div className="text-sm font-semibold text-gray-700 mb-2">{title}</div>
      <div className="space-y-2">
        {top.map((t) => (
          <div key={t.name}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-600 truncate max-w-[70%]">{t.name}</span>
              <span className="font-bold text-gray-700">{t.count}</span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${(t.count / max) * 100}%`,
                  background: `linear-gradient(90deg, ${colorFrom}, ${colorTo})`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
