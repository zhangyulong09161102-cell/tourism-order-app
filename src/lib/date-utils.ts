// 星期几中文
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

// 格式化日期
export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// 格式化日期显示（带星期几）
export function formatDateWithWeekday(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr + 'T00:00:00');
  const weekday = WEEKDAYS[date.getDay()];
  return `${dateStr} ${weekday}`;
}

// 获取星期几
export function getWeekday(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr + 'T00:00:00');
  return WEEKDAYS[date.getDay()];
}

// 今天
export function getToday(): string {
  return formatDate(new Date());
}

// 明天
export function getTomorrow(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return formatDate(date);
}

// 后天
export function getDayAfterTomorrow(): string {
  const date = new Date();
  date.setDate(date.getDate() + 2);
  return formatDate(date);
}

// 未来N天
export function getFutureDays(n: number): string[] {
  const dates: string[] = [];
  for (let i = 0; i < n; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    dates.push(formatDate(date));
  }
  return dates;
}

// 判断是否是今天
export function isToday(dateStr: string): boolean {
  return dateStr === getToday();
}

// 判断是否是明天
export function isTomorrow(dateStr: string): boolean {
  return dateStr === getTomorrow();
}

// 判断是否是后天
export function isDayAfterTomorrow(dateStr: string): boolean {
  return dateStr === getDayAfterTomorrow();
}

// 判断日期是否在范围内
export function isDateInRange(dateStr: string, start: string, end: string): boolean {
  return dateStr >= start && dateStr <= end;
}

// 判断日期是否早于今天
export function isDateBeforeToday(dateStr: string): boolean {
  return dateStr < getToday();
}

// 判断日期是否是过去
export function isPastDate(dateStr: string): boolean {
  return isDateBeforeToday(dateStr);
}

// 解析相对日期
export function parseRelativeDate(text: string): string | null {
  const lowerText = text.toLowerCase();
  
  if (lowerText.includes('今天') || lowerText === 'today') {
    return getToday();
  }
  
  if (lowerText.includes('明天') || lowerText === 'tomorrow') {
    return getTomorrow();
  }
  
  if (lowerText.includes('后天') || lowerText === 'day after tomorrow') {
    return getDayAfterTomorrow();
  }
  
  return null;
}

// 解析日期字符串
export function parseDate(dateStr: string): string | null {
  // 先尝试相对日期
  const relativeDate = parseRelativeDate(dateStr);
  if (relativeDate) return relativeDate;
  
  // 尝试各种格式
  const patterns = [
    // YYYY-MM-DD
    /^(\d{4})-(\d{1,2})-(\d{1,2})$/,
    // YYYY/MM/DD
    /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/,
    // MM-DD 或 MM.DD 或 M-DD
    /^(\d{1,2})[-.](\d{1,2})$/,
    // M月D日
    /^(\d{1,2})月(\d{1,2})日?$/,
    // D号
    /^(\d{1,2})[号日]/,
  ];
  
  const currentYear = new Date().getFullYear();
  
  for (const pattern of patterns) {
    const match = dateStr.match(pattern);
    if (match) {
      let year: number, month: number, day: number;
      
      if (match.length === 4) {
        // YYYY-MM-DD 或 YYYY/MM/DD
        year = parseInt(match[1]);
        month = parseInt(match[2]);
        day = parseInt(match[3]);
      } else if (match.length === 3) {
        // MM-DD 或 M月D日
        year = currentYear;
        month = parseInt(match[1]);
        day = parseInt(match[2]);
      } else {
        // D号
        year = currentYear;
        month = new Date().getMonth() + 1;
        day = parseInt(match[1]);
      }
      
      // 验证日期有效性
      const date = new Date(year, month - 1, day);
      if (date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) {
        return formatDate(date);
      }
    }
  }
  
  return null;
}

// 解析时间字符串
export function parseTime(timeStr: string): string | null {
  const patterns = [
    // HH:mm
    /^(\d{1,2}):(\d{2})$/,
    // H点m分
    /^(\d{1,2})点(\d{0,2})分?$/,
    // H:m
    /^(\d{1,2})[时:：](\d{0,2})$/,
  ];
  
  for (const pattern of patterns) {
    const match = timeStr.match(pattern);
    if (match) {
      let hour = parseInt(match[1]);
      let minute = match[2] ? parseInt(match[2].padEnd(2, '0')) : 0;
      
      if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
        return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
      }
    }
  }
  
  return null;
}

// 计算日期差
export function getDaysDifference(dateStr1: string, dateStr2: string): number {
  const date1 = new Date(dateStr1 + 'T00:00:00');
  const date2 = new Date(dateStr2 + 'T00:00:00');
  const diffTime = date2.getTime() - date1.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}
