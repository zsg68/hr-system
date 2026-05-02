import React from 'react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Info, AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CompletenessIndicatorProps {
  data: any;
  className?: string;
  showSuggestions?: boolean;
  variant?: 'default' | 'simple';
}

export const FIELD_WEIGHTS = {
  mandatory: {
    fields: ['name', 'id_card', 'gender', 'birth_date', 'company_name', 'department', 'person_status'],
    weight: 5,
    labels: {
      name: '姓名',
      id_card: '身份证号',
      gender: '性别',
      birth_date: '出生年月',
      company_name: '工作单位',
      department: '部门',
      person_status: '人员状态'
    }
  },
  optional: {
    fields: [
      'mobile_phone', 'political_status', 'full_time_education', 'full_time_school_major', 
      'email', 'household_address', 'residence_address', 'emergency_contact', 'emergency_phone', 
      'photo_url', 'ethnicity', 'native_place', 'identity_type', 'current_position', 
      'current_level', 'current_position_date', 'same_level_date', 'work_start_date', 
      'group_join_date', 'salary_card_number'
    ],
    weight: 1,
    labels: {
      mobile_phone: '移动电话',
      political_status: '政治面貌',
      full_time_education: '全日制学历',
      full_time_school_major: '毕业院校及专业',
      email: '电子邮箱',
      household_address: '户籍地址',
      residence_address: '常住地址',
      emergency_contact: '紧急联系人',
      emergency_phone: '紧急联系电话',
      photo_url: '人员照片',
      ethnicity: '民族',
      native_place: '籍贯',
      identity_type: '身份编制',
      current_position: '现任职务',
      current_level: '现任职级',
      current_position_date: '任现职时间',
      same_level_date: '任同职级时间',
      work_start_date: '参加工作时间',
      group_join_date: '入职集团时间',
      salary_card_number: '工资卡号'
    }
  },
  subTables: {
    tables: [
      'educations',
      'work_experiences',
      'family_members',
      'reward_punishments',
      'contracts',
      'certificates',
      'annual_assessments',
      'passports',
      'parttimes'
    ],
    weight: 5,
    labels: {
      educations: '教育经历',
      work_experiences: '工作经历',
      family_members: '家庭成员',
      reward_punishments: '奖惩记录',
      contracts: '合同管理',
      certificates: '证书资格',
      annual_assessments: '年度考核',
      passports: '出国证照',
      parttimes: '兼职信息'
    }
  }
};

export function calculateCompleteness(data: any) {
  let score = 0; // 默认基础完整度为0%
  const missingKey: string[] = [];
  const missingSubTables: string[] = [];

  // 1. Mandatory Fields (5% each)
  FIELD_WEIGHTS.mandatory.fields.forEach(field => {
    if (data[field] && String(data[field]).trim() !== '') {
      score += FIELD_WEIGHTS.mandatory.weight;
    }
  });

  // 2. Optional Fields (1% each)
  FIELD_WEIGHTS.optional.fields.forEach(field => {
    const val = field === 'salary_card_number' ? (data.salary_card_number || data.salary_bank_card) : data[field];
    if (val && String(val).trim() !== '') {
      score += FIELD_WEIGHTS.optional.weight;
    }
  });

  // 3. Sub-tables (5% each if at least one record exists)
  FIELD_WEIGHTS.subTables.tables.forEach(table => {
    // data[table] can be a number (count) or an array
    const value = data[table];
    const hasData = Array.isArray(value) ? value.length > 0 : (typeof value === 'number' ? value > 0 : !!value);
    
    if (hasData) {
      score += FIELD_WEIGHTS.subTables.weight;
    } else {
      missingSubTables.push(FIELD_WEIGHTS.subTables.labels[table as keyof typeof FIELD_WEIGHTS.subTables.labels]);
    }
  });

  return {
    score: Math.min(Math.round(score), 100),
    missingKey,
    missingSubTables
  };
}

export function CompletenessIndicator({ data, className, showSuggestions = true, variant = 'default' }: CompletenessIndicatorProps) {
  const { score, missingKey, missingSubTables } = calculateCompleteness(data);

  const getStatusColor = (s: number) => {
    if (s < 60) return 'text-red-500';
    if (s < 85) return 'text-orange-500';
    return 'text-green-600';
  };

  const getBgColor = (s: number) => {
    if (s < 60) return 'bg-red-500';
    if (s < 85) return 'bg-orange-500';
    return 'bg-green-600';
  };

  if (variant === 'simple') {
    return (
      <div className={cn("space-y-1", className)}>
        <p className="text-sm text-muted-foreground">档案完整度</p>
        <p className={cn("font-medium", getStatusColor(score))}>{score}%</p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">档案完整度</span>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent className="max-w-[200px]">
                <p className="text-xs">评分基于必填项与关键补充信息的填报情况。完善“移动电话”、“学历”等关键信息可显著提升评分。</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <span className={cn("text-lg font-bold tabular-nums", getStatusColor(score))}>
          {score}%
        </span>
      </div>
      
      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
        <div 
          className={cn("h-full transition-all duration-500", getBgColor(score))}
          style={{ width: `${score}%` }}
        />
      </div>

      {showSuggestions && (missingKey.length > 0 || missingSubTables.length > 0) && (
        <div className="pt-1">
          <div className="flex items-start gap-2 text-[11px] text-muted-foreground">
            <AlertCircle className="h-3 w-3 mt-0.5 text-orange-500" />
            <span>
              建议完善：
              {[...missingKey, ...missingSubTables].slice(0, 3).join('、')}
              {[...missingKey, ...missingSubTables].length > 3 ? ` 等 ${[...missingKey, ...missingSubTables].length} 项` : ''}
            </span>
          </div>
        </div>
      )}

      {showSuggestions && score === 100 && (
        <div className="pt-1">
          <div className="flex items-center gap-2 text-[11px] text-green-600">
            <CheckCircle2 className="h-3 w-3" />
            <span>档案已非常完善，保持良好！</span>
          </div>
        </div>
      )}
    </div>
  );
}
