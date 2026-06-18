'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useOrderStore } from '@/lib/store';
import { OrderStatus, STATUS_COLORS } from '@/lib/enums';
import { formatDateWithWeekday } from '@/lib/date-utils';

export default function RecyclePage() {
  const { deletedOrders, loadDeletedOrders, restoreOrder, permanentlyDeleteOrder } = useOrderStore();
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    loadDeletedOrders();
  }, [loadDeletedOrders]);

  const handleRestore = async (order: any) => {
    await restoreOrder(order);
  };

  const handlePermanentDelete = async (id: string) => {
    await permanentlyDeleteOrder(id);
    setConfirmDelete(null);
  };

  const formatDeletedTime = (deletedAt?: string) => {
    if (!deletedAt) return '未知';
    const date = new Date(deletedAt);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return '刚刚';
    if (diffMins < 60) return `${diffMins}分钟前`;
    if (diffHours < 24) return `${diffHours}小时前`;
    if (diffDays < 7) return `${diffDays}天前`;
    return formatDateWithWeekday(date.toISOString().split('T')[0]);
  };

  return (
    <div className="page-container">
      {/* 头部 */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/" className="text-2xl">←</Link>
        <h1 className="text-xl font-bold">回收箱</h1>
        <span className="bg-red-100 text-red-600 px-2 py-1 rounded-full text-xs">
          {deletedOrders.length}
        </span>
      </div>

      {/* 提示信息 */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
        <div className="flex items-start gap-3">
          <span className="text-2xl">⚠️</span>
          <div>
            <div className="font-medium text-amber-800">回收箱说明</div>
            <div className="text-sm text-amber-600 mt-1">
              已删除的订单会暂时保存在回收箱中，7天后自动清除。可以在此处恢复误删的订单，或彻底删除。
            </div>
          </div>
        </div>
      </div>

      {/* 回收箱列表 */}
      {deletedOrders.length > 0 ? (
        <div className="space-y-3 mb-20">
          {deletedOrders.map(order => (
            <div key={order.id} className="order-card relative">
              {/* 删除标记 */}
              <div className="absolute top-2 right-2 text-xs text-gray-400">
                删除于 {formatDeletedTime((order as any).deletedAt)}
              </div>

              <div className="flex justify-between items-start mb-2 pr-20">
                <div>
                  <div className="font-semibold text-gray-900">{order.productName}</div>
                  <div className="text-xs text-gray-500">{order.productCategory}</div>
                </div>
                <span className={`badge ${STATUS_COLORS[order.status]}`}>
                  {order.status}
                </span>
              </div>

              <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                <span className="flex items-center gap-1">
                  <span>📅</span>
                  {order.useDateText || order.useDate}
                </span>
                <span className="flex items-center gap-1">
                  <span>👥</span>
                  {order.totalCount}人
                </span>
              </div>

              <div className="flex items-center gap-1 text-sm text-gray-500">
                <span>📞</span>
                <span>{order.contactName}</span>
                <span className="text-gray-400">{order.contactPhone}</span>
              </div>

              {/* 操作按钮 */}
              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => handleRestore(order)}
                  className="flex-1 py-2 bg-emerald-500 text-white rounded-lg text-sm font-medium active:bg-emerald-600"
                >
                  🔄 恢复订单
                </button>
                <button
                  onClick={() => setConfirmDelete(order.id)}
                  className="py-2 px-4 bg-red-50 text-red-600 rounded-lg text-sm font-medium active:bg-red-100"
                >
                  🗑️ 彻底删除
                </button>
              </div>

              {/* 确认删除弹窗 */}
              {confirmDelete === order.id && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
                  <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl animate-slideUp">
                    <div className="text-center mb-4">
                      <div className="text-5xl mb-3">⚠️</div>
                      <h3 className="font-bold text-gray-900">确认彻底删除？</h3>
                      <p className="text-sm text-gray-500 mt-2">
                        此操作不可恢复，订单 &quot;{order.productName}&quot; 将被永久删除。
                      </p>
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={() => setConfirmDelete(null)}
                        className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium"
                      >
                        取消
                      </button>
                      <button
                        onClick={() => handlePermanentDelete(order.id)}
                        className="flex-1 py-3 bg-red-500 text-white rounded-xl font-medium"
                      >
                        确认删除
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">🗑️</div>
          <div className="text-gray-500">回收箱是空的</div>
          <Link href="/" className="btn btn-primary mt-6">
            返回首页
          </Link>
        </div>
      )}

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