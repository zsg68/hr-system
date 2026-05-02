import React from 'react';
import { SubTableManager } from '../SubTableManager';
import { formatDateToDisplay } from '@/utils/dateFormat';
import {
  getRewardPunishmentsByPersonId,
  createRewardPunishment,
  updateRewardPunishment,
  deleteRewardPunishment,
} from '@/db/api';
import { RewardPunishment, RewardPunishmentType } from '@/types/types';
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

import { useDictionary } from '@/hooks/useDictionary';

interface RewardPunishmentTabProps {
  personId: string;
  idCard: string;
  personName: string;
}

export function RewardPunishmentTab({ personId, idCard, personName }: RewardPunishmentTabProps) {
  const { items: rpTypes } = useDictionary('rp_type');
  const columns = [
    { header: '被奖励/追究的时间', accessorKey: 'rp_date' as const, cell: (val: any) => formatDateToDisplay(val, 'xxxx.xx') },
    { header: '类型', accessorKey: 'rp_type' as const },
    { header: '被奖励/追究的事项', accessorKey: 'rp_item' as const },
  ];

  const renderFormFields = (form: any) => (
    <div className="grid grid-cols-2 gap-4">
      <FormField
        control={form.control}
        name="rp_date"
        render={({ field }) => (
          <FormItem>
            <FormLabel>被奖励/追究的时间</FormLabel>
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
        name="rp_type"
        render={({ field }) => (
          <FormItem>
            <FormLabel>类型</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="选择类型" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {rpTypes.map((type) => (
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
        name="rp_item"
        render={({ field }) => (
          <FormItem className="col-span-2">
            <FormLabel>被奖励/追究的事项</FormLabel>
            <FormControl>
              <Input placeholder="输入被奖励/追究的事项及说明" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );

  return (
    <SubTableManager
      title="奖惩情况"
      tableName="reward_punishment"
      sheetName="奖惩情况"
      personId={personId}
      idCard={idCard}
      personName={personName}
      fetchData={getRewardPunishmentsByPersonId}
      createData={createRewardPunishment}
      updateData={updateRewardPunishment}
      deleteData={deleteRewardPunishment}
      columns={columns}
      renderFormFields={renderFormFields}
      defaultFormValues={{
        rp_date: '',
        rp_type: '奖励',
        rp_item: '',
      }}
      zodSchema={null}
    />
  );
}
