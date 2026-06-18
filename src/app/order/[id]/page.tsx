'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useOrderStore } from '@/lib/store';
import { Order, Tourist } from '@/lib/types';
import { OrderStatus, ProductCategory, FulfillmentType, TravelMode, IdType, STATUS_COLORS } from '@/lib/enums';
import { formatDateWithWeekday, getToday } from '@/lib/date-utils';
import { fireSuccessFeedback, triggerVibration } from '@/lib/notifications';
import { generateWechatText } from '@/lib/wechat-template';
import SuccessOverlay from '@/components/SuccessOverlay';

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { orders, updateOrder, moveToDeleted, loadOrders } = useOrderStore();

  const [order, setOrder] = useState<Order | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedOrder, setEditedOrder] = useState<Order | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const id = params.id as string;
    const foundOrder = orders.find(o => o.id === id);
    setOrder(foundOrder || null);
    if (foundOrder) {
      setEditedOrder(foundOrder);
    }
  }, [params.id, orders]);

  const handleEdit = () => {
    if (order) {
      setEditedOrder(order);
      setIsEditing(true);
    }
  };

  const handleSave = async () => {
    if (!editedOrder) return;
    await updateOrder(editedOrder);
    setOrder(editedOrder);
    setIsEditing(false);
    triggerVibration(100);
  };

  const handleCancel = () => {
    if (order) {
      setEditedOrder(order);
    }
    setIsEditing(false);
  };

  const handleStatusChange = async (newStatus: OrderStatus) => {
    if (!order) return;
    triggerVibration(100);
    const updatedOrder = {
      ...order,
      status: newStatus,
      updatedAt: new Date().toISOString(),
    };
    if (newStatus === OrderStatus.已核销) {
      updatedOrder.checkedInAt = new Date().toISOString();
      await updateOrder(updatedOrder);
      setOrder(updatedOrder);
      fireSuccessFeedback('已核销: ' + order.productName);
      return;
    }
    await updateOrder(updatedOrder);
    setOrder(updatedOrder);
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    triggerVibration(100);
    const updatedOrder = {
      ...order,
      status: OrderStatus.已取消,
      updatedAt: new Date().toISOString(),
    };
    await updateOrder(updatedOrder);
    setOrder(updatedOrder);
  };

  const handleDelete = async () => {
    if (!order) return;
    triggerVibration([300, 100, 300]);
    try {
      await moveToDeleted(order);
      setShowDeleteConfirm(false);
      router.push('/orders');
    } catch (error) {
      console.error('删除订单失败:', error);
      alert('删除订单失败，请重试');
    }
  };

  const handleCopyWechatInfo = async () => {
    if (!order) return;
    const wechatText = generateWechatText(order);
    await navigator.clipboard.writeText(wechatText);
    setCopiedText('wechat');
    setTimeout(() => setCopiedText(null), 2000);
    alert('✅ 微信信息已复制');
  };

  const handleInputChange = (field: keyof Order, value: unknown) => {
    if (!editedOrder) return;
    setEditedOrder({ ...editedOrder, [field]: value });
  };

  const handleTouristChange = (index: number, field: keyof Tourist, value: string) => {
    if (!editedOrder) return;
    const newTourists = [...editedOrder.tourists];
    newTourists[index] = { ...newTourists[index], [field]: value };
    setEditedOrder({ ...editedOrder, tourists: newTourists });
  };

  if (!order) {
    return (
      <div className="page-container flex items-center justify-center">
        <div className="text-center text-gray-400">
          <div className="text-5xl mb-3">🔍</div>
          <div>订单不存在</div>
          <Link href="/orders" className="btn btn-primary mt-4">
            返回订单列表
          </Link>
        </div>
      </div>
    );
  }

  const displayOrder = isEditing && editedOrder ? editedOrder : order;

  return (
    <div className="page-container">
      {/* 头部 */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/orders" className="text-2xl">←</Link>
        <h1 className="text-xl font-bold">订单详情</h1>
        {!isEditing && (
          <button onClick={handleEdit} className="btn btn-outline btn-sm ml-auto">
            编辑
          </button>
        )}
      </div>

      {/* 状态标签 */}
      <div className="mb-4">
        <span className={`badge ${STATUS_COLORS[order.status]}`}>
          {order.status}
        </span>
      </div>

      {isEditing && editedOrder ? (
        // 编辑模式
        <div className="space-y-4">
          {/* 产品信息 */}
          <div className="card">
            <div className="card-header">产品信息</div>
            <div className="card-body space-y-4">
              <div>
                <label className="label">产品名称</label>
                <input
                  type="text"
                  className="input"
                  value={editedOrder.productName}
                  onChange={(e) => handleInputChange('productName', e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">产品类型</label>
                  <select
                    className="input"
                    value={editedOrder.productCategory}
                    onChange={(e) => handleInputChange('productCategory', e.target.value)}
                  >
                    <option value={ProductCategory.雨林徒步}>雨林徒步</option>
                    <option value={ProductCategory.景区门票}>景区门票</option>
                    <option value={ProductCategory.一日游}>一日游</option>
                    <option value={ProductCategory.套票}>套票</option>
                    <option value={ProductCategory.其他}>其他</option>
                  </select>
                </div>
                <div>
                  <label className="label">处理方式</label>
                  <select
                    className="input"
                    value={editedOrder.fulfillmentType}
                    onChange={(e) => handleInputChange('fulfillmentType', e.target.value)}
                  >
                    <option value={FulfillmentType.需要报团}>需要报团</option>
                    <option value={FulfillmentType.需要出票}>需要出票</option>
                    <option value={FulfillmentType.需要预约}>需要预约</option>
                    <option value={FulfillmentType.需要发给对接人确认}>需要发给对接人确认</option>
                    <option value={FulfillmentType.只记录}>只记录</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">出行方式</label>
                  <select
                    className="input"
                    value={editedOrder.travelMode}
                    onChange={(e) => handleInputChange('travelMode', e.target.value)}
                  >
                    <option value={TravelMode.拼团}>拼团</option>
                    <option value={TravelMode.小团}>小团</option>
                    <option value={TravelMode.独立团}>独立团</option>
                    <option value={TravelMode.自驾}>自驾</option>
                    <option value={TravelMode.独立自驾}>独立自驾</option>
                    <option value={TravelMode.包车独立}>包车独立</option>
                    <option value={TravelMode.不适用}>不适用</option>
                  </select>
                </div>
                <div>
                  <label className="label">团型</label>
                  <input
                    type="text"
                    className="input"
                    value={editedOrder.groupType}
                    onChange={(e) => handleInputChange('groupType', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 日期和人数 */}
          <div className="card">
            <div className="card-header">日期和人数</div>
            <div className="card-body space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">出发日期</label>
                  <input
                    type="date"
                    className="input"
                    value={editedOrder.useDate}
                    onChange={(e) => handleInputChange('useDate', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">人数</label>
                  <input
                    type="number"
                    className="input"
                    min="1"
                    value={editedOrder.totalCount}
                    onChange={(e) => handleInputChange('totalCount', parseInt(e.target.value))}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 联系信息 */}
          <div className="card">
            <div className="card-header">联系信息</div>
            <div className="card-body space-y-4">
              <div>
                <label className="label">联系人</label>
                <input
                  type="text"
                  className="input"
                  value={editedOrder.contactName}
                  onChange={(e) => handleInputChange('contactName', e.target.value)}
                />
              </div>
              <div>
                <label className="label">电话</label>
                <input
                  type="tel"
                  className="input"
                  value={editedOrder.contactPhone}
                  onChange={(e) => handleInputChange('contactPhone', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* 游客身份信息 */}
          <div className="card">
            <div className="card-header">游客身份信息</div>
            <div className="card-body space-y-4">
              {editedOrder.tourists.map((tourist, index) => (
                <div key={tourist.id} className="p-4 bg-gray-50 rounded-xl">
                  <div className="flex justify-between items-center mb-3">
                    <span className="font-medium">游客 {index + 1}</span>
                  </div>
                  <div className="space-y-3">
                    <input
                      type="text"
                      className="input"
                      placeholder="姓名"
                      value={tourist.name}
                      onChange={(e) => handleTouristChange(index, 'name', e.target.value)}
                    />
                    <input
                      type="text"
                      className="input"
                      placeholder="身份证号"
                      value={tourist.idNumber}
                      onChange={(e) => handleTouristChange(index, 'idNumber', e.target.value.toUpperCase())}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 位置信息 */}
          <div className="card">
            <div className="card-header">位置信息</div>
            <div className="card-body space-y-4">
              <div>
                <label className="label">酒店位置</label>
                <input
                  type="text"
                  className="input"
                  value={editedOrder.hotelLocation}
                  onChange={(e) => handleInputChange('hotelLocation', e.target.value)}
                />
              </div>
              <div>
                <label className="label">集合地点</label>
                <input
                  type="text"
                  className="input"
                  value={editedOrder.meetingLocation}
                  onChange={(e) => handleInputChange('meetingLocation', e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">出发时间</label>
                  <input
                    type="time"
                    className="input"
                    value={editedOrder.departureTime}
                    onChange={(e) => handleInputChange('departureTime', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">集合时间</label>
                  <input
                    type="time"
                    className="input"
                    value={editedOrder.meetingTime}
                    onChange={(e) => handleInputChange('meetingTime', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 特殊要求 */}
          <div className="card">
            <div className="card-header">特殊要求</div>
            <div className="card-body space-y-4">
              <div>
                <label className="label">备注</label>
                <textarea
                  className="input"
                  rows={3}
                  value={editedOrder.customerRequirements}
                  onChange={(e) => handleInputChange('customerRequirements', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* 编辑操作按钮 */}
          <div className="flex gap-3">
            <button onClick={handleCancel} className="btn btn-outline flex-1">
              取消
            </button>
            <button onClick={handleSave} className="btn btn-primary flex-1">
              保存
            </button>
          </div>
        </div>
      ) : (
        // 查看模式
        <div className="space-y-4">
          {/* 产品信息 */}
          <div className="card">
            <div className="card-header">产品信息</div>
            <div className="card-body space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-500">产品名称</span>
                <span className="font-medium">{displayOrder.productName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">产品类型</span>
                <span>{displayOrder.productCategory}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">处理方式</span>
                <span>{displayOrder.fulfillmentType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">出行方式</span>
                <span>{displayOrder.travelMode}</span>
              </div>
              {displayOrder.groupType && (
                <div className="flex justify-between">
                  <span className="text-gray-500">团型</span>
                  <span>{displayOrder.groupType}</span>
                </div>
              )}
            </div>
          </div>

          {/* 日期和人数 */}
          <div className="card">
            <div className="card-header">日期和人数</div>
            <div className="card-body space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-500">出发日期</span>
                <span className="font-medium">{displayOrder.useDateText || displayOrder.useDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">人数</span>
                <span>{displayOrder.totalCount}人</span>
              </div>
            </div>
          </div>

          {/* 联系信息 */}
          <div className="card">
            <div className="card-header">联系信息</div>
            <div className="card-body space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-500">联系人</span>
                <span>{displayOrder.contactName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">电话</span>
                <a href={`tel:${displayOrder.contactPhone}`} className="text-emerald-600">
                  {displayOrder.contactPhone}
                </a>
              </div>
            </div>
          </div>

          {/* 游客身份信息 */}
          <div className="card">
            <div className="card-header">游客身份信息</div>
            <div className="card-body">
              {displayOrder.tourists.length > 0 ? (
                <div className="space-y-3">
                  {displayOrder.tourists.map((tourist, index) => (
                    <div key={tourist.id} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
                      <div className="flex-1">
                        <div className="font-medium">
                          {tourist.name}
                          {tourist.idNumber && <span className="text-gray-500 ml-2 text-sm">{tourist.idNumber}</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-gray-400 text-center py-4">暂无游客身份信息</div>
              )}
            </div>
          </div>

          {/* 位置信息 */}
          <div className="card">
            <div className="card-header">位置信息</div>
            <div className="card-body space-y-3">
              {displayOrder.hotelLocation && (
                <div className="flex justify-between">
                  <span className="text-gray-500">酒店位置</span>
                  <span className="text-right max-w-[60%]">{displayOrder.hotelLocation}</span>
                </div>
              )}
              {displayOrder.meetingLocation && (
                <div className="flex justify-between">
                  <span className="text-gray-500">集合地点</span>
                  <span className="text-right max-w-[60%]">{displayOrder.meetingLocation}</span>
                </div>
              )}
              {displayOrder.departureTime && (
                <div className="flex justify-between">
                  <span className="text-gray-500">出发时间</span>
                  <span>{displayOrder.departureTime}</span>
                </div>
              )}
              {displayOrder.meetingTime && (
                <div className="flex justify-between">
                  <span className="text-gray-500">集合时间</span>
                  <span>{displayOrder.meetingTime}</span>
                </div>
              )}
            </div>
          </div>

          {/* 特殊要求 */}
          {displayOrder.customerRequirements && (
            <div className="card">
              <div className="card-header">特殊要求</div>
              <div className="card-body">
                <p className="text-gray-600 whitespace-pre-wrap">{displayOrder.customerRequirements}</p>
                {displayOrder.requirementTags && displayOrder.requirementTags.length > 0 && (
                  <div className="tag-group mt-2">
                    {displayOrder.requirementTags.map((tag, index) => (
                      <span key={index} className="tag">{tag}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 备注 */}
          {displayOrder.note && (
            <div className="card">
              <div className="card-header">备注</div>
              <div className="card-body">
                <p className="text-gray-600 whitespace-pre-wrap">{displayOrder.note}</p>
              </div>
            </div>
          )}

          {/* 确认并复制微信信息 */}
          <button
            onClick={handleCopyWechatInfo}
            className="btn btn-primary btn-lg w-full"
          >
            {copiedText === 'wechat' ? '✓ 已复制到剪贴板' : '📋 确认并复制微信信息'}
          </button>

          {/* 状态操作按钮 */}
          <div className="card">
            <div className="card-header">状态操作</div>
            <div className="card-body space-y-2">
              {order.status === OrderStatus.已取消 && (
                <button
                  onClick={() => handleStatusChange(OrderStatus.待处理)}
                  className="btn btn-outline w-full"
                >
                  重新开启（待处理）
                </button>
              )}
              {order.status === OrderStatus.待处理 && (
                <button
                  onClick={() => handleStatusChange(OrderStatus.已核销)}
                  className="btn btn-primary w-full"
                >
                  ✓ 标记已核销
                </button>
              )}
              {order.status === OrderStatus.已核销 && (
                <button
                  onClick={() => handleStatusChange(OrderStatus.待处理)}
                  className="btn btn-outline w-full"
                >
                  撤销核销
                </button>
              )}
              {order.status !== OrderStatus.已取消 && (
                <button
                  onClick={() => handleCancelOrder()}
                  className="btn bg-red-50 text-red-600 w-full"
                >
                  取消订单
                </button>
              )}
            </div>
          </div>

          {/* 删除订单 */}
          <div className="card border-red-200">
            <div className="card-body">
              {!showDeleteConfirm ? (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="btn btn-danger w-full"
                >
                  删除订单
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="text-center text-red-600">
                    确定要删除此订单吗？<br/>
                    <span className="text-sm text-gray-500">订单将进入回收箱，可在7天内恢复</span>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="btn btn-secondary flex-1"
                    >
                      取消
                    </button>
                    <button onClick={handleDelete} className="btn btn-danger flex-1">
                      确认删除
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 时间信息 */}
          <div className="text-center text-xs text-gray-400">
            <p>创建于: {new Date(order.createdAt).toLocaleString()}</p>
            {order.updatedAt !== order.createdAt && (
              <p>更新于: {new Date(order.updatedAt).toLocaleString()}</p>
            )}
          </div>
        </div>
      )}

      <SuccessOverlay />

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
