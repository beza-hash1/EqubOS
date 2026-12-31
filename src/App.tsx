import {FormEvent,useEffect,useState} from 'react';
import {Link,Navigate,Route,Routes} from 'react-router-dom';
import {useTranslation} from 'react-i18next';
import type {Session} from '@supabase/supabase-js';
import {db} from './lib';
import Groups from './Groups';
import GroupPage from './GroupPage';
import Dashboard from './Dashboard';
import Profile from './Profile';
function Auth(){
  const {t,i18n}=useTranslation();
  const [isNew,setNew]=useState(false),[msg,setMsg]=useState('');
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const f=Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>;
    const {error}=isNew
      ?await db.auth.signUp({email:f.email,password:f.password,options:{data:{full_name:f.name,phone_number:f.phone,preferred_language:i18n.language}}})
      :await db.auth.signInWithPassword({email:f.email,password:f.password});
    setMsg(error?t('failed'):isNew?t('check'):'');
  }
  return <form onSubmit={submit} className="card mx-auto mt-10 max-w-sm space-y-3">
    {isNew&&<><input className="field" name="name" required placeholder={t('name')}/><input className="field" name="phone" required pattern="(\+251|0)[79][0-9]{8}" placeholder={t('phone')+' 09…'}/></>}
    <input className="field" name="email" type="email" required placeholder={t('email')}/>
    <input className="field" name="password" type="password" minLength={8} required placeholder={t('password')}/>
    <button className="btn w-full">{t(isNew?'register':'login')}</button>
    <button type="button" className="w-full underline" onClick={()=>setNew(!isNew)}>{t(isNew?'login':'register')}</button>
    <p role="status">{msg}</p>
  </form>;
}
export default function App(){
  const {t,i18n}=useTranslation();
  const [session,setSession]=useState<Session|null>();
  useEffect(()=>{
    db.auth.getSession().then(r=>setSession(r.data.session));
    const {data}=db.auth.onAuthStateChange((_e,s)=>setSession(s));
    return ()=>data.subscription.unsubscribe();
  },[]);
  return <>
    <div className="tibeb"/>
    <header className="mx-auto flex max-w-4xl flex-wrap items-center gap-4 p-4">
      <Link to="/" className="mr-auto text-2xl font-extrabold text-forest">EqubOS <span className="text-clay">እቁብ</span></Link>
      <button onClick={()=>i18n.changeLanguage(i18n.language==='en'?'am':'en')}>EN | አማ</button>
      {session&&<><Link to="/dashboard">{t('dashboard')}</Link><Link to="/profile">{t('profile')}</Link></>}
      {session&&<button onClick={()=>db.auth.signOut()}>{t('logout')}</button>}
    </header>
    <main className="mx-auto max-w-4xl p-4">
      {session===undefined?null:!session?<Auth/>:<Routes>
        <Route path="/" element={<Groups userId={session.user.id}/>}/>
        <Route path="/groups/:id" element={<GroupPage userId={session.user.id}/>}/>
        <Route path="/dashboard" element={<Dashboard/>}/>
        <Route path="/profile" element={<Profile userId={session.user.id}/>}/>
        <Route path="*" element={<Navigate to="/"/>}/>
      </Routes>}
      <p className="mt-10 text-sm opacity-70">{t('manual')}</p>
    </main>
  </>;
}
