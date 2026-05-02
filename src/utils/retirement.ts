import { addMonths, differenceInDays, format, parse, isValid, startOfMonth } from 'date-fns';

export interface RetirementInfo {
  birthDate: Date;
  gender: '男' | '女';
  originalRetirementAge: number;
  delayMonths: number;
  revisedRetirementDate: Date;
  revisedRetirementAgeStr: string;
  daysUntilRetirement: number;
  alertLevel: 0 | 1 | 2 | 3; // 0: No alert, 1: Red (<=30), 2: Yellow (<=90), 3: Blue (<=180)
}

export function calculateRetirement(idCard: string, genderInput?: string): RetirementInfo | null {
  if (!idCard || (idCard.length !== 15 && idCard.length !== 18)) return null;

  let birthDateStr = '';
  let gender: '男' | '女' = '男';

  if (idCard.length === 18) {
    birthDateStr = idCard.substring(6, 14);
    const genderDigit = parseInt(idCard.charAt(16));
    gender = genderDigit % 2 === 0 ? '女' : '男';
  } else {
    const yearPart = idCard.substring(6, 8);
    const currentYearShort = new Date().getFullYear() % 100;
    const fullYear = parseInt(yearPart) >= currentYearShort ? `19${yearPart}` : `20${yearPart}`;
    birthDateStr = `${fullYear}${idCard.substring(8, 12)}`;
    const genderDigit = parseInt(idCard.charAt(14));
    gender = genderDigit % 2 === 0 ? '女' : '男';
  }

  // If gender input is provided and different, log it (though we use ID card gender as per rules)
  if (genderInput && genderInput !== gender) {
    console.warn(`Gender mismatch for ID ${idCard}: Record says ${genderInput}, ID says ${gender}`);
  }

  const birthDate = parse(birthDateStr, 'yyyyMMdd', new Date());
  return getRetirementInfo(birthDate, gender);
}

export function getRetirementInfo(birthDate: Date, gender: '男' | '女'): RetirementInfo | null {
  if (!isValid(birthDate)) return null;

  const year = birthDate.getFullYear();
  const month = birthDate.getMonth() + 1;

  let delayMonths = 0;
  let originalRetirementAge = gender === '男' ? 60 : 50;

  if (gender === '男') {
    if (year > 1965 || (year === 1965 && month >= 1)) {
      const monthsSinceStart = (year - 1965) * 12 + (month - 1);
      delayMonths = Math.min(36, Math.floor(monthsSinceStart / 4) + 1);
    }
  } else {
    // Women (50 version)
    if (year > 1975 || (year === 1975 && month >= 1)) {
      const monthsSinceStart = (year - 1975) * 12 + (month - 1);
      delayMonths = Math.min(60, Math.floor(monthsSinceStart / 2) + 1);
    }
  }

  const originalRetirementDate = addMonths(birthDate, originalRetirementAge * 12);
  const revisedRetirementDate = startOfMonth(addMonths(originalRetirementDate, delayMonths));

  const totalRetirementMonths = originalRetirementAge * 12 + delayMonths;
  const revisedAgeYears = Math.floor(totalRetirementMonths / 12);
  const revisedAgeMonths = totalRetirementMonths % 12;
  const revisedRetirementAgeStr = revisedAgeMonths > 0 
    ? `${revisedAgeYears}岁${revisedAgeMonths}个月` 
    : `${revisedAgeYears}岁`;

  const today = new Date();
  const daysUntilRetirement = differenceInDays(revisedRetirementDate, today);

  let alertLevel: 0 | 1 | 2 | 3 = 0;
  if (daysUntilRetirement <= 30) alertLevel = 1;
  else if (daysUntilRetirement <= 90) alertLevel = 2;
  else if (daysUntilRetirement <= 180) alertLevel = 3;

  return {
    birthDate,
    gender,
    originalRetirementAge,
    delayMonths,
    revisedRetirementDate,
    revisedRetirementAgeStr,
    daysUntilRetirement,
    alertLevel
  };
}

export function getAlertLevelInfo(level: number) {
  switch (level) {
    case 1: return { label: '一级', color: 'text-red-600', bgColor: 'bg-red-50', borderColor: 'border-red-200', description: '紧急，立即启动退休流程' };
    case 2: return { label: '二级', color: 'text-amber-600', bgColor: 'bg-amber-50', borderColor: 'border-amber-200', description: '请开始准备交接' };
    case 3: return { label: '三级', color: 'text-blue-600', bgColor: 'bg-blue-50', borderColor: 'border-blue-200', description: '该员工半年内将退休' };
    default: return { label: '无', color: 'text-gray-600', bgColor: 'bg-gray-50', borderColor: 'border-gray-200', description: '' };
  }
}
