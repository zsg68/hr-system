import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import { queryMeetings, getOrganizationUnits, getDepartmentsByCompany } from '@/db/api';
import type { MeetingArchive } from '@/types/types';
import { toast } from 'sonner';
import { Loader2, FileDown, Check, ChevronsUpDown } from 'lucide-react';
import * as XLSX from 'xlsx';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';

export default function MeetingStatisticsPage() {
  const { profile } = useAuth();
  const [meetings, setMeetings] = useState<MeetingArchive[]>([]);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState('all');
  const [company, setCompany] = useState('all');
  const [department, setDepartment] = useState('all');
  const [companies, setCompanies] = useState<string[]>([]);
  const [departmentsList, setDepartmentsList] = useState<string[]>([]);
  const [orgUnitsOpen, setOrgUnitsOpen] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [meetingData, companyData] = await Promise.all([
          queryMeetings({ page_size: 1000 }), // 获取尽可能多的数据进行统计
          getOrganizationUnits()
        ]);
        setMeetings(meetingData.data);
        setCompanies(companyData);
      } catch (error) {
        toast.error('加载统计数据失败');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    const loadDepartments = async () => {
      if (company === 'all') {
        setDepartmentsList([]);
        setDepartment('all');
        return;
      }
      const data = await getDepartmentsByCompany(company);
      setDepartmentsList(data);
      // 如果当前选中的部门不在新列表中，重置为'all'
      if (department !== 'all' && !data.includes(department)) {
        setDepartment('all');
      }
    };
    loadDepartments();
  }, [company]);

  useEffect(() => {
    if (profile?.role === 'company_hr_staff' && profile?.company_name) {
      setCompany(profile.company_name);
    }
  }, [profile]);

  const filteredMeetings = meetings.filter(m => {
    const yearMatch = year === 'all' || m.meeting_date.startsWith(year);
    const companyMatch = company === 'all' || m.company_name === company;
    const departmentMatch = department === 'all' || m.department === department;
    return yearMatch && companyMatch && departmentMatch;
  });

  // 1. 决策分布数据 (按议题类型)
  const issueTypes = ['重大决策', '重要人事', '重大项目', '大额资金'];
  const statusList = ['待上会', '已决议', '执行中', '已办结', '已归档'];

  const issueDistribution = issueTypes.map(type => {
    const items = filteredMeetings.filter(m => m.issue_type === type);
    const stats: any = { type, total: items.length };
    statusList.forEach(s => {
      stats[s] = items.filter(m => m.status === s).length;
    });
    return stats;
  });

  // 2. 状态分布数据 (饼图)
  const statusDistribution = statusList.map(s => ({
    name: s,
    value: filteredMeetings.filter(m => m.status === s).length
  })).filter(d => d.value > 0);

  const COLORS = ['#94a3b8', '#3b82f6', '#f97316', '#22c55e', '#a855f7'];

  // 3. 部门分布数据
  const departments = Array.from(new Set(filteredMeetings.map(m => m.department || '未分类')));
  const departmentDistribution = departments.map(dept => {
    const items = filteredMeetings.filter(m => (m.department || '未分类') === dept);
    const stats: any = { dept, total: items.length };
    statusList.forEach(s => {
      stats[s] = items.filter(m => m.status === s).length;
    });
    return stats;
  });

  const exportToExcel = (data: any[], fileName: string) => {
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
    XLSX.writeFile(wb, `${fileName}.xlsx`);
  };

  if (loading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">会议档案统计分析</h2>
        <p className="text-muted-foreground">多维度分析“三重一大”决策执行情况</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            <div className="w-[150px] space-y-1.5">
              <label className="text-xs font-medium">统计年度</label>
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部年度</SelectItem>
                  <SelectItem value="2026">2026年</SelectItem>
                  <SelectItem value="2025">2025年</SelectItem>
                  <SelectItem value="2024">2024年</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-[240px] space-y-1.5">
              <label className="text-xs font-medium">组织单元</label>
              <Popover open={orgUnitsOpen} onOpenChange={setOrgUnitsOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={orgUnitsOpen}
                    className="w-full justify-between font-normal h-9"
                    disabled={profile?.role === 'company_hr_staff'}
                  >
                    {company === 'all' ? '全部单位' : company}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[240px] p-0" align="start">
                  <Command>
                    <CommandInput placeholder="搜索组织单元..." />
                    <CommandList>
                      <CommandEmpty>未找到组织单元</CommandEmpty>
                      <CommandGroup>
                        <CommandItem
                          value="all"
                          onSelect={() => {
                            setCompany('all');
                            setOrgUnitsOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              company === 'all' ? "opacity-100" : "opacity-0"
                            )}
                          />
                          全部单位
                        </CommandItem>
                        {companies.map((unit) => (
                          <CommandItem
                            key={unit}
                            value={unit}
                            onSelect={() => {
                              setCompany(unit);
                              setOrgUnitsOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                company === unit ? "opacity-100" : "opacity-0"
                              )}
                            />
                            {unit}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            <div className="w-[240px] space-y-1.5">
              <label className="text-xs font-medium">所属部门</label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部部门</SelectItem>
                  {departmentsList.map(dept => (
                    <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button variant="outline" size="sm" onClick={() => { setYear('all'); setCompany('all'); setDepartment('all'); }}>
                重置筛选
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">状态分布占比</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            {statusDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {statusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[statusList.indexOf(entry.name) % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground italic">暂无数据</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">议题类型分布</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            {issueDistribution.some(d => d.total > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={issueDistribution}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="type" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="total" name="总数" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground italic">暂无数据</div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">决策分布明细表</CardTitle>
          <Button variant="outline" size="sm" onClick={() => exportToExcel(issueDistribution, '议题类型分布统计')}>
            <FileDown className="h-4 w-4 mr-2" />
            导出表格
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>议题类型</TableHead>
                <TableHead>档案总数</TableHead>
                <TableHead>待上会</TableHead>
                <TableHead>已决议</TableHead>
                <TableHead>执行中</TableHead>
                <TableHead>已办结</TableHead>
                <TableHead>已归档</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {issueDistribution.map((row) => (
                <TableRow key={row.type}>
                  <TableCell className="font-medium">{row.type}</TableCell>
                  <TableCell>{row.total}</TableCell>
                  <TableCell>{row['待上会']}</TableCell>
                  <TableCell>{row['已决议']}</TableCell>
                  <TableCell>{row['执行中']}</TableCell>
                  <TableCell>{row['已办结']}</TableCell>
                  <TableCell>{row['已归档']}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">部门分布明细表</CardTitle>
          <Button variant="outline" size="sm" onClick={() => exportToExcel(departmentDistribution, '部门分布统计')}>
            <FileDown className="h-4 w-4 mr-2" />
            导出表格
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>部门</TableHead>
                <TableHead>档案总数</TableHead>
                <TableHead>待上会</TableHead>
                <TableHead>已决议</TableHead>
                <TableHead>执行中</TableHead>
                <TableHead>已办结</TableHead>
                <TableHead>已归档</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {departmentDistribution.length > 0 ? (
                departmentDistribution.map((row) => (
                  <TableRow key={row.dept}>
                    <TableCell className="font-medium">{row.dept}</TableCell>
                    <TableCell>{row.total}</TableCell>
                    <TableCell>{row['待上会']}</TableCell>
                    <TableCell>{row['已决议']}</TableCell>
                    <TableCell>{row['执行中']}</TableCell>
                    <TableCell>{row['已办结']}</TableCell>
                    <TableCell>{row['已归档']}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-4 text-muted-foreground italic">
                    暂无数据
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
