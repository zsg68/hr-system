import React from 'react';
import { SubTableManager } from '../SubTableManager';
import { passportAPI } from '@/db/api';
import { formatDateToDisplay } from '@/utils/dateFormat';
import { Passport } from '@/types/types';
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
import { useDictionaries } from '@/hooks/useDictionary';

interface PassportTabProps {
  personId: string;
  idCard: string;
  personName: string;
}

export function PassportTab({ personId, idCard, personName }: PassportTabProps) {
  const { dictionaries } = useDictionaries(['passport_type']);
  const passportTypes = dictionaries.passport_type || [];

  const columns = [
    { header: '证件名称', accessorKey: 'document_name' as const },
    { header: '证件号码', accessorKey: 'document_number' as const },
    { 
      header: '有效期起讫时间', 
      accessorKey: 'valid_from' as const, 
      cell: (val: any, row: any) => `${formatDateToDisplay(row.valid_from, 'xxxx.xx.xx')} ~ ${formatDateToDisplay(row.valid_to, 'xxxx.xx.xx')}` 
    },
  ];

  const renderFormFields = (form: any) => (
    <div className="grid grid-cols-2 gap-4">
      <FormField
        control={form.control}
        name="document_name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>证件名称</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="选择证件名称" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {passportTypes.map((type) => (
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
        name="document_number"
        render={({ field }) => (
          <FormItem>
            <FormLabel>证件号码</FormLabel>
            <FormControl>
              <Input placeholder="输入证件号码" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="valid_from"
        render={({ field }) => (
          <FormItem>
            <FormLabel>有效期自</FormLabel>
            <FormControl>
              <DatePicker 
                value={field.value} 
                onChange={field.onChange} 
                placeholder="选择日期"
                formatStr="xxxx.xx.xx"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="valid_to"
        render={({ field }) => (
          <FormItem>
            <FormLabel>有效期至</FormLabel>
            <FormControl>
              <DatePicker 
                value={field.value} 
                onChange={field.onChange} 
                placeholder="选择日期"
                formatStr="xxxx.xx.xx"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );

  return (
    <SubTableManager
      title="出国证件"
      tableName="passport"
      sheetName="出国证件"
      personId={personId}
      idCard={idCard}
      personName={personName}
      fetchData={passportAPI.getByPersonId}
      createData={passportAPI.create}
      updateData={passportAPI.update}
      deleteData={passportAPI.delete}
      columns={columns}
      renderFormFields={renderFormFields}
      defaultFormValues={{
        document_name: '',
        document_number: '',
        valid_from: '',
        valid_to: '',
      }}
      zodSchema={null}
    />
  );
}
