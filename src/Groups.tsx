import {FormEvent,useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {useTranslation} from 'react-i18next';
import {db,etb,Group} from './lib';
export default function Groups({userId}:{userId:string}){
  const {t}=useTranslation();
  const [list,setList]=useState<Group[]>([]),[q,setQ]=useState(''),[msg,setMsg]=useState('');
  async function load(){
    const {data,error}=await db.from('equb_groups').select('*').order('name');
    if(error)setMsg(t('failed'));else setList(data as Group[]);
  }
  useEffect(()=>{load()},[]);
  async function create(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget;
    const {error}=await db.from('equb_groups').insert({...Object.fromEntries(new FormData(form)),organizer_id:userId});
    setMsg(t(error?'failed':'saved'));if(!error){form.reset();load()}
  }
  const shown=list.filter(g=>g.name.toLowerCase().includes(q.toLowerCase()));
  return <div className="space-y-4">
    <h1 className="text-2xl font-extrabold">{t('groups')}</h1>
    <input className="field" value={q} onChange={e=>setQ(e.target.value)} placeholder={t('group')} aria-label={t('group')}/>
    <div className="grid gap-3 sm:grid-cols-2">{shown.map(g=><Link key={g.id} to={'/groups/'+g.id} className="card border-l-4 border-l-gold">
      <b>{g.name}</b><p>{g.description}</p><p className="text-forest">{etb(g.contribution_amount)}, {t(g.contribution_frequency)}</p></Link>)}</div>
    {!shown.length&&<p>{t('empty')}</p>}
    <form onSubmit={create} className="card space-y-3">
      <h2 className="font-bold">{t('create')}</h2>
      <input className="field" name="name" required placeholder={t('group')}/>
      <textarea className="field" name="description" placeholder={t('desc')}/>
      <input className="field" name="contribution_amount" type="number" min="1" required placeholder={t('amount')}/>
      <input className="field" name="max_members" type="number" min="2" required placeholder={t('max')}/>
      <label className="block">{t('start')}<input className="field" name="start_date" type="date" required/></label>
      <select className="field" name="contribution_frequency"><option value="weekly">{t('weekly')}</option><option value="monthly">{t('monthly')}</option></select>
      <button className="btn">{t('create')}</button><p role="status">{msg}</p>
    </form>
  </div>;
}
