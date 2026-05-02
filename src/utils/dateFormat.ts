/**
 * 日期格式转换工具函数
 */

// 将数据库日期格式（YYYY-MM-DD）转换为显示格式
export function formatDateToDisplay(date: string | Date | null | undefined, format: 'xxxx.xx' | 'xxxx/x/x' | 'xxxx.xx.xx' | 'xxxx' | 'xxxx-xx-xx xx:xx:xx' = 'xxxx.xx'): string {
  if (!date) return '';
  
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(dateObj.getTime())) return String(date);
  
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  
  if (format === 'xxxx-xx-xx xx:xx:xx') {
    const hours = String(dateObj.getHours()).padStart(2, '0');
    const minutes = String(dateObj.getMinutes()).padStart(2, '0');
    const seconds = String(dateObj.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  if (format === 'xxxx') {
    return `${year}`;
  }
  
  if (format === 'xxxx/x/x') {
    return `${year}/${parseInt(month)}/${parseInt(day)}`;
  }
  
  if (format === 'xxxx.xx.xx') {
    return `${year}.${month}.${day}`;
  }
  
  return `${year}.${month}`;
}

  // 将显示格式转换为数据库日期格式（YYYY-MM-DD）
  export function parseDateFromDisplay(dateStr: string | null | undefined): string {
    if (!dateStr) return '';
    const str = String(dateStr).trim();
    if (str === '/') return '';
    
    // 处理 xxxx.xx 格式
    if (/^\d{4}\.(0[1-9]|1[0-2]|\d)$/.test(str)) {
      const [year, month] = str.split('.');
      return `${year}-${month.padStart(2, '0')}-01`;
    }
    
    // 处理 xxxx/x/x 或 xxxx.xx.xx 格式
    if (/^\d{4}[\/\.]\d{1,2}[\/\.]\d{1,2}$/.test(str)) {
      const parts = str.split(/[\/\.]/);
      const [year, month, day] = parts;
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    
    // 处理 xxxx-xx-xx 格式
    if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(str)) {
      const parts = str.split('-');
      return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
    }
    
    const date = new Date(str);
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }
  
    return '';
  }

// 将日期范围格式化为简历格式（xxxx.xx--xxxx.xx）
export function formatDateRange(startDate: string | Date, endDate?: string | Date | null): string {
  const start = formatDateToDisplay(startDate);
  const end = endDate ? formatDateToDisplay(endDate) : '至今';
  return `${start}--${end}`;
}

// 验证日期格式
export function validateDateFormat(dateStr: string, format?: 'xxxx.xx' | 'xxxx/x/x' | 'xxxx.xx.xx'): boolean {
  if (!dateStr) return false;
  const str = String(dateStr).trim();
  
  if (format === 'xxxx.xx') {
    return /^\d{4}\.(0[1-9]|1[0-2])$/.test(str);
  }
  
  if (format === 'xxxx/x/x') {
    return /^\d{4}\/\d{1,2}\/\d{1,2}$/.test(str) || str === '/';
  }
  
  if (format === 'xxxx.xx.xx') {
    return /^\d{4}\.\d{2}\.\d{2}$/.test(str);
  }

  return /^\d{4}\.\d{1,2}$/.test(str) || /^\d{4}\/\d{1,2}\/\d{1,2}$/.test(str) || /^\d{4}-\d{1,2}-\d{1,2}$/.test(str);
}

// 计算年龄
export function calculateAge(birthDate: string | Date): number {
  const birth = typeof birthDate === 'string' ? new Date(birthDate) : birthDate;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  
  return age;
}

// 计算工作月数
export function calculateWorkMonths(startDate: string | Date, endDate?: string | Date | null): number {
  const start = typeof startDate === 'string' ? new Date(startDate) : startDate;
  const end = endDate ? (typeof endDate === 'string' ? new Date(endDate) : endDate) : new Date();
  
  const yearDiff = end.getFullYear() - start.getFullYear();
  const monthDiff = end.getMonth() - start.getMonth();
  
  return yearDiff * 12 + monthDiff;
}
