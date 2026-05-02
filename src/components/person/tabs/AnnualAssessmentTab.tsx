import React from 'react';
import { SubTableManager } from '../SubTableManager';
import { formatDateToDisplay } from '@/utils/dateFormat';
import {
  getAnnualAssessmentsByPersonId,
  createAnnualAssessment,
  updateAnnualAssessment,
  deleteAnnualAssessment,
} from '@/db/api';
import { AnnualAssessment } from '@/types/types';
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useDictionary } from '@/hooks/useDictionary';

interface AnnualAssessmentTabProps {
  personId: string;
  idCard: string;
  personName: string;
}

export function AnnualAssessmentTab({ personId, idCard, personName }: AnnualAssessmentTabProps) {
  const { items: assessmentResults } = useDictionary('assessment_result');
  const columns = [
    { header: '考核年度', accessorKey: 'assessment_year' as const },
    { header: '考核结果', accessorKey: 'assessment_result' as const },
    { header: '备注', accessorKey: 'remarks' as const },
  ];

  const renderFormFields = (form: any) => (
    <div className="grid grid-cols-2 gap-4">
      <FormField
        control={form.control}
        name="assessment_year"
        render={({ field }) => (
          <FormItem>
            <FormLabel>考核年度</FormLabel>
            <FormControl>
              <Input
                placeholder="例如: 2025"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="assessment_result"
        render={({ field }) => (
          <FormItem>
            <FormLabel>考核结果</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="选择考核结果" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {assessmentResults.map((result) => (
                  <SelectItem key={result.id} value={result.value}>{result.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      <div className="col-span-2">
        <FormField
          control={form.control}
          name="remarks"
          render={({ field }) => (
            <FormItem>
              <FormLabel>备注</FormLabel>
              <FormControl>
                <Input placeholder="输入备注信息" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );

  return (
    <SubTableManager
      title="年度考核"
      tableName="annual_assessment"
      sheetName="年度考核"
      personId={personId}
      idCard={idCard}
      personName={personName}
      fetchData={getAnnualAssessmentsByPersonId}
      createData={createAnnualAssessment}
      updateData={updateAnnualAssessment}
      deleteData={deleteAnnualAssessment}
      columns={columns}
      renderFormFields={renderFormFields}
      defaultFormValues={{
        assessment_year: new Date().getFullYear().toString(),
        assessment_result: '合格',
        remarks: '',
      }}
      zodSchema={null}
    />
  );
}
