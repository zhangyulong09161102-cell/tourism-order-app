'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useOrderStore } from '@/lib/store';
import { Settings } from '@/lib/types';
import { ProductCategory } from '@/lib/enums';
import {
  requestNotificationPermission,
  getNotificationPermission,
  runNotificationCheck,
  triggerVibration,
} from '@/lib/notifications';
import SuccessOverlay from '@/components/SuccessOverlay';

// ========== 组件：Toggle 开关 ==========
function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="flex-1">
        <div className="text-sm font-semibold text-gray-800">{label}</div>
        {description && <div className="text-xs text-gray-500 mt-1">{description}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-emerald-500' : 'bg-gray-300'
        }`}
      >
        <span
          className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

// ========== 组件：带删除功能的标签 ==========
function TagChip({
  label,
  onRemove,
  color = 'emerald',
}: {
  label: string;
  onRemove: () => void;
  color?: 'emerald' | 'blue' | 'purple' | 'orange' | 'teal' | 'pink';
}) {
  const colorMap = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
    orange: 'bg-orange-50 text-orange-700 border-orange-200',
    teal: 'bg-teal-50 text-teal-700 border-teal-200',
    pink: 'bg-pink-50 text-pink-700 border-pink-200',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border ${colorMap[color]}`}>
      {label}
      <button
        onClick={onRemove}
        className="w-4 h-4 flex items-center justify-center rounded-full hover:bg-white/60 text-xs font-bold"
      >
        ×
      </button>
    </span>
  );
}

// ========== 组件：标签编辑区（通用） ==========
function TagsEditor({
  items,
  onAdd,
  onRemove,
  placeholder,
  color,
  accent,
  emptyHint,
}: {
  items: string[];
  onAdd: (name: string) => void;
  onRemove: (name: string) => void;
  placeholder: string;
  color: 'emerald' | 'blue' | 'purple' | 'orange' | 'teal' | 'pink';
  accent: 'emerald' | 'blue' | 'purple' | 'orange' | 'teal' | 'pink';
  emptyHint?: string;
}) {
  const [input, setInput] = useState('');
  const handleAdd = () => {
    const v = input.trim();
    if (!v) return;
    onAdd(v);
    setInput('');
  };
  const accentClasses: Record<string, string> = {
    emerald: 'bg-emerald-500 hover:bg-emerald-600 focus:ring-emerald-500/20 focus:border-emerald-500',
    blue: 'bg-blue-500 hover:bg-blue-600 focus:ring-blue-500/20 focus:border-blue-500',
    purple: 'bg-purple-500 hover:bg-purple-600 focus:ring-purple-500/20 focus:border-purple-500',
    orange: 'bg-orange-500 hover:bg-orange-600 focus:ring-orange-500/20 focus:border-orange-500',
    teal: 'bg-teal-500 hover:bg-teal-600 focus:ring-teal-500/20 focus:border-teal-500',
    pink: 'bg-pink-500 hover:bg-pink-600 focus:ring-pink-500/20 focus:border-pink-500',
  };
  const [addBtn, focusRing] = accentClasses[accent].split(' ').reduce<[string, string]>(
    (acc, cls) => {
      if (cls.startsWith('focus:')) acc[1] += ' ' + cls;
      else acc[0] += ' ' + cls;
      return acc;
    },
    ['', '']
  );
  return (
    <div>
      {items.length > 0 ? (
        <div className="flex flex-wrap gap-2 mb-3">
          {items.map((name) => (
            <TagChip key={name} label={name} color={color} onRemove={() => onRemove(name)} />
          ))}
        </div>
      ) : (
        emptyHint && <div className="text-xs text-gray-400 mb-3">{emptyHint}</div>
      )}
      <div className="flex gap-2">
        <input
          type="text"
          placeholder={placeholder}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          className={`flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none ${focusRing}`}
        />
        <button
          onClick={handleAdd}
          className={`px-4 py-2 text-white rounded-lg text-sm font-medium ${addBtn}`}
        >
          添加
        </button>
      </div>
    </div>
  );
}

// ========== 组件：卡片容器 ==========
function Card({
  title,
  icon,
  children,
}: {
  title: string;
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-4 bg-gradient-to-r from-gray-50 to-white border-b border-gray-100">
        <span className="text-lg">{icon}</span>
        <span className="text-base font-bold text-gray-900">{title}</span>
      </div>
      <div className="px-5 py-4">{children}</div>
    </div>
  );
}

// 产品类别名称映射
const CATEGORY_META: { key: ProductCategory; label: string; color: 'emerald' | 'blue' | 'purple' | 'orange' | 'teal' }[] = [
  { key: ProductCategory.雨林徒步, label: '雨林徒步', color: 'emerald' },
  { key: ProductCategory.景区门票, label: '景区门票', color: 'blue' },
  { key: ProductCategory.一日游, label: '一日游', color: 'purple' },
  { key: ProductCategory.套票, label: '套票', color: 'teal' },
  { key: ProductCategory.其他, label: '其他', color: 'orange' },
];

export default function SettingsPage() {
  const { settings, loadSettings, updateSettings, orders, loadOrders } = useOrderStore();
  const [localSettings, setLocalSettings] = useState<Settings | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [notifyPerm, setNotifyPerm] = useState<'granted' | 'denied' | 'default' | 'unsupported' | 'loading'>('loading');
  const [lastNotifyResult, setLastNotifyResult] = useState<string>('');
  const [showSuccess, setShowSuccess] = useState(false);

  // 产品添加输入态（每个类别一个独立的输入框）
  const [productInputs, setProductInputs] = useState<Record<ProductCategory, string>>({
    [ProductCategory.雨林徒步]: '',
    [ProductCategory.景区门票]: '',
    [ProductCategory.一日游]: '',
    [ProductCategory.套票]: '',
    [ProductCategory.其他]: '',
  });

  useEffect(() => {
    loadSettings();
    loadOrders();
    setNotifyPerm(getNotificationPermission());
  }, [loadSettings, loadOrders]);

  useEffect(() => {
    if (settings) setLocalSettings(settings);
  }, [settings]);

  // ============== 保存设置 ==============
  const handleSave = async () => {
    if (!localSettings) return;
    setIsSaving(true);
    try {
      await updateSettings(localSettings);
      setShowSuccess(true);
      triggerVibration(80);
      setTimeout(() => setShowSuccess(false), 1500);
    } catch (error) {
      console.error('保存设置失败:', error);
      alert('保存失败，请重试');
    }
    setIsSaving(false);
  };

  // 通用：向 string[] 字段添加/删除
  const addToStringArray = (field: keyof Settings, value: string) => {
    if (!localSettings) return;
    const list = (localSettings[field] as unknown as string[]) || [];
    if (list.includes(value)) return;
    setLocalSettings({ ...localSettings, [field]: [...list, value] });
  };
  const removeFromStringArray = (field: keyof Settings, value: string) => {
    if (!localSettings) return;
    const list = ((localSettings[field] as unknown as string[]) || []).filter((v) => v !== value);
    setLocalSettings({ ...localSettings, [field]: list });
  };

  // ============== 产品类别 ==============
  const handleAddProduct = (category: ProductCategory) => {
    if (!localSettings) return;
    const name = productInputs[category]?.trim();
    if (!name) return;
    const existing = localSettings.products.find((p) => p.category === category);
    const newProducts = existing
      ? existing.names.includes(name)
        ? localSettings.products
        : localSettings.products.map((p) =>
            p.category === category ? { ...p, names: [...p.names, name] } : p
          )
      : [...localSettings.products, { category, names: [name] }];
    setLocalSettings({ ...localSettings, products: newProducts });
    setProductInputs({ ...productInputs, [category]: '' });
  };
  const handleRemoveProduct = (category: ProductCategory, name: string) => {
    if (!localSettings) return;
    const newProducts = localSettings.products.map((p) =>
      p.category === category ? { ...p, names: p.names.filter((n) => n !== name) } : p
    );
    setLocalSettings({ ...localSettings, products: newProducts });
  };

  // ============== 开关 / 时间 ==============
  const toggleBool = (field: keyof Settings) => {
    if (!localSettings) return;
    setLocalSettings({ ...localSettings, [field]: !localSettings[field] });
  };
  const setTimeValue = (field: keyof Settings, value: string) => {
    if (!localSettings) return;
    setLocalSettings({ ...localSettings, [field]: value });
  };

  const handleToggleNotification = async (next: boolean) => {
    if (!localSettings) return;
    if (next) {
      const ok = await requestNotificationPermission();
      setNotifyPerm(getNotificationPermission());
      if (ok) {
        setLocalSettings({ ...localSettings, notificationEnabled: true });
        const result = runNotificationCheck(orders, { force: true });
        const total = result.sentToday + result.sentTomorrow + result.sentPending;
        setLastNotifyResult(
          total > 0
            ? `✅ 已推送 ${total} 条通知`
            : '✅ 通知权限已开启，当前无待通知订单'
        );
      }
    } else {
      setLocalSettings({ ...localSettings, notificationEnabled: false });
    }
  };

  const handleTestNotify = () => {
    triggerVibration([200, 100, 200]);
    const result = runNotificationCheck(orders, { force: true });
    const total = result.sentToday + result.sentTomorrow + result.sentPending;
    setLastNotifyResult(
      total > 0
        ? `📢 已推送 ${total} 条通知（今日${result.sentToday} / 明日${result.sentTomorrow} / 待处理${result.sentPending}）`
        : '暂无待通知订单'
    );
  };

  // 更新微信模板
  const updateWechatTemplate = (key: 'reportGroup' | 'issueTicket' | 'reservation' | 'recordOnly', value: string) => {
    if (!localSettings) return;
    setLocalSettings({
      ...localSettings,
      wechatTemplates: { ...localSettings.wechatTemplates, [key]: value },
    });
  };

  if (!localSettings) return null;

  return (
    <div className="page-container">
      {/* 头部 */}
      <div className="flex items-center gap-4 mb-5">
        <Link href="/" className="text-2xl">←</Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">设置</h1>
          <p className="text-xs text-gray-500 mt-0.5">自定义偏好 & 快捷选项</p>
        </div>
      </div>

      <div className="space-y-4 pb-28">
        {/* ========== 功能开关卡片 ========== */}
        <Card title="功能开关" icon="⚙️">
          <div className="divide-y divide-gray-100">
            {/* 闹钟开关 */}
            <Toggle
              checked={localSettings.alarmEnabled}
              onChange={() => toggleBool('alarmEnabled')}
              label="⏰ 明日订单闹钟"
              description="到点后如检测到明日订单将发送提醒"
            />
            {localSettings.alarmEnabled && (
              <div className="flex items-center gap-3 pt-3 pb-3 bg-gray-50 rounded-xl px-3 mt-2 mb-2">
                <span className="text-sm font-medium text-gray-800">闹钟时间</span>
                <input
                  type="time"
                  value={localSettings.alarmTime}
                  onChange={(e) => setTimeValue('alarmTime', e.target.value)}
                  className="bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                />
              </div>
            )}

            {/* 浏览器通知开关 */}
            <Toggle
              checked={localSettings.notificationEnabled}
              onChange={handleToggleNotification}
              label="🔔 浏览器通知"
              description={
                notifyPerm === 'granted'
                  ? '状态：已授权 ✅'
                  : notifyPerm === 'denied'
                  ? '状态：已拒绝 ⛔（请在浏览器中手动开启）'
                  : notifyPerm === 'unsupported'
                  ? '当前浏览器不支持通知'
                  : '状态：未授权'
              }
            />

            {/* 声音提示 */}
            <Toggle
              checked={localSettings.soundEnabled}
              onChange={() => toggleBool('soundEnabled')}
              label="🔊 声音提示"
              description="操作成功时播放提示音"
            />

            {/* 震动反馈 */}
            <Toggle
              checked={localSettings.vibrationEnabled}
              onChange={() => toggleBool('vibrationEnabled')}
              label="📳 震动反馈"
              description="操作成功时震动提示（移动设备支持）"
            />
          </div>
        </Card>

        {/* ========== 通知测试 ========== */}
        {localSettings.notificationEnabled && notifyPerm === 'granted' && (
          <Card title="通知测试" icon="📢">
            <div className="space-y-3">
              <button
                onClick={handleTestNotify}
                className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-semibold shadow-md shadow-indigo-500/30"
              >
                立即检查并推送通知
              </button>
              {lastNotifyResult && (
                <div className="text-xs bg-emerald-50 text-emerald-700 rounded-xl px-4 py-2.5 font-medium">
                  {lastNotifyResult}
                </div>
              )}
              <div className="text-xs text-gray-500 leading-relaxed">
                开启后，系统将定期检查今日 / 明日 / 待处理订单，如有变动会通过浏览器通知提醒你。
              </div>
            </div>
          </Card>
        )}

        {/* ========== 默认时间 ========== */}
        <Card title="默认时间" icon="🕒">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">默认出发时间</label>
              <input
                type="time"
                value={localSettings.defaultDepartureTime}
                onChange={(e) => setTimeValue('defaultDepartureTime', e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">默认集合时间</label>
              <input
                type="time"
                value={localSettings.defaultMeetingTime}
                onChange={(e) => setTimeValue('defaultMeetingTime', e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
              />
            </div>
          </div>
          <div className="text-xs text-gray-400 mt-3">新订单录入时将自动使用以上默认时间</div>
        </Card>

        {/* ========== 常用产品 ========== */}
        <Card title="常用产品" icon="📦">
          <div className="space-y-5">
            {CATEGORY_META.map(({ key, label, color }) => {
              const existing = localSettings.products.find((p) => p.category === key);
              const names = existing?.names || [];
              const currentInput = productInputs[key] || '';
              const btnClass =
                color === 'emerald' ? 'bg-emerald-500 hover:bg-emerald-600' :
                color === 'blue' ? 'bg-blue-500 hover:bg-blue-600' :
                color === 'purple' ? 'bg-purple-500 hover:bg-purple-600' :
                color === 'teal' ? 'bg-teal-500 hover:bg-teal-600' :
                'bg-orange-500 hover:bg-orange-600';
              const focusClass =
                color === 'emerald' ? 'focus:ring-emerald-500/20 focus:border-emerald-500' :
                color === 'blue' ? 'focus:ring-blue-500/20 focus:border-blue-500' :
                color === 'purple' ? 'focus:ring-purple-500/20 focus:border-purple-500' :
                color === 'teal' ? 'focus:ring-teal-500/20 focus:border-teal-500' :
                'focus:ring-orange-500/20 focus:border-orange-500';
              return (
                <div key={key}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`inline-block w-2 h-2 rounded-full ${
                      color === 'emerald' ? 'bg-emerald-500' :
                      color === 'blue' ? 'bg-blue-500' :
                      color === 'purple' ? 'bg-purple-500' :
                      color === 'teal' ? 'bg-teal-500' :
                      'bg-orange-500'
                    }`} />
                    <span className="text-sm font-semibold text-gray-800">{label}</span>
                    <span className="text-xs text-gray-400">({names.length})</span>
                  </div>
                  {names.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {names.map((name) => (
                        <TagChip
                          key={name}
                          label={name}
                          color={color}
                          onRemove={() => handleRemoveProduct(key, name)}
                        />
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={`输入${label}产品名称，回车添加`}
                      value={currentInput}
                      onChange={(e) => setProductInputs({ ...productInputs, [key]: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const v = (e.target as HTMLInputElement).value.trim();
                          if (v) handleAddProduct(key);
                        }
                      }}
                      className={`flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none ${focusClass}`}
                    />
                    <button
                      onClick={() => handleAddProduct(key)}
                      className={`px-4 py-2 text-white rounded-lg text-sm font-medium ${btnClass}`}
                    >
                      添加
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* ========== 出行方式 ========== */}
        <Card title="出行方式" icon="🚐">
          <TagsEditor
            items={localSettings.travelModes}
            onAdd={(name) => addToStringArray('travelModes', name)}
            onRemove={(name) => removeFromStringArray('travelModes', name)}
            placeholder="输入出行方式，如「9座商务车」"
            color="teal"
            accent="teal"
            emptyHint="将使用系统默认的出行方式"
          />
        </Card>

        {/* ========== 常用酒店位置 ========== */}
        <Card title="常用酒店位置" icon="🏨">
          <TagsEditor
            items={localSettings.hotelLocations}
            onAdd={(name) => addToStringArray('hotelLocations', name)}
            onRemove={(name) => removeFromStringArray('hotelLocations', name)}
            placeholder="输入酒店名称/位置，如「告庄西双景」"
            color="blue"
            accent="blue"
            emptyHint="录入订单时可快速选择常用酒店"
          />
        </Card>

        {/* ========== 集合地点 ========== */}
        <Card title="集合地点" icon="📍">
          <TagsEditor
            items={localSettings.meetingLocations}
            onAdd={(name) => addToStringArray('meetingLocations', name)}
            onRemove={(name) => removeFromStringArray('meetingLocations', name)}
            placeholder="输入集合地点，如「景区东门停车场」"
            color="pink"
            accent="pink"
            emptyHint="录入订单时可快速选择常用集合地点"
          />
        </Card>

        {/* ========== 常用供应商 ========== */}
        <Card title="常用供应商" icon="🏢">
          <TagsEditor
            items={localSettings.suppliers}
            onAdd={(name) => addToStringArray('suppliers', name)}
            onRemove={(name) => removeFromStringArray('suppliers', name)}
            placeholder="输入供应商/对接人"
            color="blue"
            accent="blue"
          />
        </Card>

        {/* ========== 常用团型 ========== */}
        <Card title="常用团型" icon="👥">
          <TagsEditor
            items={localSettings.groupTypes}
            onAdd={(name) => addToStringArray('groupTypes', name)}
            onRemove={(name) => removeFromStringArray('groupTypes', name)}
            placeholder="输入团型名称，如「9人独立团」"
            color="purple"
            accent="purple"
          />
        </Card>

        {/* ========== 特殊要求标签 ========== */}
        <Card title="特殊要求标签" icon="🏷️">
          <TagsEditor
            items={localSettings.requirementTags}
            onAdd={(name) => addToStringArray('requirementTags', name)}
            onRemove={(name) => removeFromStringArray('requirementTags', name)}
            placeholder="输入标签，如「儿童需监护人」"
            color="orange"
            accent="orange"
          />
        </Card>

        {/* ========== 微信模板设置 ========== */}
        <Card title="微信模板" icon="💬">
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">报团模板</label>
              <textarea
                rows={2}
                placeholder="用于报团确认的微信文案模板"
                value={localSettings.wechatTemplates.reportGroup}
                onChange={(e) => updateWechatTemplate('reportGroup', e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none resize-none"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">出票模板</label>
              <textarea
                rows={2}
                placeholder="用于出票通知的微信文案模板"
                value={localSettings.wechatTemplates.issueTicket}
                onChange={(e) => updateWechatTemplate('issueTicket', e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none resize-none"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">预约模板</label>
              <textarea
                rows={2}
                placeholder="用于预约确认的微信文案模板"
                value={localSettings.wechatTemplates.reservation}
                onChange={(e) => updateWechatTemplate('reservation', e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none resize-none"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">只记录模板</label>
              <textarea
                rows={2}
                placeholder="用于仅记录类订单的微信文案模板"
                value={localSettings.wechatTemplates.recordOnly}
                onChange={(e) => updateWechatTemplate('recordOnly', e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none resize-none"
              />
            </div>
          </div>
        </Card>

        {/* ========== 保存按钮 ========== */}
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="w-full py-4 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-emerald-500/30 active:scale-[0.98] transition-transform disabled:opacity-60"
        >
          {isSaving ? '保存中...' : '💾 保存设置'}
        </button>

        {/* 版本信息 */}
        <div className="text-center text-gray-400 text-xs pt-2">
          龙哥订单助手 v1.0.0
        </div>
      </div>

      {/* 成功提示 */}
      {showSuccess && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50">
          <div className="bg-white/95 backdrop-blur text-emerald-700 px-6 py-3 rounded-2xl font-bold shadow-xl text-base border border-emerald-100">
            ✅ 设置已保存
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
          <Link href="/checkin" className="navbar-item">
            <span className="text-xl">✔️</span>
            <span className="text-xs">待核销</span>
          </Link>
          <Link href="/settings" className="navbar-item active">
            <span className="text-xl">⚙️</span>
            <span className="text-xs">设置</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
