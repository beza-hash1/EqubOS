import {useEffect,useState} from 'react';
import {useTranslation} from 'react-i18next';
import {db,etb,Member} from './lib';
type Payout={id:string;recipient_id:string;payout_amount:number;payout_position:number;scheduled_date:string;payout_status:'scheduled'|'completed'};
export default function Payouts({groupId,members,isOrganizer}:{groupId:string;members:Member[];isOrganizer:boolean}){
  const {t}=useTranslation();
  const [rows,setRows]=useState<Payout[]>([]),[error,setError]=useState(false);
  async function load(){
    const r=await db.from('payouts').select('*').eq('group_id',groupId).order('payout_position');
    setError(!!r.error);setRows((r.data??[]) as Payout[]);
  }
  useEffect(()=>{load()},[groupId]);
  async function run(fn:string,args:object){
    const {error}=await db.rpc(fn,args);
    if(error)setError(true);else load();
  }
  return <section className="card space-y-2"><h2 className="font-bold">{t('payouts')}</h2>
    {error&&<p role="alert">{t('payoutFailed')}</p>}
    {rows.map(p=><div key={p.id} className="flex flex-wrap items-center gap-2">
      <span className="mr-auto">{p.payout_position}. {members.find(m=>m.id===p.recipient_id)?.profiles?.full_name}, {p.scheduled_date}, {etb(p.payout_amount)} ({t(p.payout_status)})</span>
      {isOrganizer&&p.payout_status==='scheduled'&&<button className="btn" onClick={()=>confirm(t('confirmPaid'))&&run('mark_paid',{p_payout:p.id})}>{t('markPaid')}</button>}
    </div>)}
    {!rows.length&&(isOrganizer
      ?<button className="btn" disabled={members.length<2} onClick={()=>confirm(t('confirmSchedule'))&&run('schedule_payouts',{p_group:groupId})}>{t('schedule')}</button>
      :<p>{t('empty')}</p>)}
  </section>;
}
