import React from 'react';
import { SubTableManager } from '../SubTableManager';
import { positionChangeAPI } from '@/db/api';
import { formatDateToDisplay } from '@/utils/dateFormat';
import { PositionChange, PositionChangeType } from '@/types/types';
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
import { Textarea } from '@/components/ui/textarea';

import { useDictionary } from '@/hooks/useDictionary';

interface PositionChangeTabProps {
  personId: string;
  idCard: string;
  personName: string;
}

export function PositionChangeTab({ personId, idCard, personName }: PositionChangeTabProps) {
  const { items: changeTypes } = useDictionary('change_type');
  const columns = [
    { header: '变动类型', accessorKey: 'change_type' as const },
    { header: '原部门', accessorKey: 'from_department' as const },
    { header: '新部门', accessorKey: 'to_department' as const },
    { header: '新职务', accessorKey: 'to_position' as const },
    { header: '变动日期', accessorKey: 'change_date' as const, cell: (val: any) => formatDateToDisplay(val, 'xxxx.xx') },
  ];

  const renderFormFields = (form: any) => (
    <div className="grid grid-cols-2 gap-4">
      <FormField
        control={form.control}
        name="change_type"
        render={({ field }) => (
          <FormItem className="col-span-2">
            <FormLabel>变动类型</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="选择变动类型" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {changeTypes.map((type) => (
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
        name="from_department"
        render={({ field }) => (
          <FormItem>
            <FormLabel>原部门</FormLabel>
            <FormControl>
              <Input placeholder="输入变动前部门" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="from_position"
        render={({ field }) => (
          <FormItem>
            <FormLabel>原职务</FormLabel>
            <FormControl>
              <Input placeholder="输入变动前职务" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="to_department"
        render={({ field }) => (
          <FormItem>
            <FormLabel>新部门</FormLabel>
            <FormControl>
              <Input placeholder="输入变动后部门" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="to_position"
        render={({ field }) => (
          <FormItem>
            <FormLabel>新职务</FormLabel>
            <FormControl>
              <Input placeholder="输入变动后职务" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="change_date"
        render={({ field }) => (
          <FormItem className="col-span-2">
            <FormLabel>变动日期</FormLabel>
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
        name="change_reason"
        render={({ field }) => (
          <FormItem className="col-span-2">
            <FormLabel>变动原因</FormLabel>
            <FormControl>
              <Textarea placeholder="输入岗位变动原因（选填）" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );

  return (
    <SubTableManager
      title="岗位变动"
      tableName="position_change"
      sheetName="岗位变动"
      personId={personId}
      idCard={idCard}
      personName={personName}
      fetchData={positionChangeAPI.getByPersonId}
      createData={positionChangeAPI.create}
      updateData={positionChangeAPI.update}
      deleteData={positionChangeAPI.delete}
      columns={columns}
      renderFormFields={renderFormFields}
      defaultFormValues={{
        change_type: '晋升',
        from_department: '',
        from_position: '',
        to_department: '',
        to_position: '',
        change_date: '',
        change_reason: '',
      }}
      zodSchema={null}
    />
  );
}
