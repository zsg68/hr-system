import React, { useEffect } from 'react';
import { SubTableManager } from '../SubTableManager';
import { formatDateToDisplay } from '@/utils/dateFormat';
import { getBirthDateFromIdCard, calculateAgeFromBirthDate } from '@/utils/idCard';
import {
  getFamilyMembersByPersonId,
  createFamilyMember,
  updateFamilyMember,
  deleteFamilyMember,
} from '@/db/api';
import { FamilyMember, PoliticalStatus } from '@/types/types';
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

interface FamilyMemberTabProps {
  personId: string;
  idCard: string;
  personName: string;
}

// 内部表单组件，用于处理逻辑
function FamilyMemberFormFields({ form, politicalStatuses }: { form: any, politicalStatuses: any[] }) {
  const memberIdCard = form.watch('member_id_card');

  useEffect(() => {
    if (memberIdCard && (memberIdCard.length === 15 || memberIdCard.length === 18)) {
      const birthDate = getBirthDateFromIdCard(memberIdCard);
      if (birthDate) {
        form.setValue('birth_date', birthDate);
        const age = calculateAgeFromBirthDate(birthDate);
        if (age !== undefined) {
          form.setValue('age', age);
        }
      }
    }
  }, [memberIdCard, form]);

  return (
    <div className="grid grid-cols-2 gap-4">
      <FormField
        control={form.control}
        name="relationship"
        render={({ field }) => (
          <FormItem>
            <FormLabel>关系</FormLabel>
            <FormControl>
              <Input placeholder="如：配偶、父亲、母亲" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="member_name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>姓名</FormLabel>
            <FormControl>
              <Input placeholder="成员姓名" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="member_id_card"
        render={({ field }) => (
          <FormItem>
            <FormLabel>身份证号</FormLabel>
            <FormControl>
              <Input placeholder="输入身份证号" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="birth_date"
        render={({ field }) => (
          <FormItem>
            <FormLabel>出生日期</FormLabel>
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
        name="age"
        render={({ field }) => (
          <FormItem>
            <FormLabel>年龄</FormLabel>
            <FormControl>
              <Input type="number" placeholder="年龄" {...field} value={field.value || ''} onChange={e => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="political_status"
        render={({ field }) => (
          <FormItem>
            <FormLabel>政治面貌</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="选择政治面貌" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {politicalStatuses.map((status) => (
                  <SelectItem key={status.id} value={status.value}>{status.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="mobile_phone"
        render={({ field }) => (
          <FormItem>
            <FormLabel>联系电话</FormLabel>
            <FormControl>
              <Input placeholder="输入联系电话" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="work_or_study_unit"
        render={({ field }) => (
          <FormItem className="col-span-2">
            <FormLabel>工作单位及部门</FormLabel>
            <FormControl>
              <Input placeholder="输入单位及部门全称" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="position"
        render={({ field }) => (
          <FormItem className="col-span-2">
            <FormLabel>职务</FormLabel>
            <FormControl>
              <Input placeholder="输入职务" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}

export function FamilyMemberTab({ personId, idCard, personName }: FamilyMemberTabProps) {
  const { items: politicalStatuses } = useDictionary('political_status');
  const columns = [
    { header: '关系', accessorKey: 'relationship' as const },
    { header: '姓名', accessorKey: 'member_name' as const },
    { header: '出生日期', accessorKey: 'birth_date' as const, cell: (val: any) => formatDateToDisplay(val, 'xxxx.xx') },
    { header: '年龄', accessorKey: 'age' as const },
    { header: '政治面貌', accessorKey: 'political_status' as const },
    { header: '工作单位及职务', accessorKey: 'work_or_study_unit' as const, cell: (val: any, row: any) => `${val || ''} ${row.position || ''}` },
  ];

  const renderFormFields = (form: any) => (
    <FamilyMemberFormFields form={form} politicalStatuses={politicalStatuses} />
  );

  return (
    <SubTableManager
      title="家庭成员及社会关系"
      tableName="family_member"
      sheetName="家庭成员"
      personId={personId}
      idCard={idCard}
      personName={personName}
      fetchData={getFamilyMembersByPersonId}
      createData={createFamilyMember}
      updateData={updateFamilyMember}
      deleteData={deleteFamilyMember}
      columns={columns}
      renderFormFields={renderFormFields}
      defaultFormValues={{
        relationship: '',
        member_name: '',
        member_id_card: '',
        birth_date: '',
        age: undefined,
        political_status: '群众',
        work_or_study_unit: '',
        position: '',
        mobile_phone: '',
      }}
      zodSchema={null}
    />
  );
}
