import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  FileDown, 
  FileSpreadsheet, 
  FileText, 
  Download, 
  Loader2, 
  Info,
  CheckCircle2,
  Users,
  Filter
} from 'lucide-react';
import { ExportType, EXPORT_CONFIGS, executeExport } from '@/utils/tableExport';
import { toast } from 'sonner';
import { queryPersons, getStaffingOrgs, getStaffingDepts } from '@/db/api';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

export default function ExportPage() {
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [progress, setProgress] = useState<Record<string, number>>({});
  
  const [selectedCompany, setSelectedCompany] = useState<string>('all');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [companies, setCompanies] = useState<string[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);

  useEffect(() => {
    getStaffingOrgs().then(setCompanies).catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedCompany && selectedCompany !== 'all') {
      getStaffingDepts(selectedCompany).then(setDepartments).catch(console.error);
    } else {
      setDepartments([]);
    }
    setSelectedDepartment('all');
  }, [selectedCompany]);

  const handleExport = async (type: ExportType) => {
    setLoading(prev => ({ ...prev, [type]: true }));
    setProgress(prev => ({ ...prev, [type]: 0 }));
    try {
      // 构建查询参数
      const queryParams: any = { page: 1, page_size: 10000 };
      if (selectedCompany !== 'all') {
        queryParams.company_name = selectedCompany;
      }
      if (selectedDepartment !== 'all') {
        queryParams.department = selectedDepartment;
      }

      // 获取人员数据
      const { data: persons } = await queryPersons(queryParams);
      
      if (persons.length === 0) {
        toast.error('所选范围内没有任何人员数据可供导出');
        return;
      }

      const success = await executeExport(type, persons, (p) => {
        setProgress(prev => ({ ...prev, [type]: p }));
      }, {
        company: selectedCompany,
        department: selectedDepartment
      });
      if (success) {
        const scope = selectedDepartment !== 'all' ? selectedDepartment : (selectedCompany !== 'all' ? selectedCompany : '全量');
        toast.success(`${EXPORT_CONFIGS[type].name} (${scope}) 导出成功`);
      }
    } catch (error) {
      console.error('导出失败:', error);
      toast.error(`导出失败: ${(error as Error).message}`);
    } finally {
      setLoading(prev => ({ ...prev, [type]: false }));
    }
  };

  return (
    <div className="space-y-6 w-full pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">表格导出</h1>
          <p className="text-muted-foreground mt-1">
            支持导出全量或部门级人员数据的各类标准 Word 表单和 Excel 统计汇总表。
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Filter className="h-4 w-4 text-primary" />
              导出范围筛选
            </CardTitle>
            <CardDescription>
              选择特定的组织单元或部门进行精确导出。若不选择则默认导出全量数据。
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-end gap-4">
            <div className="space-y-2 w-full md:w-64">
              <Label htmlFor="company-filter">组织单元 (公司)</Label>
              <Select value={selectedCompany} onValueChange={setSelectedCompany}>
                <SelectTrigger id="company-filter">
                  <SelectValue placeholder="选择组织单元" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部组织</SelectItem>
                  {companies.map(org => (
                    <SelectItem key={org} value={org}>{org}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2 w-full md:w-64">
              <Label htmlFor="dept-filter">部门</Label>
              <Select 
                value={selectedDepartment} 
                onValueChange={setSelectedDepartment}
                disabled={selectedCompany === 'all'}
              >
                <SelectTrigger id="dept-filter">
                  <SelectValue placeholder={selectedCompany === 'all' ? "请先选择组织单元" : "选择部门"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部部门</SelectItem>
                  {departments.map(dept => (
                    <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button 
              variant="outline" 
              onClick={() => {
                setSelectedCompany('all');
                setSelectedDepartment('all');
              }}
              disabled={selectedCompany === 'all' && selectedDepartment === 'all'}
            >
              重置筛选
            </Button>
          </CardContent>
        </Card>

        <Alert className="bg-blue-50 border-blue-200 h-fit self-end">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertTitle className="text-blue-800">导出说明</AlertTitle>
          <AlertDescription className="text-blue-700 text-xs">
            导出中心提供按部门维度的批量数据汇总；如需针对特定人员进行导出，请前往“人事档案”勾选人员后选择“批量导出”。
          </AlertDescription>
        </Alert>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-500" />
              人事表单 (Word)
            </CardTitle>
            <CardDescription>
              标准的人事表单模板，包含复杂的排版格式。
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 border rounded-lg flex items-center justify-between group hover:bg-muted/50 transition-colors">
              <div className="space-y-1">
                <div className="font-medium">干部任免审批表</div>
                <div className="text-xs text-muted-foreground">符合中组部标准的 Word 格式表单</div>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => handleExport(ExportType.CADRE_FORM)}
                disabled={loading[ExportType.CADRE_FORM]}
              >
                {loading[ExportType.CADRE_FORM] ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="text-xs">{progress[ExportType.CADRE_FORM]}%</span>
                  </div>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span className="ml-2">批量导出</span>
                  </>
                )}
              </Button>
            </div>
            <div className="p-4 border rounded-lg flex items-center justify-between group hover:bg-muted/50 transition-colors">
              <div className="space-y-1">
                <div className="font-medium">基本情况登记表</div>
                <div className="text-xs text-muted-foreground">个人档案基本情况详细汇总</div>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => handleExport(ExportType.BASIC_FORM)}
                disabled={loading[ExportType.BASIC_FORM]}
              >
                {loading[ExportType.BASIC_FORM] ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="text-xs">{progress[ExportType.BASIC_FORM]}%</span>
                  </div>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span className="ml-2">批量导出</span>
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-green-600" />
              人员名册与花名册 (Excel)
            </CardTitle>
            <CardDescription>
              人员基本信息汇总，适用于报表制作。
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 border rounded-lg flex items-center justify-between group hover:bg-muted/50 transition-colors">
              <div className="space-y-1">
                <div className="font-medium">人员汇总名册</div>
                <div className="text-xs text-muted-foreground">包含 40+ 项基本信息字段的汇总</div>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => handleExport(ExportType.PERSONNEL_ROSTER)}
                disabled={loading[ExportType.PERSONNEL_ROSTER]}
              >
                {loading[ExportType.PERSONNEL_ROSTER] ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span className="ml-2">导出</span>
              </Button>
            </div>
            <div className="p-4 border rounded-lg flex items-center justify-between group hover:bg-muted/50 transition-colors">
              <div className="space-y-1">
                <div className="font-medium">劳动合同汇总表</div>
                <div className="text-xs text-muted-foreground">员工合同有效期、签约状态汇总</div>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => handleExport(ExportType.CONTRACT_LIST)}
                disabled={loading[ExportType.CONTRACT_LIST]}
              >
                {loading[ExportType.CONTRACT_LIST] ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span className="ml-2">导出</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-orange-500" />
            专项业务汇总表 (Excel)
          </CardTitle>
          <CardDescription>
            针对教育、职称、奖惩等细分业务的数据导出。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              ExportType.EDUCATION_LIST,
              ExportType.WORK_EXPERIENCE_LIST,
              ExportType.PROFESSIONAL_TITLE_LIST,
              ExportType.ANNUAL_ASSESSMENT_LIST,
              ExportType.REWARD_PUNISHMENT_LIST,
              ExportType.REG_QUALIFICATION_LIST,
              ExportType.VOC_QUALIFICATION_LIST,
              ExportType.PASSPORT_LIST,
              ExportType.POSITION_CHANGE_LIST,
              ExportType.FAMILY_MEMBER_LIST,
              ExportType.PARTTIME_LIST
            ].map(type => (
              <div key={type} className="p-3 border rounded-md flex items-center justify-between hover:bg-muted/50 transition-colors">
                <span className="text-sm font-medium">{EXPORT_CONFIGS[type].name}</span>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => handleExport(type)}
                  disabled={loading[type]}
                >
                  {loading[type] ? (
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  ) : (
                    <Download className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                  )}
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
