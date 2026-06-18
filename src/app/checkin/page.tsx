'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useOrderStore } from '@/lib/store';
import { Order, OrderStatus, STATUS_COLORS } from '@/lib/enums';
import { getToday, formatDateWithWeekday } from '@/lib/date-utils';
import { triggerVibration } from '@/lib/notifications';
import SuccessOverlay from '@/components/SuccessOverlay';

type TabKey = 'pending' | 'checkedin' | 'search';

interface DateGroup {
  date: string;
  dateText: string;
  orders: Order[];
  isToday: boolean;
  isPast: boolean;
}

export default function CheckinPage() {
  const { orders, loadOrders, updateOrder } = useOrderStore();
  const [tab, setTab] = useState<TabKey>('pending');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showAbnormal, setShowAbnormal] = useState(false);
  const [abnormalNote, setAbnormalNote] = useState('');

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const today = getToday();

  // ========== 按日期分组的全部待核销订单 ==========
  const pendingDateGroups = useMemo<DateGroup[]>(() => {
    const pendingOrders = orders.filter((o) => o.status === OrderStatus.待处理);
    const groups = new Map<string, DateGroup>();

    for (const order of pendingOrders) {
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
          isPast: date < today,
        });
      }
      groups.get(date)!.orders.push(order);
    }

    return Array.from(groups.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [orders, today]);

  // ========== 已核销订单 ==========
  const checkedInOrders = useMemo(
    () => orders.filter((o) => o.status === OrderStatus.已核销),
    [orders]
  );

  // ========== 搜索结果 ==========
  const searchResults = useMemo(() => {
    if (!searchKeyword.trim()) return [];
    const kw = searchKeyword.trim().toLowerCase();
    return orders.filter(
      (o) =>
        o.id.toLowerCase().includes(kw) ||
        o.contactPhone.includes(kw) ||
        (o.productName || '').toLowerCase().includes(kw) ||
        (o.contactName || '').toLowerCase().includes(kw)
    );
  }, [orders, searchKeyword]);

  const totalPendingCount = pendingDateGroups.reduce((sum, g) => sum + g.orders.length, 0);

  // ========== 点击待核销卡片 -> 弹确认对话框 ==========
  const handleOpenConfirm = (order: Order) => {
    triggerVibration(100);
    setSelectedOrder(order);
    setShowConfirm(true);
  };

  // ========== 确认核销 ==========
  const handleConfirmCheckin = async () => {
    if (!selectedOrder) return;
    triggerVibration([200, 100, 200]);
    const updated: Order = {
      ...selectedOrder,
      status: OrderStatus.已核销,
      checkedInAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await updateOrder(updated);
    setShowConfirm(false);
    setSelectedOrder(null);
  };

  // ========== 撤销核销 ==========
  const handleUndoCheckin = async (order: Order) => {
    triggerVibration(100);
    const updated: Order = {
      ...order,
      status: OrderStatus.待处理,
      updatedAt: new Date().toISOString(),
    };
    await updateOrder(updated);
  };

  // ========== 标记异常（已取消） ==========
  const handleOpenAbnormal = (order: Order) => {
    triggerVibration(100);
    setSelectedOrder(order);
    setAbnormalNote('');
    setShowAbnormal(true);
  };

  const handleSubmitAbnormal = async () => {
    if (!selectedOrder) return;
    triggerVibration([200, 100, 200]);
    const updated: Order = {
      ...selectedOrder,
      status: OrderStatus.已取消,
      checkinNote: abnormalNote,
      updatedAt: new Date().toISOString(),
    };
    await updateOrder(updated);
    setShowAbnormal(false);
    setSelectedOrder(null);
  };

  // ========== 渲染 ==========
  return (
    <div className="page-container">
      {/* 头部 */}
      <div className="flex items-center gap-4 mb-5">
        <Link href="/" className="text-2xl">←</Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">全部待核销订单</h1>
          <p className="text-xs text-gray-500 mt-1">
            今日 {today} · 待核销 {totalPendingCount} · 已核销 {checkedInOrders.length}
          </p>
        </div>
      </div>

      {/* 顶部 3 个 tab 按钮 */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <button
          onClick={() => setTab('pending')}
          className={`rounded-2xl p-3 text-center shadow-sm border transition-all ${
            tab === 'pending'
              ? 'bg-gradient-to-br from-yellow-400 to-orange-500 text-white border-transparent'
              : 'bg-white border-gray-100'
          }`}
        >
          <div className="text-2xl font-bold">{totalPendingCount}</div>
          <div className={`text-xs ${tab === 'pending' ? 'text-white' : 'text-gray-600'}`}>
            待核销
          </div>
        </button>
        <button
          onClick={() => setTab('checkedin')}
          className={`rounded-2xl p-3 text-center shadow-sm border transition-all ${
            tab === 'checkedin'
              ? 'bg-gradient-to-br from-teal-400 to-emerald-600 text-white border-transparent'
              : 'bg-white border-gray-100'
          }`}
        >
          <div className="text-2xl font-bold">{checkedInOrders.length}</div>
          <div className={`text-xs ${tab === 'checkedin' ? 'text-white' : 'text-gray-600'}`}>
            已核销
          </div>
        </button>
        <button
          onClick={() => setTab('search')}
          className={`rounded-2xl p-3 text-center shadow-sm border transition-all ${
            tab === 'search'
              ? 'bg-gradient-to-br from-indigo-400 to-indigo-600 text-white border-transparent'
              : 'bg-white border-gray-100'
          }`}
        >
          <div className="text-2xl">🔍</div>
          <div className={`text-xs ${tab === 'search' ? 'text-white' : 'text-gray-600'}`}>
            搜索
          </div>
        </button>
      </div>

      {/* ============== 待核销 tab：按日期分组 ============== */}
      {tab === 'pending' && (
        <div className="mb-20 space-y-4">
          {pendingDateGroups.length > 0 ? (
            pendingDateGroups.map((group) => (
              <div key={group.date} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                {/* 日期标题 */}
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-gray-900">{group.dateText}</span>
                    {group.isToday && (
                      <span className="px-2 py-0.5 bg-red-100 text-red-600 text-xs rounded-full font-medium">
                        今天
                      </span>
                    )}
                    {group.isPast && !group.isToday && (
                      <span className="px-2 py-0.5 bg-gray-200 text-gray-600 text-xs rounded-full font-medium">
                        逾期
                      </span>
                    )}
                  </div>
                  <span className="text-sm text-gray-500 font-medium">
                    {group.orders.length} 单
                  </span>
                </div>

                {/* 订单列表 */}
                <div className="space-y-2">
                  {group.orders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-gray-50 rounded-xl p-3 border border-gray-100"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-gray-900 text-sm truncate">
                            {order.productName}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            👥 {order.totalCount}人 · {order.contactName || '未填'} ·{' '}
                            {order.contactPhone || '无手机号'}
                          </div>
                          {order.travelMode && (
                            <div className="mt-2">
                              <span className="text-xs bg-white px-2 py-1 rounded-full text-gray-600 border border-gray-200">
                                {order.travelMode}
                              </span>
                            </div>
                          )}
                        </div>
                        <span className="badge bg-yellow-100 text-yellow-700 ml-2 shrink-0">
                          待核销
                        </span>
                      </div>
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() => handleOpenConfirm(order)}
                          className="flex-1 py-2 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-xl font-bold text-sm shadow-md shadow-emerald-500/30"
                        >
                          ✔️ 确认核销
                        </button>
                        <Link
                          href={`/order/${order.id}`}
                          className="px-3 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl text-sm"
                        >
                          详情
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-16 text-gray-400">
              <div className="text-5xl mb-3">🎉</div>
              <div className="text-gray-600 font-medium text-lg">暂无待核销订单</div>
              <div className="text-xs text-gray-400 mt-2">所有订单都已处理完毕</div>
            </div>
          )}
        </div>
      )}

      {/* ============== 已核销 tab ============== */}
      {tab === 'checkedin' && (
        <div className="mb-20 space-y-3">
          {checkedInOrders.length > 0 ? (
            checkedInOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-2xl p-4 shadow-sm border border-teal-100"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-gray-900">{order.productName}</div>
                    <div className="text-xs text-gray-500 mt-1">
                      📅 {order.useDateText || order.useDate} · {order.totalCount}人
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {order.contactName || '未填'} · {order.contactPhone || ''}
                    </div>
                    {order.checkedInAt && (
                      <div className="text-xs text-teal-600 mt-2">
                        核销时间：{new Date(order.checkedInAt).toLocaleString()}
                      </div>
                    )}
                  </div>
                  <span className="badge bg-teal-100 text-teal-700 ml-2">已核销</span>
                </div>
                <div className="mt-3">
                  <button
                    onClick={() => handleUndoCheckin(order)}
                    className="w-full py-2 bg-white border border-gray-200 text-gray-700 rounded-xl text-sm font-medium"
                  >
                    撤销核销
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-16 text-gray-400">
              <div className="text-5xl mb-3">📭</div>
              <div className="text-gray-500 text-lg">暂无核销记录</div>
            </div>
          )}
        </div>
      )}

      {/* ============== 搜索 tab ============== */}
      {tab === 'search' && (
        <div className="mb-20">
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
              placeholder="订单号 / 手机号 / 产品名 / 联系人..."
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
            />
          </div>

          {searchKeyword.trim() && (
            searchResults.length > 0 ? (
              <div className="space-y-3">
                {searchResults.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-gray-900">{order.productName}</div>
                        <div className="text-xs text-gray-500 mt-1">
                          {order.useDateText || order.useDate} · {order.totalCount}人
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {order.contactName || '未填'} · {order.contactPhone || ''}
                        </div>
                      </div>
                      <span className={`badge ${STATUS_COLORS[order.status]}`}>
                        {order.status}
                      </span>
                    </div>
                    {order.status === OrderStatus.待处理 && (
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() => handleOpenConfirm(order)}
                          className="flex-1 py-2 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-xl text-sm font-bold"
                        >
                          确认核销
                        </button>
                        <button
                          onClick={() => handleOpenAbnormal(order)}
                          className="flex-1 py-2 bg-red-50 text-red-600 rounded-xl text-sm font-medium border border-red-100"
                        >
                          标记异常
                        </button>
                      </div>
                    )}
                    {order.status === OrderStatus.已核销 && (
                      <div className="mt-2">
                        <button
                          onClick={() => handleUndoCheckin(order)}
                          className="w-full py-2 bg-white border border-gray-200 text-gray-700 rounded-xl text-sm font-medium"
                        >
                          撤销核销
                        </button>
                      </div>
                    )}
                    {order.status !== OrderStatus.待处理 &&
                      order.status !== OrderStatus.已核销 && (
                        <div className="mt-2">
                          <button
                            onClick={() => handleOpenAbnormal(order)}
                            className="w-full py-2 bg-red-50 text-red-600 rounded-xl text-sm font-medium border border-red-100"
                          >
                            标记异常（已取消）
                          </button>
                        </div>
                      )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
                <div className="text-3xl mb-2">🔍</div>
                <div className="text-red-600 font-medium">未找到匹配订单</div>
              </div>
            )
          )}
        </div>
      )}

      {/* ========== 二次确认核销弹窗 ========== */}
      {showConfirm && selectedOrder && (
        <div className="fixed inset-0 bg-black/60 flex items-end sm:items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl animate-slideUp">
            <div className="text-center mb-4">
              <div className="text-5xl mb-3">⚠️</div>
              <h3 className="font-bold text-xl text-gray-900">确认核销？</h3>
              <p className="text-sm text-gray-500 mt-2">请二次核对以下订单信息</p>
            </div>
            <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-2xl p-4 mb-5 border border-orange-100">
              <div className="text-sm font-semibold text-gray-900 mb-2">
                {selectedOrder.productName}
              </div>
              <div className="text-xs text-gray-600 space-y-1">
                <div>📅 {selectedOrder.useDate}</div>
                <div>👥 {selectedOrder.totalCount}人</div>
                <div>
                  📞 {selectedOrder.contactName} {selectedOrder.contactPhone}
                </div>
                {selectedOrder.supplier && <div>👤 对接人：{selectedOrder.supplier}</div>}
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium active:scale-95 transition-transform"
              >
                取消
              </button>
              <button
                onClick={handleConfirmCheckin}
                className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl font-bold shadow-lg shadow-emerald-500/30 active:scale-95 transition-transform"
              >
                确认核销
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== 核销异常弹窗 ========== */}
      {showAbnormal && selectedOrder && (
        <div className="fixed inset-0 bg-black/60 flex items-end sm:items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl animate-slideUp">
            <div className="text-center mb-4">
              <div className="text-5xl mb-3">⚠️</div>
              <h3 className="font-bold text-xl text-gray-900">记录核销异常</h3>
              <p className="text-sm text-gray-500 mt-2">请简要说明异常情况</p>
            </div>
            <div className="mb-4">
              <textarea
                className="w-full h-24 bg-gray-50 rounded-xl px-3 py-2 text-sm border border-gray-200 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 outline-none resize-none"
                placeholder="例如：客人未到场 / 人数不符 / 订单信息有误..."
                value={abnormalNote}
                onChange={(e) => setAbnormalNote(e.target.value)}
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowAbnormal(false)}
                className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium active:scale-95 transition-transform"
              >
                取消
              </button>
              <button
                onClick={handleSubmitAbnormal}
                className="flex-1 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-bold shadow-lg shadow-red-500/30 active:scale-95 transition-transform"
              >
                提交
              </button>
            </div>
          </div>
        </div>
      )}

      <SuccessOverlay />

      {/* 底部导航 */}
      <nav className="navbar">
        <div className="flex justify-around items-center">
          <Link href="/" className="navbar-item">
            <span className="text-xl">🏠</span>
            <span className="text-xs">首页</span>
          </Link>
          <Link href="/orders" className="navbar-item">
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
          <Link href="/checkin" className="navbar-item active">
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
