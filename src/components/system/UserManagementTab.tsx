import { useState, useEffect } from 'react';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  getAllProfiles, 
  updateProfile, 
  deleteProfile, 
  getOrganizationUnits, 
  getDepartmentsByCompany,
  getSysRoles
} from '@/db/api';
import type { Profile, DataScope, SysRole } from '@/types/types';
import { Loader2, Edit2, Trash2, UserPlus, Shield } from 'lucide-react';

const SCOPE_MAP: Record<DataScope, string> = {
  own: '仅本单位',
  sub: '本单位及下属',
  all: '全部单位',
};

export function UserManagementTab() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [sysRoles, setSysRoles] = useState<SysRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [availableCompanies, setAvailableCompanies] = useState<string[]>([]);
  const [availableDepartments, setAvailableDepartments] = useState<string[]>([]);

  const fetchProfiles = async () => {
    try {
      setLoading(true);
      const data = await getAllProfiles();
      setProfiles(data);
    } catch (error) {
      toast.error('获取用户列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchStaticData = async () => {
    try {
      const [companies, roles] = await Promise.all([
        getOrganizationUnits(),
        getSysRoles()
      ]);
      setAvailableCompanies(companies);
      setSysRoles(roles);
    } catch (error) {
      toast.error('加载基础数据失败');
    }
  };

  useEffect(() => {
    fetchProfiles();
    fetchStaticData();
  }, []);

  useEffect(() => {
    const fetchDepts = async () => {
      if (editingProfile?.company_name) {
        const depts = await getDepartmentsByCompany(editingProfile.company_name);
        setAvailableDepartments(depts);
      } else {
        setAvailableDepartments([]);
      }
    };
    fetchDepts();
  }, [editingProfile?.company_name]);

  const handleUpdateRole = async () => {
    if (!editingProfile) return;

    try {
      await updateProfile(editingProfile.id, {
        role: editingProfile.role,
        company_name: editingProfile.company_name,
        department: editingProfile.department,
        data_scope: editingProfile.data_scope,
        role_display_name: editingProfile.role_display_name,
      });
      toast.success('更新成功');
      setIsEditDialogOpen(false);
      fetchProfiles();
    } catch (error) {
      toast.error('更新失败');
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!confirm('确定要删除此用户吗？注意：这只会从系统中移除其档案，不会删除其登录账号。')) return;
    try {
      const res = await deleteProfile(id);
      if (res.success) {
        toast.success('删除成功');
        fetchProfiles();
      } else {
        toast.error(`删除失败: ${res.error}`);
      }
    } catch (error) {
      toast.error('删除失败');
    }
  };

  const getRoleName = (code: string) => {
    return sysRoles.find(r => r.code === code)?.name || code;
  };

  if (loading) {
    return (
      <div className="flex justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold">用户管理</h2>
          <p className="text-sm text-muted-foreground">管理系统用户的权限角色和所属单位，控制其数据访问边界。</p>
        </div>
        <Button onClick={() => window.location.href = '/login?register=true'} variant="outline" size="sm">
          <UserPlus className="mr-2 h-4 w-4" />
          邀请新用户
        </Button>
      </div>

      <div className="border rounded-md bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>用户信息</TableHead>
              <TableHead>当前角色</TableHead>
              <TableHead>所属单位/部门</TableHead>
              <TableHead>数据权限</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {profiles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                  暂无系统用户记录
                </TableCell>
              </TableRow>
            ) : (
              profiles.map((profile) => (
                <TableRow key={profile.id} className="hover:bg-muted/30">
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-bold">{profile.full_name}</span>
                      <span className="text-xs text-muted-foreground font-mono">{profile.username}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <Badge variant={profile.role === 'system_admin' ? 'default' : 'secondary'} className="w-fit text-[10px]">
                        {getRoleName(profile.role as string)}
                      </Badge>
                      {profile.role_display_name && (
                        <span className="text-[10px] text-muted-foreground italic">{profile.role_display_name}</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col text-sm">
                      <span>{profile.company_name || '未绑定单位'}</span>
                      {profile.department && <span className="text-xs text-muted-foreground">{profile.department}</span>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal border-primary/20 bg-primary/5">
                      {SCOPE_MAP[profile.data_scope as DataScope] || SCOPE_MAP.own}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => {
                          setEditingProfile({ ...profile });
                          setIsEditDialogOpen(true);
                        }}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => handleDeleteUser(profile.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              配置用户权限
            </DialogTitle>
            <DialogDescription>
              设置用户 <strong>{editingProfile?.full_name}</strong> 的职能角色与数据可见范围。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-5 py-4">
            <div className="space-y-2">
              <Label>系统职能角色</Label>
              <Select
                value={editingProfile?.role as string}
                onValueChange={(val) => setEditingProfile(prev => prev ? { ...prev, role: val as any } : null)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="分配业务角色" />
                </SelectTrigger>
                <SelectContent>
                  {sysRoles.map((role) => (
                    <SelectItem key={role.id} value={role.code}>{role.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>角色对外显示名称 (可选)</Label>
              <Input
                value={editingProfile?.role_display_name || ''}
                onChange={(e) => setEditingProfile(prev => prev ? { ...prev, role_display_name: e.target.value } : null)}
                placeholder="例如：子公司HRBP"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>关联组织单位</Label>
                <Select
                  value={editingProfile?.company_name || 'none'}
                  onValueChange={(val) => setEditingProfile(prev => prev ? { ...prev, company_name: val === 'none' ? undefined : val, department: undefined } : null)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="绑定单位" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">无单位绑定</SelectItem>
                    {availableCompanies.map(company => (
                      <SelectItem key={company} value={company}>{company}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>关联部门</Label>
                <Select
                  value={editingProfile?.department || 'none'}
                  onValueChange={(val) => setEditingProfile(prev => prev ? { ...prev, department: val === 'none' ? undefined : val } : null)}
                  disabled={!editingProfile?.company_name}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="绑定部门" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">无部门绑定</SelectItem>
                    {availableDepartments.map(dept => (
                      <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>数据权限模型</Label>
              <Select
                value={editingProfile?.data_scope || 'own'}
                onValueChange={(val) => setEditingProfile(prev => prev ? { ...prev, data_scope: val as DataScope } : null)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="设置访问深度" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SCOPE_MAP).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground flex gap-1 items-start mt-1 px-1">
                <Info className="h-3 w-3 mt-0.5 shrink-0" />
                <span>基于单位层级自动过滤。'本单位及下属' 模式将允许查看树形结构下所有子公司的记录。</span>
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setIsEditDialogOpen(false)}>取消</Button>
            <Button size="sm" onClick={handleUpdateRole}>应用权限配置</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Info({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
  );
}
