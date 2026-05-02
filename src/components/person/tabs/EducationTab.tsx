import React from 'react';
import { SubTableManager } from '../SubTableManager';
import { formatDateToDisplay } from '@/utils/dateFormat';
import {
  getEducationsByPersonId,
  createEducation,
  updateEducation,
  deleteEducation,
} from '@/db/api';
import { Education, EducationLevel, DegreeType, EducationType } from '@/types/types';
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';

import { useDictionaries } from '@/hooks/useDictionary';

interface EducationTabProps {
  personId: string;
  idCard: string;
  personName: string;
}

export function EducationTab({ personId, idCard, personName }: EducationTabProps) {
  const { dictionaries } = useDictionaries(['education_type', 'education_level', 'degree_type']);
  const educationTypes = dictionaries.education_type || [];
  const educationLevels = dictionaries.education_level || [];
  const degreeTypes = dictionaries.degree_type || [];
  const columns = [
    { header: '教育类型', accessorKey: 'education_type' as const },
    { header: '学历', accessorKey: 'education_level' as const },
    { header: '学校', accessorKey: 'school' as const },
    { header: '专业', accessorKey: 'major' as const },
    { header: '入学日期', accessorKey: 'start_date' as const, cell: (val: any) => formatDateToDisplay(val, 'xxxx.xx') },
    { header: '毕业日期', accessorKey: 'end_date' as const, cell: (val: any) => formatDateToDisplay(val, 'xxxx.xx') },
  ];

  const renderFormFields = (form: any) => (
    <div className="grid grid-cols-2 gap-4">
      <FormField
        control={form.control}
        name="education_type"
        render={({ field }) => (
          <FormItem>
            <FormLabel>教育类型</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="选择教育类型" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {educationTypes.map((type) => (
                  <SelectItem key={type.id} value={type.value}>{type.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="education_level"
        render={({ field }) => (
          <FormItem>
            <FormLabel>学历</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="选择学历" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {educationLevels.map((level) => (
                  <SelectItem key={level.id} value={level.value}>{level.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="school"
        render={({ field }) => (
          <FormItem>
            <FormLabel>学校</FormLabel>
            <FormControl>
              <Input placeholder="输入学校名称" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="major"
        render={({ field }) => (
          <FormItem>
            <FormLabel>专业</FormLabel>
            <FormControl>
              <Input placeholder="输入专业名称" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="start_date"
        render={({ field }) => (
          <FormItem>
            <FormLabel>开始日期</FormLabel>
            <FormControl>
              <DatePicker 
                value={field.value} 
                onChange={field.onChange} 
                placeholder="选择日期"
                formatStr="xxxx.xx"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="end_date"
        render={({ field }) => (
          <FormItem>
            <FormLabel>结束日期</FormLabel>
            <FormControl>
              <DatePicker 
                value={field.value} 
                onChange={field.onChange} 
                placeholder="选择日期"
                formatStr="xxxx.xx"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="degree"
        render={({ field }) => (
          <FormItem>
            <FormLabel>学位</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="选择学位" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {degreeTypes.map((degree) => (
                  <SelectItem key={degree.id} value={degree.value}>{degree.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="certificate_number"
        render={({ field }) => (
          <FormItem>
            <FormLabel>证书编号</FormLabel>
            <FormControl>
              <Input placeholder="输入证书编号" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <div className="flex gap-4 col-span-2">
        <FormField
          control={form.control}
          name="is_first_education"
          render={({ field }) => (
            <FormItem className="flex items-center space-x-2 space-y-0">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <FormLabel className="font-normal">是否第一学历</FormLabel>
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="is_highest_education"
          render={({ field }) => (
            <FormItem className="flex items-center space-x-2 space-y-0">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <FormLabel className="font-normal">是否最高学历</FormLabel>
            </FormItem>
          )}
        />
      </div>
    </div>
  );

  return (
    <SubTableManager
      title="教育经历"
      tableName="education"
      sheetName="教育经历"
      personId={personId}
      idCard={idCard}
      personName={personName}
      fetchData={getEducationsByPersonId}
      createData={createEducation}
      updateData={updateEducation}
      deleteData={deleteEducation}
      columns={columns}
      renderFormFields={renderFormFields}
      defaultFormValues={{
        education_type: '全日制',
        education_level: '本科',
        school: '',
        major: '',
        start_date: '',
        end_date: '',
        degree: '无',
        is_first_education: false,
        is_highest_education: false,
        certificate_number: '',
      }}
      zodSchema={null}
    />
  );
}
