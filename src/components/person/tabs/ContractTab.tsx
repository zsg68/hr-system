import { SubTableManager } from '../SubTableManager';
import {
  getContractsByPersonId,
  createContract,
  updateContract,
  deleteContract,
} from '@/db/api';
import { Contract, ContractStatus } from '@/types/types';
import { formatDateToDisplay } from '@/utils/dateFormat';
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

interface ContractTabProps {
  personId: string;
  idCard: string;
  personName: string;
}

export function ContractTab({ personId, idCard, personName }: ContractTabProps) {
  const { items: contractStatuses } = useDictionary('contract_status');
  const columns = [
    { header: '合同类型', accessorKey: 'contract_type' as const },
    { header: '合同编号', accessorKey: 'contract_number' as const },
    { header: '起止时间', accessorKey: 'start_date' as const, cell: (val: any, row: any) => `${formatDateToDisplay(val, 'xxxx.xx.xx')} ~ ${formatDateToDisplay(row.end_date, 'xxxx.xx.xx')}` },
    { header: '签约单位', accessorKey: 'contract_company' as const },
    { header: '状态', accessorKey: 'contract_status' as const },
  ];

  const renderFormFields = (form: any) => (
    <div className="grid grid-cols-2 gap-4">
      <FormField
        control={form.control}
        name="contract_type"
        render={({ field }) => (
          <FormItem>
            <FormLabel>合同类型</FormLabel>
            <FormControl>
              <Input placeholder="如：固定期限、无固定期限" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="contract_number"
        render={({ field }) => (
          <FormItem>
            <FormLabel>合同编号</FormLabel>
            <FormControl>
              <Input placeholder="输入合同编号" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="contract_company"
        render={({ field }) => (
          <FormItem>
            <FormLabel>签约单位</FormLabel>
            <FormControl>
              <Input placeholder="签约单位全称" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="contract_status"
        render={({ field }) => (
          <FormItem>
            <FormLabel>状态</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="选择合同状态" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {contractStatuses.map((status) => (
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
        name="start_date"
        render={({ field }) => (
          <FormItem>
            <FormLabel>开始日期</FormLabel>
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
        name="end_date"
        render={({ field }) => (
          <FormItem>
            <FormLabel>结束日期</FormLabel>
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
        name="contract_period"
        render={({ field }) => (
          <FormItem>
            <FormLabel>合同期限（年）</FormLabel>
            <FormControl>
              <Input
                type="number"
                {...field}
                onChange={(e) => field.onChange(parseInt(e.target.value))}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="probation_months"
        render={({ field }) => (
          <FormItem>
            <FormLabel>试用期（月）</FormLabel>
            <FormControl>
              <Input
                type="number"
                {...field}
                onChange={(e) => field.onChange(parseInt(e.target.value))}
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
      title="合同信息"
      tableName="contract"
      sheetName="合同信息"
      personId={personId}
      idCard={idCard}
      personName={personName}
      fetchData={getContractsByPersonId}
      createData={createContract}
      updateData={updateContract}
      deleteData={deleteContract}
      columns={columns}
      renderFormFields={renderFormFields}
      defaultFormValues={{
        contract_type: '固定期限',
        contract_number: '',
        contract_company: '',
        contract_status: '生效中',
        start_date: '',
        end_date: '',
        contract_period: 3,
        probation_months: 6,
      }}
      zodSchema={null}
    />
  );
}
