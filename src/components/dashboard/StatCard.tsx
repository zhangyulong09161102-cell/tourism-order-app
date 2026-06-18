interface StatCardProps {
  title: string;
  value: number | string;
  color: string;
}

export function StatCard({ title, value, color }: StatCardProps) {
  return (
    <div className={`card p-4 border-l-4 ${color}`}>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-sm text-gray-500">{title}</div>
    </div>
  );
}

interface DashboardStatsProps {
  todayOrders: number;
  pendingInfoCount: number;
  confirmedCount: number;
  checkedInCount: number;
}

export function DashboardStatsGrid({
  todayOrders,
  pendingInfoCount,
  confirmedCount,
  checkedInCount,
}: DashboardStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <StatCard title="今日订单" value={todayOrders} color="border-l-blue-500" />
      <StatCard title="待补信息" value={pendingInfoCount} color="border-l-yellow-500" />
      <StatCard title="已确认" value={confirmedCount} color="border-l-green-500" />
      <StatCard title="已核销" value={checkedInCount} color="border-l-teal-500" />
    </div>
  );
}
