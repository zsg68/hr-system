import React from 'react';
import { SubTableManager } from '../SubTableManager';
import { parttimeAPI } from '@/db/api';
import { formatDateToDisplay } from '@/utils/dateFormat';
import { Parttime, UnitType } from '@/types/types';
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

import { useDictionary } from '@/hooks/useDictionary';

interface ParttimeTabProps {
  personId: string;
  idCard: string;
  personName: string;
}

export function ParttimeTab({ personId, idCard, personName }: ParttimeTabProps) {
  const { items: unitTypes } = useDictionary('unit_type');
  const columns = [
    { header: '兼职单位', accessorKey: 'parttime_company' as const },
    { header: '兼职职务', accessorKey: 'parttime_position' as const },
    { header: '兼职时间', accessorKey: 'parttime_date' as const, cell: (val: any) => formatDateToDisplay(val, 'xxxx.xx') },
    { 
      header: '是否按权限报批', 
      accessorKey: 'is_approved' as const,
      cell: (val: boolean) => val ? '是' : '否'
    },
  ];

  const renderFormFields = (form: any) => (
    <div className="grid grid-cols-2 gap-4">
      <FormField
        control={form.control}
        name="current_company_position"
        render={({ field }) => (
          <FormItem className="col-span-2">
            <FormLabel>现（原）工作单位及职务</FormLabel>
            <FormControl>
              <Input placeholder="输入现（原）工作单位及职务" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="parttime_company"
        render={({ field }) => (
          <FormItem className="col-span-2">
            <FormLabel>目前仍然在兼的事业单位、国企、社会组织名称</FormLabel>
            <FormControl>
              <Input placeholder="输入兼职单位全称" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="unit_type"
        render={({ field }) => (
          <FormItem>
            <FormLabel>单位性质</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="选择单位类型" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {unitTypes.map((type) => (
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
        name="parttime_position"
        render={({ field }) => (
          <FormItem>
            <FormLabel>担任职务</FormLabel>
            <FormControl>
              <Input placeholder="输入担任职务" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="parttime_date"
        render={({ field }) => (
          <FormItem>
            <FormLabel>兼职时间</FormLabel>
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
        name="parttime_term"
        render={({ field }) => (
          <FormItem>
            <FormLabel>兼职届数</FormLabel>
            <FormControl>
              <Input 
                type="number" 
                {...field} 
                onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="approval_department"
        render={({ field }) => (
          <FormItem>
            <FormLabel>批准部门</FormLabel>
            <FormControl>
              <Input placeholder="输入批准部门" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="is_approved"
        render={({ field }) => (
          <FormItem className="flex items-center space-x-2 space-y-0 pt-6">
            <FormControl>
              <Checkbox
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </FormControl>
            <FormLabel className="font-normal cursor-pointer">是否按干部管理权限报批</FormLabel>
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="remuneration_info"
        render={({ field }) => (
          <FormItem className="col-span-2">
            <FormLabel>取酬情况</FormLabel>
            <FormControl>
              <Input placeholder="输入取酬情况说明" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );

  return (
    <SubTableManager
      title="兼职情况"
      tableName="parttime"
      sheetName="兼职情况"
      personId={personId}
      idCard={idCard}
      personName={personName}
      fetchData={parttimeAPI.getByPersonId}
      createData={parttimeAPI.create}
      updateData={parttimeAPI.update}
      deleteData={parttimeAPI.delete}
      columns={columns}
      renderFormFields={renderFormFields}
      defaultFormValues={{
        current_company_position: '',
        parttime_company: '',
        unit_type: '国企',
        parttime_position: '',
        parttime_date: '',
        parttime_term: 0,
        is_approved: false,
        approval_department: '',
        remuneration_info: '',
      }}
      zodSchema={null}
    />
  );
}
