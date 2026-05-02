import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Settings, Users, Shield, Database, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate, useLocation } from 'react-router-dom';
import { BackupManagement } from '@/components/system/BackupManagement';
import { OperationLogTab } from '@/components/system/OperationLogTab';
import { UserManagementTab } from '@/components/system/UserManagementTab';
import { RolePermissionTab } from '@/components/system/RolePermissionTab';
import FilterTemplateManagementPage from './FilterTemplateManagementPage';

export default function SystemPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const defaultTab = queryParams.get('tab') || 'users';

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">系统管理</h1>

      <Tabs defaultValue={defaultTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="users">
            <Users className="mr-2 h-4 w-4" />
            用户管理
          </TabsTrigger>
          <TabsTrigger value="roles">
            <Shield className="mr-2 h-4 w-4" />
            角色权限
          </TabsTrigger>
          <TabsTrigger value="backup">
            <Database className="mr-2 h-4 w-4" />
            数据备份
          </TabsTrigger>
          <TabsTrigger value="logs">
            <Settings className="mr-2 h-4 w-4" />
            操作日志
          </TabsTrigger>
          <TabsTrigger value="filters">
            <Filter className="mr-2 h-4 w-4" />
            筛选模板
          </TabsTrigger>
        </TabsList>

        <TabsContent value="filters">
          <FilterTemplateManagementPage hideHeader />
        </TabsContent>

        <TabsContent value="users">
          <UserManagementTab />
        </TabsContent>

        <TabsContent value="roles">
          <RolePermissionTab />
        </TabsContent>

        <TabsContent value="backup">
          <div className="space-y-4">
            <Card className="bg-muted/30 border-dashed">
              <CardContent className="pt-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-full">
                    <Settings className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm">备份自动清理策略</h4>
                    <p className="text-xs text-muted-foreground">当前配置：扫描 180 天前的备份并自动删除</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate('/system/cleanup-config')}>
                  前往配置
                </Button>
              </CardContent>
            </Card>
            <BackupManagement />
          </div>
        </TabsContent>

        <TabsContent value="logs">
          <OperationLogTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
