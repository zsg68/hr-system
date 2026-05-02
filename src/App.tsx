import * as React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import IntersectObserver from '@/components/common/IntersectObserver';
import { Toaster } from '@/components/ui/sonner';
import MainLayout from '@/components/layouts/MainLayout';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';

import { routes } from './routes';

import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { RouteGuard } from '@/components/common/RouteGuard';

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <Router>
          <AuthProvider>
            <RouteGuard>
              <IntersectObserver />
              <Routes>
                {routes.map((route, index) => {
                  if (route.public) {
                    return (
                      <Route
                        key={index}
                        path={route.path}
                        element={route.element}
                      />
                    );
                  }
                  
                  return (
                    <Route
                      key={index}
                      path={route.path}
                      element={<MainLayout>{route.element}</MainLayout>}
                    />
                  );
                })}
                <Route path="*" element={<Navigate to="/404" replace />} />
              </Routes>
              <Toaster />
            </RouteGuard>
          </AuthProvider>
        </Router>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;
