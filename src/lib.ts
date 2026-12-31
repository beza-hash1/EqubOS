import {createClient} from '@supabase/supabase-js';
import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';
import en from './i18n/en.json';
import am from './i18n/am.json';
// The anon key is public by design; Row Level Security protects the data.
export const db=createClient(import.meta.env.VITE_SUPABASE_URL||'http://localhost:54321',import.meta.env.VITE_SUPABASE_ANON_KEY||'missing-key');
i18n.use(initReactI18next).init({lng:localStorage.getItem('lang')||'en',fallbackLng:'en',resources:{en:{translation:en},am:{translation:am}}});
i18n.on('languageChanged',l=>{localStorage.setItem('lang',l);document.documentElement.lang=l});
export const etb=(n:number)=>new Intl.NumberFormat(i18n.language==='am'?'am-ET':'en-ET',{style:'currency',currency:'ETB'}).format(n);
export type Group={id:string;name:string;description:string;contribution_amount:number;contribution_frequency:'weekly'|'monthly';organizer_id:string};
export type Member={id:string;user_id:string;role:'organizer'|'treasurer'|'member';profiles:{full_name:string}|null};
export type Contribution={id:string;member_id:string;amount:number;contribution_period:number};
