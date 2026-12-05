// same keyword set as the database trigger public.flag_money()
export const MONEY_RE = /(money|western union|visa|promptpay|bank|transfer|send.*cash|crypto|bitcoin|เงิน|โอน|พร้อมเพย์|บัญชี)/i;
export const isMoneyText = (s: string | null | undefined): boolean => !!s && MONEY_RE.test(s);
