import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import axios from 'axios'
import './style.css'

const api='/api/expenses'
const money=n=>(n/100).toLocaleString('en-IN',{style:'currency',currency:'INR'})
const today=()=>new Date().toLocaleDateString('sv-SE')
const colors=['#156852','#efa450','#9084d9','#e48379','#63b6ca','#829960']
function exportCSV(rows){
 const quote=value=>{
  const text=String(value)
  const safe=/^\s*[=+@-]|^[\t\r\n]/.test(text)?"'"+text:text
  return '"'+safe.replaceAll('"','""')+'"'
 }
 const lines=rows.map(r=>[r.name,(r.paise/100).toFixed(2),r.category,r.day||''].map(quote).join(','))
 const blob=new Blob(['\uFEFFname,amount,category,date\r\n',lines.join('\r\n'),'\r\n'],{type:'text/csv;charset=utf-8'})
 download(blob,'csv')
}
function download(blob,extension){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob)
 link.download='expenses-'+today()+'.'+extension
 document.body.append(link)
 link.click()
 link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}

function App(){
 const [tab,T]=useState('Overview')
 async function pdf(){
  B(true);F('')
  try{
   const response=await axios.post('/api/reports/pdf',filtered.map(r=>r.id),{responseType:'blob'})
   download(response.data,'pdf')
  }catch{F('PDF unavailable. Refresh the page and try again.')}
  finally{B(false)}
 }
 const [rows,setRows]=useState([]),[month,M]=useState(''),[query,Q]=useState('')
 const [edit,E]=useState(null),[error,F]=useState(''),[busy,B]=useState(false)
 const dialog=useRef()
 async function refresh(){
  try{setRows((await axios.get(api)).data);F('')}
  catch{F('Could not refresh expenses. Check the Python server and reload.')}
 }
 useEffect(()=>{refresh()},[])
 function open(row){F('');E(row);dialog.current.showModal()}
 async function save(event){
  event.preventDefault()
  const data=Object.fromEntries(new FormData(event.currentTarget))
  data.day ||= null
  B(true)
  try{
   if(event.nativeEvent.submitter.value==='delete'){
    if(!confirm('Delete this expense permanently?'))return
    await axios.delete(api+'/'+edit.id)
   }else{
    if(edit.id)await axios.put(api+'/'+edit.id,data)
    else await axios.post(api,data)
    Q('');M('')
   }
   dialog.current.close();await refresh()
  }catch{F('Could not save. Check the server and enter a positive amount with up to two decimal places.')}
  finally{B(false)}
 }
 const search=tab==="Overview"?"":query
 const filtered=rows.filter(r=>(!month||(r.day?.slice(0,7)||'Undated')===month)&&(r.name+' '+r.category).toLowerCase().includes(search.trim().toLowerCase()))
 const sums=new Map()
 let total=0
 for(const r of filtered){total+=r.paise;sums.set(r.category,(sums.get(r.category)||0)+r.paise)}
 const groups=[...sums].sort((a,b)=>b[1]-a[1])
 return <main className="max-w-5xl mx-auto px-5 py-9">
 <header className="flex items-center justify-between mb-5"><strong className="text-2xl"><span>₹</span> Rupee</strong>
 {tab!=="Reports"&&<button className="primary" onClick={()=>open({day:today()})}>＋ Add expense</button>}</header>
 <nav aria-label="Main menu">{['Overview','Expenses','Reports'].map(page=>
  <button key={page} aria-current={tab===page?'page':undefined} onClick={()=>{T(page);F('')}}>{page}</button>)}</nav>
 <div className="flex justify-between items-center mb-5 flex-wrap gap-2"><h1 className="text-3xl font-semibold tracking-tight">{tab}</h1>
 <select aria-label="Period" value={month} onChange={e=>M(e.target.value)}><option value="">All time</option>
 {[...new Set([today().slice(0,7),...rows.map(r=>r.day?.slice(0,7)||'Undated')])].map(m=><option key={m} value={m}>{m==='Undated'?m:new Date(m+'-01T12:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'})}</option>)}</select></div>
 {error&&<p role="alert">{error}</p>}
 {tab==="Overview"&&<div className="grid md:grid-cols-2 gap-4">
 <section className="hero flex flex-col justify-between"><div>Total spent</div><b className="text-4xl tracking-tight break-all my-6">{money(total)}</b><small>{filtered.length} {filtered.length===1?'transaction':'transactions'} · {groups.length} {groups.length===1?'category':'categories'}</small></section>
 <section><h2>Spending by category</h2>
 {!total&&<p className="mt-8 text-gray-500">Your category breakdown will appear here.</p>}
 <div className="flex h-3 rounded-full overflow-hidden my-5">{groups.map(([k,v],i)=><div key={k} style={{width:v/total*100+'%',background:colors[i%6]}}/>)}</div>
 <div className="max-h-36 overflow-auto">{groups.map(([k,v],i)=><div className="flex gap-2 items-center py-1" key={k}><i style={{background:colors[i%6]}}/><div className="truncate flex-1">{k}</div>{money(v)}</div>)}</div></section></div>
 }
 {tab==="Reports"&&<section className="flex flex-wrap items-center justify-between gap-5">
 <div><p>Report total · {filtered.length} {filtered.length===1?'transaction':'transactions'}</p><b className="text-3xl">{money(total)}</b></div>
 <div className="flex flex-wrap gap-2">
 <button className="primary" disabled={!filtered.length} onClick={()=>exportCSV(filtered)}>Download CSV</button>
 <button className="primary" disabled={busy||!filtered.length} onClick={pdf}>{busy?'Preparing…':'Download PDF'}</button></div></section>}
 <section className="mt-5"><div className="flex justify-between items-center flex-wrap gap-3 mb-4">
 <h2>{{Overview:'Recent expenses',Expenses:'Transactions',Reports:'Report preview'}[tab]}</h2>
 {tab==='Overview'?<button className="text-emerald-800 font-semibold" onClick={()=>{Q('');T('Expenses')}}>View all →</button>:<input type="search" aria-label="Search" placeholder="Search name or category" value={query} onChange={e=>Q(e.target.value)}/>}</div>
 {!filtered.length&&<p className="text-center py-10 text-gray-500">{rows.length?'No matching expenses.':'Add your first expense to start tracking.'}</p>}
 {(tab==="Overview"?filtered.slice(0,5):filtered).map(r=><button disabled={tab==="Reports"} key={r.id} onClick={()=>open(r)} className="flex w-full text-left items-center gap-3 py-4 border-t border-gray-100 hover:bg-emerald-50"><div className="flex-1 truncate"><strong>{r.name}</strong><div className="text-sm text-gray-500 truncate">{r.category} · {r.day||'Undated'}</div></div><b>{money(r.paise)}</b> ›</button>)}</section>
 <dialog ref={dialog} onClose={()=>{E(null);F('')}} onCancel={e=>busy&&e.preventDefault()}>
 {edit&&<form onSubmit={save} className="grid gap-4"><h2>{edit.id?'Edit':'Add'} expense</h2>
 {error&&<p role="alert">{error}</p>}
 <label>Name<input autoFocus name="name" required maxLength="160" defaultValue={edit.name}/></label>
 <label>Amount (₹)<input name="amount" required inputMode="decimal" pattern="[0-9]{1,10}([.][0-9]{1,2})?" defaultValue={edit.id?(edit.paise/100).toFixed(2):''}/></label>
 <label>Category<input name="category" required maxLength="80" list="choices" defaultValue={edit.category}/></label>
 <datalist id="choices">{[...new Set(['Food','Travel','Shopping','Housing','Bills','Health',...rows.map(r=>r.category)])].map(k=><option key={k}>{k}</option>)}</datalist>
 <label>Date<input type="date" name="day" defaultValue={edit.day||''}/></label>
 <fieldset disabled={busy} className="flex gap-4 items-center"><button className="primary">Save</button><button type="button" onClick={()=>dialog.current.close()}>Cancel</button>{edit.id&&<button value="delete" formNoValidate className="ml-auto text-red-700">Delete</button>}</fieldset></form>}</dialog></main>
}
createRoot(document.getElementById('root')).render(<App/>)
