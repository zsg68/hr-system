import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  AlertTriangle,
  Calendar, 
  ChevronLeft, 
  Download, 
  Upload,
  Filter, 
  RefreshCcw, 
  Settings,
  ChevronRight,
  Book,
  TrendingUp,
  Loader2,
  FileText,
  Award,
  Briefcase,
  Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogDescription
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  queryRetirementAlerts, 
  getRetirementSummary, 
  scanRetirementAlerts, 
  supabase,
  getContractAlerts,
  getCertificateAlerts,
  getTenureAlerts,
  getAlertEvents,
  handleAlertEvent,
  scanSystemAlerts
} from '@/db/api';
import type { RetirementAlert } from '@/types/types';
import { formatDateToDisplay } from '@/utils/dateFormat';
import { getAlertLevelInfo, getRetirementInfo, RetirementInfo } from '@/utils/retirement';
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { useAuth } from '@/contexts/AuthContext';
import { ExportExcelDialog, type ExportColumn } from '@/components/common/ExportExcelDialog';


function RetirementRulesDialog() {
  const [calcBirth, setCalcBirth] = useState('');
  const [calcGender, setCalcGender] = useState<'男' | '女'>('男');
  const [calcResult, setCalcResult] = useState<RetirementInfo | null>(null);

  const handleCalculate = () => {
    if (!calcBirth) {
      toast.error('请输入出生日期');
      return;
    }
    const date = new Date(calcBirth);
    const info = getRetirementInfo(date, calcGender);
    setCalcResult(info);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Book className="h-4 w-4 mr-2" />
          退休规则
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>退休政策查询与计算</DialogTitle>
          <DialogDescription>实时模拟计算延迟退休后的法定退休日期</DialogDescription>
        </DialogHeader>

        <div className="mt-4 p-6 border rounded-xl bg-muted/30 space-y-4">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            退休日期计算器
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="space-y-2">
              <label className="text-sm font-medium">出生年月</label>
              <Input 
                type="month" 
                value={calcBirth} 
                onChange={(e) => setCalcBirth(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">性别</label>
              <Select value={calcGender} onValueChange={(val: any) => setCalcGender(val)}>
                <SelectTrigger>
                  <SelectValue placeholder="选择性别" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="男">男职工</SelectItem>
                  <SelectItem value="女">女职工 (50岁档)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleCalculate} className="w-full">
              立即计算
            </Button>
          </div>

          {calcResult && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-background border rounded-lg animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">延迟月数</p>
                <p className="text-xl font-bold text-primary">{calcResult.delayMonths} 个月</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">改革后退休日期</p>
                <p className="text-xl font-bold text-primary">
                  {calcResult.revisedRetirementDate.getFullYear()}年{calcResult.revisedRetirementDate.getMonth() + 1}月
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">改革后退休年龄</p>
                <p className="text-xl font-bold text-primary">{calcResult.revisedRetirementAgeStr}</p>
              </div>
            </div>
          )}
        </div>

        <Tabs defaultValue="men" className="mt-8">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="men">男职工 (原60岁退休)</TabsTrigger>
            <TabsTrigger value="women">女职工 (原50岁退休)</TabsTrigger>
          </TabsList>
          <TabsContent value="men" className="mt-4">
            <div className="space-y-4">
              <div className="bg-muted p-4 rounded-lg text-sm">
                <p className="font-bold mb-2">男职工延迟法定退休年龄对照表</p>
                <p>规则：从1965年1月起，每4个月延迟1个月，最大延迟至63周岁。</p>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>出生年份</TableHead>
                      <TableHead>出生月份</TableHead>
                      <TableHead>延迟月数</TableHead>
                      <TableHead>退休年龄</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow><TableCell>1965</TableCell><TableCell>1-4</TableCell><TableCell>1</TableCell><TableCell>60岁1个月</TableCell></TableRow>
                    <TableRow><TableCell>1965</TableCell><TableCell>5-8</TableCell><TableCell>2</TableCell><TableCell>60岁2个月</TableCell></TableRow>
                    <TableRow><TableCell>1965</TableCell><TableCell>9-12</TableCell><TableCell>3</TableCell><TableCell>60岁3个月</TableCell></TableRow>
                    <TableRow><TableCell>1966</TableCell><TableCell>1-4</TableCell><TableCell>4</TableCell><TableCell>60岁4个月</TableCell></TableRow>
                    <TableRow><TableCell>1966</TableCell><TableCell>5-8</TableCell><TableCell>5</TableCell><TableCell>60岁5个月</TableCell></TableRow>
                    <TableRow><TableCell>1966</TableCell><TableCell>9-12</TableCell><TableCell>6</TableCell><TableCell>60岁6个月</TableCell></TableRow>
                    <TableRow><TableCell>1967</TableCell><TableCell>1-4</TableCell><TableCell>7</TableCell><TableCell>60岁7个月</TableCell></TableRow>
                    <TableRow><TableCell>1967</TableCell><TableCell>5-8</TableCell><TableCell>8</TableCell><TableCell>60岁8个月</TableCell></TableRow>
                    <TableRow><TableCell>1967</TableCell><TableCell>9-12</TableCell><TableCell>9</TableCell><TableCell>60岁9个月</TableCell></TableRow>
                    <TableRow><TableCell>1968</TableCell><TableCell>1-4</TableCell><TableCell>10</TableCell><TableCell>60岁10个月</TableCell></TableRow>
                    <TableRow><TableCell>1968</TableCell><TableCell>5-8</TableCell><TableCell>11</TableCell><TableCell>60岁11个月</TableCell></TableRow>
                    <TableRow><TableCell>1968</TableCell><TableCell>9-12</TableCell><TableCell>12</TableCell><TableCell>61岁</TableCell></TableRow>
                    <TableRow><TableCell>...</TableCell><TableCell>...</TableCell><TableCell>...</TableCell><TableCell>...</TableCell></TableRow>
                    <TableRow><TableCell>1976</TableCell><TableCell>12及以后</TableCell><TableCell>36</TableCell><TableCell>63岁</TableCell></TableRow>
                  </TableBody>
                </Table>
              </div>
              <p className="text-xs text-muted-foreground italic">注：此处仅列出部分典型数据，系统已内置完整规则自动计算。</p>
            </div>
          </TabsContent>
          <TabsContent value="women" className="mt-4">
            <div className="space-y-4">
              <div className="bg-muted p-4 rounded-lg text-sm">
                <p className="font-bold mb-2">女职工（50周岁退休档）延迟法定退休年龄对照表</p>
                <p>规则：从1975年1月起，每2个月延迟1个月，最大延迟至55周岁。</p>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>出生年份</TableHead>
                      <TableHead>出生月份</TableHead>
                      <TableHead>延迟月数</TableHead>
                      <TableHead>退休年龄</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow><TableCell>1975</TableCell><TableCell>1-2</TableCell><TableCell>1</TableCell><TableCell>50岁1个月</TableCell></TableRow>
                    <TableRow><TableCell>1975</TableCell><TableCell>3-4</TableCell><TableCell>2</TableCell><TableCell>50岁2个月</TableCell></TableRow>
                    <TableRow><TableCell>1975</TableCell><TableCell>5-6</TableCell><TableCell>3</TableCell><TableCell>50岁3个月</TableCell></TableRow>
                    <TableRow><TableCell>1975</TableCell><TableCell>7-8</TableCell><TableCell>4</TableCell><TableCell>50岁4个月</TableCell></TableRow>
                    <TableRow><TableCell>1975</TableCell><TableCell>9-10</TableCell><TableCell>5</TableCell><TableCell>50岁5个月</TableCell></TableRow>
                    <TableRow><TableCell>1975</TableCell><TableCell>11-12</TableCell><TableCell>6</TableCell><TableCell>50岁6个月</TableCell></TableRow>
                    <TableRow><TableCell>1976</TableCell><TableCell>1-2</TableCell><TableCell>7</TableCell><TableCell>50岁7个月</TableCell></TableRow>
                    <TableRow><TableCell>1976</TableCell><TableCell>3-4</TableCell><TableCell>8</TableCell><TableCell>50岁8个月</TableCell></TableRow>
                    <TableRow><TableCell>1976</TableCell><TableCell>5-6</TableCell><TableCell>9</TableCell><TableCell>50岁9个月</TableCell></TableRow>
                    <TableRow><TableCell>1976</TableCell><TableCell>7-8</TableCell><TableCell>10</TableCell><TableCell>50岁10个月</TableCell></TableRow>
                    <TableRow><TableCell>1976</TableCell><TableCell>9-10</TableCell><TableCell>11</TableCell><TableCell>50岁11个月</TableCell></TableRow>
                    <TableRow><TableCell>1976</TableCell><TableCell>11-12</TableCell><TableCell>12</TableCell><TableCell>51岁</TableCell></TableRow>
                    <TableRow><TableCell>...</TableCell><TableCell>...</TableCell><TableCell>...</TableCell><TableCell>...</TableCell></TableRow>
                    <TableRow><TableCell>1977</TableCell><TableCell>7-8</TableCell><TableCell>16</TableCell><TableCell>51岁4个月</TableCell></TableRow>
                    <TableRow><TableCell>...</TableCell><TableCell>...</TableCell><TableCell>...</TableCell><TableCell>...</TableCell></TableRow>
                    <TableRow><TableCell>1984</TableCell><TableCell>11-12及以后</TableCell><TableCell>60</TableCell><TableCell>55岁</TableCell></TableRow>
                  </TableBody>
                </Table>
              </div>
              <p className="text-xs text-muted-foreground italic">注：此处仅列出部分典型数据，系统已内置完整规则自动计算。</p>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

export default function AlertCenterPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  
  const [activeTab, setActiveTab] = useState('retirement');
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);

  // Retirement alerts
  const [retirementAlerts, setRetirementAlerts] = useState<RetirementAlert[]>([]);
  const [retirementTotal, setRetirementTotal] = useState(0);
  const [retirementPage, setRetirementPage] = useState(1);
  const [retirementSummary, setRetirementSummary] = useState({ level1: 0, level2: 0, level3: 0, currentMonth: 0 });
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [filterCompany, setFilterCompany] = useState<string>('all');
  const [filterDept, setFilterDept] = useState<string>('');
  const [filterGender, setFilterGender] = useState<string>('all');
  const [filterMonth, setFilterMonth] = useState<string | null>(null);

  // Contract alerts
  const [contractAlerts, setContractAlerts] = useState<any[]>([]);
  const [contractDays, setContractDays] = useState(90);

  // Certificate alerts
  const [certificateAlerts, setCertificateAlerts] = useState<any[]>([]);
  const [certificateDays, setCertificateDays] = useState(90);

  // System alerts
  const [systemAlerts, setSystemAlerts] = useState<any[]>([]);
  const [systemFilterStatus, setSystemFilterStatus] = useState('pending');
  const [systemFilterName, setSystemFilterName] = useState('');

  // Contract two terms alerts
  const [contractTwoAlerts, setContractTwoAlerts] = useState<any[]>([]);
  const [contractTwoFilterStatus, setContractTwoFilterStatus] = useState('pending');


  // Tenure alerts
  const [tenureAlerts, setTenureAlerts] = useState<any[]>([]);

  const [companies, setCompanies] = useState<string[]>([]);
  const pageSize = 20;

  useEffect(() => {
    fetchCompanies();
  }, []);

  useEffect(() => {
    if (activeTab === 'retirement') {
      fetchRetirementSummary();
      fetchRetirementAlerts();
    } else if (activeTab === 'contract') {
      fetchContractAlerts();
    } else if (activeTab === 'certificate') {
      fetchCertificateAlerts();
    } else if (activeTab === 'tenure') {
      fetchTenureAlerts();
    } else if (activeTab === 'system') {
      fetchSystemAlerts();
    } else if (activeTab === 'contract_two_terms') {
      fetchContractTwoAlerts();
    }
  }, [activeTab, retirementPage, filterLevel, filterCompany, filterDept, filterGender, filterMonth, contractDays, certificateDays, systemFilterStatus, systemFilterName, contractTwoFilterStatus]);

  async function fetchContractTwoAlerts() {
    try {
      setLoading(true);
      const data = await getAlertEvents({ 
        status: contractTwoFilterStatus, 
        alert_type: 'contract_two_terms' 
      });
      setContractTwoAlerts(data || []);
    } catch (error) {
      toast.error('获取合同预警失败');
    } finally {
      setLoading(false);
    }
  }

  async function fetchSystemAlerts() {
    try {
      setLoading(true);
      const data = await getAlertEvents({ 
        status: systemFilterStatus, 
        person_name: systemFilterName,
        alert_type: 'all' // exclude specific ones if needed, but for now show all except maybe contract_two_terms? No, showing all is fine.
      });
      // Filter out contract_two_terms from general system alerts to avoid duplication
      setSystemAlerts((data || []).filter(a => a.alert_type !== 'contract_two_terms'));
    } catch (error) {
      toast.error('获取系统预警失败');
    } finally {
      setLoading(false);
    }
  }

  const handleRunSystemScan = async () => {
    try {
      setScanning(true);
      const res = await scanSystemAlerts();
      toast.success(res as string);
      fetchSystemAlerts();
    } catch (error) {
      toast.error('扫描失败');
    } finally {
      setScanning(false);
    }
  };

  const onHandleSystemAlert = async (id: string, status: 'handled' | 'ignored') => {
    if (!profile) return;
    try {
      await handleAlertEvent(id, status, profile.id);
      toast.success('操作成功');
      fetchSystemAlerts();
    } catch (error) {
      toast.error('操作失败');
    }
  };

  async function fetchCompanies() {
    const { data } = await supabase.from('person').select('company_name').is('deleted_at', null);
    if (data) {
      const unique = Array.from(new Set(data.map(d => d.company_name))).filter(Boolean);
      setCompanies(unique as string[]);
    }
  }

  async function fetchRetirementSummary() {
    try {
      const s = await getRetirementSummary(
        filterCompany === 'all' ? undefined : filterCompany,
        filterMonth || undefined
      );
      setRetirementSummary(s);
    } catch (err: any) {
      console.error('[Summary Error]', err);
    }
  }

  async function fetchRetirementAlerts() {
    setLoading(true);
    try {
      const res = await queryRetirementAlerts({
        alert_level: filterLevel === 'all' ? undefined : parseInt(filterLevel),
        company_name: filterCompany === 'all' ? undefined : filterCompany,
        department: filterDept || undefined,
        gender: filterGender === 'all' ? undefined : filterGender,
        retirement_month: filterMonth || undefined,
        page: retirementPage,
        page_size: pageSize
      });
      setRetirementAlerts(res.data);
      setRetirementTotal(res.total);
    } catch (err: any) {
      toast.error('加载退休预警失败: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchContractAlerts() {
    setLoading(true);
    try {
      const data = await getContractAlerts(contractDays);
      setContractAlerts(data || []);
    } catch (err: any) {
      toast.error('加载合同预警失败: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchCertificateAlerts() {
    setLoading(true);
    try {
      const data = await getCertificateAlerts(certificateDays);
      setCertificateAlerts(data || []);
    } catch (err: any) {
      toast.error('加载证书预警失败: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchTenureAlerts() {
    setLoading(true);
    try {
      const data = await supabase
        .from('alert_event')
        .select('*')
        .in('alert_type', ['excessive_parttime', 'tenure_limit', 'director_tenure', 'mid_management_tenure', 'multiple_positions'])
        .eq('status', systemFilterStatus)
        .order('triggered_at', { ascending: false });
        
      setTenureAlerts(data.data || []);
    } catch (err: any) {
      toast.error('加载兼岗/任期预警失败: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleScanRetirement() {
    setScanning(true);
    const toastId = toast.loading('正在扫描全员退休信息...');
    try {
      await scanRetirementAlerts();
      toast.success('扫描完成', { id: toastId });
      fetchRetirementSummary();
      fetchRetirementAlerts();
    } catch (err: any) {
      toast.error('扫描失败: ' + err.message, { id: toastId });
    } finally {
      setScanning(false);
    }
  }

  const calculateDaysUntil = (date: string) => {
    const target = new Date(date);
    const today = new Date();
    const diff = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  return (
    <div className="w-full px-4 md:px-8 py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">预警信息中心</h1>
            <p className="text-muted-foreground text-sm">统一管理退休、合同、证书、任期等各类预警信息</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'retirement' && (
            <>
              {['system_admin', 'group_hr_admin', 'company_hr_staff'].includes(profile?.role || '') && (
                <>
                  <Button variant="outline" size="sm" onClick={() => navigate('/retirement/import')}>
                    <Upload className="h-4 w-4 mr-2" />
                    导入
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => navigate('/retirement/export')}>
                    <Download className="h-4 w-4 mr-2" />
                    导出
                  </Button>
                </>
              )}
              <RetirementRulesDialog />
              <Button variant="outline" size="sm" onClick={() => navigate('/retirement/config')}>
                <Settings className="h-4 w-4 mr-2" />
                配置
              </Button>
              <Button variant="outline" size="sm" onClick={handleScanRetirement} disabled={scanning}>
                <RefreshCcw className={`h-4 w-4 mr-2 ${scanning ? 'animate-spin' : ''}`} />
                刷新
              </Button>
            </>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="retirement" className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            退休预警
          </TabsTrigger>
          <TabsTrigger value="contract" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            合同到期
          </TabsTrigger>
          <TabsTrigger value="certificate" className="flex items-center gap-2">
            <Award className="h-4 w-4" />
            证书到期
          </TabsTrigger>
          <TabsTrigger value="tenure" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            兼岗/任期
          </TabsTrigger>
          <TabsTrigger value="contract_two_terms" className="flex items-center gap-2">
            <RefreshCcw className="h-4 w-4" />
            合同满两次
          </TabsTrigger>
          <TabsTrigger value="system" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            核心预警
          </TabsTrigger>
        </TabsList>

        {/* 退休预警 */}
        <TabsContent value="retirement" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card 
              className={`border-red-200 bg-red-50/30 cursor-pointer hover:shadow-md transition-all ${filterLevel === '1' ? 'ring-2 ring-red-500 shadow-sm' : ''}`}
              onClick={() => { setFilterLevel('1'); setFilterMonth(null); setRetirementPage(1); }}
            >
              <CardHeader className="pb-2">
                <CardDescription className="text-red-600 font-medium">一级预警 (30天内)</CardDescription>
                <CardTitle className="text-3xl text-red-700">{retirementSummary.level1} 人</CardTitle>
              </CardHeader>
            </Card>
            <Card 
              className={`border-amber-200 bg-amber-50/30 cursor-pointer hover:shadow-md transition-all ${filterLevel === '2' ? 'ring-2 ring-amber-500 shadow-sm' : ''}`}
              onClick={() => { setFilterLevel('2'); setFilterMonth(null); setRetirementPage(1); }}
            >
              <CardHeader className="pb-2">
                <CardDescription className="text-amber-600 font-medium">二级预警 (90天内)</CardDescription>
                <CardTitle className="text-3xl text-amber-700">{retirementSummary.level2} 人</CardTitle>
              </CardHeader>
            </Card>
            <Card 
              className={`border-blue-200 bg-blue-50/30 cursor-pointer hover:shadow-md transition-all ${filterLevel === '3' ? 'ring-2 ring-blue-500 shadow-sm' : ''}`}
              onClick={() => { setFilterLevel('3'); setFilterMonth(null); setRetirementPage(1); }}
            >
              <CardHeader className="pb-2">
                <CardDescription className="text-blue-600 font-medium">三级预警 (180天内)</CardDescription>
                <CardTitle className="text-3xl text-blue-700">{retirementSummary.level3} 人</CardTitle>
              </CardHeader>
            </Card>
            <Card 
              className={`border-purple-200 bg-purple-50/30 cursor-pointer hover:shadow-md transition-all ${filterMonth ? 'ring-2 ring-purple-500 shadow-sm' : ''}`}
              onClick={() => { 
                setFilterLevel('all'); 
                setFilterMonth(new Date().toISOString().slice(0, 7)); 
                setRetirementPage(1); 
              }}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardDescription className="text-purple-600 font-medium truncate">
                    {filterMonth && filterMonth !== new Date().toISOString().slice(0, 7) 
                      ? `${filterMonth} 退休人员` 
                      : '本月即将退休'}
                  </CardDescription>
                  <div 
                    className="flex items-center gap-1 bg-white/40 p-1 rounded-md border border-purple-200"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Calendar className="h-3 w-3 text-purple-600" />
                    <input 
                      type="month" 
                      className="bg-transparent border-none text-[10px] w-[80px] h-4 focus:ring-0 p-0"
                      value={filterMonth || ''}
                      onChange={(e) => {
                        setFilterLevel('all');
                        setFilterMonth(e.target.value);
                        setRetirementPage(1);
                      }}
                    />
                  </div>
                </div>
                <CardTitle className="text-3xl text-purple-700">{retirementSummary.currentMonth} 人</CardTitle>
              </CardHeader>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4" />
                  筛选条件
                </div>
                <div className="flex gap-2">
                  {filterMonth && (
                    <Badge variant="secondary" className="font-normal">
                      正在查看: {filterMonth} 退休人员
                    </Badge>
                  )}
                  {filterLevel !== 'all' && (
                    <Badge variant="secondary" className="font-normal">
                      正在查看: {getAlertLevelInfo(parseInt(filterLevel)).label}预警
                    </Badge>
                  )}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium">预警等级</label>
                  <Select value={filterLevel} onValueChange={setFilterLevel}>
                    <SelectTrigger>
                      <SelectValue placeholder="全部等级" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部等级</SelectItem>
                      <SelectItem value="1">一级 (红色)</SelectItem>
                      <SelectItem value="2">二级 (黄色)</SelectItem>
                      <SelectItem value="3">三级 (蓝色)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium">所属单位</label>
                  <Select value={filterCompany} onValueChange={setFilterCompany}>
                    <SelectTrigger>
                      <SelectValue placeholder="全部单位" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部单位</SelectItem>
                      {companies.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium">部门</label>
                  <Input 
                    placeholder="搜索部门" 
                    value={filterDept} 
                    onChange={e => setFilterDept(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium">性别</label>
                  <Select value={filterGender} onValueChange={setFilterGender}>
                    <SelectTrigger>
                      <SelectValue placeholder="全部性别" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部性别</SelectItem>
                      <SelectItem value="男">男</SelectItem>
                      <SelectItem value="女">女</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button 
                    variant="outline" 
                    className="w-full" 
                    onClick={() => {
                      setFilterLevel('all');
                      setFilterCompany('all');
                      setFilterDept('');
                      setFilterGender('all');
                      setFilterMonth(null);
                      setRetirementPage(1);
                    }}
                  >
                    重置
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>姓名</TableHead>
                    <TableHead>性别</TableHead>
                    <TableHead>部门</TableHead>
                    <TableHead>出生日期</TableHead>
                    <TableHead>退休日期</TableHead>
                    <TableHead>退休年龄</TableHead>
                    <TableHead className="text-right">剩余天数</TableHead>
                    <TableHead>预警等级</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-10">加载中...</TableCell>
                    </TableRow>
                  ) : retirementAlerts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-10">暂无预警人员</TableCell>
                    </TableRow>
                  ) : (
                    retirementAlerts.map(a => {
                      const info = getAlertLevelInfo(a.alert_level);
                      return (
                        <TableRow key={a.id} className="group hover:bg-muted/50 transition-colors">
                          <TableCell className="font-medium">{a.name}</TableCell>
                          <TableCell>{a.gender}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{a.department}</TableCell>
                          <TableCell>{formatDateToDisplay(a.birth_date)}</TableCell>
                          <TableCell className="font-semibold">{formatDateToDisplay(a.retirement_date)}</TableCell>
                          <TableCell className="text-xs">{a.retirement_age}</TableCell>
                          <TableCell className={`text-right font-bold ${a.days_until_retirement < 0 ? 'text-destructive' : ''}`}>
                            {a.days_until_retirement < 0 ? `已超 ${Math.abs(a.days_until_retirement)}` : a.days_until_retirement} 天
                          </TableCell>
                          <TableCell>
                            <Badge className={info.bgColor + ' ' + info.color + ' border ' + info.borderColor} variant="outline">
                              {info.label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="icon" onClick={() => navigate(`/persons/${a.person_id}`)}>
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
              <div className="p-4 border-t">
                <DataTablePagination
                  page={retirementPage}
                  pageSize={pageSize}
                  total={retirementTotal}
                  onPageChange={setRetirementPage}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 合同到期预警 */}
        <TabsContent value="contract" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>合同到期预警</CardTitle>
                  <CardDescription>展示即将到期的劳动合同</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">预警天数:</label>
                  <Select value={contractDays.toString()} onValueChange={(v) => setContractDays(parseInt(v))}>
                    <SelectTrigger className="w-[120px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30天内</SelectItem>
                      <SelectItem value="60">60天内</SelectItem>
                      <SelectItem value="90">90天内</SelectItem>
                      <SelectItem value="180">180天内</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>姓名</TableHead>
                    <TableHead>所属单位</TableHead>
                    <TableHead>部门</TableHead>
                    <TableHead>合同类型</TableHead>
                    <TableHead>合同编号</TableHead>
                    <TableHead>开始日期</TableHead>
                    <TableHead>到期日期</TableHead>
                    <TableHead className="text-right">剩余天数</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-10">加载中...</TableCell>
                    </TableRow>
                  ) : contractAlerts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-10">暂无合同到期预警</TableCell>
                    </TableRow>
                  ) : (
                    contractAlerts.map((c: any) => {
                      const days = calculateDaysUntil(c.end_date);
                      return (
                        <TableRow key={c.id} className="group hover:bg-muted/50 transition-colors">
                          <TableCell className="font-medium">{c.person?.name || '-'}</TableCell>
                          <TableCell className="text-xs">{c.person?.company_name || '-'}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{c.person?.department || '-'}</TableCell>
                          <TableCell>{c.contract_type || '-'}</TableCell>
                          <TableCell className="text-xs">{c.contract_number || '-'}</TableCell>
                          <TableCell>{formatDateToDisplay(c.start_date)}</TableCell>
                          <TableCell className="font-semibold">{formatDateToDisplay(c.end_date)}</TableCell>
                          <TableCell className={`text-right font-bold ${days < 0 ? 'text-destructive' : days <= 30 ? 'text-red-600' : days <= 60 ? 'text-amber-600' : 'text-blue-600'}`}>
                            {days < 0 ? `已过期 ${Math.abs(days)}` : days} 天
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="icon" onClick={() => navigate(`/persons/${c.person_id}`)}>
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 证书到期预警 */}
        <TabsContent value="certificate" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>证书到期预警</CardTitle>
                  <CardDescription>展示即将到期的各类证书资质</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">预警天数:</label>
                  <Select value={certificateDays.toString()} onValueChange={(v) => setCertificateDays(parseInt(v))}>
                    <SelectTrigger className="w-[120px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30天内</SelectItem>
                      <SelectItem value="60">60天内</SelectItem>
                      <SelectItem value="90">90天内</SelectItem>
                      <SelectItem value="180">180天内</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>姓名</TableHead>
                    <TableHead>所属单位</TableHead>
                    <TableHead>部门</TableHead>
                    <TableHead>证书类别</TableHead>
                    <TableHead>证书名称</TableHead>
                    <TableHead>等级</TableHead>
                    <TableHead>获得日期</TableHead>
                    <TableHead>到期日期</TableHead>
                    <TableHead className="text-right">剩余天数</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-10">加载中...</TableCell>
                    </TableRow>
                  ) : certificateAlerts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-10">暂无证书到期预警</TableCell>
                    </TableRow>
                  ) : (
                    certificateAlerts.map((cert: any) => {
                      const days = calculateDaysUntil(cert.expiry_date);
                      return (
                        <TableRow key={cert.id} className="group hover:bg-muted/50 transition-colors">
                          <TableCell className="font-medium">{cert.person?.name || '-'}</TableCell>
                          <TableCell className="text-xs">{cert.person?.company_name || '-'}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{cert.person?.department || '-'}</TableCell>
                          <TableCell>{cert.category || '-'}</TableCell>
                          <TableCell className="font-medium">{cert.name || '-'}</TableCell>
                          <TableCell>{cert.level || '-'}</TableCell>
                          <TableCell>{formatDateToDisplay(cert.obtain_date)}</TableCell>
                          <TableCell className="font-semibold">{formatDateToDisplay(cert.expiry_date)}</TableCell>
                          <TableCell className={`text-right font-bold ${days < 0 ? 'text-destructive' : days <= 30 ? 'text-red-600' : days <= 60 ? 'text-amber-600' : 'text-blue-600'}`}>
                            {days < 0 ? `已过期 ${Math.abs(days)}` : days} 天
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="icon" onClick={() => navigate(`/persons/${cert.person_id}`)}>
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 任期预警 */}
        <TabsContent value="tenure" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>兼岗/任期预警</CardTitle>
                  <CardDescription>展示兼岗超过3个或任职满6年的人员预警</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Select value={systemFilterStatus} onValueChange={setSystemFilterStatus}>
                    <SelectTrigger className="w-[120px]">
                      <SelectValue placeholder="状态" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部</SelectItem>
                      <SelectItem value="pending">待处理</SelectItem>
                      <SelectItem value="handled">已处理</SelectItem>
                      <SelectItem value="ignored">已忽略</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>姓名</TableHead>
                    <TableHead>预警类型</TableHead>
                    <TableHead>预警信息</TableHead>
                    <TableHead>触发时间</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-10">加载中...</TableCell>
                    </TableRow>
                  ) : tenureAlerts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-10">暂无兼岗/任期预警</TableCell>
                    </TableRow>
                  ) : (
                    tenureAlerts.map((alert: any) => (
                      <TableRow key={alert.id} className="group hover:bg-muted/50 transition-colors">
                        <TableCell className="font-medium">{alert.person_name}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={
                            alert.alert_type === 'excessive_parttime' 
                              ? 'text-orange-600 bg-orange-50 border-orange-200'
                              : 'text-blue-600 bg-blue-50 border-blue-200'
                          }>
                            {alert.rule_name}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm max-w-[300px] truncate" title={alert.message}>
                          {alert.message}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(alert.triggered_at).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <Badge variant={alert.status === 'pending' ? 'destructive' : alert.status === 'handled' ? 'default' : 'secondary'}>
                            {alert.status === 'pending' ? '待处理' : alert.status === 'handled' ? '已处理' : '已忽略'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {alert.status === 'pending' && (
                              <>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => onHandleSystemAlert(alert.id, 'handled')}
                                  className="h-8 text-xs text-primary hover:text-primary hover:bg-primary/10"
                                >
                                  标记处理
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => onHandleSystemAlert(alert.id, 'ignored')}
                                  className="h-8 text-xs text-muted-foreground"
                                >
                                  忽略
                                </Button>
                              </>
                            )}
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(`/persons/${alert.person_id}`)}>
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 合同满两次预警 */}
        <TabsContent value="contract_two_terms" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <RefreshCcw className="h-5 w-5 text-blue-500" />
                  合同满两次转无固定期限预警
                </CardTitle>
                <CardDescription>
                  自动监测已签订两次固定期限合同且当前合同即将到期（3个月内）的人员
                </CardDescription>
              </div>
              <Button 
                onClick={handleRunSystemScan} 
                disabled={scanning}
                className="gap-2"
              >
                {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />}
                同步预警数据
              </Button>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap items-center gap-4 mb-6">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">状态:</span>
                  <Select value={contractTwoFilterStatus} onValueChange={setContractTwoFilterStatus}>
                    <SelectTrigger className="w-[120px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部</SelectItem>
                      <SelectItem value="pending">待处理</SelectItem>
                      <SelectItem value="handled">已处理</SelectItem>
                      <SelectItem value="ignored">已忽略</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>人员姓名</TableHead>
                      <TableHead>签订次数</TableHead>
                      <TableHead>合同到期日</TableHead>
                      <TableHead className="max-w-[400px]">提示信息</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center">
                          <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                        </TableCell>
                      </TableRow>
                    ) : contractTwoAlerts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                          暂无符合条件的合同预警
                        </TableCell>
                      </TableRow>
                    ) : (
                      contractTwoAlerts.map((alert) => (
                        <TableRow key={alert.id}>
                          <TableCell className="font-medium">{alert.person_name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{alert.details?.contract_signing_count || 2} 次</Badge>
                          </TableCell>
                          <TableCell>
                            {alert.details?.latest_contract_end_date ? formatDateToDisplay(alert.details.latest_contract_end_date) : '-'}
                          </TableCell>
                          <TableCell className="max-w-[400px]">
                            <p className="text-sm">{alert.message}</p>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={
                                alert.status === 'pending' ? 'destructive' : 
                                alert.status === 'handled' ? 'default' : 'secondary'
                              }
                            >
                              {alert.status === 'pending' ? '待处理' : 
                               alert.status === 'handled' ? '已处理' : '已忽略'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              {alert.status === 'pending' && (
                                <>
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => onHandleSystemAlert(alert.id, 'ignored')}
                                  >
                                    忽略
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    onClick={() => onHandleSystemAlert(alert.id, 'handled')}
                                  >
                                    标记处理
                                  </Button>
                                </>
                              )}
                              <Button size="sm" variant="ghost" onClick={() => navigate(`/persons/detail/${alert.person_id}`)}>
                                详情
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 核心预警 */}
        <TabsContent value="system" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                  核心系统预警
                </CardTitle>
                <CardDescription>
                  自动监测：多重职务（&ge;3个）、董事任期（&ge;3年）、中层岗位任职（&ge;6年）
                </CardDescription>
              </div>
              <Button 
                onClick={handleRunSystemScan} 
                disabled={scanning}
                className="gap-2"
              >
                {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />}
                立即扫描预警
              </Button>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap items-center gap-4 mb-6">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">状态:</span>
                  <Select value={systemFilterStatus} onValueChange={setSystemFilterStatus}>
                    <SelectTrigger className="w-[120px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部</SelectItem>
                      <SelectItem value="pending">待处理</SelectItem>
                      <SelectItem value="handled">已处理</SelectItem>
                      <SelectItem value="ignored">已忽略</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2 flex-1 max-w-sm">
                  <span className="text-sm font-medium">搜索姓名:</span>
                  <Input 
                    placeholder="请输入人员姓名..." 
                    value={systemFilterName}
                    onChange={(e) => setSystemFilterName(e.target.value)}
                  />
                </div>
              </div>

              <div className="border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>触发人员</TableHead>
                      <TableHead>预警规则</TableHead>
                      <TableHead className="max-w-[300px]">预警信息</TableHead>
                      <TableHead>触发时间</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center">
                          <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                        </TableCell>
                      </TableRow>
                    ) : systemAlerts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                          暂无符合条件的系统预警
                        </TableCell>
                      </TableRow>
                    ) : (
                      systemAlerts.map((alert) => (
                        <TableRow key={alert.id}>
                          <TableCell className="font-medium">{alert.person_name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{alert.rule_name}</Badge>
                          </TableCell>
                          <TableCell className="max-w-[300px]">
                            <p className="text-sm line-clamp-2" title={alert.message}>{alert.message}</p>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {new Date(alert.triggered_at).toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={
                                alert.status === 'pending' ? 'destructive' : 
                                alert.status === 'handled' ? 'default' : 'secondary'
                              }
                            >
                              {alert.status === 'pending' ? '待处理' : 
                               alert.status === 'handled' ? '已处理' : '已忽略'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              {alert.status === 'pending' && (
                                <>
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => onHandleSystemAlert(alert.id, 'ignored')}
                                  >
                                    忽略
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    onClick={() => onHandleSystemAlert(alert.id, 'handled')}
                                  >
                                    处理完成
                                  </Button>
                                </>
                              )}
                              <Button size="sm" variant="ghost" onClick={() => navigate(`/persons/detail/${alert.person_id}`)}>
                                详情
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>
    </div>
  );
}
