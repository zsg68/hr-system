import { createClient } from 'npm:@supabase/supabase-js@2.42.0'
import * as XLSX from 'npm:xlsx@0.18.5'
import JSZip from 'https://esm.sh/jszip@3.10.1'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!)

const TABLE_NAME_MAP: Record<string, string> = {
  'person': '人员信息',
  'education': '教育经历',
  'work_experience': '工作经历',
  'work_sub_experience': '工作子表',
  'annual_assessment': '年度考核',
  'professional_title': '职称信息',
  'registration_qualification': '执业资格',
  'vocational_qualification': '职业资格',
  'passport': '因私护照',
  'reward_punishment': '奖惩记录',
  'family_member': '家庭成员',
  'parttime': '社会兼职',
  'contract': '劳动合同',
  'position_change': '职务变动',
  'entry_record': '入职记录',
  'dimission_record': '离职记录',
  'secondment_record': '借调记录',
  'salary_adjust': '调薪记录',
  'probation_evaluation': '试用期评估',
  'retirement_confirm': '退休确认',
  'personnel_change': '人事变动流水',
  'staffing_quota': '定编管理',
  'org_dept_overview': '组织架构',
  'org_dept_position': '岗位设置',
  'salary_budget': '薪酬预算',
  'salary_payment': '薪酬发放',
  'meeting_archive': '会议档案',
  'meeting_material': '会议材料',
  'meeting_execution': '会议决议',
  'kb_category': '知识库分类',
  'kb_document': '知识库文档',
  'kb_document_version': '知识库版本维护',
  'kb_permission': '知识库权限设置',
  'kb_attachment': '知识库附件记录',
  'dictionary_category': '字典分类',
  'dictionary_item': '字典数据项',
  'export_template': '导出报表模板',
  'profiles': '系统用户账户',
};

const COLUMN_NAME_MAP: Record<string, string> = {
  'id': 'ID',
  'name': '姓名',
  'person_id': '人员唯一标识',
  'created_at': '创建时间',
  'updated_at': '更新时间',
  'company_name': '公司名称',
  'department': '所属部门',
  'id_card': '身份证号',
  'mobile_phone': '联系电话',
  'gender': '性别',
  'birth_date': '出生日期',
  'native_place': '籍贯',
  'political_status': '政治面貌',
  'person_status': '人员当前状态',
  'current_level': '当前职级',
  'role': '系统角色',
  'title': '标题',
  'content': '主要内容',
  'description': '描述信息',
  'remarks': '备注说明',
  'status': '业务状态',
  'operator_name': '操作人',
  'backup_time': '数据备份时间',
  'backup_type': '备份分类',
  'file_size': '文件大小字节',
  'file_path': '存储路径',
  'ethnicity': '民族',
  'native_place': '籍贯',
  'household_address': '户籍地址',
  'residence_address': '居住地址',
  'work_start_date': '参加工作时间',
  'party_join_date': '入党时间',
  'current_position': '现任职务',
  'ft_edu': '全日制学历',
  'ft_school': '全日制毕业学校',
  'pt_edu': '在职学历',
  'pt_school': '在职毕业学校',
  'resume': '简历信息',
  'rewards': '奖惩情况描述',
  'assessment': '考核结果',
  'username': '登录账号',
  'full_name': '真实姓名',
  'archive_number': '档案编号',
  'meeting_name': '会议名称',
  'meeting_date': '会议日期',
  'location': '会议地点',
  'host': '主持人',
  'vote_result': '表决结果',
  'resolution_content': '决议内容',
  'issue_type': '议题类型',
  'participants': '参会人员',
  'reporters': '汇报人',
  'amount': '金额',
  'budget_year': '预算年度',
  'payment_date': '发放日期',
  'item_name': '项目名称',
  'category_name': '分类名称',
  'sort_order': '排序号',
  'is_active': '是否启用',
  'file_type': '文件类型',
  'file_url': '文件链接',
  'certificate_number': '证书编号',
  'obtain_date': '获取日期',
  'expire_date': '到期日期',
  'issue_authority': '颁发机构',
  'qualification_name': '资格名称',
  'major': '所学专业',
  'degree': '学位',
  'education_level': '学历层次',
  'school_name': '学校名称',
  'start_date': '开始日期',
  'end_date': '结束日期',
  'job_title': '职位名称',
  'company': '单位名称',
};

// 需要备份的核心业务表
const BACKUP_TABLES = [
  'person',
  'education',
  'work_experience',
  'work_sub_experience',
  'annual_assessment',
  'professional_title',
  'registration_qualification',
  'vocational_qualification',
  'passport',
  'reward_punishment',
  'family_member',
  'parttime',
  'contract',
  'position_change',
  'entry_record',
  'dimission_record',
  'secondment_record',
  'salary_adjust',
  'probation_evaluation',
  'retirement_confirm',
  'personnel_change',
  'staffing_quota',
  'org_dept_overview',
  'org_dept_position',
  'salary_budget',
  'salary_payment',
  'meeting_archive',
  'meeting_material',
  'meeting_execution',
  'kb_category',
  'kb_document',
  'kb_document_version',
  'kb_permission',
  'kb_attachment',
  'dictionary_category',
  'dictionary_item',
  'export_template',
  'profiles',
];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('Starting backup process...')
    const payload = await req.json().catch(() => ({}));
    console.log('Payload:', payload)
    const { 
      backup_type = '全员名册汇总', 
      operator_name = '系统自动生成', 
      operator_id = null,
      remarks = '全员名册自动备份',
      format = 'both' // 'excel', 'json', 'both'
    } = payload;

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const zip = new JSZip();

    // 1. 收集所有表数据并添加到 ZIP
    console.log('Collecting table data in parallel...')
    const allData: Record<string, any[]> = {};
    const jsonFolder = zip.folder("json_data");
    
    const fetchResults = await Promise.all(BACKUP_TABLES.map(async (tableName) => {
      const { data, error } = await supabase
        .from(tableName)
        .select('*');
      
      if (error) {
        console.error(`Error fetching ${tableName}:`, error.message)
        return { tableName, data: [], error };
      }
      return { tableName, data: data || [] };
    }));

    for (const { tableName, data } of fetchResults) {
      allData[tableName] = data;
      // 为每个表生成独立的 JSON 文件放入 ZIP
      const chineseName = TABLE_NAME_MAP[tableName] || tableName;
      jsonFolder?.file(`${chineseName}.json`, JSON.stringify(data, null, 2));
    }

    // 2. 生成 Excel 格式备份并添加到 ZIP
    console.log('Generating Excel workbook...')
    const workbook = XLSX.utils.book_new();
    for (const [tableName, tableData] of Object.entries(allData)) {
      if (tableData.length === 0) continue;
      
      const chineseTableName = TABLE_NAME_MAP[tableName] || tableName;
      const sheetName = chineseTableName.length > 31 ? chineseTableName.substring(0, 31) : chineseTableName;
      
      const mappedData = tableData.map(row => {
        const newRow: Record<string, any> = {};
        for (const [key, value] of Object.entries(row)) {
          const chineseKey = COLUMN_NAME_MAP[key] || key;
          newRow[chineseKey] = value;
        }
        return newRow;
      });

      const worksheet = XLSX.utils.json_to_sheet(mappedData);
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    }

    const excelBuffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
    zip.file(`全系统数据汇总_${timestamp}.xlsx`, excelBuffer);

    // 3. 生成 ZIP 文件
    console.log('Generating ZIP file...')
    const zipBuffer = await zip.generateAsync({ 
      type: "uint8array",
      compression: "STORE"
    });

    const zipFileName = `full_system_backup_${timestamp}.zip`;
    const zipFilePath = `full_backups/${zipFileName}`;

    // 4. 上传到存储
    console.log(`Uploading to storage: ${zipFilePath}...`)
    const { error: uploadError } = await supabase.storage
      .from('backups')
      .upload(zipFilePath, zipBuffer, {
        contentType: 'application/zip',
        upsert: true
      });

    if (uploadError) {
      console.error('Upload error:', uploadError.message)
      throw new Error(`ZIP upload failed: ${uploadError.message}`);
    }

    // 5. 记录到数据库
    console.log('Recording backup to database...')
    const { error: logError } = await supabase
      .from('backup_record')
      .insert({
        backup_time: new Date().toISOString(),
        backup_type,
        file_size: zipBuffer.length,
        file_path: zipFilePath,
        operator_id,
        operator_name,
        remarks: `${remarks} (ZIP 压缩格式, 包含 JSON 和 Excel)`
      });

    if (logError) {
      console.error('Log error:', logError.message)
      throw logError;
    }
    console.log('Backup completed successfully.')

    return new Response(JSON.stringify({ 
      success: true, 
      file: zipFilePath,
      size: zipBuffer.length
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Backup error:', err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
})
