'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useOrderStore } from '@/lib/store';
import { Order, OrderStatus } from '@/lib/enums';
import { getToday, getTomorrow } from '@/lib/date-utils';
import { parseOrderText } from '@/lib/parser';

export default function HomePage() {
  const router = useRouter();
  const { orders, loadOrders, setDraft } = useOrderStore();
  const [todayOrders, setTodayOrders] = useState<Order[]>([]);
  const [tomorrowOrders, setTomorrowOrders] = useState<Order[]>([]);
  const [pasteText, setPasteText] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const today = getToday();
    const tomorrow = getTomorrow();

    const todayPending = orders.filter(
      o => o.useDate === today && o.status === OrderStatus.待处理
    );
    setTodayOrders(todayPending);

    const tomorrowPending = orders.filter(
      o => o.useDate === tomorrow && o.status === OrderStatus.待处理
    );
    setTomorrowOrders(tomorrowPending);
  }, [orders]);

  // 粘贴并解析
  const handlePasteAndParse = async () => {
    if (!pasteText.trim()) {
      // 如果粘贴框为空，尝试从剪贴板读取
      try {
        const text = await navigator.clipboard.readText();
        if (text.trim()) {
          setPasteText(text);
          setIsParsing(true);
          const parsed = parseOrderText(text);
          setDraft(parsed);
          setIsParsing(false);
          router.push('/confirm');
          return;
        }
      } catch {
        // 无法访问剪贴板
      }
      return;
    }

    setIsParsing(true);
    try {
      const parsed = parseOrderText(pasteText);
      setDraft(parsed);
      router.push('/confirm');
    } finally {
      setIsParsing(false);
    }
  };

  // 快速粘贴
  const handleQuickPaste = () => {
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  return (
    <div className="page-container pb-28">
      {/* 头部 */}
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">龙哥订单助手</h1>
        <div className="text-sm text-gray-500">
          共 {orders.length} 个订单 · {todayOrders.length + tomorrowOrders.length} 个待处理
        </div>
      </div>

      {/* 快速粘贴录入区 */}
      <div className="bg-white rounded-2xl shadow-sm p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-gray-900">📝 快速录入</h2>
          <button
            onClick={handleQuickPaste}
            className="text-sm text-emerald-600 font-medium"
          >
            粘贴
          </button>
        </div>
        <textarea
          ref={textareaRef}
          className="w-full h-24 bg-gray-50 rounded-xl p-3 text-sm resize-none border border-gray-200 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
          placeholder="粘贴订单信息..."
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
        />
        <button
          onClick={handlePasteAndParse}
          disabled={isParsing}
          className="w-full mt-3 py-3 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-xl font-bold text-base shadow-md shadow-emerald-500/30 active:scale-[0.98] transition-transform disabled:opacity-50"
        >
          {isParsing ? '解析中...' : '✓ 解析并继续'}
        </button>
      </div>

      {/* 4个统计卡片 2x2网格 */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <Link href="/orders" className="block active:scale-95 transition-transform">
          <div className="bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl p-4 text-white shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs opacity-90 mb-1">今日订单</div>
                <div className="text-3xl font-bold">{todayOrders.length}</div>
              </div>
              <div className="text-3xl opacity-80">🌞</div>
            </div>
          </div>
        </Link>
        <Link href="/orders" className="block active:scale-95 transition-transform">
          <div className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl p-4 text-white shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs opacity-90 mb-1">明日订单</div>
                <div className="text-3xl font-bold">{tomorrowOrders.length}</div>
              </div>
              <div className="text-3xl opacity-80">🌙</div>
            </div>
          </div>
        </Link>
        {/* 全部待核销订单 → 跳转到 /checkin */}
        <Link href="/checkin" className="block active:scale-95 transition-transform">
          <div className="bg-gradient-to-br from-red-500 to-pink-600 rounded-2xl p-4 text-white shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs opacity-90 mb-1">全部待核销</div>
                <div className="text-3xl font-bold">
                  {orders.filter(o => o.status === OrderStatus.待处理).length}
                </div>
              </div>
              <div className="text-3xl opacity-80">⏳</div>
            </div>
          </div>
        </Link>
        <Link href="/orders" className="block active:scale-95 transition-transform">
          <div className="bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl p-4 text-white shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs opacity-90 mb-1">已核销</div>
                <div className="text-3xl font-bold">
                  {orders.filter(o => o.status === OrderStatus.已核销).length}
                </div>
              </div>
              <div className="text-3xl opacity-80">✔️</div>
            </div>
          </div>
        </Link>
      </div>

      {/* 今日待处理订单列表 */}
      {todayOrders.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <span className="w-2 h-2 bg-red-500 rounded-full"></span>
              今日待处理
            </h2>
            <Link href="/orders" className="text-sm text-emerald-600 font-medium">
              查看全部 →
            </Link>
          </div>
          <div className="space-y-2">
            {todayOrders.slice(0, 3).map(order => (
              <Link
                key={order.id}
                href={`/order/${order.id}`}
                className="block bg-white rounded-xl p-3 shadow-sm active:bg-gray-50"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900 truncate">{order.productName}</div>
                    <div className="text-sm text-gray-500 mt-1">
                      <span className="mr-3">👥 {order.totalCount}人</span>
                      <span>{order.contactName}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                      {order.travelMode || '待处理'}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 明日待处理订单列表 */}
      {tomorrowOrders.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
              明日待处理
            </h2>
            <Link href="/orders" className="text-sm text-emerald-600 font-medium">
              查看全部 →
            </Link>
          </div>
          <div className="space-y-2">
            {tomorrowOrders.slice(0, 3).map(order => (
              <Link
                key={order.id}
                href={`/order/${order.id}`}
                className="block bg-white rounded-xl p-3 shadow-sm active:bg-gray-50"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900 truncate">{order.productName}</div>
                    <div className="text-sm text-gray-500 mt-1">
                      <span className="mr-3">👥 {order.totalCount}人</span>
                      <span>{order.contactName}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                      {order.travelMode || '待处理'}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 无待处理订单时的提示 */}
      {todayOrders.length === 0 && tomorrowOrders.length === 0 && orders.length > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow-sm text-center">
          <div className="text-4xl mb-3">🎉</div>
          <div className="text-gray-900 font-medium mb-1">暂无待处理订单</div>
          <div className="text-sm text-gray-500">点击上方按钮新增订单</div>
        </div>
      )}

      {/* 底部导航（4个+中间新增） */}
      <nav className="navbar">
        <div className="flex justify-around items-center">
          <Link href="/" className="navbar-item active">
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
