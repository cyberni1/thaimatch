// Privacy policy + terms (EN/TH). Plain sections so the screen and tests stay simple.
export type LegalDoc = 'privacy' | 'terms';
type Sec = [title: string, body: string];
type Doc = { title: string; updated: string; sections: Sec[] };

const UPDATED = '2026-12-05';

export const LEGAL: Record<LegalDoc, Record<'en' | 'th', Doc>> = {
  privacy: {
    en: {
      title: 'Privacy Policy', updated: `Last updated ${UPDATED}`,
      sections: [
        ['Who we are', 'ThaiMatch ("we") runs the ThaiMatch dating app at thaimatch.app. Contact: privacy@thaimatch.app.'],
        ['What we collect', 'Your email address (or Google/Apple sign-in ID), the profile details you choose to add (name, date of birth, gender, photos, height, job, nationality, languages, interests and similar), your search settings, matches, messages, private grades/notes/favourites, reports and blocks.'],
        ['Location', 'If you allow it, we store your position rounded to about 110 m. Other users never see your exact location – only an approximate distance in whole kilometres. You can turn location off at any time in your phone settings.'],
        ['Selfie verification', 'For verification you take a selfie with a given pose. It is compared automatically with your profile photos by an AI service. The selfie is deleted after 30 days at the latest; only the result (verified or not) is kept.'],
        ['Translation', 'If automatic translation is on, the text of chat messages is sent to an AI translation service (Anthropic) and the translation is stored with the message. The service does not use it to train models.'],
        ['Service providers', 'Supabase (database, storage, login – servers in Singapore), Vercel (website hosting), Resend (login emails), Anthropic (translation and selfie check), Google/Apple (only if you sign in with them). They process data only on our behalf.'],
        ['Who sees what', 'Other users see your public profile (first name, age, photos, the details you added, approximate distance). Messages are visible only to you and your match. Grades, notes and favourites are private to you.'],
        ['Safety', 'Messages that look like requests for money are flagged and a warning is shown. Reports are reviewed to protect users.'],
        ['How long we keep data', 'As long as your account exists. When you delete your account in the app (Profile → Delete account), your profile, photos, matches and messages are deleted.'],
        ['Your rights', 'Under the Thai Personal Data Protection Act (PDPA) and, where it applies, the EU GDPR you can access, correct, export or delete your data and object to processing. Write to privacy@thaimatch.app.'],
        ['Age', 'ThaiMatch is only for people aged 18 or older.'],
      ],
    },
    th: {
      title: 'นโยบายความเป็นส่วนตัว', updated: `อัปเดตล่าสุด ${UPDATED}`,
      sections: [
        ['เราคือใคร', 'ThaiMatch ("เรา") ให้บริการแอปหาคู่ ThaiMatch ที่ thaimatch.app ติดต่อ: privacy@thaimatch.app'],
        ['ข้อมูลที่เราเก็บ', 'อีเมลของคุณ (หรือรหัสการเข้าสู่ระบบด้วย Google/Apple) ข้อมูลโปรไฟล์ที่คุณเลือกใส่ (ชื่อ วันเกิด เพศ รูปภาพ ส่วนสูง อาชีพ สัญชาติ ภาษา ความสนใจ ฯลฯ) การตั้งค่าการค้นหา แมตช์ ข้อความ คะแนน/โน้ต/รายการโปรดส่วนตัว การรายงานและการบล็อก'],
        ['ตำแหน่ง', 'หากคุณอนุญาต เราจะเก็บตำแหน่งของคุณแบบปัดเศษประมาณ 110 เมตร ผู้ใช้อื่นจะไม่เห็นตำแหน่งที่แน่นอน เห็นเพียงระยะทางโดยประมาณเป็นกิโลเมตร คุณปิดตำแหน่งได้ทุกเมื่อในการตั้งค่าโทรศัพท์'],
        ['การยืนยันตัวตนด้วยเซลฟี่', 'คุณถ่ายเซลฟี่ตามท่าที่กำหนด ระบบ AI จะเปรียบเทียบกับรูปโปรไฟล์โดยอัตโนมัติ เซลฟี่จะถูกลบภายใน 30 วัน เราเก็บไว้เพียงผลลัพธ์ (ยืนยันแล้วหรือไม่)'],
        ['การแปลภาษา', 'หากเปิดการแปลอัตโนมัติ ข้อความแชทจะถูกส่งไปยังบริการแปลภาษาด้วย AI (Anthropic) และเก็บคำแปลไว้กับข้อความ บริการนี้ไม่นำข้อมูลไปฝึกโมเดล'],
        ['ผู้ให้บริการ', 'Supabase (ฐานข้อมูล ที่เก็บไฟล์ การเข้าสู่ระบบ – เซิร์ฟเวอร์ในสิงคโปร์) Vercel (เว็บไซต์) Resend (อีเมลเข้าสู่ระบบ) Anthropic (การแปลและตรวจเซลฟี่) Google/Apple (เฉพาะเมื่อคุณใช้เข้าสู่ระบบ) ผู้ให้บริการเหล่านี้ประมวลผลข้อมูลแทนเราเท่านั้น'],
        ['ใครเห็นอะไร', 'ผู้ใช้อื่นเห็นโปรไฟล์สาธารณะของคุณ (ชื่อ อายุ รูป ข้อมูลที่คุณใส่ ระยะทางโดยประมาณ) ข้อความเห็นได้เฉพาะคุณและคู่แมตช์ คะแนน โน้ต และรายการโปรดเป็นของคุณคนเดียว'],
        ['ความปลอดภัย', 'ข้อความที่ดูเหมือนขอเงินจะถูกทำเครื่องหมายและแสดงคำเตือน การรายงานจะถูกตรวจสอบเพื่อปกป้องผู้ใช้'],
        ['ระยะเวลาการเก็บข้อมูล', 'ตราบเท่าที่บัญชีของคุณยังอยู่ เมื่อคุณลบบัญชีในแอป (โปรไฟล์ → ลบบัญชี) โปรไฟล์ รูป แมตช์ และข้อความจะถูกลบ'],
        ['สิทธิ์ของคุณ', 'ตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล (PDPA) และ GDPR ของสหภาพยุโรปในกรณีที่ใช้บังคับ คุณมีสิทธิ์เข้าถึง แก้ไข ขอสำเนา หรือลบข้อมูล และคัดค้านการประมวลผล ติดต่อ privacy@thaimatch.app'],
        ['อายุ', 'ThaiMatch สำหรับผู้ที่มีอายุ 18 ปีขึ้นไปเท่านั้น'],
      ],
    },
  },
  terms: {
    en: {
      title: 'Terms of Use', updated: `Last updated ${UPDATED}`,
      sections: [
        ['Agreement', 'By using ThaiMatch you agree to these terms and our Privacy Policy.'],
        ['Who may use it', 'You must be 18 or older and allowed to use the service under the laws where you live. One account per person.'],
        ['Your profile', 'Use real, current photos of yourself and true information. Do not impersonate anyone.'],
        ['Not allowed', 'Asking for or offering money, gifts or paid services; scams; harassment, threats or hate; nudity or sexual content in photos; spam or advertising; sharing other people\'s private data; anything illegal.'],
        ['Safety', 'Never send money to someone you met online. Meet in public places first. Report anyone who breaks these rules – we may remove content and suspend or delete accounts.'],
        ['Translation and AI', 'Automatic translations can be wrong. Verification badges lower but do not remove the risk of fake profiles.'],
        ['Liability', 'ThaiMatch is provided "as is". We are not responsible for the behaviour of users online or offline, to the extent permitted by law.'],
        ['Ending', 'You can delete your account at any time in the app. We may end accounts that break these terms.'],
        ['Contact', 'support@thaimatch.app'],
      ],
    },
    th: {
      title: 'ข้อกำหนดการใช้งาน', updated: `อัปเดตล่าสุด ${UPDATED}`,
      sections: [
        ['ข้อตกลง', 'เมื่อใช้ ThaiMatch ถือว่าคุณยอมรับข้อกำหนดนี้และนโยบายความเป็นส่วนตัว'],
        ['ผู้ที่ใช้ได้', 'คุณต้องมีอายุ 18 ปีขึ้นไปและได้รับอนุญาตตามกฎหมายของประเทศที่คุณอาศัย หนึ่งคนหนึ่งบัญชี'],
        ['โปรไฟล์ของคุณ', 'ใช้รูปจริงล่าสุดของตัวเองและข้อมูลที่เป็นความจริง ห้ามแอบอ้างเป็นผู้อื่น'],
        ['สิ่งที่ห้ามทำ', 'ขอหรือเสนอเงิน ของขวัญ หรือบริการแบบเสียเงิน การหลอกลวง การคุกคาม ข่มขู่ หรือแสดงความเกลียดชัง รูปโป๊หรือเนื้อหาทางเพศ สแปมหรือโฆษณา การเผยแพร่ข้อมูลส่วนตัวของผู้อื่น และสิ่งผิดกฎหมายทุกอย่าง'],
        ['ความปลอดภัย', 'อย่าโอนเงินให้คนที่รู้จักทางออนไลน์ นัดเจอครั้งแรกในที่สาธารณะ รายงานผู้ที่ทำผิดกฎ เราอาจลบเนื้อหาและระงับหรือลบบัญชี'],
        ['การแปลและ AI', 'คำแปลอัตโนมัติอาจผิดพลาด เครื่องหมายยืนยันตัวตนช่วยลดแต่ไม่ได้ขจัดความเสี่ยงจากโปรไฟล์ปลอม'],
        ['ความรับผิด', 'ThaiMatch ให้บริการตามสภาพ เราไม่รับผิดชอบต่อพฤติกรรมของผู้ใช้ทั้งออนไลน์และออฟไลน์ เท่าที่กฎหมายอนุญาต'],
        ['การยกเลิก', 'คุณลบบัญชีได้ทุกเมื่อในแอป เราอาจปิดบัญชีที่ละเมิดข้อกำหนดนี้'],
        ['ติดต่อ', 'support@thaimatch.app'],
      ],
    },
  },
};
