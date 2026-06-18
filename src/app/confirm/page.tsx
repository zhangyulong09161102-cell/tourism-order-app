'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useOrderStore } from '@/lib/store';
import { Order, ParseResult, Tourist } from '@/lib/types';
import { OrderStatus, ProductCategory, FulfillmentType, TravelMode, IdType } from '@/lib/enums';
import { formatDate, formatDateWithWeekday, getToday } from '@/lib/date-utils';
import { generateWechatText } from '@/lib/wechat-template';
import { launchConfetti } from '@/lib/confetti';

// 出行方式选项
const TRAVEL_MODE_OPTIONS = [
  { value: TravelMode.拼团, label: '拼团' },
  { value: TravelMode.独立团, label: '独立团' },
  { value: TravelMode.独立自驾, label: '独立自驾' },
  { value: TravelMode.拼团自驾, label: '拼团自驾' },
  { value: TravelMode.大巴集合点, label: '大巴集合点' },
];

export default function ConfirmPage() {
  const router = useRouter();
  const { currentDraft, setDraft, addOrder } = useOrderStore();

  const [formData, setFormData] = useState<ParseResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 初始化表单数据
  useEffect(() => {
    if (currentDraft) {
      setFormData(currentDraft);
    } else {
      router.push('/add');
    }
  }, [currentDraft, router]);

  const handleInputChange = (field: keyof ParseResult, value: unknown) => {
    if (!formData) return;
    setFormData({ ...formData, [field]: value });
  };

  const handleTouristChange = (index: number, field: keyof Tourist, value: string) => {
    if (!formData) return;
    const newTourists = [...formData.tourists];
    newTourists[index] = { ...newTourists[index], [field]: value };
    setFormData({ ...formData, tourists: newTourists });
  };

  const handleAddTourist = () => {
    if (!formData) return;
    const newTourist: Tourist = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 9),
      name: '',
      idType: IdType.身份证,
      idNumber: '',
    };
    setFormData({ ...formData, tourists: [...formData.tourists, newTourist] });
  };

  const handleRemoveTourist = (index: number) => {
    if (!formData) return;
    const newTourists = formData.tourists.filter((_, i) => i !== index);
    setFormData({ ...formData, tourists: newTourists });
  };

  // 确认订单 + 自动复制微信信息
  const handleConfirmAndCopy = async () => {
    if (!formData) return;

    setIsSubmitting(true);

    try {
      const order: Order = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2, 9),
        productCategory: formData.productCategory || ProductCategory.其他,
        productName: formData.productName,
        fulfillmentType: formData.fulfillmentType || FulfillmentType.需要报团,
        travelMode: formData.travelMode || TravelMode.拼团,
        groupType: formData.groupType,
        useDate: formData.useDate || getToday(),
        useDateText: formData.useDateText || formatDateWithWeekday(getToday()),
        dateConfirmed: !!formData.useDate,
        totalCount: formData.totalCount || formData.tourists.length || 1,
        contactName: formData.contactName || '',
        contactPhone: formData.contactPhone || '',
        tourists: formData.tourists,
        hotelLocation: formData.hotelLocation,
        meetingLocation: formData.meetingLocation,
        departureTime: formData.departureTime || '',
        meetingTime: formData.meetingTime || '',
        carPlateNumber: '',
        supplier: '',
        customerRequirements: formData.customerRequirements,
        requirementTags: formData.requirementTags,
        note: formData.note,
        status: OrderStatus.待处理,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await addOrder(order);
      setDraft(null);

      // 生成微信信息并复制到剪贴板
      const wechatText = generateWechatText(order);

      // 优先使用 clipboard API，失败后降级到 execCommand
      try {
        await navigator.clipboard.writeText(wechatText);
      } catch {
        try {
          const textarea = document.createElement('textarea');
          textarea.value = wechatText;
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          textarea.style.left = '-9999px';
          document.body.appendChild(textarea);
          textarea.focus();
          textarea.select();
          textarea.setSelectionRange(0, wechatText.length);
          document.execCommand('copy');
          document.body.removeChild(textarea);
        } catch {
          // 复制失败，不影响保存
        }
      }

      // 震动反馈
      try {
        if (navigator.vibrate) {
          navigator.vibrate([100, 50, 100]);
        }
      } catch {
        // ignore
      }

      // 烟花动画
      launchConfetti();

      // 设置成功提示，跳转首页后显示
      try {
        localStorage.setItem('success-flash', JSON.stringify({
          label: '订单已确认',
          ts: Date.now(),
        }));
      } catch {
        // ignore
      }

      // 延迟 800ms 跳转，让用户看到烟花
      setTimeout(() => {
        window.location.href = '/';
      }, 800);
    } catch (error) {
      console.error('操作失败:', error);
      setIsSubmitting(false);
      window.location.href = '/';
    }
  };

  // 仅保存（不复制，不核销）
  const handleSaveOnly = async () => {
    if (!formData) return;

    setIsSubmitting(true);

    try {
      const order: Order = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2, 9),
        productCategory: formData.productCategory || ProductCategory.其他,
        productName: formData.productName,
        fulfillmentType: formData.fulfillmentType || FulfillmentType.需要报团,
        travelMode: formData.travelMode || TravelMode.拼团,
        groupType: formData.groupType,
        useDate: formData.useDate || getToday(),
        useDateText: formData.useDateText || formatDateWithWeekday(getToday()),
        dateConfirmed: !!formData.useDate,
        totalCount: formData.totalCount || formData.tourists.length || 1,
        contactName: formData.contactName || '',
        contactPhone: formData.contactPhone || '',
        tourists: formData.tourists,
        hotelLocation: formData.hotelLocation,
        meetingLocation: formData.meetingLocation,
        departureTime: formData.departureTime || '',
        meetingTime: formData.meetingTime || '',
        carPlateNumber: '',
        supplier: '',
        customerRequirements: formData.customerRequirements,
        requirementTags: formData.requirementTags,
        note: formData.note,
        status: OrderStatus.待处理,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await addOrder(order);
      setDraft(null);
      window.location.href = '/';
    } catch (error) {
      console.error('保存失败:', error);
      setIsSubmitting(false);
      window.location.href = '/';
    }
  };

  if (!formData) {
    return (
      <div className="page-container">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/add" className="text-2xl">←</Link>
          <h1 className="text-xl font-bold">确认订单</h1>
        </div>
        <div className="text-center py-12 text-gray-400">加载中...</div>
      </div>
    );
  }

  return (
    <div className="page-container">
      {/* 头部 */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/add" className="text-2xl">←</Link>
        <h1 className="text-xl font-bold">确认订单</h1>
      </div>

      {/* 警告信息 */}
      {formData.warnings.length > 0 && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl">
          <div className="text-amber-600 text-sm">
            ⚠️ {formData.warnings.join('；')}
          </div>
        </div>
      )}

      {/* 简化的确认卡片 */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-4">
        <div className="text-lg font-bold text-gray-900 mb-3">{formData.productName}</div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="bg-gray-50 rounded-xl p-3">
            <div className="text-xs text-gray-400 mb-1">日期</div>
            <input
              type="date"
              className="w-full bg-transparent text-sm font-medium"
              value={formData.useDate || ''}
              onChange={(e) => handleInputChange('useDate', e.target.value)}
            />
          </div>
          <div className="bg-gray-50 rounded-xl p-3">
            <div className="text-xs text-gray-400 mb-1">人数</div>
            <input
              type="number"
              className="w-full bg-transparent text-sm font-medium"
              min="1"
              value={formData.totalCount || formData.tourists.length || ''}
              onChange={(e) => handleInputChange('totalCount', parseInt(e.target.value) || null)}
            />
          </div>
        </div>

        {/* 出行方式选择 */}
        <div className="mt-3">
          <div className="text-xs text-gray-400 mb-2">出行方式</div>
          <div className="flex flex-wrap gap-2">
            {TRAVEL_MODE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleInputChange('travelMode', option.value)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  formData.travelMode === option.value
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 bg-gray-50 rounded-xl p-3">
          <div className="text-xs text-gray-400 mb-1">联系人</div>
          <div className="flex gap-2">
            <input
              type="text"
              className="flex-1 bg-transparent text-sm font-medium"
              placeholder="姓名"
              value={formData.contactName || ''}
              onChange={(e) => handleInputChange('contactName', e.target.value)}
            />
            <input
              type="tel"
              className="flex-1 bg-transparent text-sm font-medium"
              placeholder="电话"
              value={formData.contactPhone || ''}
              onChange={(e) => handleInputChange('contactPhone', e.target.value)}
            />
          </div>
        </div>

        {/* 游客信息 */}
        <div className="mt-3">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-medium text-gray-900">
              游客身份信息
              {formData.tourists.length > 0 && (
                <span className="ml-2 text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                  {formData.tourists.length}人
                </span>
              )}
            </div>
          </div>
          <div className="space-y-2">
            {formData.tourists.map((tourist, index) => (
              <div key={tourist.id} className="bg-gray-50 rounded-xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-gray-500">游客 {index + 1}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTourist(index)}
                    className="text-red-500 text-xs p-1"
                  >
                    删除
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <input
                      type="text"
                      className="w-full bg-white rounded-lg px-3 py-2 text-sm border border-gray-200"
                      placeholder="姓名"
                      value={tourist.name}
                      onChange={(e) => handleTouristChange(index, 'name', e.target.value)}
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      className="w-full bg-white rounded-lg px-3 py-2 text-sm border border-gray-200"
                      placeholder="身份证号"
                      value={tourist.idNumber}
                      onChange={(e) => handleTouristChange(index, 'idNumber', e.target.value.toUpperCase())}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={handleAddTourist}
            className="w-full mt-2 py-2 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 text-sm hover:border-emerald-500 hover:text-emerald-600 transition-colors"
          >
            + 添加游客
          </button>
        </div>

        {/* 位置和时间 */}
        <div className="mt-3 bg-gray-50 rounded-xl p-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-xs text-gray-400 mb-1">酒店位置</div>
              <input
                type="text"
                className="w-full bg-transparent text-sm"
                placeholder="酒店"
                value={formData.hotelLocation}
                onChange={(e) => handleInputChange('hotelLocation', e.target.value)}
              />
            </div>
            <div>
              <div className="text-xs text-gray-400 mb-1">集合地点</div>
              <input
                type="text"
                className="w-full bg-transparent text-sm"
                placeholder="集合地点"
                value={formData.meetingLocation}
                onChange={(e) => handleInputChange('meetingLocation', e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-3">
            <div>
              <div className="text-xs text-gray-400 mb-1">集合时间</div>
              <input
                type="time"
                className="w-full bg-transparent text-sm"
                value={formData.meetingTime || ''}
                onChange={(e) => handleInputChange('meetingTime', e.target.value)}
              />
            </div>
            <div>
              <div className="text-xs text-gray-400 mb-1">出发时间</div>
              <input
                type="time"
                className="w-full bg-transparent text-sm"
                value={formData.departureTime || ''}
                onChange={(e) => handleInputChange('departureTime', e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* 备注 */}
        <div className="mt-3">
          <div className="text-xs text-gray-400 mb-1">备注</div>
          <textarea
            className="w-full bg-gray-50 rounded-xl px-3 py-2 text-sm resize-none"
            rows={2}
            placeholder="特殊要求..."
            value={formData.customerRequirements}
            onChange={(e) => handleInputChange('customerRequirements', e.target.value)}
          />
        </div>
      </div>

      {/* 操作按钮 */}
      <div className="space-y-3 mb-20">
        {/* 主按钮：确认核销 + 自动复制 */}
        <button
          type="button"
          onClick={handleConfirmAndCopy}
          disabled={isSubmitting}
          className="w-full py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-emerald-500/30 active:scale-[0.98] transition-transform"
        >
          {isSubmitting ? '处理中...' : '✓ 确认订单（自动复制）'}
        </button>

        {/* 次按钮：仅保存 */}
        <button
          type="button"
          onClick={handleSaveOnly}
          disabled={isSubmitting}
          className="w-full py-3 bg-white border border-gray-200 text-gray-700 rounded-2xl font-medium"
        >
          仅保存订单
        </button>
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
