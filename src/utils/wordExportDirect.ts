import PizZip from 'pizzip';
import { saveAs } from 'file-saver';
import { Person, Education, WorkExperience, WorkSubExperience, FamilyMember, RewardPunishment, AnnualAssessment, ProfessionalTitle, PositionChange } from '@/types/types';
import { generateResume } from './resumeGenerator';
import { formatDateToDisplay, calculateAge } from './dateFormat';

/**
 * 直接操作 Word XML 填充干部任免审批表
 * 适用于静态表格模板（非 Docxtemplater 占位符模板）
 * @param saveFile 是否直接保存文件，false 时返回 Blob
 */
export async function exportCadreFormDirect(
  person: Person,
  educations: Education[],
  workExperiences: WorkExperience[],
  subExperiences: WorkSubExperience[],
  familyMembers: FamilyMember[],
  rewards: RewardPunishment[],
  assessments: AnnualAssessment[],
  professionalTitles: ProfessionalTitle[] = [],
  proposedPosition: string = '',
  proposedRemoval: string = '',
  saveFile: boolean = true,
  positionChanges: PositionChange[] = [],
  qualifications: any[] = []
): Promise<Blob | boolean> {
  try {
    const templateUrl = 'https://miaoda-conversation-file.cdn.bcebos.com/user-2bnygw3q81kw/20260415/file-az4t17fphj42.docx';
    const response = await fetch(templateUrl);
    const content = await response.arrayBuffer();
    
    const zip = new PizZip(content);
    let xmlContent = zip.file('word/document.xml')?.asText();
    
    if (!xmlContent) {
      throw new Error('无法读取模板文件');
    }

    // 动态提取任现职时间和任同职级时间
    let currentPositionDate = person.current_position_date || '';
    let sameLevelDate = person.same_level_date || '';

    if (person.current_position) {
      // 优先从异动记录找
      const posChanges = [...positionChanges]
        .filter(c => c.to_position === person.current_position && c.change_date)
        .sort((a, b) => (b.change_date || '').localeCompare(a.change_date || ''));
      
      if (posChanges.length > 0) {
        currentPositionDate = posChanges[0].change_date || '';
      } else {
        // 其次从工作经历找
        const workExps = [...workExperiences]
          .filter(w => w.position === person.current_position && w.start_date)
          .sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''));
        if (workExps.length > 0) {
          currentPositionDate = workExps[0].start_date || '';
        }
      }
    }

    if (person.current_level) {
      const levelChanges = [...positionChanges]
        .filter(c => c.to_level === person.current_level && c.change_date)
        .sort((a, b) => (b.change_date || '').localeCompare(a.change_date || ''));
      
      if (levelChanges.length > 0) {
        sameLevelDate = levelChanges[0].change_date || '';
      }
    }

    // 准备数据
    const resumeStr = generateResume(person, educations, workExperiences, subExperiences);
    const age = person.birth_date ? calculateAge(person.birth_date) : '';
    const birthDateWithAge = person.birth_date ? `${formatDateToDisplay(person.birth_date)}（${age}岁）` : '/';
    
    const rewardsStr = rewards.length > 0 
      ? rewards.map(r => `${formatDateToDisplay(r.rp_date || '', 'xxxx.xx')} ${r.rp_item || ''}`).join('\n')
      : '无';
      
    const assessmentStr = assessments.length > 0
      ? assessments.slice(0, 3).map(a => `${formatDateToDisplay(a.assessment_year || '', 'xxxx')}年度考核结果为${a.assessment_result || ''}`).join('；')
      : '无';
    
    const ft_edu_obj = educations.find(e => e.is_first_education) || educations.find(e => e.education_type === '全日制');
    const ft_edu = ft_edu_obj ? `${ft_edu_obj.education_level || ''}${ft_edu_obj.degree && ft_edu_obj.degree !== '无' ? ft_edu_obj.degree : ''}` : '';
    const ft_school = ft_edu_obj ? `${ft_edu_obj.school || ''} ${ft_edu_obj.major || ''}`.trim() : '';
    
    const pt_edu_obj = educations.find(e => e.education_type !== '全日制' && e.is_highest_education) || educations.find(e => e.education_type !== '全日制');
    const pt_edu = pt_edu_obj ? `${pt_edu_obj.education_level || ''}${pt_edu_obj.degree && pt_edu_obj.degree !== '无' ? pt_edu_obj.degree : ''}` : '';
    const pt_school = pt_edu_obj ? `${pt_edu_obj.school || ''} ${pt_edu_obj.major || ''}`.trim() : '';
    
    const partyDate = person.party_join_date ? formatDateToDisplay(person.party_join_date, 'xxxx/x/x') : '';

    const titleStr = professionalTitles.length > 0 
      ? professionalTitles.map(t => t.title_name).filter(Boolean).join('、')
      : '';
    const expertiseStr = qualifications.length > 0
      ? qualifications.map(q => q.name || q.certificate_name).filter(Boolean).join('、')
      : '';

    // 定义字段映射（标签文本 -> 填充值）
    const fieldMappings: Record<string, string> = {
      '姓名': person.name,
      '性别': person.gender || '/',
      '出生年月': birthDateWithAge,
      '民族': person.ethnicity || '/',
      '籍贯': person.native_place || '/',
      '出生地': person.native_place || '/',
      '入党时间': partyDate,
      '参加工作时间': formatDateToDisplay(person.work_start_date || ''),
      '任现职时间': formatDateToDisplay(currentPositionDate || ''),
      '任同职级时间': formatDateToDisplay(sameLevelDate || ''),
      '健康状况': '健康',
      '专业技术职务': titleStr,
      '熟悉专业有何专长': expertiseStr,
      '现任职务': person.current_position || '',
      '拟任职务': proposedPosition,
      '拟免职务': proposedRemoval,
      '简历': resumeStr,
      '奖惩情况': rewardsStr,
      '年度考核结果': assessmentStr,
      '奖惩': rewardsStr,
      '考核': assessmentStr,
      '年度考核': assessmentStr,
      '奖惩情况及年度考核结果': `${rewardsStr}\n\n${assessmentStr}`,
      '奖惩及年度考核': `${rewardsStr}\n\n${assessmentStr}`,
      '任免理由': ''
    };

    // 辅助函数：提取单元格文本内容
    const getCellPlainText = (tcXml: string) => {
      // 移除所有 XML 标签
      // 注意：w:p 标签代表换行，但在匹配标签时我们只需要纯文字
      return tcXml.replace(/<[^>]+>/g, '').trim();
    };

    // 辅助填充函数：完全重建单元格，保留属性并插入新内容
        // 辅助填充函数：完全重建单元格，保留属性并插入新内容
    function createUpdatedCell(cellXml: string, value: string | undefined | null, fontSize: number = 22, align: string = 'center', fontFamily: string = '', lineSpacing: number = 0): string {
      const safeValue = value === undefined || value === null ? '' : String(value);
      
      const tcPrMatch = cellXml.match(/<w:tcPr[^>]*>.*?<\/w:tcPr>/s);
      const tcPr = tcPrMatch ? tcPrMatch[0] : '';
      
      const escapedValue = safeValue
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
      
      // 去重逻辑：如果传入的 value 包含完全相同的连续行，进行去重
      const rawLines = escapedValue.split('\n').filter(line => line.trim());
      const uniqueLines: string[] = [];
      rawLines.forEach(line => {
        if (uniqueLines.length === 0 || uniqueLines[uniqueLines.length - 1] !== line) {
          uniqueLines.push(line);
        }
      });

      const fontXml = fontFamily ? `<w:rFonts w:ascii="${fontFamily}" w:hAnsi="${fontFamily}" w:eastAsia="${fontFamily}" w:hint="eastAsia"/>` : `<w:rFonts w:hint="eastAsia"/>`;
      const spacingXml = lineSpacing ? `<w:spacing w:line="${lineSpacing}" w:lineRule="exact"/>` : '';

      const paragraphs = uniqueLines.length > 0 
        ? uniqueLines.map(line => 
            `<w:p><w:pPr>${spacingXml}<w:jc w:val="${align}"/><w:rPr><w:sz w:val="${fontSize}"/><w:szCs w:val="${fontSize}"/></w:rPr></w:pPr><w:r><w:rPr>${fontXml}<w:sz w:val="${fontSize}"/><w:szCs w:val="${fontSize}"/></w:rPr><w:t xml:space="preserve">${line}</w:t></w:r></w:p>`
          ).join('')
        : `<w:p><w:pPr>${spacingXml}<w:jc w:val="${align}"/><w:rPr><w:sz w:val="${fontSize}"/><w:szCs w:val="${fontSize}"/></w:rPr></w:pPr><w:r><w:rPr>${fontXml}<w:sz w:val="${fontSize}"/><w:szCs w:val="${fontSize}"/></w:rPr><w:t xml:space="preserve"></w:t></w:r></w:p>`;
      
      return `<w:tc>${tcPr}${paragraphs}</w:tc>`;
    }

    // 1. 拆分文档结构
    const tableRegex = /<w:tbl[^>]*>.*?<\/w:tbl>/gs;
    const allTableMatches = Array.from(xmlContent.matchAll(tableRegex));
    
    if (allTableMatches.length === 0) {
      throw new Error('文档中未找到表格');
    }

    // 初始化结果 XML
    let finalXml = '';
    let lastDocIndex = 0;

    // --- 处理文档中的表格 ---
    let currentLastIndex = 0;
    let finalDocumentXml = '';

    for (let tableIdx = 0; tableIdx < allTableMatches.length; tableIdx++) {
      const tableMatch = allTableMatches[tableIdx];
      const tableXml = tableMatch[0];
      
      // 拼入表格前的内容
      finalDocumentXml += xmlContent.substring(currentLastIndex, tableMatch.index);
      
      const tablePlainText = getCellPlainText(tableXml).replace(/[\s\n\r]+/g, '');
      
      // 检测是否为家庭成员表格 (包含 '关系' 或 '称谓' 且包含 '姓名'，且带有家庭成员特征词)
      const isFamilyTable = (tablePlainText.includes('关系') || tablePlainText.includes('称谓')) && 
                           tablePlainText.includes('姓名') && 
                           (tablePlainText.includes('主要成员') || tablePlainText.includes('社会关系') || tablePlainText.includes('政治面貌'));

      if (isFamilyTable) {
        // --- 处理家庭成员表格 ---
        const rows = tableXml.match(/<w:tr[^>]*>.*?<\/w:tr>/gs) || [];
        const updatedFamilyRows = [...rows];
        
        // 尝试定位标题行，识别各列对应的索引
        let dataStartRow = -1;
        let colIndices = { relationship: -1, name: -1, birth: -1, politics: -1, job: -1 };

        for (let r = 0; r < Math.min(rows.length, 10); r++) {
          const rowXml = rows[r];
          const rowCells = rowXml.match(/<w:tc[^>]*>.*?<\/w:tc>/gs) || [];
          let foundCount = 0;
          
          // 在寻找标题行的同时，如果该行不在标题行之后，尝试进行普通字段匹配（针对奖惩、考核等）
          if (dataStartRow === -1) {
            const processedRowCells = [...rowCells];
            const filledIndices = new Set<number>();
            let rowModified = false;

            for (let i = 0; i < processedRowCells.length - 1; i++) {
              const currentCellText = getCellPlainText(processedRowCells[i]).replace(/[\s\n\r]+/g, '');
              if (!currentCellText) continue;

              // 关键修复：如果在标题行中扫描到普通标签，必须确保它不是家属表的列标题
              // 比如避开单独的"姓名"、"出生年月"等可能作为列标题出现的单元格
              const isPotentialFamilyHeader = 
                (currentCellText === '姓名' || currentCellText === '称谓' || currentCellText === '关系' || 
                 currentCellText === '出生年月' || currentCellText === '政治面貌' || 
                 currentCellText.includes('单位') || currentCellText.includes('职务'));
              
              if (isPotentialFamilyHeader) continue;

              for (const [label, value] of Object.entries(fieldMappings)) {
                const normalizedLabel = label.replace(/\s+/g, '');
                let isMatch = currentCellText === normalizedLabel || currentCellText === normalizedLabel + ':' || currentCellText === normalizedLabel + '：';
                
                if (!isMatch && normalizedLabel.length >= 2) {
                  const isShortLabel = normalizedLabel.length <= 3;
                  const isCellTextValid = isShortLabel ? currentCellText.length <= 10 : currentCellText.length <= 25;
                  if (isCellTextValid && currentCellText.includes(normalizedLabel)) {
                    isMatch = true;
                  } else if (normalizedLabel.length >= 4 && Math.abs(currentCellText.length - normalizedLabel.length) <= 4) {
                    let matchCount = 0;
                    for (const char of normalizedLabel) {
                      if (currentCellText.includes(char)) matchCount++;
                    }
                    if (matchCount >= normalizedLabel.length - 1) isMatch = true;
                  }
                }

                if (isMatch) {
                  // 排除干扰
                  if (label === '姓名' && (tableIdx !== 0 || currentCellText.includes('称谓') || currentCellText.includes('关系'))) continue;
                  
                  const nextIdx = i + 1;
                  if (nextIdx < processedRowCells.length && !filledIndices.has(nextIdx)) {
                    if (label.includes('奖惩') || label.includes('考核')) {
                      const contentLen = value.length;
                      let fontSize = 22;
                      if (contentLen > 800) fontSize = 18;
                      else if (contentLen > 500) fontSize = 20;
                      processedRowCells[nextIdx] = createUpdatedCell(processedRowCells[nextIdx], value, fontSize, 'left', '宋体', 320);
                    } else {
                      processedRowCells[nextIdx] = createUpdatedCell(processedRowCells[nextIdx], value);
                    }
                    filledIndices.add(nextIdx);
                    rowModified = true;
                    break;
                  }
                }
              }
            }

            if (rowModified) {
              let reconstructedRow = '';
              let currentPos = 0;
              for (let j = 0; j < rowCells.length; j++) {
                const oldCell = rowCells[j];
                const idx = rowXml.indexOf(oldCell, currentPos);
                if (idx !== -1) {
                  reconstructedRow += rowXml.substring(currentPos, idx) + processedRowCells[j];
                  currentPos = idx + oldCell.length;
                }
              }
              reconstructedRow += rowXml.substring(currentPos);
              updatedFamilyRows[r] = reconstructedRow;
            }
          }

          rowCells.forEach((cellXml, cIdx) => {
            const cellText = getCellPlainText(cellXml).replace(/[\s\n\r]+/g, '');
            // 使用独立判断而非 else if，避免一个单元格包含多个关键词时只识别第一个
            if (cellText === '称谓' || cellText === '关系') { 
              colIndices.relationship = cIdx; 
              foundCount++; 
            }
            if (cellText === '姓名') { 
              colIndices.name = cIdx; 
              foundCount++; 
            }
            if (cellText.includes('出生年月') && !cellText.includes('姓名')) { 
              colIndices.birth = cIdx; 
            }
            if (cellText.includes('政治面貌')) { 
              colIndices.politics = cIdx; 
            }
            if ((cellText.includes('单位') || cellText.includes('职务')) && !cellText.includes('姓名') && !cellText.includes('出生')) { 
              colIndices.job = cIdx; 
            }
          });
          
          if (foundCount >= 2) {
            dataStartRow = r + 1;
            break; // 找到标题行后立即退出，避免后续行覆盖列索引
          }
        }
        
        if (dataStartRow !== -1) {
          familyMembers.slice(0, 8).forEach((member, i) => {
            const rowIndex = dataStartRow + i;
            if (rowIndex >= updatedFamilyRows.length) return;
            
            const rowXml = rows[rowIndex];
            const rowCells = rowXml.match(/<w:tc[^>]*>.*?<\/w:tc>/gs) || [];
            if (rowCells.length < 2) return;
            
            const updatedCells = [...rowCells];
            
            if (colIndices.relationship !== -1 && colIndices.relationship < updatedCells.length) 
              updatedCells[colIndices.relationship] = createUpdatedCell(updatedCells[colIndices.relationship], member.relationship || '', 20, 'center');
            if (colIndices.name !== -1 && colIndices.name < updatedCells.length) 
              updatedCells[colIndices.name] = createUpdatedCell(updatedCells[colIndices.name], member.member_name, 20, 'center');
            if (colIndices.birth !== -1 && colIndices.birth < updatedCells.length) 
              updatedCells[colIndices.birth] = createUpdatedCell(updatedCells[colIndices.birth], member.birth_date ? formatDateToDisplay(member.birth_date, 'xxxx.xx') : '', 20, 'center');
            if (colIndices.politics !== -1 && colIndices.politics < updatedCells.length) 
              updatedCells[colIndices.politics] = createUpdatedCell(updatedCells[colIndices.politics], member.political_status || '', 20, 'center');
            if (colIndices.job !== -1 && colIndices.job < updatedCells.length) {
              const jobVal = `${member.work_or_study_unit || ''}${member.position ? ' ' + member.position : ''}`;
              updatedCells[colIndices.job] = createUpdatedCell(updatedCells[colIndices.job], jobVal, 20, 'center');
            }
            
            // 重构行
            let reconstructedRow = '';
            let currentPos = 0;
            for (let j = 0; j < rowCells.length; j++) {
              const oldCell = rowCells[j];
              const idx = rowXml.indexOf(oldCell, currentPos);
              if (idx !== -1) {
                reconstructedRow += rowXml.substring(currentPos, idx) + updatedCells[j];
                currentPos = idx + oldCell.length;
              }
            }
            reconstructedRow += rowXml.substring(currentPos);
            updatedFamilyRows[rowIndex] = reconstructedRow;
          });
          
          // 重构表格
          let reconstructedSecondTable = '';
          let currentRowPos = 0;
          for (let i = 0; i < rows.length; i++) {
            const oldRow = rows[i];
            const idx = tableXml.indexOf(oldRow, currentRowPos);
            if (idx !== -1) {
              reconstructedSecondTable += tableXml.substring(currentRowPos, idx) + updatedFamilyRows[i];
              currentRowPos = idx + oldRow.length;
            }
          }
          reconstructedSecondTable += tableXml.substring(currentRowPos);
          finalDocumentXml += reconstructedSecondTable;
        } else {
          // 如果没找到起始行，则原样拼回
          finalDocumentXml += tableXml;
        }
      } else {
        // --- 处理普通表格 (基本信息、奖惩、考核等) ---
        const cells = tableXml.match(/<w:tc[^>]*>.*?<\/w:tc>/gs) || [];
        const processedCells = [...cells];
        const filledIndices = new Set<number>();

        for (let i = 0; i < processedCells.length - 1; i++) {
          const currentCellText = getCellPlainText(processedCells[i]).replace(/[\s\n\r]+/g, '');
          if (!currentCellText) continue;

          // 普通匹配
          for (const [label, value] of Object.entries(fieldMappings)) {
            const normalizedLabel = label.replace(/\s+/g, '');
            
            // 改进匹配逻辑：精确匹配，或长标签包含匹配
            let isMatch = currentCellText === normalizedLabel || currentCellText === normalizedLabel + ':' || currentCellText === normalizedLabel + '：';
            
            if (!isMatch && normalizedLabel.length >= 2) {
              // 进一步放宽：有些单元格可能包含不可见字符或换行，导致长度略大
              const isShortLabel = normalizedLabel.length <= 3;
              const isCellTextValid = isShortLabel ? currentCellText.length <= 10 : currentCellText.length <= 25;

              if (isCellTextValid && currentCellText.includes(normalizedLabel)) {
                isMatch = true;
              } else if (normalizedLabel.length >= 4 && Math.abs(currentCellText.length - normalizedLabel.length) <= 5) {
                // 针对竖排乱序提取的情况：长度接近且字符集重合
                let matchCount = 0;
                for (const char of normalizedLabel) {
                  if (currentCellText.includes(char)) matchCount++;
                }
                // 只要匹配了绝大部分字符，就认为匹配成功（针对可能的错别字或提取误差）
                if (matchCount >= normalizedLabel.length - 1) isMatch = true;
              }
            }

            if (isMatch) {
              // 排除干扰
              if (label === '姓名' && (tableIdx !== 0 || currentCellText.includes('毕业') || currentCellText.includes('系') || currentCellText.includes('称谓') || currentCellText.includes('关系'))) continue;
              if (label === '健康状况' && (currentCellText.includes('简历') || currentCellText.length > 10)) continue;
              
              const nextIdx = i + 1;
              if (nextIdx < processedCells.length && !filledIndices.has(nextIdx)) {
                if (label === '简历') {
                  // 简历字段：根据内容长度动态调整字号
                  const resumeLen = value.length;
                  let fontSize = 24; // 小四
                  if (resumeLen > 1200) fontSize = 18;
                  else if (resumeLen > 900) fontSize = 20;
                  else if (resumeLen > 600) fontSize = 22;
                  processedCells[nextIdx] = createUpdatedCell(processedCells[nextIdx], value, fontSize, 'left', '宋体', 360);
                } else if (label.includes('奖惩') || label.includes('考核')) {
                  // 奖惩情况或年度考核结果
                  const contentLen = value.length;
                  let fontSize = 22; // 五号
                  if (contentLen > 800) fontSize = 18;
                  else if (contentLen > 500) fontSize = 20;
                  processedCells[nextIdx] = createUpdatedCell(processedCells[nextIdx], value, fontSize, 'left', '宋体', 320);
                } else {
                  processedCells[nextIdx] = createUpdatedCell(processedCells[nextIdx], value);
                }
                filledIndices.add(nextIdx);
                break;
              }
            }
          }

          // 出生年月 (特殊逻辑，通常在第一个表格且 cellText 包含 '岁' 或 ')' )
          if (tableIdx === 0 && currentCellText.includes('出生年月')) {
             if (!filledIndices.has(i + 1)) {
               processedCells[i + 1] = createUpdatedCell(processedCells[i + 1], fieldMappings['出生年月']);
               filledIndices.add(i + 1);
             }
          }

          // 教育经历 (通常在第一个表格)
          if (tableIdx === 0) {
            if (currentCellText.includes('全日制教育') && !filledIndices.has(i + 1)) {
              processedCells[i + 1] = createUpdatedCell(processedCells[i + 1], ft_edu);
              filledIndices.add(i + 1);
            }
            if (currentCellText.includes('毕业院校系及专业') && !filledIndices.has(i + 1)) {
              processedCells[i + 1] = createUpdatedCell(processedCells[i + 1], ft_school);
              filledIndices.add(i + 1);
            }
            if (currentCellText.includes('在职教育') && !filledIndices.has(i + 1)) {
              processedCells[i + 1] = createUpdatedCell(processedCells[i + 1], pt_edu);
              filledIndices.add(i + 1);
              if (i + 3 < processedCells.length && !filledIndices.has(i + 3)) {
                processedCells[i + 3] = createUpdatedCell(processedCells[i + 3], pt_school);
                filledIndices.add(i + 3);
              }
            }
          }
        }
        
        // 重构表格
        let reconstructedTable = '';
        let currentCellPos = 0;
        for (let i = 0; i < cells.length; i++) {
          const oldCell = cells[i];
          const index = tableXml.indexOf(oldCell, currentCellPos);
          if (index !== -1) {
            reconstructedTable += tableXml.substring(currentCellPos, index) + processedCells[i];
            currentCellPos = index + oldCell.length;
          }
        }
        reconstructedTable += tableXml.substring(currentCellPos);
        finalDocumentXml += reconstructedTable;
      }
      
      currentLastIndex = tableMatch.index + tableXml.length;
    }

    // 拼入剩余部分
    finalDocumentXml += xmlContent.substring(currentLastIndex);
    
    zip.file('word/document.xml', finalDocumentXml);

    const out = zip.generate({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }) as Blob;
    
    if (saveFile) {
      saveAs(out, `${person.name}_干部任免审批表.docx`);
      return true;
    } else {
      return out;
    }
  } catch (error) {
    console.error('导出Word失败:', error);
    throw new Error('导出Word文档失败，请稍后重试');
  }
}

/**
 * 直接操作 Word XML 填充基本情况登记表
 * @param saveFile 是否直接保存文件，false 时返回 Blob
 */
export async function exportBasicFormDirect(
  person: Person,
  educations: Education[],
  workExperiences: WorkExperience[],
  subExperiences: WorkSubExperience[],
  familyMembers: FamilyMember[],
  rewards: RewardPunishment[],
  assessments: AnnualAssessment[],
  professionalTitles: any[] = [],
  saveFile: boolean = true,
  positionChanges: PositionChange[] = [],
  qualifications: any[] = []
): Promise<Blob | boolean> {
  try {
    const templateUrl = 'https://miaoda-conversation-file.cdn.bcebos.com/user-2bnygw3q81kw/conv-az4v2v98v9xc/20260415/file-az51gmet1af4.docx';
    const response = await fetch(templateUrl);
    const content = await response.arrayBuffer();
    
    const zip = new PizZip(content);
    let xmlContent = zip.file('word/document.xml')?.asText();
    
    if (!xmlContent) {
      throw new Error('无法读取模板文件');
    }

    // 动态提取任现职时间和任同职级时间
    let currentPositionDate = person.current_position_date || '';
    let sameLevelDate = person.same_level_date || '';

    if (person.current_position) {
      // 优先从异动记录找
      const posChanges = [...positionChanges]
        .filter(c => c.to_position === person.current_position && c.change_date)
        .sort((a, b) => (b.change_date || '').localeCompare(a.change_date || ''));
      
      if (posChanges.length > 0) {
        currentPositionDate = posChanges[0].change_date || '';
      } else {
        // 其次从工作经历找
        const workExps = [...workExperiences]
          .filter(w => w.position === person.current_position && w.start_date)
          .sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''));
        if (workExps.length > 0) {
          currentPositionDate = workExps[0].start_date || '';
        }
      }
    }

    if (person.current_level) {
      const levelChanges = [...positionChanges]
        .filter(c => c.to_level === person.current_level && c.change_date)
        .sort((a, b) => (b.change_date || '').localeCompare(a.change_date || ''));
      
      if (levelChanges.length > 0) {
        sameLevelDate = levelChanges[0].change_date || '';
      }
    }

    // 准备数据
    const resumeStr = generateResume(person, educations, workExperiences, subExperiences);
    const age = person.birth_date ? calculateAge(person.birth_date) : '';
    const birthDateWithAge = person.birth_date ? `${formatDateToDisplay(person.birth_date)}（${age}岁）` : '/';
    const partyDate = person.party_join_date ? formatDateToDisplay(person.party_join_date, 'xxxx/x/x') : '';
    
    const rewardsStr = rewards.length > 0 
      ? rewards.map(r => `${formatDateToDisplay(r.rp_date || '', 'xxxx.xx')} ${r.rp_item || ''}`).join('\n')
      : '无';
      
    const assessmentStr = assessments.length > 0
      ? assessments.slice(0, 3).map(a => `${formatDateToDisplay(a.assessment_year || '', 'xxxx')}年度考核结果为${a.assessment_result || ''}`).join('；')
      : '无';

    // 获取最新工作经历
    const latestWork = workExperiences.length > 0 
      ? [...workExperiences].filter(w => w.start_date).sort((a, b) => new Date(b.start_date!).getTime() - new Date(a.start_date!).getTime())[0]
      : null;
    const latestWorkStr = latestWork ? `${latestWork.company || ''} ${latestWork.position || ''}` : '';

    // 职称信息
    const titleStr = professionalTitles.length > 0
      ? professionalTitles.map(t => `${t.title_name || ''}(${t.title_level || ''})`).join('、')
      : '';
    const expertiseStr = qualifications.length > 0
      ? qualifications.map(q => q.name || q.certificate_name).filter(Boolean).join('、')
      : '';

    // 获取全日制和在职教育
    const ft_edu_obj = educations.find(e => e.is_first_education) || educations.find(e => e.education_type === '全日制');
    const ft_edu = ft_edu_obj ? `${ft_edu_obj.education_level || ''}${ft_edu_obj.degree && ft_edu_obj.degree !== '无' ? ft_edu_obj.degree : ''}` : '';
    const ft_school = ft_edu_obj ? `${ft_edu_obj.school || ''} ${ft_edu_obj.major || ''}`.trim() : '';
    
    const pt_edu_obj = educations.find(e => e.education_type !== '全日制' && e.is_highest_education) || educations.find(e => e.education_type !== '全日制');
    const pt_edu = pt_edu_obj ? `${pt_edu_obj.education_level || ''}${pt_edu_obj.degree && pt_edu_obj.degree !== '无' ? pt_edu_obj.degree : ''}` : '';
    const pt_school = pt_edu_obj ? `${pt_edu_obj.school || ''} ${pt_edu_obj.major || ''}`.trim() : '';

    const fieldMappings: Record<string, string> = {
      '姓名': person.name,
      '姓 名': person.name,
      '性别': person.gender || '/',
      '性 别': person.gender || '/',
      '出生年月': birthDateWithAge,
      '出生年月（岁）': birthDateWithAge,
      '出生年月(岁)': birthDateWithAge,
      '民族': person.ethnicity || '/',
      '民 族': person.ethnicity || '/',
      '籍贯': person.native_place || '/',
      '籍 贯': person.native_place || '/',
      '身份证号': person.id_card,
      '政治面貌': person.political_status || '/',
      '入党时间': partyDate,
      '参加工作时间': formatDateToDisplay(person.work_start_date || ''),
      '任现职时间': formatDateToDisplay(currentPositionDate || ''),
      '任同职级时间': formatDateToDisplay(sameLevelDate || ''),
      '健康状况': '健康',
      '现任职务': person.current_position || '',
      '工作单位': person.company_name || '',
      '所在部门': person.department || '',
      '职级': person.current_level || '',
      '身份编制': person.identity_type || '',
      '工资银行卡号': person.salary_bank_card || '',
      '车牌号': person.vehicle_plate || '',
      '移动电话': person.mobile_phone || '',
      '邮箱': person.email || '',
      '户籍地址': person.household_address || '',
      '常住地址': person.residence_address || '',
      '紧急联系人': person.emergency_contact || '',
      '联系电话': person.emergency_phone || '',
      '职称': titleStr,
      '专业特长': expertiseStr,
      '职称及专业特长': `${titleStr}${titleStr && expertiseStr ? '、' : ''}${expertiseStr}`,
      '最新工作经历': latestWorkStr,
      '全日制教育': ft_edu,
      '在职教育': pt_edu,
      '简历': resumeStr,
      '奖惩情况': rewardsStr,
      '年度考核结果': assessmentStr,
      '奖惩情况及年度考核结果': `${rewardsStr}\n\n${assessmentStr}`
    };

    const getCellPlainText = (tcXml: string) => tcXml.replace(/<[^>]+>/g, '').trim();

    function createUpdatedCell(cellXml: string, value: string, fontSize: number = 22, align: string = 'center', fontFamily: string = '', lineSpacing: number = 0): string {
      if (value === undefined || value === null) value = '';
      const tcPrMatch = cellXml.match(/<w:tcPr[^>]*>.*?<\/w:tcPr>/s);
      const tcPr = tcPrMatch ? tcPrMatch[0] : '';
      
      const escapedValue = String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
      
      const rawLines = escapedValue.split('\n').filter(line => line.trim());
      
      const fontXml = fontFamily ? `<w:rFonts w:ascii="${fontFamily}" w:hAnsi="${fontFamily}" w:eastAsia="${fontFamily}" w:hint="eastAsia"/>` : `<w:rFonts w:hint="eastAsia"/>`;
      const spacingXml = lineSpacing ? `<w:spacing w:line="${lineSpacing}" w:lineRule="exact"/>` : '';

      const paragraphs = rawLines.map(line => 
        `<w:p><w:pPr>${spacingXml}<w:jc w:val="${align}"/><w:rPr><w:sz w:val="${fontSize}"/><w:szCs w:val="${fontSize}"/></w:rPr></w:pPr><w:r><w:rPr>${fontXml}<w:sz w:val="${fontSize}"/><w:szCs w:val="${fontSize}"/></w:rPr><w:t xml:space="preserve">${line}</w:t></w:r></w:p>`
      ).join('');
      
      const newContent = paragraphs || `<w:p><w:pPr>${spacingXml}<w:jc w:val="${align}"/><w:rPr><w:sz w:val="${fontSize}"/><w:szCs w:val="${fontSize}"/></w:rPr></w:pPr><w:r><w:rPr>${fontXml}<w:sz w:val="${fontSize}"/><w:szCs w:val="${fontSize}"/></w:rPr><w:t xml:space="preserve"></w:t></w:r></w:p>`;
      
      return `<w:tc>${tcPr}${newContent}</w:tc>`;
    }

    const tableRegex = /<w:tbl[^>]*>.*?<\/w:tbl>/gs;
    const allTableMatches = Array.from(xmlContent.matchAll(tableRegex));
    if (allTableMatches.length === 0) throw new Error('文档中未找到表格');

    // --- 处理文档中的表格 ---
    let currentLastIndex = 0;
    let finalDocumentXml = '';

    for (let tableIdx = 0; tableIdx < allTableMatches.length; tableIdx++) {
      const tableMatch = allTableMatches[tableIdx];
      const tableXml = tableMatch[0];
      
      // 拼入表格前的内容
      finalDocumentXml += xmlContent.substring(currentLastIndex, tableMatch.index);
      
      const tablePlainText = getCellPlainText(tableXml).replace(/[\s\n\r]+/g, '');
      
      // 检测是否为家庭成员表格
      const isFamilyTable = (tablePlainText.includes('关系') || tablePlainText.includes('称谓')) && 
                           tablePlainText.includes('姓名') && 
                           (tablePlainText.includes('主要成员') || tablePlainText.includes('社会关系') || tablePlainText.includes('政治面貌'));

      if (isFamilyTable) {
        // --- 处理家庭成员表格 ---
        const rows = tableXml.match(/<w:tr[^>]*>.*?<\/w:tr>/gs) || [];
        const updatedFamilyRows = [...rows];
        
        let dataStartRow = -1;
        let colIndices = { relationship: -1, name: -1, birth: -1, politics: -1, job: -1 };

        for (let r = 0; r < Math.min(rows.length, 10); r++) {
          const rowXml = rows[r];
          const rowCells = rowXml.match(/<w:tc[^>]*>.*?<\/w:tc>/gs) || [];
          let foundCount = 0;
          
          // 在寻找标题行的同时，也尝试填充基础字段（如果这一行有匹配标签的话）
          const processedRowCells = [...rowCells];
          const filledIndices = new Set<number>();
          let rowModified = false;

          // 识别列标题，仅当这一行包含"称谓"或"关系"时才判定为家庭表标题行
          const rowText = getCellPlainText(rowXml).replace(/[\s\n\r]+/g, '');
          const isHeaderRow = rowText.includes('称谓') || rowText.includes('关系');

          for (let i = 0; i < processedRowCells.length; i++) {
            const currentCellXml = processedRowCells[i];
            const currentCellText = getCellPlainText(currentCellXml).replace(/[\s\n\r]+/g, '');
            if (!currentCellText) continue;

            // 如果是标题行，则识别列索引，不进行内容填充
            if (isHeaderRow) {
                if (currentCellText === '称谓' || currentCellText === '关系') { colIndices.relationship = i; foundCount++; }
                if (currentCellText === '姓名') { colIndices.name = i; foundCount++; }
                if (currentCellText.includes('出生年月') && !currentCellText.includes('姓名')) { colIndices.birth = i; }
                if (currentCellText.includes('政治面貌')) { colIndices.politics = i; }
                if ((currentCellText.includes('单位') || currentCellText.includes('职务')) && !currentCellText.includes('姓名') && !currentCellText.includes('出生')) { colIndices.job = i; }
                continue;
            }

            // 尝试常规字段匹配填充 (仅当后面还有单元格时)
            if (i < processedRowCells.length - 1) {
                for (const [label, value] of Object.entries(fieldMappings)) {
                  const normalizedLabel = label.replace(/\s+/g, '');
                  const isMatch = currentCellText === normalizedLabel || 
                                 currentCellText === normalizedLabel + ':' || 
                                 currentCellText === normalizedLabel + '：' ||
                                 (normalizedLabel.length >= 2 && currentCellText.includes(normalizedLabel));
    
                  if (isMatch) {
                    const nextIdx = i + 1;
                    if (nextIdx < processedRowCells.length && !filledIndices.has(nextIdx)) {
                        if (label === '简历' || label === '奖惩情况' || label.includes('奖惩') || label.includes('考核')) {
                            const contentLen = value.length;
                            let fontSize = 20;
                            if (contentLen > 1000) fontSize = 16;
                            else if (contentLen > 500) fontSize = 18;
                            processedRowCells[nextIdx] = createUpdatedCell(processedRowCells[nextIdx], value, fontSize, 'left', '仿宋', 300);
                        } else {
                            processedRowCells[nextIdx] = createUpdatedCell(processedRowCells[nextIdx], value);
                        }
                        filledIndices.add(nextIdx);
                        rowModified = true;
    
                        // 特殊处理：如果是教育经历，顺便在同一行寻找并填充学校
                        if (normalizedLabel === '全日制教育' || normalizedLabel === '在职教育') {
                            const schoolVal = normalizedLabel === '全日制教育' ? ft_school : pt_school;
                            for (let k = nextIdx + 1; k < processedRowCells.length; k++) {
                                const kText = getCellPlainText(processedRowCells[k]).replace(/\s+/g, '');
                                if (kText.includes('毕业院校') || kText.includes('系及专业')) {
                                    if (k + 1 < processedRowCells.length && !filledIndices.has(k + 1)) {
                                        processedRowCells[k + 1] = createUpdatedCell(processedRowCells[k + 1], schoolVal);
                                        filledIndices.add(k + 1);
                                    }
                                    break;
                                }
                            }
                        }
                        break;
                    }
                  }
                }
            }
          }

          if (rowModified) {
            let reconstructedRow = '';
            let currentPos = 0;
            for (let j = 0; j < rowCells.length; j++) {
              const oldCell = rowCells[j];
              const idx = rowXml.indexOf(oldCell, currentPos);
              if (idx !== -1) {
                reconstructedRow += rowXml.substring(currentPos, idx) + processedRowCells[j];
                currentPos = idx + oldCell.length;
              }
            }
            reconstructedRow += rowXml.substring(currentPos);
            updatedFamilyRows[r] = reconstructedRow;
          }

          if (foundCount >= 2 && dataStartRow === -1) {
            dataStartRow = r + 1;
          }
        }
        
        if (dataStartRow !== -1) {
          familyMembers.slice(0, 10).forEach((member, i) => {
            const rowIndex = dataStartRow + i;
            if (rowIndex >= updatedFamilyRows.length) return;
            
            const rowXml = rows[rowIndex];
            const rowCells = rowXml.match(/<w:tc[^>]*>.*?<\/w:tc>/gs) || [];
            if (rowCells.length < 2) return;
            
            const updatedCells = [...rowCells];
            
            if (colIndices.relationship !== -1 && colIndices.relationship < updatedCells.length) 
              updatedCells[colIndices.relationship] = createUpdatedCell(updatedCells[colIndices.relationship], member.relationship || '', 20, 'center');
            if (colIndices.name !== -1 && colIndices.name < updatedCells.length) 
              updatedCells[colIndices.name] = createUpdatedCell(updatedCells[colIndices.name], member.member_name, 20, 'center');
            if (colIndices.birth !== -1 && colIndices.birth < updatedCells.length) 
              updatedCells[colIndices.birth] = createUpdatedCell(updatedCells[colIndices.birth], member.birth_date ? formatDateToDisplay(member.birth_date, 'xxxx.xx') : '', 20, 'center');
            if (colIndices.politics !== -1 && colIndices.politics < updatedCells.length) 
              updatedCells[colIndices.politics] = createUpdatedCell(updatedCells[colIndices.politics], member.political_status || '', 20, 'center');
            if (colIndices.job !== -1 && colIndices.job < updatedCells.length) {
              const jobStr = `${member.work_or_study_unit || ''}${member.position ? ' ' + member.position : ''}`;
              updatedCells[colIndices.job] = createUpdatedCell(updatedCells[colIndices.job], jobStr, 18, 'center');
            }
            
            let reconstructedRow = '';
            let currentPos = 0;
            for (let j = 0; j < rowCells.length; j++) {
              const oldCell = rowCells[j];
              const idx = rowXml.indexOf(oldCell, currentPos);
              if (idx !== -1) {
                reconstructedRow += rowXml.substring(currentPos, idx) + updatedCells[j];
                currentPos = idx + oldCell.length;
              }
            }
            reconstructedRow += rowXml.substring(currentPos);
            updatedFamilyRows[rowIndex] = reconstructedRow;
          });
        }

        let reconstructedTable = '';
        let currentRowPos = 0;
        for (let i = 0; i < rows.length; i++) {
          const oldRow = rows[i];
          const idx = tableXml.indexOf(oldRow, currentRowPos);
          if (idx !== -1) {
            reconstructedTable += tableXml.substring(currentRowPos, idx) + updatedFamilyRows[i];
            currentRowPos = idx + oldRow.length;
          }
        }
        reconstructedTable += tableXml.substring(currentRowPos);
        finalDocumentXml += reconstructedTable;
      } else {
        // --- 处理非家庭成员表格 (即主信息表格) ---
        const tableCells = tableXml.match(/<w:tc[^>]*>.*?<\/w:tc>/gs) || [];
        const processedCells = [...tableCells];
        const filledIndices = new Set<number>();

        for (let i = 0; i < processedCells.length; i++) {
          const currentCellText = getCellPlainText(processedCells[i]).replace(/[\s\n\r]+/g, '');
          if (!currentCellText) continue;

          // 匹配字段
          for (const [label, value] of Object.entries(fieldMappings)) {
            const normalizedLabel = label.replace(/\s+/g, '');
            if (currentCellText === normalizedLabel || (normalizedLabel.length >= 2 && currentCellText.includes(normalizedLabel))) {
              const nextIdx = i + 1;
              if (nextIdx < processedCells.length && !filledIndices.has(nextIdx)) {
                if (label === '简历' || label === '奖惩情况' || label.includes('奖惩') || label.includes('考核')) {
                  const contentLen = value.length;
                  let fontSize = 20;
                  if (contentLen > 1000) fontSize = 16;
                  else if (contentLen > 500) fontSize = 18;
                  processedCells[nextIdx] = createUpdatedCell(processedCells[nextIdx], value, fontSize, 'left', '仿宋', 300);
                } else {
                  processedCells[nextIdx] = createUpdatedCell(processedCells[nextIdx], value);
                }
                filledIndices.add(nextIdx);

                // 特殊处理：教育经历关联填充学校
                if (normalizedLabel === '全日制教育' || normalizedLabel === '在职教育') {
                    const schoolVal = normalizedLabel === '全日制教育' ? ft_school : pt_school;
                    for (let k = nextIdx + 1; k < Math.min(i + 10, processedCells.length); k++) {
                        const kText = getCellPlainText(processedCells[k]).replace(/\s+/g, '');
                        if (kText.includes('毕业院校') || kText.includes('系及专业')) {
                            if (k + 1 < processedCells.length && !filledIndices.has(k + 1)) {
                                processedCells[k + 1] = createUpdatedCell(processedCells[k + 1], schoolVal);
                                filledIndices.add(k + 1);
                            }
                            break;
                        }
                    }
                }
                break;
              }
            }
          }
        }

        let reconstructedTable = '';
        let currentCellPos = 0;
        for (let i = 0; i < tableCells.length; i++) {
          const oldCell = tableCells[i];
          const index = tableXml.indexOf(oldCell, currentCellPos);
          if (index !== -1) {
            reconstructedTable += tableXml.substring(currentCellPos, index) + processedCells[i];
            currentCellPos = index + oldCell.length;
          }
        }
        reconstructedTable += tableXml.substring(currentCellPos);
        finalDocumentXml += reconstructedTable;
      }
      
      currentLastIndex = tableMatch.index + tableXml.length;
    }

    finalDocumentXml += xmlContent.substring(currentLastIndex);
    zip.file('word/document.xml', finalDocumentXml);

    const out = zip.generate({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }) as Blob;
    
    if (saveFile) {
      saveAs(out, `${person.name}_基本情况登记表.docx`);
      return true;
    } else {
      return out;
    }
  } catch (error) {
    console.error('导出基本情况表失败:', error);
    throw new Error('导出失败，请重试');
  }
}
