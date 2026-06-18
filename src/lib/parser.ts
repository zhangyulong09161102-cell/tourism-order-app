import { ProductCategory, FulfillmentType, TravelMode, IdType } from './enums';
import { ParseResult, Tourist } from './types';
import { parseDate, parseTime, formatDateWithWeekday, getToday } from './date-utils';

// 特殊要求关键词
const REQUIREMENT_KEYWORDS = [
  { keywords: ['年轻向导', '年轻导游'], tag: '要求年轻向导' },
  { keywords: ['会拍照', '拍照'], tag: '要求会拍照' },
  { keywords: ['不跟小孩拼团', '不要小孩'], tag: '不跟小孩拼团' },
  { keywords: ['有老人', '老人'], tag: '有老人' },
  { keywords: ['有小孩', '小孩'], tag: '有小孩' },
  { keywords: ['走慢一点', '慢慢走'], tag: '走慢一点' },
  { keywords: ['不想人多', '人少'], tag: '不想人多' },
  { keywords: ['轻松路线', '轻松'], tag: '轻松路线' },
  { keywords: ['同龄人拼团', '同龄人'], tag: '同龄人拼团' },
  { keywords: ['需要拍照'], tag: '需要拍照' },
  { keywords: ['不接受太累', '不要太累', '不累'], tag: '不接受太累' },
];

// 独立团关键词
const INDEPENDENT_KEYWORDS = ['独立团', '自驾独立', '不拼团', '包车独立'];

// 产品名称到产品类型的映射
const PRODUCT_CATEGORY_MAP: Record<string, ProductCategory> = {
  '巴朵': ProductCategory.雨林徒步,
  '帕瓦老寨': ProductCategory.雨林徒步,
  '基诺山': ProductCategory.雨林徒步,
  '雨林徒步': ProductCategory.雨林徒步,
  '曼听公园': ProductCategory.景区门票,
  '野象谷': ProductCategory.景区门票,
  '中科院植物园': ProductCategory.景区门票,
  '景区门票': ProductCategory.景区门票,
  '一日游': ProductCategory.一日游,
  '套票': ProductCategory.套票,
};

// 解析订单文本
export function parseOrderText(text: string): ParseResult {
  const result: ParseResult = {
    productName: '',
    productCategory: null,
    fulfillmentType: FulfillmentType.需要报团,
    travelMode: null,
    groupType: '',
    useDate: null,
    useDateText: null,
    totalCount: null,
    contactPhone: null,
    contactName: null,
    tourists: [],
    hotelLocation: '',
    meetingLocation: '',
    departureTime: null,
    meetingTime: null,
    customerRequirements: '',
    requirementTags: [],
    note: '',
    rawText: text,
    warnings: [],
  };

  // 清理文本
  const cleanText = text.replace(/\s+/g, ' ').trim();
  const lines = text.split(/[\n,，]/).map(line => line.trim()).filter(Boolean);

  // 1. 解析产品名称
  for (const line of lines) {
    const lowerLine = line.toLowerCase();
    // 跳过包含关键词的行
    if (lowerLine.includes('日期') || lowerLine.includes('人数') || 
        lowerLine.includes('电话') || lowerLine.includes('身份证') ||
        lowerLine.includes('酒店') || lowerLine.includes('出发') ||
        lowerLine.includes('集合')) {
      continue;
    }
    
    // 匹配产品名称
    for (const [name, category] of Object.entries(PRODUCT_CATEGORY_MAP)) {
      if (line.includes(name)) {
        result.productName = name;
        result.productCategory = category;
        break;
      }
    }
    
    // 如果第一行不是关键词，认为是产品名称
    if (!result.productName && lines.indexOf(line) === 0) {
      result.productName = line;
      // 尝试识别产品类型
      for (const [name, category] of Object.entries(PRODUCT_CATEGORY_MAP)) {
        if (line.includes(name)) {
          result.productCategory = category;
          break;
        }
      }
    }
  }

  // 2. 解析团型信息
  for (const line of lines) {
    const lowerLine = line.toLowerCase();
    
    // 匹配拼团
    if (lowerLine.includes('拼团') || lowerLine.includes('拼6人团')) {
      result.groupType = '拼6人团';
      result.travelMode = TravelMode.拼团;
    }
    
    // 匹配小团
    if (lowerLine.includes('小团')) {
      result.groupType = '小团';
      result.travelMode = TravelMode.小团;
    }
    
    // 匹配独立团
    for (const keyword of INDEPENDENT_KEYWORDS) {
      if (lowerLine.includes(keyword)) {
        result.travelMode = TravelMode.独立团;
        const numMatch = line.match(/(\d+)人/);
        if (numMatch) {
          result.groupType = `${numMatch[1]}人独立团`;
        } else if (line.includes('自驾')) {
          result.groupType = '自驾独立';
          result.travelMode = TravelMode.独立自驾;
        } else {
          result.groupType = '独立团';
        }
        break;
      }
    }
    
    // 匹配成人票/儿童票
    if (lowerLine.includes('成人票')) {
      result.groupType = '成人票';
    }
    if (lowerLine.includes('儿童票')) {
      result.groupType = result.groupType ? `${result.groupType}+儿童票` : '儿童票';
    }
    
    // 匹配套票
    if (lowerLine.includes('套票')) {
      result.groupType = '套票';
    }
  }

  // 3. 解析日期（多种格式）
  for (const line of lines) {
    const lowerLine = line.toLowerCase();
    
    // 匹配"日期"、"出发"、"使用日期"等关键词
    if (lowerLine.includes('日期') || lowerLine.includes('出发') || lowerLine.includes('使用')) {
      const dateStr = extractDateValue(line);
      if (dateStr) {
        const parsed = parseDate(dateStr);
        if (parsed) {
          result.useDate = parsed;
          result.useDateText = formatDateWithWeekday(parsed);
          
          // 检查日期是否异常
          if (parsed < getToday()) {
            result.warnings.push(`日期 ${parsed} 早于今天，请手动确认`);
          }
        }
      }
    }
  }

  // 如果没找到日期，尝试从全文中查找日期格式
  if (!result.useDate) {
    // 匹配 "6月18号"、"6月18日"、"06-18"、"2024-06-18" 等格式
    const datePatterns = [
      /(\d{1,2})月(\d{1,2})[号日]/g,           // 6月18号
      /(\d{1,2})-(\d{1,2})/g,                   // 06-18
      /(\d{4})-(\d{1,2})-(\d{1,2})/g,           // 2024-06-18
      /(\d{4})\/(\d{1,2})\/(\d{1,2})/g,         // 2024/06/18
    ];
    
    for (const pattern of datePatterns) {
      const dateMatch = pattern.exec(text);
      if (dateMatch) {
        let dateStr = dateMatch[0];
        // 处理 "6月18号" 格式
        if (dateMatch.length === 3 && !dateMatch[3]) {
          const month = dateMatch[1];
          const day = dateMatch[2];
          const year = new Date().getFullYear();
          dateStr = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
        }
        const parsed = parseDate(dateStr);
        if (parsed) {
          result.useDate = parsed;
          result.useDateText = formatDateWithWeekday(parsed);
          if (parsed < getToday()) {
            result.warnings.push(`日期 ${parsed} 早于今天，请手动确认`);
          }
          break;
        }
      }
    }
  }

  // 4. 解析人数
  for (const line of lines) {
    if (line.includes('人数')) {
      const count = extractNumber(line);
      if (count) {
        result.totalCount = count;
      }
    }
  }

  // 5. 解析电话
  for (const line of lines) {
    if (line.includes('电话') || line.includes('手机')) {
      const phone = extractPhone(line);
      if (phone) {
        result.contactPhone = phone;
      }
    }
  }

  // 6. 解析游客信息（姓名+身份证）- 增强版
  // 匹配格式:
  // - 袁园420683198306010083 (姓名紧挨身份证)
  // - 袁园 420683198306010083 (空格分隔)
  // - 袁园｜420683198306010083 (竖线分隔)
  // - 袁园-420683198306010083 (横线分隔)
  // - 单独的身份证号
  
  // 身份证号正则（18位和15位）
  const ID_PATTERN = /(\d{17}[\dXx]|\d{15})/;
  
  // 先尝试匹配姓名+身份证的组合
  // 匹配：2-4个汉字 + 可选的分隔符 + 身份证号
  const combinedPattern = /([\u4e00-\u9fa5]{2,4})[\s｜|,\-–—:：·]*(\d{17}[\dXx]|\d{15})/gi;
  let match;
  while ((match = combinedPattern.exec(text)) !== null) {
    const name = match[1].trim();
    const idCard = match[2].trim().toUpperCase();
    if (!result.tourists.find(t => t.idNumber === idCard)) {
      result.tourists.push({
        id: generateId(),
        name,
        idType: IdType.身份证,
        idNumber: idCard,
      });
    }
  }

  // 再匹配单独的身份证号（可能姓名前后有空行或特殊字符）
  const idOnlyPattern = /(\d{17}[\dXx]|\d{15})/gi;
  let idMatch;
  while ((idMatch = idOnlyPattern.exec(text)) !== null) {
    const idCard = idMatch[1].trim().toUpperCase();
    // 检查是否已存在
    if (!result.tourists.find(t => t.idNumber === idCard)) {
      // 尝试从身份证号前后找姓名
      const start = Math.max(0, idMatch.index - 10);
      const end = Math.min(text.length, idMatch.index + idMatch[0].length + 10);
      const context = text.substring(start, end);
      
      // 查找姓名（2-4个汉字）
      const nameMatch = context.match(/([\u4e00-\u9fa5]{2,4})/);
      let name = nameMatch ? nameMatch[1].trim() : `游客${result.tourists.length + 1}`;
      
      // 过滤掉常见的非姓名词汇
      const skipWords = ['日期', '人数', '电话', '酒店', '集合', '出发', '地址', '备注', '订单', '联系', '确认', '姓名'];
      if (skipWords.some(w => name.includes(w))) {
        name = `游客${result.tourists.length + 1}`;
      }
      
      result.tourists.push({
        id: generateId(),
        name,
        idType: IdType.身份证,
        idNumber: idCard,
      });
    }
  }

  // 如果有姓名但没有身份证，尝试单独提取姓名
  const nameOnlyPattern = /([\u4e00-\u9fa5]{2,4})(?!\s*[\u4e00-\u9fa5])/g;
  let nameMatch2;
  while ((nameMatch2 = nameOnlyPattern.exec(text)) !== null) {
    const name = nameMatch2[1].trim();
    // 过滤掉常见词汇
    const skipWords = ['日期', '人数', '电话', '酒店', '集合', '出发', '地址', '备注', '订单', '联系', '确认', '姓名', '产品', '类型', '编号', '状态', '金额', '价格', '费用'];
    if (skipWords.some(w => name.includes(w))) continue;
    
    // 如果这个姓名还没有被添加到游客列表
    if (!result.tourists.find(t => t.name === name)) {
      // 检查后面是否有身份证
      const afterText = text.substring(nameMatch2.index + name.length, nameMatch2.index + name.length + 30);
      const hasIdAfter = ID_PATTERN.test(afterText);
      if (!hasIdAfter && result.tourists.length === 0) {
        // 只有在没有其他游客时才添加纯姓名
        result.tourists.push({
          id: generateId(),
          name,
          idType: IdType.身份证,
          idNumber: '',
        });
      }
    }
  }

  // 如果没找到人数但有游客，用游客数量
  if (!result.totalCount && result.tourists.length > 0) {
    result.totalCount = result.tourists.length;
  }

  // 7. 解析酒店位置
  let foundHotel = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes('酒店位置') || line.includes('酒店')) {
      foundHotel = true;
      // 取下一行作为位置
      if (i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        if (!nextLine.includes('日期') && !nextLine.includes('人数') && 
            !nextLine.includes('电话') && !nextLine.includes('身份证')) {
          result.hotelLocation = nextLine;
          continue;
        }
      }
      const location = extractLocationValue(line);
      if (location) {
        result.hotelLocation = location;
      }
    }
  }

  // 8. 解析出发时间
  for (const line of lines) {
    if (line.includes('出发时间') || line.includes('出发')) {
      const timeStr = extractTimeValue(line);
      if (timeStr) {
        const parsed = parseTime(timeStr);
        if (parsed) {
          result.departureTime = parsed;
        }
      }
    }
    if (line.includes('集合时间') || line.includes('集合')) {
      const timeStr = extractTimeValue(line);
      if (timeStr) {
        const parsed = parseTime(timeStr);
        if (parsed) {
          result.meetingTime = parsed;
        }
      }
    }
  }

  // 9. 解析客户特殊要求
  for (const line of lines) {
    for (const { keywords, tag } of REQUIREMENT_KEYWORDS) {
      for (const keyword of keywords) {
        if (line.includes(keyword) && !result.requirementTags.includes(tag)) {
          result.requirementTags.push(tag);
          if (result.customerRequirements) {
            result.customerRequirements += '；' + tag;
          } else {
            result.customerRequirements = tag;
          }
        }
      }
    }
  }

  // 10. 添加警告
  if (!result.productName) {
    result.warnings.push('未识别到产品名称');
  }
  if (!result.useDate) {
    result.warnings.push('未识别到日期');
  }
  if (!result.totalCount) {
    result.warnings.push('未识别到人数');
  }
  if (!result.contactPhone) {
    result.warnings.push('未识别到联系电话');
  }
  if (result.tourists.length === 0) {
    result.warnings.push('未识别到游客信息');
  }

  // 11. 尝试从游客信息提取联系人
  if (!result.contactName && result.tourists.length > 0) {
    result.contactName = result.tourists[0].name;
  }

  // 12. 不再自动把原始文本保存到备注（避免微信信息重复）

  // 13. 自动设置处理方式
  if (result.productCategory === ProductCategory.景区门票) {
    result.fulfillmentType = FulfillmentType.需要出票;
  } else if (result.travelMode && INDEPENDENT_KEYWORDS.some(k => result.travelMode?.includes(k))) {
    result.fulfillmentType = FulfillmentType.需要报团;
  } else {
    result.fulfillmentType = FulfillmentType.需要报团;
  }

  return result;
}

// 辅助函数
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function extractNumber(text: string): number | null {
  const match = text.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : null;
}

function extractPhone(text: string): string | null {
  // 去掉空格和横杠
  const cleaned = text.replace(/[\s-]/g, '');
  const match = cleaned.match(/1[3-9]\d{9}/);
  return match ? match[0] : null;
}

function extractDateValue(text: string): string | null {
  // 去掉"日期"等关键词
  const cleaned = text.replace(/日期[:：]?\s*/gi, '');
  if (cleaned.trim()) {
    return cleaned.trim();
  }
  return null;
}

function extractTimeValue(text: string): string | null {
  // 去掉"出发时间"等关键词
  const cleaned = text.replace(/(出发时间|集合时间|时间)[:：]?\s*/gi, '');
  if (cleaned.trim()) {
    return cleaned.trim();
  }
  return null;
}

function extractLocationValue(text: string): string | null {
  // 去掉"酒店位置"等关键词
  const cleaned = text.replace(/(酒店位置|酒店|地址|位置)[:：]?\s*/gi, '');
  if (cleaned.trim()) {
    return cleaned.trim();
  }
  return null;
}
