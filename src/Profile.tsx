import {FormEvent,useEffect,useState} from 'react';
import {useTranslation} from 'react-i18next';
import {db} from './lib';
export default function Profile({userId}:{userId:string}){
  const {t,i18n}=useTranslation();
  const [p,setP]=useState<{full_name:string;phone_number:string|null;preferred_language:string}>(),[msg,setMsg]=useState('');
  useEffect(()=>{db.from('profiles').select('*').eq('id',userId).single().then(r=>r.error?setMsg('failed'):setP(r.data))},[userId]);
  async function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const f=Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>;
    const {error}=await db.from('profiles').update(f).eq('id',userId);
    if(!error)i18n.changeLanguage(f.preferred_language);
    setMsg(error?'failed':'saved');
  }
  if(!p)return <p>{msg?t(msg):'…'}</p>;
  return <form onSubmit={save} className="card space-y-3"><h1 className="text-2xl font-extrabold">{t('profile')}</h1>
    <label className="block">{t('name')}<input className="field" name="full_name" required defaultValue={p.full_name}/></label>
    <label className="block">{t('phone')}<input className="field" name="phone_number" pattern="(\+251|0)[79][0-9]{8}" defaultValue={p.phone_number??''}/></label>
    <label className="block">{t('language')}<select className="field" name="preferred_language" defaultValue={p.preferred_language}><option value="en">English</option><option value="am">አማርኛ</option></select></label>
    <button className="btn">{t('save')}</button><p role="status">{msg&&t(msg)}</p>
  </form>;
}
