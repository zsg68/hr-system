import React, { useState, useEffect } from 'react';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogTrigger,
  DialogDescription
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Shield, 
  Plus, 
  Edit2, 
  Trash2, 
  Key, 
  Menu as MenuIcon,
  Search,
  CheckCircle2,
  Lock
} from 'lucide-react';
import { 
  getSysRoles, 
  upsertSysRole, 
  deleteSysRole, 
  getSysPermissions, 
  getSysMenus,
  getRolePermissions,
  updateRolePermissions,
  getRoleMenus,
  updateRoleMenus
} from '@/db/api';
import type { SysRole, SysPermission, SysMenu } from '@/types/types';
import { toast } from 'sonner';

export function RolePermissionTab() {
  const [roles, setRoles] = useState<SysRole[]>([]);
  const [permissions, setPermissions] = useState<SysPermission[]>([]);
  const [menus, setMenus] = useState<SysMenu[]>([]);
  const [loading, setLoading] = useState(true);

  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Partial<SysRole> | null>(null);

  const [isPermissionDialogOpen, setIsPermissionDialogOpen] = useState(false);
  const [selectedRoleForPerm, setSelectedRoleForPerm] = useState<SysRole | null>(null);
  const [selectedPermIds, setSelectedPermIds] = useState<string[]>([]);

  const [isMenuDialogOpen, setIsMenuDialogOpen] = useState(false);
  const [selectedRoleForMenu, setSelectedRoleForMenu] = useState<SysRole | null>(null);
  const [selectedMenuIds, setSelectedMenuIds] = useState<string[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [rolesData, permsData, menusData] = await Promise.all([
        getSysRoles(),
        getSysPermissions(),
        getSysMenus()
      ]);
      setRoles(rolesData);
      setPermissions(permsData);
      setMenus(menusData);
    } catch (error) {
      toast.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleUpsertRole = async () => {
    if (!editingRole?.name || !editingRole?.code) {
      toast.error('请填写完整信息');
      return;
    }
    try {
      await upsertSysRole(editingRole);
      toast.success('操作成功');
      setIsRoleDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error('操作失败');
    }
  };

  const handleDeleteRole = async (id: string) => {
    if (!confirm('确定删除该角色吗？')) return;
    try {
      await deleteSysRole(id);
      toast.success('删除成功');
      fetchData();
    } catch (error) {
      toast.error('删除失败');
    }
  };

  const openPermissionDialog = async (role: SysRole) => {
    setSelectedRoleForPerm(role);
    const rolePerms = await getRolePermissions(role.id);
    setSelectedPermIds(rolePerms);
    setIsPermissionDialogOpen(true);
  };

  const handleUpdateRolePermissions = async () => {
    if (!selectedRoleForPerm) return;
    try {
      await updateRolePermissions(selectedRoleForPerm.id, selectedPermIds);
      toast.success('权限更新成功');
      setIsPermissionDialogOpen(false);
    } catch (error) {
      toast.error('权限更新失败');
    }
  };

  const openMenuDialog = async (role: SysRole) => {
    setSelectedRoleForMenu(role);
    const roleMenus = await getRoleMenus(role.id);
    setSelectedMenuIds(roleMenus);
    setIsMenuDialogOpen(true);
  };

  const handleUpdateRoleMenus = async () => {
    if (!selectedRoleForMenu) return;
    try {
      await updateRoleMenus(selectedRoleForMenu.id, selectedMenuIds);
      toast.success('菜单配置更新成功');
      setIsMenuDialogOpen(false);
    } catch (error) {
      toast.error('菜单配置更新失败');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="space-y-1">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            角色与权限管理
          </h2>
          <p className="text-sm text-muted-foreground">定义角色并分配对应的功能权限及菜单权限。</p>
        </div>
        <Button onClick={() => { setEditingRole({}); setIsRoleDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          新增角色
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {roles.map((role) => (
          <Card key={role.id} className="relative overflow-hidden group">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <CardTitle className="text-lg font-bold">{role.name}</CardTitle>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingRole(role); setIsRoleDialogOpen(true); }}>
                    <Edit2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteRole(role.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <Badge variant="secondary" className="font-mono text-[10px] w-fit">{role.code}</Badge>
              <CardDescription className="line-clamp-2 mt-2 min-h-[40px]">
                {role.description || '暂无描述'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => openPermissionDialog(role)}>
                  <Key className="h-3 w-3 mr-1.5" />
                  权限配置
                </Button>
                <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => openMenuDialog(role)}>
                  <MenuIcon className="h-3 w-3 mr-1.5" />
                  菜单分配
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 角色编辑对话框 */}
      <Dialog open={isRoleDialogOpen} onOpenChange={setIsRoleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingRole?.id ? '编辑角色' : '新增角色'}</DialogTitle>
            <DialogDescription>设置角色的名称、编码及基本描述信息。</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>角色名称</Label>
              <Input value={editingRole?.name || ''} onChange={(e) => setEditingRole({...editingRole, name: e.target.value})} placeholder="如：部门经理" />
            </div>
            <div className="space-y-2">
              <Label>角色编码</Label>
              <Input value={editingRole?.code || ''} onChange={(e) => setEditingRole({...editingRole, code: e.target.value})} placeholder="如：dept_mgr" disabled={!!editingRole?.id} />
            </div>
            <div className="space-y-2">
              <Label>角色描述</Label>
              <Textarea value={editingRole?.description || ''} onChange={(e) => setEditingRole({...editingRole, description: e.target.value})} placeholder="描述该角色的职能和权限范围" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRoleDialogOpen(false)}>取消</Button>
            <Button onClick={handleUpsertRole}>确定保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 权限配置对话框 */}
      <Dialog open={isPermissionDialogOpen} onOpenChange={setIsPermissionDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>权限配置 - {selectedRoleForPerm?.name}</DialogTitle>
            <DialogDescription>为该角色勾选功能权限点。</DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto py-4">
            <div className="grid grid-cols-2 gap-6">
              {Array.from(new Set(permissions.map(p => p.category))).map(category => (
                <div key={category} className="space-y-3">
                  <h4 className="font-semibold text-sm border-b pb-1">{category}</h4>
                  <div className="space-y-2">
                    {permissions.filter(p => p.category === category).map(perm => (
                      <div key={perm.id} className="flex items-center space-x-2">
                        <Checkbox 
                          id={perm.id} 
                          checked={selectedPermIds.includes(perm.id)} 
                          onCheckedChange={(checked) => {
                            if (checked) setSelectedPermIds([...selectedPermIds, perm.id]);
                            else setSelectedPermIds(selectedPermIds.filter(id => id !== perm.id));
                          }}
                        />
                        <label htmlFor={perm.id} className="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                          {perm.name}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPermissionDialogOpen(false)}>取消</Button>
            <Button onClick={handleUpdateRolePermissions}>保存权限</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 菜单分配对话框 */}
      <Dialog open={isMenuDialogOpen} onOpenChange={setIsMenuDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>菜单分配 - {selectedRoleForMenu?.name}</DialogTitle>
            <DialogDescription>设置该角色可见的左侧导航菜单。</DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto py-4">
            <div className="space-y-4">
              {menus.filter(m => !m.parent_id).map(mainMenu => (
                <div key={mainMenu.id} className="space-y-2">
                  <div className="flex items-center space-x-2 bg-muted/50 p-2 rounded">
                    <Checkbox 
                      id={mainMenu.id} 
                      checked={selectedMenuIds.includes(mainMenu.id)} 
                      onCheckedChange={(checked) => {
                        const subMenuIds = menus.filter(m => m.parent_id === mainMenu.id).map(m => m.id);
                        if (checked) {
                          setSelectedMenuIds([...new Set([...selectedMenuIds, mainMenu.id, ...subMenuIds])]);
                        } else {
                          setSelectedMenuIds(selectedMenuIds.filter(id => id !== mainMenu.id && !subMenuIds.includes(id)));
                        }
                      }}
                    />
                    <label htmlFor={mainMenu.id} className="text-sm font-bold flex items-center gap-2">
                      {mainMenu.title}
                    </label>
                  </div>
                  <div className="pl-6 grid grid-cols-2 gap-2">
                    {menus.filter(m => m.parent_id === mainMenu.id).map(subMenu => (
                      <div key={subMenu.id} className="flex items-center space-x-2">
                        <Checkbox 
                          id={subMenu.id} 
                          checked={selectedMenuIds.includes(subMenu.id)} 
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedMenuIds([...new Set([...selectedMenuIds, subMenu.id, mainMenu.id])]);
                            } else {
                              setSelectedMenuIds(selectedMenuIds.filter(id => id !== subMenu.id));
                            }
                          }}
                        />
                        <label htmlFor={subMenu.id} className="text-xs">
                          {subMenu.title}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {menus.length === 0 && (
                <div className="text-center py-8 text-muted-foreground italic">
                  系统暂未配置菜单结构，请联系开发人员初始化。
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsMenuDialogOpen(false)}>取消</Button>
            <Button onClick={handleUpdateRoleMenus}>保存配置</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Label({ children, className = "" }: { children: React.ReactNode, className?: string }) {
  return <label className={`text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 ${className}`}>{children}</label>;
}
