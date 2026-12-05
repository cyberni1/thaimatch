import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { Lang } from './types';

const en = {
  tag: 'Meet. Match. Understand each other.',
  // intro
  skip: 'Skip', next: 'Next', go: 'Get started',
  onb: [
    ['Swipe. Match. Chat.', "Like someone? Swipe right. If they like you too, it's a match."],
    ['Talk in your language', 'Every chat is translated automatically, Thai ↔ English. Free.'],
    ['Keep track', 'Grade your matches 1 to 3 and star your favourites. Only you can see it.'],
    ["Who's nearby?", 'The radar shows people around you. Your exact location stays private.'],
    ['Real people only', 'Selfie-verified profiles get a blue badge. Never send money to anyone.'],
  ] as [string, string][],
  // login
  loginTitle: 'Sign in', withGoogle: 'Continue with Google', withApple: 'Continue with Apple', withEmail: 'Continue with email',
  email: 'Email address', sendCode: 'Send code', codeSent: (e: string) => `Enter the 6-digit code we sent to ${e} – or tap the link in the email.`, code: 'Code',
  verifyCode: 'Sign in', back: 'Back', terms: 'By continuing you confirm you are 18 or older and accept our', termsL: 'Terms', privacyL: 'Privacy Policy', and: 'and',
  errGeneric: 'Something went wrong. Please try again.', errEmail: 'Please enter a valid email address.',
  // setup
  setupTitle: 'Create your profile', name: 'First name', birth: 'Date of birth', year: 'Year', month: 'Month', day: 'Day',
  mustBe18: 'You must be at least 18.', create: 'Create profile', needName: 'Please enter your first name.',
  // tabs
  discover: 'Discover', matches: 'Matches', radar: 'Nearby', profile: 'Profile',
  // discover
  none: 'No new profiles nearby', widen: 'Widen age or distance in your profile.', reload: 'Reload',
  itsMatch: "It's a match!", liked: (n: string) => `You and ${n} liked each other.`, write: 'Send a message', keep: 'Not now',
  superMe: 'Super Liked you', superLimit: 'You used your 3 Super Likes for today.', rewindNo: 'Nothing to undo.',
  away: 'away', km: (k: number) => `${k} km`, lt1: '< 1 km', cm: (h: number) => `${h} cm`,
  needPhoto: 'Add a photo so others can see you.', addPhoto: 'Add photo',
  // matches
  all: 'All', fav: 'Favourites', noGr: 'No grade', cnt: (n: number) => `${n} ${n === 1 ? 'match' : 'matches'}`,
  noMatches: 'No matches yet. Keep swiping!', noneF: 'No matches in this filter.',
  you: 'You: ', newM: 'New match, say hello',
  g: { 1: 'great', 2: 'good', 3: 'okay' } as Record<1 | 2 | 3, string>,
  // chat
  grLbl: 'Your grade (only you can see it)', favorite: 'Favourite', notePh: 'Private note, e.g. job, meeting place',
  first: 'You matched. Send the first message.', showO: 'Show original', showT: 'Show translation',
  translated: 'translated', warnT: 'Careful: money request detected', warnB: "Never send money to people you haven't met in person.",
  report: 'Report', block: 'Block', unmatch: 'Unmatch', reportQ: 'Why are you reporting this profile?',
  reasons: { money: 'Asks for money', fake: 'Fake profile', abuse: 'Abusive', underage: 'Under 18', other: 'Other' } as Record<string, string>,
  reported: 'Reported. A moderator will review the profile.', msgPh: 'Write a message',
  lock: 'Get the blue badge: verify with a quick selfie.', verifyNow: 'Verify', send: 'Send',
  autoOn: 'Messages are translated into English automatically', cancel: 'Cancel',
  // radar
  rTitle: 'People near you', rCount: (n: number, k: number) => `${n} ${n === 1 ? 'person' : 'people'} within ${k} km`,
  rPriv: 'Distances are rounded and positions on the radar are shifted. Your exact location is never shown.',
  rVis: 'Show me on the radar', rHidden: "You're invisible. While hidden, you can't see others either.",
  rNone: 'Nobody in this range right now.', rNoLoc: 'Allow location access to see who is nearby.', rAllow: 'Allow location', locHelp: 'Nothing happens? iPhone: Settings → Privacy & Security → Location Services → turn on, then Safari Websites → While Using. Android: tap the lock icon next to the address → Location → Allow. Then reload the page.',
  like: 'Like', close: 'Close', online: 'active today',
  // profile
  edit: 'Edit profile', preview: 'Preview', complete: (n: number) => `Profile ${n}% complete`,
  tipPhotos: 'Add at least 3 photos', tipJob: 'Pick your job', tipTags: 'Pick at least 3 interests', tipVer: 'Verify with a selfie', tipNat: 'Pick your nationality',
  photos: 'Photos', photosHint: 'Up to 5. Tap a photo to make it your main photo, long-press to remove.', main: 'Main photo', add: '+ Add',
  basics: 'About you', height: 'Height', inTh: "I'm in Thailand right now", where: 'Where', stay: 'Thailand: live here or visiting?',
  langs: 'Languages I speak', tags: 'Interests', tagsMax: 'up to 5', values: 'Values & family', life: 'Lifestyle',
  F: { gender: 'I am', job: 'Job', nat: 'Nationality', edu: 'Education', look: 'Looking for', rel: 'Religion', rel_imp: 'How important is faith?', kids: 'Children', want_kids: 'Want children?', smoke: 'Smoking', drink: 'Drinking' } as Record<string, string>,
  search: 'Search', showMe: 'Show me', ageRange: 'Age', kmTo: 'Distance up to', onlyV: 'Verified profiles only',
  app: 'App', appLang: 'App language', autoTr: 'Translate chats automatically',
  account: 'Account', pause: 'Pause my profile', pauseHint: 'You disappear from Discover and the radar. Matches and chats stay.',
  logout: 'Log out', del: 'Delete account', delQ: 'Really delete? All photos, matches and chats are removed permanently.', delYes: 'Delete permanently',
  save: 'Save', saved: 'Saved', paused: 'Profile paused', currently: 'currently in', previewT: 'How others see you',
  verified: 'Verified', notVer: 'not verified', vBox: 'Verification', vOk: 'Verified by selfie. Your profile shows the blue badge.',
  vNo: 'Verified profiles get a blue badge and more trust. Takes about 30 seconds.', vStart: 'Start selfie verification',
  vPending: 'Your selfie is being checked. This usually takes a few minutes.',
  // verify
  vTitle: 'Selfie verification', vIntro: (p: string) => `Do this pose: ${p}. The camera opens inside the app; gallery photos are not allowed.`,
  poses: ['Thumbs up 👍', 'Peace sign ✌️', 'Hand on your cheek 🤚', 'Point at the camera 👉'],
  cons: 'I agree that my selfie is used for face matching. It is deleted after 30 days; only the result is kept.',
  take: 'Take photo', checking: 'Uploading …', done: 'Done', camDenied: 'Camera access is needed for verification.', camAllow: 'Allow camera',
  vSentT: 'Selfie sent', vSent: 'Thanks! We are checking your selfie.',
  L: { th: 'ไทย', en: 'English' } as Record<Lang, string>,
};

type Dict = typeof en;

const th: Dict = {
  tag: 'เจอ แมตช์ เข้าใจกัน',
  skip: 'ข้าม', next: 'ถัดไป', go: 'เริ่มเลย',
  onb: [
    ['ปัด แมตช์ แชท', 'ถูกใจใครปัดขวา ถ้าเขาถูกใจคุณด้วย ก็แมตช์กันเลย'],
    ['คุยภาษาของคุณ', 'ทุกแชทแปลอัตโนมัติ ไทย ↔ อังกฤษ ฟรี'],
    ['จัดการแมตช์ง่ายๆ', 'ให้ระดับแมตช์ 1 ถึง 3 และติดดาวคนที่ชอบ เห็นได้เฉพาะคุณ'],
    ['ใครอยู่ใกล้ๆ', 'เรดาร์แสดงคนรอบตัวคุณ ตำแหน่งจริงของคุณเป็นความลับ'],
    ['คนจริงเท่านั้น', 'โปรไฟล์ที่ยืนยันด้วยเซลฟี่จะมีเครื่องหมายสีฟ้า อย่าโอนเงินให้ใคร'],
  ],
  loginTitle: 'เข้าสู่ระบบ', withGoogle: 'ดำเนินการต่อด้วย Google', withApple: 'ดำเนินการต่อด้วย Apple', withEmail: 'ดำเนินการต่อด้วยอีเมล',
  email: 'อีเมล', sendCode: 'ส่งรหัส', codeSent: (e) => `ใส่รหัส 6 หลักที่เราส่งไปที่ ${e} หรือแตะลิงก์ในอีเมล`, code: 'รหัส',
  verifyCode: 'เข้าสู่ระบบ', back: 'กลับ', terms: 'การดำเนินการต่อถือว่าคุณยืนยันว่ามีอายุ 18 ปีขึ้นไปและยอมรับ', termsL: 'ข้อกำหนดการใช้งาน', privacyL: 'นโยบายความเป็นส่วนตัว', and: 'และ',
  errGeneric: 'เกิดข้อผิดพลาด กรุณาลองอีกครั้ง', errEmail: 'กรุณากรอกอีเมลให้ถูกต้อง',
  setupTitle: 'สร้างโปรไฟล์', name: 'ชื่อ', birth: 'วันเกิด', year: 'ปี', month: 'เดือน', day: 'วัน',
  mustBe18: 'คุณต้องมีอายุอย่างน้อย 18 ปี', create: 'สร้างโปรไฟล์', needName: 'กรุณากรอกชื่อ',
  discover: 'ค้นหา', matches: 'แมตช์', radar: 'ใกล้ฉัน', profile: 'โปรไฟล์',
  none: 'ไม่มีโปรไฟล์ใหม่ใกล้คุณ', widen: 'ลองขยายช่วงอายุหรือระยะทางในโปรไฟล์', reload: 'โหลดใหม่',
  itsMatch: 'แมตช์แล้ว!', liked: (n) => `คุณกับ ${n} กดถูกใจกันและกัน`, write: 'ส่งข้อความ', keep: 'ไว้ทีหลัง',
  superMe: 'ซูเปอร์ไลก์คุณ', superLimit: 'วันนี้คุณใช้ซูเปอร์ไลก์ครบ 3 ครั้งแล้ว', rewindNo: 'ไม่มีอะไรให้ย้อนกลับ',
  away: '', km: (k) => `${k} กม.`, lt1: '< 1 กม.', cm: (h) => `${h} ซม.`,
  needPhoto: 'เพิ่มรูปเพื่อให้คนอื่นเห็นคุณ', addPhoto: 'เพิ่มรูป',
  all: 'ทั้งหมด', fav: 'รายการโปรด', noGr: 'ยังไม่ให้ระดับ', cnt: (n) => `${n} แมตช์`,
  noMatches: 'ยังไม่มีแมตช์ ปัดต่อเลย!', noneF: 'ไม่มีแมตช์ในตัวกรองนี้',
  you: 'คุณ: ', newM: 'แมตช์ใหม่ ทักทายเลย',
  g: { 1: 'ดีมาก', 2: 'ดี', 3: 'พอใช้' },
  grLbl: 'ระดับของคุณ (เห็นเฉพาะคุณ)', favorite: 'รายการโปรด', notePh: 'โน้ตส่วนตัว เช่น อาชีพ ที่นัดเจอ',
  first: 'แมตช์กันแล้ว ส่งข้อความแรกเลย', showO: 'ดูต้นฉบับ', showT: 'ดูคำแปล',
  translated: 'แปลแล้ว', warnT: 'ระวัง: ตรวจพบการขอเงิน', warnB: 'อย่าโอนเงินให้คนที่คุณไม่เคยเจอตัวจริง',
  report: 'รายงาน', block: 'บล็อก', unmatch: 'ยกเลิกแมตช์', reportQ: 'ทำไมคุณถึงรายงานโปรไฟล์นี้',
  reasons: { money: 'ขอเงิน', fake: 'โปรไฟล์ปลอม', abuse: 'หยาบคาย', underage: 'อายุต่ำกว่า 18', other: 'อื่นๆ' },
  reported: 'รายงานแล้ว ผู้ดูแลจะตรวจสอบโปรไฟล์นี้', msgPh: 'พิมพ์ข้อความ',
  lock: 'รับเครื่องหมายสีฟ้า: ยืนยันตัวตนด้วยเซลฟี่', verifyNow: 'ยืนยัน', send: 'ส่ง',
  autoOn: 'ข้อความจะแปลเป็นภาษาไทยโดยอัตโนมัติ', cancel: 'ยกเลิก',
  rTitle: 'คนใกล้คุณ', rCount: (n, k) => `${n} คนในระยะ ${k} กม.`,
  rPriv: 'ระยะทางถูกปัดเศษ และตำแหน่งบนเรดาร์ถูกเลื่อน ไม่มีใครเห็นตำแหน่งจริงของคุณ',
  rVis: 'แสดงฉันบนเรดาร์', rHidden: 'คุณซ่อนตัวอยู่ ระหว่างซ่อนตัวจะไม่เห็นคนอื่นเช่นกัน',
  rNone: 'ตอนนี้ไม่มีใครในระยะนี้', rNoLoc: 'อนุญาตให้เข้าถึงตำแหน่งเพื่อดูว่าใครอยู่ใกล้', rAllow: 'อนุญาตตำแหน่ง', locHelp: 'กดแล้วไม่มีอะไรเกิดขึ้น? iPhone: การตั้งค่า → ความเป็นส่วนตัวและความปลอดภัย → บริการหาตำแหน่ง → เปิด แล้วเลือก เว็บไซต์ Safari → ขณะใช้งาน Android: แตะไอคอนแม่กุญแจข้างที่อยู่เว็บ → ตำแหน่ง → อนุญาต จากนั้นโหลดหน้าใหม่',
  like: 'ถูกใจ', close: 'ปิด', online: 'ใช้งานวันนี้',
  edit: 'แก้ไขโปรไฟล์', preview: 'ดูตัวอย่าง', complete: (n) => `โปรไฟล์สมบูรณ์ ${n}%`,
  tipPhotos: 'เพิ่มรูปอย่างน้อย 3 รูป', tipJob: 'เลือกอาชีพ', tipTags: 'เลือกความสนใจอย่างน้อย 3 อย่าง', tipVer: 'ยืนยันตัวตนด้วยเซลฟี่', tipNat: 'เลือกสัญชาติ',
  photos: 'รูปภาพ', photosHint: 'สูงสุด 5 รูป แตะรูปเพื่อตั้งเป็นรูปหลัก กดค้างเพื่อลบ', main: 'รูปหลัก', add: '+ เพิ่ม',
  basics: 'เกี่ยวกับคุณ', height: 'ส่วนสูง', inTh: 'ตอนนี้ฉันอยู่ในประเทศไทย', where: 'ที่ไหน', stay: 'อยู่ไทยแบบไหน',
  langs: 'ภาษาที่พูดได้', tags: 'ความสนใจ', tagsMax: 'สูงสุด 5', values: 'ค่านิยมและครอบครัว', life: 'ไลฟ์สไตล์',
  F: { gender: 'ฉันเป็น', job: 'อาชีพ', nat: 'สัญชาติ', edu: 'การศึกษา', look: 'กำลังมองหา', rel: 'ศาสนา', rel_imp: 'ศาสนาสำคัญแค่ไหน', kids: 'ลูก', want_kids: 'อยากมีลูกไหม', smoke: 'สูบบุหรี่', drink: 'ดื่ม' },
  search: 'การค้นหา', showMe: 'แสดงให้ฉันดู', ageRange: 'อายุ', kmTo: 'ระยะทางไม่เกิน', onlyV: 'เฉพาะโปรไฟล์ที่ยืนยันแล้ว',
  app: 'แอป', appLang: 'ภาษาของแอป', autoTr: 'แปลแชทอัตโนมัติ',
  account: 'บัญชี', pause: 'พักโปรไฟล์', pauseHint: 'คุณจะไม่แสดงในหน้าค้นหาและเรดาร์ แมตช์และแชทยังอยู่',
  logout: 'ออกจากระบบ', del: 'ลบบัญชี', delQ: 'ลบจริงไหม รูป แมตช์ และแชททั้งหมดจะถูกลบถาวร', delYes: 'ลบถาวร',
  save: 'บันทึก', saved: 'บันทึกแล้ว', paused: 'พักโปรไฟล์อยู่', currently: 'ตอนนี้อยู่', previewT: 'คนอื่นเห็นคุณแบบนี้',
  verified: 'ยืนยันแล้ว', notVer: 'ยังไม่ยืนยัน', vBox: 'การยืนยันตัวตน', vOk: 'ยืนยันด้วยเซลฟี่แล้ว โปรไฟล์ของคุณมีเครื่องหมายสีฟ้า',
  vNo: 'โปรไฟล์ที่ยืนยันแล้วจะได้เครื่องหมายสีฟ้าและน่าเชื่อถือมากขึ้น ใช้เวลาประมาณ 30 วินาที', vStart: 'เริ่มยืนยันด้วยเซลฟี่',
  vPending: 'กำลังตรวจสอบเซลฟี่ของคุณ ปกติใช้เวลาไม่กี่นาที',
  vTitle: 'ยืนยันตัวตนด้วยเซลฟี่', vIntro: (p) => `ทำท่านี้: ${p} กล้องจะเปิดในแอปโดยตรง ใช้รูปจากแกลเลอรีไม่ได้`,
  poses: ['ยกนิ้วโป้ง 👍', 'ชูสองนิ้ว ✌️', 'เอามือแตะแก้ม 🤚', 'ชี้ไปที่กล้อง 👉'],
  cons: 'ฉันยินยอมให้ใช้เซลฟี่เพื่อเทียบใบหน้า รูปจะถูกลบภายใน 30 วัน เก็บไว้เฉพาะผลลัพธ์',
  take: 'ถ่ายรูป', checking: 'กำลังอัปโหลด …', done: 'เสร็จ', camDenied: 'ต้องใช้กล้องเพื่อยืนยันตัวตน', camAllow: 'อนุญาตกล้อง',
  vSentT: 'ส่งเซลฟี่แล้ว', vSent: 'ขอบคุณ! เรากำลังตรวจสอบเซลฟี่ของคุณ',
  L: { th: 'ไทย', en: 'English' },
};

export const DICTS: Record<Lang, Dict> = { en, th };
export type T = Dict;

// Thai phones get Thai, everyone else English
export function detectLang(): Lang {
  try {
    const l = getLocales()[0]?.languageCode;
    return l === 'th' ? 'th' : 'en';
  } catch {
    return 'en';
  }
}

const KEY = 'thaimatch.lang';
type Ctx = { lang: Lang; t: Dict; setLang: (l: Lang) => void };
const LangCtx = createContext<Ctx | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setL] = useState<Lang>(detectLang);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => {
      if (v === 'th' || v === 'en') setL(v);
    }).catch(() => {});
  }, []);
  const setLang = useCallback((l: Lang) => {
    setL(l);
    AsyncStorage.setItem(KEY, l).catch(() => {});
  }, []);
  const value = useMemo(() => ({ lang, t: DICTS[lang], setLang }), [lang, setLang]);
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export function useT(): Ctx {
  const c = useContext(LangCtx);
  if (!c) throw new Error('useT outside LangProvider');
  return c;
}
