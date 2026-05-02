import { useState, useEffect } from 'react';
import { dictionaryAPI } from '@/db/api';

const dictKeys = [
  'gender',
  'identity_type',
  'job_level',
  'political_status',
  'education_level',
  'person_status',
  'ethnicity',
  'recruitment_method'
];

export default function DictTestPage() {
  const [statusMap, setStatusMap] = useState<Record<string, { status: 'loading' | 'loaded' | 'error'; error?: string; data?: any }>>({});

  useEffect(() => {
    dictKeys.forEach(key => {
      setStatusMap(prev => ({ ...prev, [key]: { status: 'loading' } }));
    });

    dictKeys.forEach(async key => {
      try {
        const data = await dictionaryAPI.getEnabledItems(key);
        setStatusMap(prev => ({ ...prev, [key]: { status: 'loaded', data } }));
      } catch (error) {
        setStatusMap(prev => ({ ...prev, [key]: { status: 'error', error: (error as Error).message } }));
      }
    });
  }, []);

  const allLoaded = dictKeys.every(key => statusMap[key]?.status === 'loaded');
  const hasError = dictKeys.some(key => statusMap[key]?.status === 'error');

  return (
    <div style={{ padding: '20px', backgroundColor: '#f5f5f5', minHeight: '100vh', fontFamily: 'Arial, sans-serif' }}>
      <h1 style={{ fontSize: '24px', color: '#1a1a2e' }}>字典加载测试</h1>
      
      <div style={{ marginTop: '20px', padding: '16px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
        <h2 style={{ fontSize: '18px', marginBottom: '10px' }}>整体状态</h2>
        <div style={{ padding: '10px', backgroundColor: allLoaded ? '#dcfce7' : hasError ? '#fee2e2' : '#fef3c7', borderRadius: '4px' }}>
          {allLoaded ? '✅ 所有字典加载成功' : hasError ? '❌ 部分字典加载失败' : '⏳ 正在加载...'}
        </div>
      </div>

      <div style={{ marginTop: '20px', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
        {dictKeys.map(key => {
          const status = statusMap[key];
          return (
            <div key={key} style={{ padding: '16px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontWeight: 'bold' }}>{key}:</span>
                <span style={{ 
                  padding: '4px 8px', 
                  borderRadius: '4px',
                  backgroundColor: status?.status === 'loaded' ? '#dcfce7' : status?.status === 'error' ? '#fee2e2' : '#fef3c7',
                  color: status?.status === 'loaded' ? '#166534' : status?.status === 'error' ? '#991b1b' : '#854d0e',
                  fontSize: '12px'
                }}>
                  {status?.status === 'loaded' ? '✅ 成功' : status?.status === 'error' ? '❌ 失败' : '⏳ 加载中'}
                </span>
              </div>
              {status?.error && (
                <p style={{ color: '#dc2626', fontSize: '12px', marginTop: '8px' }}>
                  错误: {status.error}
                </p>
              )}
              {status?.data && (
                <p style={{ fontSize: '12px', color: '#666', marginTop: '8px' }}>
                  数据条数: {status.data.length}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
