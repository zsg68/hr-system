import type { PersonQueryParams } from '@/types/types';

/**
 * 解析搜索关键词，支持自然语言查询，如 "2024年3月离职"
 */
export function parseSearchKeyword(keyword: string): Partial<PersonQueryParams> {
  if (!keyword) return {};
  
  const trimmed = keyword.trim();
  
  // 1. 匹配 "YYYY年M月离职" 或 "YYYY-MM离职" 或 "YYYY.MM离职"
  const dimissionRegex = /^(\d{4})[年.-](\d{1,2})月?离职$/;
  const match = trimmed.match(dimissionRegex);
  
  if (match) {
    const year = match[1];
    const month = match[2].padStart(2, '0');
    const lastDay = new Date(parseInt(year), parseInt(month), 0).getDate();
    return {
      person_status: '离职',
      dimission_date_start: `${year}-${month}-01`,
      dimission_date_end: `${year}-${month}-${lastDay}`,
      keyword: '' 
    };
  }
  
  // 2. 匹配 "YYYY年离职"
  const yearDimissionRegex = /^(\d{4})年?离职$/;
  const yearMatch = trimmed.match(yearDimissionRegex);
  if (yearMatch) {
    const year = yearMatch[1];
    return {
      person_status: '离职',
      dimission_date_start: `${year}-01-01`,
      dimission_date_end: `${year}-12-31`,
      keyword: ''
    };
  }

  // 3. 匹配 "YYYY年M月入职" (入职集团时间)
  const joinRegex = /^(\d{4})[年.-](\d{1,2})月?入职$/;
  const joinMatch = trimmed.match(joinRegex);
  if (joinMatch) {
    const year = joinMatch[1];
    const month = joinMatch[2].padStart(2, '0');
    const lastDay = new Date(parseInt(year), parseInt(month), 0).getDate();
    return {
      group_join_date_start: `${year}-${month}-01`,
      group_join_date_end: `${year}-${month}-${lastDay}`,
      keyword: ''
    };
  }

  // 4. 匹配 "YYYY年入职"
  const yearJoinRegex = /^(\d{4})年?入职$/;
  const yearJoinMatch = trimmed.match(yearJoinRegex);
  if (yearJoinMatch) {
    const year = yearJoinMatch[1];
    return {
      group_join_date_start: `${year}-01-01`,
      group_join_date_end: `${year}-12-31`,
      keyword: ''
    };
  }

  return {};
}
