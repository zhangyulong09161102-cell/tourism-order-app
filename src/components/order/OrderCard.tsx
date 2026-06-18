import Link from 'next/link';
import { Order, OrderStatus, STATUS_COLORS } from '@/lib/enums';
import { formatDateWithWeekday } from '@/lib/date-utils';

interface OrderCardProps {
  order: Order;
}

const statusBadgeClass: Record<OrderStatus, string> = STATUS_COLORS;

export function OrderCard({ order }: OrderCardProps) {
  return (
    <Link href={`/order/${order.id}`} className="block">
      <div className="card p-4 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-start mb-2">
          <div>
            <div className="font-medium">{order.productName}</div>
            <div className="text-xs text-gray-400">{order.productCategory}</div>
          </div>
          <span className={`badge ${statusBadgeClass[order.status]}`}>{order.status}</span>
        </div>

        <div className="text-sm text-gray-600 space-y-1">
          <div>📅 {formatDateWithWeekday(order.useDate)}</div>
          <div>👥 {order.totalCount}人 · {order.contactName}</div>
          <div>📞 {order.contactPhone}</div>
        </div>

        {order.tourists && order.tourists.length > 0 && (
          <div className="mt-2 pt-2 border-t border-gray-100 text-xs text-gray-500">
            游客: {order.tourists.map((t) => t.name).join('、')}
          </div>
        )}
      </div>
    </Link>
  );
}
