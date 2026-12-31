import {FormEvent,useEffect,useState} from 'react';
import {useParams} from 'react-router-dom';
import {useTranslation} from 'react-i18next';
import {db,etb,Group,Member,Contribution} from './lib';
import Payouts from './Payouts';
export default function GroupPage({userId}:{userId:string}){
  const {t}=useTranslation();const {id}=useParams();
  const [group,setGroup]=useState<Group>(),[members,setMembers]=useState<Member[]>([]),[rows,setRows]=useState<Contribution[]>([]),[msg,setMsg]=useState('');
  async function load(){
    const [g,m,c]=await Promise.all([
      db.from('equb_groups').select('*').eq('id',id).single(),
      db.from('equb_members').select('id,user_id,role,profiles(full_name)').eq('group_id',id),
      db.from('contributions').select('*').eq('group_id',id).order('contribution_period')]);
    if(g.error||m.error||c.error)return setMsg(t('failed'));
    setGroup(g.data as Group);setMembers(m.data as unknown as Member[]);setRows(c.data as Contribution[]);
  }
  useEffect(()=>{load()},[id]);
  const role=members.find(m=>m.user_id===userId)?.role;
  const name=(mid:string)=>members.find(m=>m.id===mid)?.profiles?.full_name;
  async function send(e:FormEvent<HTMLFormElement>,kind:'add'|'record'){
    e.preventDefault();const form=e.currentTarget;
    const f=Object.fromEntries(new FormData(form)) as Record<string,string>;
    const {error}=kind==='add'
      ?await db.rpc('add_member',{p_group:id,p_email:f.email,p_role:f.role})
      :await db.from('contributions').insert({group_id:id,member_id:f.member,contribution_period:Number(f.period),recorded_by:userId});
    setMsg(t(error?'failed':'saved'));if(!error){form.reset();load()}
  }
  if(!group)return <p>{msg||'…'}</p>;
  return <div className="space-y-4">
    <h1 className="text-2xl font-extrabold">{group.name}: {etb(group.contribution_amount)}</h1>
    <p role="status">{msg}</p>
    <section className="card"><h2 className="font-bold">{t('members')}</h2>{members.map(m=><p key={m.id}>{m.profiles?.full_name} ({t(m.role)})</p>)}</section>
    {role==='organizer'&&<form onSubmit={e=>send(e,'add')} className="card flex flex-wrap gap-2">
      <input className="field" name="email" type="email" required placeholder={t('email')}/>
      <select className="field" name="role"><option value="member">{t('member')}</option><option value="treasurer">{t('treasurer')}</option></select>
      <button className="btn">{t('add')}</button></form>}
    {(role==='organizer'||role==='treasurer')&&<form onSubmit={e=>send(e,'record')} className="card flex flex-wrap gap-2">
      <select className="field" name="member">{members.map(m=><option key={m.id} value={m.id}>{m.profiles?.full_name}</option>)}</select>
      <input className="field" name="period" type="number" min="1" required placeholder={t('period')}/>
      <button className="btn">{t('record')}</button></form>}
    <Payouts key={group.id} groupId={group.id} members={members} isOrganizer={role==='organizer'}/>
    <section className="card"><h2 className="font-bold">{t('history')}</h2>
      {rows.map(r=><p key={r.id}>{name(r.member_id)}, {t('period')} {r.contribution_period}: {etb(r.amount)}</p>)}
      {!rows.length&&<p>{t('empty')}</p>}</section>
  </div>;
}
