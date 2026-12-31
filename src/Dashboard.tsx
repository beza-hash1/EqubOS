import {useEffect,useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Bar,BarChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {db,etb} from './lib';
type Tx={id:string;transaction_type:'contribution'|'payout';amount:number;created_at:string;equb_groups:{name:string}|null};
export default function Dashboard(){
  const {t,i18n}=useTranslation();
  const [tx,setTx]=useState<Tx[]>(),[failed,setFailed]=useState(false);
  useEffect(()=>{db.from('transactions').select('*,equb_groups(name)').order('created_at',{ascending:false}).limit(1000)
    .then(r=>{setFailed(!!r.error);setTx((r.data??[]) as Tx[])})},[]);
  if(!tx)return <p>…</p>;
  if(failed)return <p role="alert">{t('failed')}</p>;
  const data=(['contribution','payout'] as const).map(k=>({name:t(k),total:tx.filter(x=>x.transaction_type===k).reduce((s,x)=>s+Number(x.amount),0)}));
  return <div className="space-y-4">
    <h1 className="text-2xl font-extrabold">{t('dashboard')}</h1><p>{t('officerOnly')}</p>
    <div className="grid gap-3 sm:grid-cols-2">{data.map(d=><div key={d.name} className="card">{d.name}<p className="text-2xl font-bold text-forest">{etb(d.total)}</p></div>)}</div>
    <div className="card h-64"><ResponsiveContainer><BarChart data={data}><XAxis dataKey="name"/><YAxis width={70}/><Tooltip formatter={v=>etb(Number(v))}/><Bar dataKey="total" fill="#174a36"/></BarChart></ResponsiveContainer></div>
    <section className="card"><h2 className="font-bold">{t('transactions')}</h2>
      {tx.map(x=><p key={x.id}>{new Date(x.created_at).toLocaleDateString(i18n.language)}: {x.equb_groups?.name}, {t(x.transaction_type)}, {etb(x.amount)}</p>)}
      {!tx.length&&<p>{t('empty')}</p>}</section>
  </div>;
}
