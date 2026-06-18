'use client';

import { useEffect, useState } from 'react';
import { useOrderStore } from '../../lib/store';
import { getRestoreCode, formatRestoreCode, restoreFromCode } from '../../lib/deviceId';

export default function CloudBackupPage() {
  const {
    orders,
    deletedOrders,
    settings,
    cloudConnected,
    lastCloudBackup,
    loadOrders,
    loadSettings,
    loadDeletedOrders,
    backupToCloud,
    restoreFromCloud,
    checkCloud,
  } = useOrderStore();

  const [status, setStatus] = useState<'idle' | 'checking' | 'backing' | 'restoring'>('idle');
  const [message, setMessage] = useState<string>('');
  const [messageType, setMessageType] = useState<'success' | 'error' | 'info'>('info');
  const [restoreCode, setRestoreCode] = useState('');
  const [showRestoreInput, setShowRestoreInput] = useState(false);
  const [inputCode, setInputCode] = useState('');

  useEffect(() => {
    loadOrders();
    loadSettings();
    loadDeletedOrders();
    handleCheck();
    setRestoreCode(getRestoreCode());
  }, []);

  const showStatus = (msg: string, type: 'success' | 'error' | 'info' = 'info') => {
    setMessage(msg);
    setMessageType(type);
  };

  const handleCheck = async () => {
    setStatus('checking');
    showStatus('正在检查云端连接...', 'info');
    const ok = await checkCloud();
    if (ok) {
      showStatus('✅ 云端已连接，可以备份和恢复', 'success');
    } else {
      showStatus('⚠️ 云端未准备好（请创建 bucket: dragon-orders）', 'error');
    }
    setStatus('idle');
  };

  const handleBackup = async () => {
    setStatus('backing');
    showStatus('正在上传数据到云端...', 'info');
    const ok = await backupToCloud();
    if (ok) {
      showStatus(`✅ 备份成功！${orders.length} 条订单已保存`, 'success');
    } else {
      showStatus('❌ 备份失败，请检查网络和云端配置', 'error');
    }
    setStatus('idle');
  };

  const handleRestore = async () => {
    // 如果用户输入了恢复码，先用它恢复设备ID
    if (showRestoreInput && inputCode.trim()) {
      const cleanCode = inputCode.replace(/[^0-9]/g, '');
      if (cleanCode.length !== 6) {
        showStatus('请输入 6 位数字恢复码', 'error');
        return;
      }
      restoreFromCode(cleanCode);
      setRestoreCode(cleanCode);
      showStatus('恢复码已应用，正在下载数据...', 'info');
    }

    if (!confirm('确定要从云端恢复吗？当前本地数据将被覆盖。')) {
      return;
    }

    setStatus('restoring');
    showStatus('正在从云端下载数据...', 'info');
    const ok = await restoreFromCloud();
    if (ok) {
      showStatus('✅ 恢复成功！数据已全部恢复', 'success');
    } else {
      showStatus('❌ 恢复失败，请检查网络或恢复码是否正确', 'error');
    }
    setStatus('idle');
    setShowRestoreInput(false);
  };

  const copyCode = () => {
    const text = formatRestoreCode(restoreCode);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text.replace(/-/g, ''));
      showStatus('✅ 恢复码已复制', 'success');
    } else {
      showStatus('恢复码：' + text, 'info');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-32">
      {/* 页面头部 - iOS 风格大标题 */}
      <div className="page-header">
        <h1 className="page-title">云端备份</h1>
        <p className="page-subtitle">数据永不丢失，换手机也能恢复</p>
      </div>

      <div className="max-w-xl mx-auto px-4 py-5 space-y-5">
        {/* 恢复码卡片 - 最显眼 */}
        <div className="card">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="text-xs text-slate-500 font-medium mb-1">你的恢复码</div>
              <div className="text-xs text-slate-400">卸载重装时输入它即可恢复</div>
            </div>
            <span className="text-3xl">🔐</span>
          </div>

          <div
            className="text-center py-6 px-4 rounded-2xl mb-3 cursor-pointer"
            style={{
              background: 'linear-gradient(135deg, #ecfdf5 0%, #f0f9ff 100%)',
              border: '1px solid rgba(16, 185, 129, 0.15)',
            }}
            onClick={copyCode}
          >
            <div className="text-5xl font-bold tracking-wider mb-1" style={{ letterSpacing: '0.15em' }}>
              <span style={{ color: '#10b981' }}>{restoreCode.substring(0, 3)}</span>
              <span style={{ color: '#64748b', margin: '0 0.5rem' }}>-</span>
              <span style={{ color: '#10b981' }}>{restoreCode.substring(3)}</span>
            </div>
            <div className="text-xs text-slate-400 mt-2">点击复制</div>
          </div>

          <div className="text-[11px] text-slate-400 text-center leading-relaxed">
            💡 建议：把这 6 位数字存到微信自己的消息里，永远不丢
          </div>
        </div>

        {/* 数据概览 */}
        <div className="card">
          <div className="text-xs text-slate-500 font-medium mb-3">本地数据</div>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center py-3 px-2 rounded-xl" style={{ background: '#f0fdf4' }}>
              <div className="text-2xl font-bold text-emerald-600">{orders.length}</div>
              <div className="text-[11px] text-slate-500 mt-1">订单</div>
            </div>
            <div className="text-center py-3 px-2 rounded-xl" style={{ background: '#f8fafc' }}>
              <div className="text-2xl font-bold text-slate-600">{deletedOrders.length}</div>
              <div className="text-[11px] text-slate-500 mt-1">已删除</div>
            </div>
            <div className="text-center py-3 px-2 rounded-xl" style={{ background: '#f0f9ff' }}>
              <div className="text-2xl font-bold text-blue-600">
                {settings.products?.length || 0}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">产品</div>
            </div>
          </div>
        </div>

        {/* 云端状态 */}
        <div className="card">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{cloudConnected ? '☁️' : '⚠️'}</span>
              <div>
                <div className="text-sm font-semibold text-slate-800">云端状态</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {cloudConnected ? '已连接，可以备份和恢复' : '未连接（需在 Supabase 创建 bucket）'}
                </div>
                {lastCloudBackup && (
                  <div className="text-[11px] text-emerald-600 mt-1">
                    上次备份：{new Date(lastCloudBackup).toLocaleString('zh-CN')}
                  </div>
                )}
              </div>
            </div>
            <span
              className="text-xs px-3 py-1.5 rounded-full font-semibold"
              style={{
                background: cloudConnected ? '#d1fae5' : '#fef3c7',
                color: cloudConnected ? '#059669' : '#b45309',
              }}
            >
              {cloudConnected ? '正常' : '待配置'}
            </span>
          </div>
        </div>

        {/* 状态消息 */}
        {message && (
          <div
            className="text-sm text-center py-3 px-4 rounded-2xl"
            style={{
              background:
                messageType === 'success'
                  ? '#d1fae5'
                  : messageType === 'error'
                    ? '#fee2e2'
                    : '#f8fafc',
              color:
                messageType === 'success'
                  ? '#059669'
                  : messageType === 'error'
                    ? '#dc2626'
                    : '#475569',
            }}
          >
            {message}
          </div>
        )}

        {/* 操作按钮组 */}
        <div className="space-y-3">
          <button
            onClick={handleBackup}
            disabled={status !== 'idle'}
            className="w-full py-4 px-4 rounded-2xl text-sm font-bold text-white shadow-lg transition-all active:scale-98 disabled:opacity-50"
            style={{
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              boxShadow: '0 8px 24px -6px rgba(16, 185, 129, 0.45)',
            }}
          >
            {status === 'backing' ? '正在备份...' : `💾 立即备份（${orders.length} 条）`}
          </button>

          {!showRestoreInput ? (
            <button
              onClick={() => setShowRestoreInput(true)}
              disabled={status !== 'idle'}
              className="w-full py-4 px-4 rounded-2xl text-sm font-bold text-slate-700 border-2 border-slate-200 bg-white transition-all active:scale-98 disabled:opacity-50"
            >
              ⬇️ 从云端恢复数据
            </button>
          ) : (
            <div className="card" style={{ background: '#f8fafc' }}>
              <div className="text-sm font-semibold text-slate-700 mb-3">输入 6 位恢复码</div>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={6}
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="例如：123-456"
                className="w-full px-4 py-4 text-2xl font-bold text-center rounded-2xl border-2 border-slate-200 focus:border-emerald-500 focus:outline-none bg-white tracking-widest"
                style={{ letterSpacing: '0.3em' }}
              />
              <div className="flex gap-3 mt-3">
                <button
                  onClick={() => {
                    setShowRestoreInput(false);
                    setInputCode('');
                  }}
                  className="flex-1 py-3 rounded-2xl text-sm font-semibold text-slate-600 bg-white border border-slate-200"
                >
                  取消
                </button>
                <button
                  onClick={handleRestore}
                  disabled={status !== 'idle' || inputCode.replace(/[^0-9]/g, '').length !== 6}
                  className="flex-1 py-3 rounded-2xl text-sm font-bold text-white disabled:opacity-40"
                  style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}
                >
                  {status === 'restoring' ? '恢复中...' : '开始恢复'}
                </button>
              </div>
              <div className="text-[11px] text-slate-400 text-center mt-3">
                用于换手机、卸载后恢复数据
              </div>
            </div>
          )}

          <button
            onClick={handleCheck}
            disabled={status !== 'idle'}
            className="w-full py-3 px-4 rounded-2xl text-sm font-semibold text-slate-600 bg-white border border-slate-200 transition-all active:scale-98 disabled:opacity-50"
          >
            🔄 检查云端连接
          </button>
        </div>

        {/* Supabase 配置指引（首次使用时显示） */}
        {!cloudConnected && (
          <div className="card" style={{ background: '#fffbeb' }}>
            <div className="flex items-start gap-3 mb-3">
              <span className="text-2xl">📝</span>
              <div>
                <div className="text-sm font-bold text-amber-800">首次使用：创建备份文件夹</div>
                <div className="text-xs text-amber-700 mt-1">仅需 1 分钟，之后自动备份</div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="bg-white rounded-2xl p-4 border border-amber-100">
                <div className="text-xs font-bold text-slate-700 mb-2">① 打开 Supabase 控制台</div>
                <div className="text-xs text-slate-500">
                  登录 → 点击左侧「Storage」（存储）
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-amber-100">
                <div className="text-xs font-bold text-slate-700 mb-2">② 创建新 bucket</div>
                <div className="text-xs text-slate-500 mb-2">点击「New bucket」</div>
                <div
                  className="text-xs font-mono font-bold text-center py-2.5 px-3 rounded-xl"
                  style={{ background: '#ecfdf5', color: '#059669' }}
                >
                  dragon-orders
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-amber-100">
                <div className="text-xs font-bold text-slate-700 mb-2">③ 开启公开访问</div>
                <div className="text-xs text-slate-500">
                  创建时勾选「Make public」，或创建后在 bucket 的 Policies 中添加：
                  <br />
                  <span className="font-mono text-slate-600 text-[10px]">
                    Allow SELECT &amp; INSERT for public
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-emerald-100">
                <div className="text-xs font-bold text-emerald-700 mb-1">✅ 完成后</div>
                <div className="text-xs text-slate-500">点击上面「检查云端连接」验证即可</div>
              </div>
            </div>
          </div>
        )}

        {/* 使用说明 */}
        <div className="text-xs text-slate-400 text-center space-y-1.5 px-4">
          <div>📱 每次操作订单都会自动备份到你的云端</div>
          <div>🔐 数据存在你自己的 Supabase 账号下，只有你能访问</div>
          <div>✌️ 换手机 / 卸载后输入恢复码即可恢复全部数据</div>
        </div>
      </div>

      {/* 底部导航栏 - iOS 风格 */}
      <nav className="navbar safe-area-inset-bottom">
        <div className="navbar-inner">
          <a href="/" className="navbar-item">
            <span className="navbar-item-icon">🏠</span>
            <span className="navbar-item-label">首页</span>
          </a>
          <a href="/orders" className="navbar-item">
            <span className="navbar-item-icon">📋</span>
            <span className="navbar-item-label">订单</span>
          </a>
          <a href="/checkin" className="navbar-item">
            <span className="navbar-item-icon">✅</span>
            <span className="navbar-item-label">待核销</span>
          </a>
          <a href="/backup" className="navbar-item active">
            <span className="navbar-item-icon">☁️</span>
            <span className="navbar-item-label">备份</span>
          </a>
          <a href="/settings" className="navbar-item">
            <span className="navbar-item-icon">⚙️</span>
            <span className="navbar-item-label">设置</span>
          </a>
        </div>
      </nav>
    </div>
  );
}
