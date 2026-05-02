import { Person, Education, WorkExperience, WorkSubExperience, ResumeItem } from '@/types/types';
import { formatDateToDisplay } from './dateFormat';

/**
 * 干部简历生成算法
 * 严格按照组织部规则：
 * 1. 从教育经历中找出全日制最高学历作为起点。
 * 2. 合并后续教育经历和工作经历，按时间排序。
 * 3. 处理子经历（挂职、学习、借调），根据时间跨度放入括号内。
 */
export function generateResume(
  person: Person,
  educations: Education[],
  workExperiences: WorkExperience[],
  subExperiences: WorkSubExperience[]
): string {
  if (!person) return '';

  // 1. 寻找起点：优先全日制最高学历，其次任意学历，最后工作经历
  const fullTimeHighest = educations
    .filter(e => e.education_type === '全日制' && e.is_highest_education && e.start_date)
    .sort((a, b) => new Date(a.start_date!).getTime() - new Date(b.start_date!).getTime())[0];

  let startDate: Date | null = null;
  
  if (fullTimeHighest && fullTimeHighest.start_date) {
    startDate = new Date(fullTimeHighest.start_date);
  } else if (educations.filter(e => e.start_date).length > 0) {
    startDate = new Date(educations.filter(e => e.start_date).sort((a, b) => new Date(a.start_date!).getTime() - new Date(b.start_date!).getTime())[0].start_date!);
  } else if (workExperiences.filter(w => w.start_date).length > 0) {
    startDate = new Date(workExperiences.filter(w => w.start_date).sort((a, b) => new Date(a.start_date!).getTime() - new Date(b.start_date!).getTime())[0].start_date!);
  }

  if (!startDate) return '暂无简历数据';

  // 2. 收集所有主干经历
  const items: ResumeItem[] = [];

  // 添加教育经历
  educations.forEach(e => {
    if (e.start_date && new Date(e.start_date) >= startDate!) {
      items.push({
        start_date: e.start_date,
        end_date: e.end_date || '',
        content: `${e.school || ''}${e.major || ''}${e.education_level || ''}学习`,
        type: 'education'
      });
    }
  });

  // 添加工作经历
  workExperiences.forEach(w => {
    if (w.start_date && new Date(w.start_date) >= startDate!) {
      const content = `${w.company || ''}${w.position || ''}`;
      // 检查是否已存在完全相同的记录（防止主干经历重复）
      if (!items.find(item => item.content === content && item.start_date === w.start_date)) {
        items.push({
          start_date: w.start_date,
          end_date: w.end_date || new Date().toISOString().split('T')[0],
          content: content,
          type: 'work'
        });
      }
    }
  });

  // 按时间排序
  items.sort((a, b) => {
    const timeA = new Date(a.start_date || 0).getTime();
    const timeB = new Date(b.start_date || 0).getTime();
    if (timeA !== timeB) return timeA - timeB;
    return new Date(a.end_date || 0).getTime() - new Date(b.end_date || 0).getTime();
  });

  // 3. 处理子经历
  const result: string[] = [];
  const handledSubIds = new Set<string>();
  
  items.forEach((item, index) => {
    const itemStart = new Date(item.start_date);
    const itemEnd = new Date(item.end_date);
    
    // 查找属于当前时间段的子经历（完全包含）
    const innerSubs = subExperiences.filter(s => {
      const sStart = new Date(s.start_date);
      const sEnd = new Date(s.end_date);
      return sStart >= itemStart && sEnd <= itemEnd && !handledSubIds.has(s.id);
    });

    // 记录已处理的 ID
    innerSubs.forEach(s => handledSubIds.add(s.id));

    let resumeLine = `${formatDateToDisplay(item.start_date)}--${formatDateToDisplay(item.end_date)} ${item.content}`;

    // 添加内部子经历（其间：...）
    if (innerSubs.length > 0) {
      const subTexts = innerSubs.map(s => `${formatDateToDisplay(s.start_date)}--${formatDateToDisplay(s.end_date)} ${s.content}`);
      resumeLine += `（其间：${subTexts.join('；')}）`;
    }

    result.push(resumeLine);
  });

  // 添加未处理的（跨度较大的）经历
  const remainingSubs = subExperiences.filter(s => !handledSubIds.has(s.id));
  if (remainingSubs.length > 0) {
    remainingSubs.forEach(s => {
      result.push(`（${formatDateToDisplay(s.start_date)}--${formatDateToDisplay(s.end_date)} ${s.content}）`);
    });
  }

  return result.join('\n');
}
