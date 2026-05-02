/**
 * 身份证号工具类
 */

/**
 * 从身份证号获取出生日期
 * @param idCard 身份证号
 * @returns YYYY-MM-DD 格式的日期字符串，如果无效则返回空字符串
 */
export function getBirthDateFromIdCard(idCard: string): string {
  if (!idCard || (idCard.length !== 15 && idCard.length !== 18)) {
    return '';
  }

  let birthStr = '';
  if (idCard.length === 18) {
    birthStr = idCard.substring(6, 14); // YYYYMMDD
  } else if (idCard.length === 15) {
    birthStr = '19' + idCard.substring(6, 12); // YYMMDD -> 19YYMMDD
  }

  if (birthStr.length === 8) {
    const year = birthStr.substring(0, 4);
    const month = birthStr.substring(4, 6);
    const day = birthStr.substring(6, 8);
    return `${year}-${month}-${day}`;
  }

  return '';
}

/**
 * 从出生日期计算年龄
 * @param birthDate YYYY-MM-DD 格式的日期
 * @returns 年龄
 */
export function calculateAgeFromBirthDate(birthDate: string): number | undefined {
  if (!birthDate) return undefined;
  
  const birth = new Date(birthDate);
  if (isNaN(birth.getTime())) return undefined;

  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  
  return age >= 0 ? age : 0;
}
