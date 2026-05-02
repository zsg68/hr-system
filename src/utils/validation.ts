/**
 * 数据验证工具函数
 */

// 验证身份证号（18位）
export function validateIdCard(idCard: string): boolean {
  if (!idCard || idCard.length !== 18) {
    return false;
  }
  
  // 验证格式
  const pattern = /^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/;
  if (!pattern.test(idCard)) {
    return false;
  }
  
  // 验证校验码
  const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
  const checkCodes = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2'];
  
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    sum += Number.parseInt(idCard[i]) * weights[i];
  }
  
  const checkCode = checkCodes[sum % 11];
  return idCard[17].toUpperCase() === checkCode;
}

// 从身份证号提取出生日期
export function extractBirthDateFromIdCard(idCard: string): string | null {
  if (!validateIdCard(idCard)) {
    return null;
  }
  
  const year = idCard.substring(6, 10);
  const month = idCard.substring(10, 12);
  const day = idCard.substring(12, 14);
  
  return `${year}-${month}-${day}`;
}

// 从身份证号提取性别
export function extractGenderFromIdCard(idCard: string): '男' | '女' | null {
  if (!validateIdCard(idCard)) {
    return null;
  }
  
  const genderCode = Number.parseInt(idCard[16]);
  return genderCode % 2 === 0 ? '女' : '男';
}

// 验证手机号
export function validateMobilePhone(phone: string): boolean {
  if (!phone) return false;
  const pattern = /^1[3-9]\d{9}$/;
  return pattern.test(phone);
}

// 验证邮箱
export function validateEmail(email: string): boolean {
  if (!email) return false;
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return pattern.test(email);
}

// 脱敏身份证号（显示前6后4）
export function maskIdCard(idCard: string): string {
  if (!idCard || idCard.length !== 18) {
    return idCard;
  }
  return `${idCard.substring(0, 6)}********${idCard.substring(14)}`;
}

// 脱敏手机号（显示前3后4）
export function maskMobilePhone(phone: string): string {
  if (!phone || phone.length !== 11) {
    return phone;
  }
  return `${phone.substring(0, 3)}****${phone.substring(7)}`;
}

// 脱敏地址（只显示省市）
export function maskAddress(address: string): string {
  if (!address) return '';
  // 简单处理：只显示前10个字符
  if (address.length <= 10) {
    return address;
  }
  return `${address.substring(0, 10)}...`;
}
