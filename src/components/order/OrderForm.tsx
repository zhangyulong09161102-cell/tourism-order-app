'use client';

import { useState } from 'react';
import { Order, ProductCategory, FulfillmentType, TravelMode } from '@/lib/enums';

interface OrderFormProps {
  initialData?: Partial<Order>;
  onSubmit: (data: Partial<Order>) => void;
  onCancel?: () => void;
}

export function OrderForm({ initialData, onSubmit, onCancel }: OrderFormProps) {
  const [productName, setProductName] = useState(initialData?.productName || '');
  const [productCategory, setProductCategory] = useState<ProductCategory>(
    initialData?.productCategory || ProductCategory.雨林徒步
  );
  const [useDate, setUseDate] = useState(initialData?.useDate || '');
  const [totalCount, setTotalCount] = useState(initialData?.totalCount || 1);
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>(
    initialData?.fulfillmentType || FulfillmentType.需要报团
  );
  const [travelMode, setTravelMode] = useState<TravelMode>(
    initialData?.travelMode || TravelMode.拼团
  );
  const [hotelLocation, setHotelLocation] = useState(initialData?.hotelLocation || '');
  const [contactName, setContactName] = useState(initialData?.contactName || '');
  const [contactPhone, setContactPhone] = useState(initialData?.contactPhone || '');
  const [note, setNote] = useState(initialData?.note || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      productName,
      productCategory,
      useDate,
      totalCount,
      fulfillmentType,
      travelMode,
      hotelLocation,
      contactName,
      contactPhone,
      note,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">产品名称</label>
        <input
          className="input"
          type="text"
          value={productName}
          onChange={(e) => setProductName(e.target.value)}
          placeholder="请输入产品名称"
        />
      </div>

      <div>
        <label className="label">使用日期</label>
        <input
          className="input"
          type="date"
          value={useDate}
          onChange={(e) => setUseDate(e.target.value)}
          required
        />
      </div>

      <div>
        <label className="label">人数</label>
        <input
          className="input"
          type="number"
          min="1"
          value={totalCount}
          onChange={(e) => setTotalCount(parseInt(e.target.value) || 1)}
          required
        />
      </div>

      <div>
        <label className="label">联系人姓名</label>
        <input
          className="input"
          type="text"
          value={contactName}
          onChange={(e) => setContactName(e.target.value)}
          placeholder="请输入联系人姓名"
          required
        />
      </div>

      <div>
        <label className="label">联系人电话</label>
        <input
          className="input"
          type="tel"
          value={contactPhone}
          onChange={(e) => setContactPhone(e.target.value)}
          placeholder="请输入手机号"
          required
        />
      </div>

      <div>
        <label className="label">备注</label>
        <textarea
          className="input"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="请输入备注信息"
        />
      </div>

      <div className="flex gap-3">
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn btn-secondary flex-1">
            取消
          </button>
        )}
        <button type="submit" className="btn btn-primary flex-1">
          保存
        </button>
      </div>
    </form>
  );
}
