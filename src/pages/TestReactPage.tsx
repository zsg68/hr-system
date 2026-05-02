import { useState, useEffect } from 'react';

export default function TestReactPage() {
  const [count, setCount] = useState(0);
  const [time, setTime] = useState(new Date().toLocaleString());

  useEffect(() => {
    console.log('TestReactPage mounted');
    const timer = setInterval(() => {
      setTime(new Date().toLocaleString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={{ 
      padding: '20px', 
      backgroundColor: '#f0f0f0', 
      minHeight: '100vh',
      fontFamily: 'Arial, sans-serif'
    }}>
      <h1>React测试页面</h1>
      <p>当前时间: {time}</p>
      <p>计数器: {count}</p>
      <button 
        onClick={() => setCount(c => c + 1)}
        style={{
          padding: '10px 20px',
          backgroundColor: '#6366f1',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer'
        }}
      >
        点击增加
      </button>
      <div style={{ marginTop: '20px', padding: '10px', backgroundColor: '#fff', borderRadius: '4px' }}>
        <p>✅ React组件渲染成功</p>
        <p>✅ 状态管理正常工作</p>
        <p>✅ 事件处理正常工作</p>
      </div>
    </div>
  );
}
