import Link from 'next/link';

interface QuickActionProps {
  href: string;
  icon: string;
  label: string;
}

export function QuickAction({ href, icon, label }: QuickActionProps) {
  return (
    <Link href={href} className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white shadow-sm border border-gray-100 active:bg-gray-50 transition-colors">
      <span className="text-3xl">{icon}</span>
      <span className="text-sm font-medium">{label}</span>
    </Link>
  );
}

export function QuickActionsGrid() {
  return (
    <div className="grid grid-cols-4 gap-3">
      <QuickAction href="/add" icon="➕" label="新增订单" />
      <QuickAction href="/confirm" icon="📋" label="粘贴确认" />
      <QuickAction href="/orders" icon="📑" label="全部订单" />
      <QuickAction href="/date" icon="📅" label="按日期查" />
    </div>
  );
}
