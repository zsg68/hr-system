import { useAuth } from '@/contexts/AuthContext';
import { useLocation } from 'react-router-dom';
import { routes } from '@/routes';

const SYSTEM_PUBLIC_ROUTES = ['/login', '/403', '/404'];
const routePublicPaths = routes.filter(r => r.public).map(r => r.path);
const PUBLIC_ROUTES = [...SYSTEM_PUBLIC_ROUTES, ...routePublicPaths];

function matchPublicRoute(path: string, patterns: string[]) {
  return patterns.some(pattern => {
    if (pattern.includes('*')) {
      const regex = new RegExp('^' + pattern.replace('*', '.*') + '$');
      return regex.test(path);
    }
    return path === pattern;
  });
}

export default function DebugPage() {
  const { user, profile, loading } = useAuth();
  const location = useLocation();
  const isPublic = matchPublicRoute(location.pathname, PUBLIC_ROUTES);

  return (
    <div style={{ padding: '20px', backgroundColor: '#f5f5f5', minHeight: '100vh', fontFamily: 'Arial, sans-serif' }}>
      <h1>调试页面</h1>
      
      <div style={{ marginTop: '20px', padding: '16px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
        <h2>Auth状态</h2>
        <div style={{ marginTop: '10px' }}>
          <p><strong>Loading:</strong> {loading ? '✅ 加载中' : '❌ 已完成'}</p>
          <p><strong>User:</strong> {user ? '✅ 已登录' : '❌ 未登录'}</p>
          <p><strong>User ID:</strong> {user?.id || 'N/A'}</p>
          <p><strong>Profile:</strong> {profile ? '✅ 已加载' : '❌ 未加载'}</p>
        </div>
      </div>

      <div style={{ marginTop: '20px', padding: '16px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
        <h2>路由信息</h2>
        <div style={{ marginTop: '10px' }}>
          <p><strong>当前路径:</strong> {location.pathname}</p>
          <p><strong>是否公开路由:</strong> {isPublic ? '✅ 是' : '❌ 否'}</p>
        </div>
        <div style={{ marginTop: '10px' }}>
          <h3>所有公开路由:</h3>
          <ul style={{ listStyleType: 'none', padding: 0 }}>
            {PUBLIC_ROUTES.map((route, index) => (
              <li key={index} style={{ padding: '4px 0', color: '#666' }}>- {route}</li>
            ))}
          </ul>
        </div>
      </div>

      <div style={{ marginTop: '20px', padding: '16px', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
        <h2>路由跳转测试</h2>
        <div style={{ marginTop: '10px' }}>
          <a href="/persons/new" style={{ display: 'block', padding: '8px', marginBottom: '8px', backgroundColor: '#e5e7eb', borderRadius: '4px', textDecoration: 'none', color: '#1a1a2e' }}>
            📋 人事档案表单页面 (/persons/new)
          </a>
          <a href="/login" style={{ display: 'block', padding: '8px', marginBottom: '8px', backgroundColor: '#e5e7eb', borderRadius: '4px', textDecoration: 'none', color: '#1a1a2e' }}>
            🔐 登录页面 (/login)
          </a>
          <a href="/simple-test" style={{ display: 'block', padding: '8px', backgroundColor: '#e5e7eb', borderRadius: '4px', textDecoration: 'none', color: '#1a1a2e' }}>
            🧪 简单测试页面 (/simple-test)
          </a>
        </div>
      </div>
    </div>
  );
}
