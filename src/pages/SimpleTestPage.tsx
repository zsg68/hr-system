export default function SimpleTestPage() {
  return (
    <div style={{ padding: '20px', backgroundColor: '#f0f0f0', minHeight: '100vh' }}>
      <h1>简单测试页面</h1>
      <p>这是一个简单的测试页面，用于验证路由是否正常工作。</p>
      <p>当前时间: {new Date().toLocaleString()}</p>
    </div>
  );
}
