export type Lang = 'th' | 'en';
export type Gender = 'w' | 'm' | 'lb';

// own row in public.profiles
export type Profile = {
  id: string;
  name: string;
  birthdate: string;
  gender: Gender;
  height: number | null;
  job: string | null; nat: string | null; edu: string | null; look: string | null;
  rel: string | null; rel_imp: string | null; kids: string | null; want_kids: string | null;
  smoke: string | null; drink: string | null;
  langs: string[]; tags: string[];
  in_th: boolean; th_city: string | null; stay: string | null;
  show_me: Gender[]; age_min: number; age_max: number; max_km: number; only_verified: boolean;
  ui_lang: Lang; auto_translate: boolean; radar_visible: boolean; paused: boolean;
  verified: boolean;
};

export type ProfileUpdate = Partial<Omit<Profile, 'id' | 'verified'>>;

// what others see (public.card)
export type Card = {
  id: string; name: string; age: number; gender: Gender; height: number | null;
  job: string | null; nat: string | null; edu: string | null; look: string | null;
  rel: string | null; rel_imp: string | null; kids: string | null; want_kids: string | null;
  smoke: string | null; drink: string | null; langs: string[]; tags: string[];
  in_th: boolean; th_city: string | null; stay: string | null; verified: boolean; ui_lang: Lang;
  active_recently: boolean; km: number | null; photos: string[]; super_me?: boolean;
};

export type MatchRow = {
  match_id: string;
  created_at: string;
  profile: Card;
  grade: 1 | 2 | 3 | null;
  favorite: boolean;
  note: string | null;
  last: { body: string; sender: string; created_at: string; translations?: { th?: string; en?: string } } | null;
  unread: number;
};

export type Message = {
  id: string; match_id: string; sender: string; body: string; lang: string | null;
  translations: Partial<Record<Lang, string>>; flagged_money: boolean;
  read_at: string | null; created_at: string;
};
