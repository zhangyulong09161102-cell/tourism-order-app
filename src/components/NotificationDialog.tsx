'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { Order } from '@/lib/types';
import { OrderStatus, STATUS_COLORS } from '@/lib/enums';
import { getNotificationPermission, triggerVibration, summarizeOrders } from '@/lib/notifications';
import { getToday, getTomorrow } from '@/lib/date-utils';

interface NotificationDialogProps {
  orders: Order[];
}

export default function NotificationDialog({ orders }: NotificationDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifyPerm, setNotifyPerm] = useState<NotificationPermission | 'unsupported' | 'loading'>(
    'loading'
  );
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNotifyPerm(getNotificationPermission());
  }, []);

  const today = getToday();
  const tomorrow = getTomorrow();

  const todayOrders = useMemo(() => orders.filter((o) => o.useDate === today), [orders, today]);
  const tomorrowOrders = useMemo(
    () => orders.filter((o) => o.useDate === tomorrow),
    [orders, tomorrow]
  );
  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === OrderStatus.待处理),
    [orders]
  );

  const unreadCount = todayOrders.length + tomorrowOrders.length + pendingOrders.length;

  const handleOpen = () => {
    setIsOpen(true);
    try {
      triggerVibration([100]);
    } catch {
      // ignore
    }
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  // 点击外部关闭
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (dialogRef.current && !dialogRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const timer = window.setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
    }, 10);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // ESC 关闭
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  return (
    <>
      {/* 右上角铃铛按钮 - 始终可见 */}
      <button
        type="button"
        onClick={handleOpen}
        className="fixed top-3 right-3 z-[9999] flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/40 hover:shadow-xl hover:scale-110 transition-all duration-200 active:scale-95"
        aria-label="打开订单提醒"
      >
        <span className="text-xl">🔔</span>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 flex items-center justify-center rounded-full bg-red-500 text-white text-xs font-bold shadow-md ring-2 ring-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          {/* 遮罩层 */}
          <div
            className="fixed inset-0 bg-black/40 z-[9998]"
            onClick={handleClose}
            aria-hidden="true"
          />

          {/* 对话框 */}
          <div
            ref={dialogRef}
            className="fixed top-20 right-3 w-[calc(100%-24px)] max-w-sm bg-white rounded-2xl shadow-2xl border border-gray-100 z-[9999] overflow-hidden animate-[fadeIn_0.2s_ease-out]"
            style={{ maxHeight: 'calc(100vh - 120px)' }}
          >
            {/* 头部 */}
            <div className="px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-purple-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🔔</span>
                  <span className="font-bold text-gray-900">订单提醒</span>
                  {unreadCount > 0 && (
                    <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded-full font-bold">
                      {unreadCount}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors text-lg"
                  aria-label="关闭"
                >
                  ✕
                </button>
              </div>
              <div className="text-xs text-gray-500 mt-1">
                今日 {todayOrders.length} 单 · 明日 {tomorrowOrders.length} 单 · 待处理 {pendingOrders.length} 单
              </div>
            </div>

            {/* 内容区 */}
            <div className="overflow-y-auto p-3" style={{ maxHeight: 'calc(100vh - 280px)' }}>
              {/* 今日订单 */}
              {todayOrders.length > 0 && (
                <div className="mb-3">
                  <div className="flex items-center justify-between mb-2 px-1">
                    <span className="text-sm font-bold text-gray-800 flex items-center gap-1">
                      <span className="text-amber-500">🌞</span> 今日订单
                    </span>
                    <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-medium">
                      {todayOrders.length}单
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {todayOrders.slice(0, 5).map((order) => (
                      <Link
                        key={order.id}
                        href={`/order/${order.id}`}
                        onClick={handleClose}
                        className="block p-2.5 rounded-xl bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-100 hover:shadow-md hover:border-yellow-200 transition-all"
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold text-gray-900 truncate">
                              {order.productName}
                            </div>
                            <div className="text-xs text-gray-500 mt-1">
                              👥 {order.totalCount}人
                              {order.contactName && (
                                <>
                                  <span className="mx-1.5 text-gray-300">|</span>
                                  {order.contactName}
                                </>
                              )}
                            </div>
                          </div>
                          <span
                            className={`badge text-xs whitespace-nowrap ${STATUS_COLORS[order.status] || 'bg-gray-100 text-gray-600'}`}
                          >
                            {order.status}
                          </span>
                        </div>
                      </Link>
                    ))}
                    {todayOrders.length > 5 && (
                      <div className="text-xs text-gray-400 text-center py-1">
                        还有 {todayOrders.length - 5} 条...
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 明日订单 */}
              {tomorrowOrders.length > 0 && (
                <div className="mb-3">
                  <div className="flex items-center justify-between mb-2 px-1">
                    <span className="text-sm font-bold text-gray-800 flex items-center gap-1">
                      <span className="text-blue-500">🌙</span> 明日订单
                    </span>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                      {tomorrowOrders.length}单
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {tomorrowOrders.slice(0, 5).map((order) => (
                      <Link
                        key={order.id}
                        href={`/order/${order.id}`}
                        onClick={handleClose}
                        className="block p-2.5 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 hover:shadow-md hover:border-blue-200 transition-all"
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold text-gray-900 truncate">
                              {order.productName}
                            </div>
                            <div className="text-xs text-gray-500 mt-1">
                              👥 {order.totalCount}人
                              {order.contactName && (
                                <>
                                  <span className="mx-1.5 text-gray-300">|</span>
                                  {order.contactName}
                                </>
                              )}
                            </div>
                          </div>
                          <span
                            className={`badge text-xs whitespace-nowrap ${STATUS_COLORS[order.status] || 'bg-gray-100 text-gray-600'}`}
                          >
                            {order.status}
                          </span>
                        </div>
                      </Link>
                    ))}
                    {tomorrowOrders.length > 5 && (
                      <div className="text-xs text-gray-400 text-center py-1">
                        还有 {tomorrowOrders.length - 5} 条...
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 待处理订单 */}
              {pendingOrders.length > 0 && (
                <div className="mb-3">
                  <div className="flex items-center justify-between mb-2 px-1">
                    <span className="text-sm font-bold text-gray-800 flex items-center gap-1">
                      <span className="text-amber-600">⚠️</span> 待处理
                    </span>
                    <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                      {pendingOrders.length}单
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {pendingOrders.slice(0, 5).map((order) => (
                      <Link
                        key={order.id}
                        href={`/order/${order.id}`}
                        onClick={handleClose}
                        className="block p-2.5 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-100 hover:shadow-md hover:border-amber-200 transition-all"
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold text-gray-900 truncate">
                              {order.productName}
                            </div>
                            <div className="text-xs text-gray-500 mt-1">
                              📅 {order.useDate}
                              <span className="mx-1.5 text-gray-300">|</span>
                              👥 {order.totalCount}人
                            </div>
                          </div>
                          <span
                            className={`badge text-xs whitespace-nowrap ${STATUS_COLORS[order.status] || 'bg-gray-100 text-gray-600'}`}
                          >
                            {order.status}
                          </span>
                        </div>
                      </Link>
                    ))}
                    {pendingOrders.length > 5 && (
                      <div className="text-xs text-gray-400 text-center py-1">
                        还有 {pendingOrders.length - 5} 条...
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 空状态 */}
              {unreadCount === 0 && (
                <div className="text-center py-8">
                  <div className="text-4xl mb-2">✅</div>
                  <div className="text-sm text-gray-600 font-medium">暂无订单提醒</div>
                  <div className="text-xs text-gray-400 mt-1">今日/明日暂无订单，且无待处理订单</div>
                </div>
              )}
            </div>

            {/* 底部操作区 */}
            <div className="px-3 py-3 border-t border-gray-100 bg-gray-50">
              <div className="flex gap-2 mb-2">
                <Link
                  href="/orders"
                  onClick={handleClose}
                  className="flex-1 py-2 text-sm font-medium text-gray-700 bg-white hover:bg-gray-100 border border-gray-200 rounded-xl transition-colors text-center"
                >
                  查看全部订单
                </Link>
                <Link
                  href="/add"
                  onClick={handleClose}
                  className="flex-1 py-2 text-sm font-medium text-white bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 rounded-xl transition-all text-center shadow-sm"
                >
                  新增订单
                </Link>
              </div>

              {notifyPerm === 'denied' && (
                <div className="text-xs text-center text-red-500 mt-1">
                  ⚠️ 浏览器通知权限被拒绝
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
