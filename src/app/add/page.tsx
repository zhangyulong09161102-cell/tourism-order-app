'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useOrderStore } from '@/lib/store';
import { parseOrderText } from '@/lib/parser';

const EXAMPLE_TEXT = `巴朵雨林徒步
日期 2026-06-18
人数 2
电话 13800138000
袁园 420683198306010083
酒店位置 告庄

拼6人团
年轻向导`;

// 示例提示文本
const EXAMPLE_TIPS = [
  '粘贴格式示例：',
  '产品名称 + 日期 + 人数 + 电话 + 游客身份信息',
  '支持识别：雨林徒步、景区门票、一日游、套票等',
  '支持识别：拼团、小团、独立团等团型',
  '自动提取游客姓名和身份证号码',
];

export default function AddOrderPage() {
  const router = useRouter();
  const { setDraft } = useOrderStore();
  const [orderText, setOrderText] = useState('');
  const [isParsing, setIsParsing] = useState(false);

  const handleParse = async () => {
    if (!orderText.trim()) {
      alert('请输入订单信息');
      return;
    }

    setIsParsing(true);
    try {
      const parseResult = parseOrderText(orderText);
      setDraft(parseResult);
      router.push('/confirm');
    } catch (error) {
      console.error('解析失败:', error);
      alert('解析失败，请检查输入格式');
    } finally {
      setIsParsing(false);
    }
  };

  const handleUseExample = () => {
    setOrderText(EXAMPLE_TEXT);
  };

  return (
    <div className="page-container">
      {/* 头部 */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/" className="text-2xl">←</Link>
        <h1 className="text-xl font-bold">新增订单</h1>
      </div>

      {/* 提示信息 */}
      <div className="mb-4 p-4 bg-blue-50 rounded-xl">
        <div className="text-sm text-blue-700 space-y-1">
          {EXAMPLE_TIPS.map((tip, index) => (
            <p key={index}>{tip}</p>
          ))}
        </div>
      </div>

      {/* 文本输入区 */}
      <div className="mb-6">
        <label className="label">粘贴订单信息</label>
        <textarea
          className="input min-h-[200px]"
          placeholder="请粘贴订单信息..."
          value={orderText}
          onChange={(e) => setOrderText(e.target.value)}
        />
      </div>

      {/* 示例按钮 */}
      <button
        type="button"
        onClick={handleUseExample}
        className="btn btn-outline w-full mb-4"
      >
        使用示例文本
      </button>

      {/* 解析按钮 */}
      <button
        type="button"
        onClick={handleParse}
        disabled={isParsing || !orderText.trim()}
        className="btn btn-primary btn-lg w-full"
      >
        {isParsing ? '解析中...' : '解析并继续'}
      </button>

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
