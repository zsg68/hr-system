import { useState, useEffect } from 'react';
import { supabase } from '@/db/supabase';
import { dictionaryAPI } from '@/db/api';

export default function TestPage() {
  const [dbStatus, setDbStatus] = useState('loading');
  const [dbError, setDbError] = useState<string | null>(null);
  const [dictStatus, setDictStatus] = useState('loading');
  const [dictError, setDictError] = useState<string | null>(null);
  const [dictData, setDictData] = useState<any>(null);

  useEffect(() => {
    async function checkDb() {
      try {
        const { data, error } = await supabase.from('person').select('id').limit(1);
        if (error) throw error;
        setDbStatus('connected');
      } catch (err) {
        setDbStatus('error');
        setDbError((err as Error).message);
      }
    }
    checkDb();
  }, []);

  useEffect(() => {
    async function loadDict() {
      try {
        const data = await dictionaryAPI.getEnabledItems('gender');
        setDictData(data);
        setDictStatus('loaded');
      } catch (err) {
        setDictStatus('error');
        setDictError((err as Error).message);
      }
    }
    loadDict();
  }, []);

  return (
    <div style={{ 
      padding: '20px', 
      backgroundColor: '#f0f0f0',
      color: '#333',
      minHeight: '100vh',
      fontFamily: 'Arial, sans-serif'
    }}>
      <h1 style={{ fontSize: '24px', color: '#1a1a2e' }}>测试页面</h1>
      
      <div style={{ marginTop: '20px', padding: '16px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
        <h2 style={{ fontSize: '18px', marginBottom: '10px' }}>数据库连接状态</h2>
        <div style={{ padding: '10px', backgroundColor: dbStatus === 'connected' ? '#dcfce7' : dbStatus === 'error' ? '#fee2e2' : '#fef3c7', borderRadius: '4px', marginBottom: '10px' }}>
          {dbStatus === 'connected' ? '✅ 已连接' : dbStatus === 'error' ? '❌ 连接失败' : '⏳ 加载中'}
        </div>
        {dbError && <p style={{ color: '#dc2626' }}>错误: {dbError}</p>}
      </div>

      <div style={{ marginTop: '20px', padding: '16px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
        <h2 style={{ fontSize: '18px', marginBottom: '10px' }}>字典加载状态</h2>
        <div style={{ padding: '10px', backgroundColor: dictStatus === 'loaded' ? '#dcfce7' : dictStatus === 'error' ? '#fee2e2' : '#fef3c7', borderRadius: '4px', marginBottom: '10px' }}>
          {dictStatus === 'loaded' ? '✅ 已加载' : dictStatus === 'error' ? '❌ 加载失败' : '⏳ 加载中'}
        </div>
        {dictError && <p style={{ color: '#dc2626' }}>错误: {dictError}</p>}
        {dictData && (
          <div>
            <h3 style={{ marginBottom: '8px' }}>性别字典数据:</h3>
            <pre style={{ backgroundColor: '#f8fafc', padding: '10px', borderRadius: '4px', fontSize: '12px' }}>
              {JSON.stringify(dictData, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
