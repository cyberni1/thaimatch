// chip options: key -> [English, Thai]
export type Pair = readonly [string, string];
type Dict = Record<string, Pair>;

export const OPT = {
  gender: { w: ['Woman', 'ผู้หญิง'], m: ['Man', 'ผู้ชาย'], lb: ['Ladyboy', 'สาวประเภทสอง'] },
  job: {
    student: ['Student', 'นักศึกษา'], eng: ['Engineer', 'วิศวกร'], it: ['IT', 'ไอที'], teach: ['Teacher', 'ครู'],
    health: ['Healthcare', 'แพทย์/พยาบาล'], biz: ['Business owner', 'เจ้าของธุรกิจ'], sales: ['Sales & marketing', 'การขาย/การตลาด'],
    fin: ['Finance', 'การเงิน'], hosp: ['Hospitality & tourism', 'โรงแรม/ท่องเที่ยว'], office: ['Office', 'พนักงานออฟฟิศ'],
    free: ['Freelancer', 'ฟรีแลนซ์'], craft: ['Trades', 'ช่าง'], retired: ['Retired', 'เกษียณ'], other: ['Other', 'อื่นๆ'],
  },
  nat: {
    th: ['Thai', 'ไทย'], de: ['German', 'เยอรมัน'], at: ['Austrian', 'ออสเตรีย'], ch: ['Swiss', 'สวิส'], uk: ['British', 'อังกฤษ'],
    us: ['American', 'อเมริกัน'], au: ['Australian', 'ออสเตรเลีย'], fr: ['French', 'ฝรั่งเศส'], nl: ['Dutch', 'ดัตช์'],
    sc: ['Scandinavian', 'สแกนดิเนเวีย'], ru: ['Russian', 'รัสเซีย'], cn: ['Chinese', 'จีน'], jp: ['Japanese', 'ญี่ปุ่น'], other: ['Other', 'อื่นๆ'],
  },
  edu: { hs: ['High school', 'มัธยม'], voc: ['Vocational', 'อาชีวะ'], bach: ['Bachelor', 'ปริญญาตรี'], mast: ['Master or higher', 'ปริญญาโทขึ้นไป'] },
  look: {
    rel: ['Relationship', 'ความสัมพันธ์จริงจัง'], mar: ['Marriage', 'แต่งงาน'], fri: ['Friendship', 'เพื่อน'],
    fun: ['Fun', 'สนุกๆ'], adv: ['Adventure', 'ผจญภัย'], open: ['Not sure yet', 'ยังไม่แน่ใจ'],
  },
  rel: {
    bud: ['Buddhist', 'พุทธ'], chr: ['Christian', 'คริสต์'], mus: ['Muslim', 'อิสลาม'], hin: ['Hindu', 'ฮินดู'],
    spi: ['Spiritual', 'จิตวิญญาณ'], none: ['Not religious', 'ไม่นับถือศาสนา'], other: ['Other', 'อื่นๆ'],
  },
  rel_imp: { low: ['Not important', 'ไม่สำคัญ'], mid: ['Somewhat', 'ค่อนข้างสำคัญ'], high: ['Very important', 'สำคัญมาก'] },
  kids: { no: ['No children', 'ยังไม่มีลูก'], yes: ['Have children', 'มีลูกแล้ว'] },
  want_kids: { yes: ['Yes', 'อยาก'], no: ['No', 'ไม่อยาก'], maybe: ['Maybe', 'อาจจะ'] },
  smoke: { no: ['Never', 'ไม่สูบ'], some: ['Sometimes', 'บางครั้ง'], yes: ['Yes', 'สูบ'] },
  drink: { no: ['Never', 'ไม่ดื่ม'], social: ['Socially', 'ดื่มบ้าง'], often: ['Often', 'ดื่มบ่อย'] },
  stay: {
    live: ['I live in Thailand', 'อาศัยอยู่ในไทย'], holiday: ['On holiday', 'มาเที่ยว'], long: ['Long stay (months)', 'อยู่ยาวหลายเดือน'],
    work: ['Here for work', 'มาทำงาน'], away: ['Not in Thailand now', 'ตอนนี้ไม่ได้อยู่ไทย'],
  },
  langs: { th: ['Thai', 'ไทย'], en: ['English', 'อังกฤษ'], de: ['German', 'เยอรมัน'], zh: ['Chinese', 'จีน'], ru: ['Russian', 'รัสเซีย'], fr: ['French', 'ฝรั่งเศส'] },
  tags: {
    travel: ['Travel', 'ท่องเที่ยว'], cook: ['Cooking', 'ทำอาหาร'], photo: ['Photography', 'ถ่ายรูป'], beach: ['Beach', 'ชายหาด'],
    lang: ['Languages', 'ภาษา'], yoga: ['Yoga', 'โยคะ'], nature: ['Nature', 'ธรรมชาติ'], hike: ['Hiking', 'เดินป่า'], dogs: ['Dogs', 'หมา'],
    coffee: ['Coffee', 'กาแฟ'], muay: ['Muay Thai', 'มวยไทย'], music: ['Music', 'ดนตรี'], cafe: ['Café', 'คาเฟ่'], read: ['Reading', 'อ่านหนังสือ'],
    sea: ['Sea', 'ทะเล'], kids: ['Kids', 'เด็ก'], market: ['Markets', 'ตลาด'], dance: ['Dancing', 'เต้น'],
  },
  th_city: {
    Bangkok: ['Bangkok', 'กรุงเทพฯ'], 'Chiang Mai': ['Chiang Mai', 'เชียงใหม่'], Phuket: ['Phuket', 'ภูเก็ต'], Pattaya: ['Pattaya', 'พัทยา'],
    'Hua Hin': ['Hua Hin', 'หัวหิน'], Krabi: ['Krabi', 'กระบี่'], 'Koh Samui': ['Koh Samui', 'เกาะสมุย'], 'Udon Thani': ['Udon Thani', 'อุดรธานี'],
  },
} as const satisfies Record<string, Dict>;

export type OptField = keyof typeof OPT;
export const MAX_TAGS = 5;
export const MAX_PHOTOS = 5;

export function optLabel(field: OptField, key: string | null | undefined, lang: 'th' | 'en'): string {
  if (!key) return '';
  const d = OPT[field] as Dict;
  const p = d[key];
  return p ? p[lang === 'th' ? 1 : 0] : '';
}

// one choice sets both columns: in_th is true for every option except 'away'
export function stayPatch(v: string | null): { stay: string | null; in_th: boolean } {
  return { stay: v, in_th: v !== null && v !== 'away' };
}
