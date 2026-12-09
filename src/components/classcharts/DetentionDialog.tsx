import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useClassCharts } from '@/context/ClassChartsContext';
import { useDetentions, type Detention, type DetentionInput } from '@/context/DetentionsContext';
import { weekdayDate } from '@/lib/detentionRules';
export function printDetentions(rows: Detention[], pupilNames: Map<string,string>, school: string) {
  const win = window.open('', '_blank');
  if (!win) { toast.error('Allow pop-ups to print detention slips.'); return; }
  win.document.title = `${school} · Detention slips`;
  const style = win.document.createElement('style'); style.textContent = 'body{font:14px Arial;margin:32px}article{border:1px solid;padding:24px;margin-bottom:24px;break-inside:avoid}h1{font-size:22px}p{white-space:pre-wrap}'; win.document.head.append(style);
  for (const row of rows) {
    const article = win.document.createElement('article');
    for (const text of [school, 'Detention slip', pupilNames.get(row.pupil_id) ?? row.pupil_id, `${row.scheduled_date ?? 'Unscheduled'} · ${row.scheduled_time.slice(0,5)} · ${row.length_minutes} minutes`, `Location: ${row.location}`, `Awarded by: ${row.teacher_name}`, row.note]) {
      const el = win.document.createElement('p'); el.textContent = text; article.append(el);
    }
    win.document.body.append(article);
  }
  win.focus(); win.print();
}
export function DetentionDialog({ open, onOpenChange, pupilIds = [], records = [] }: { open: boolean; onOpenChange: (v: boolean) => void; pupilIds?: string[]; records?: Detention[] }) {
  const { pupils, schoolName } = useClassCharts();
  const { types, award, edit } = useDetentions();
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [input, setInput] = useState<DetentionInput>({type_id:'', scheduled_date:weekdayDate(0), scheduled_time:'11:00',location:'',length_minutes:10,note:''});
  const [busy,setBusy] = useState(false);
  const editing = records.length > 0;
  useEffect(() => {
    if (!open) return;
    setSelected(pupilIds); setSearch('');
    const row = records[0]; const type = types[0];
    if (row) setInput({type_id:row.type_id,scheduled_date:row.scheduled_date,scheduled_time:row.scheduled_time.slice(0,5),location:row.location,length_minutes:row.length_minutes,note:row.note});
    else if(type) setInput({type_id:type.id,scheduled_date:weekdayDate(type.days_ahead),scheduled_time:type.default_time.slice(0,5),location:type.location,length_minutes:type.length_minutes,note:''});
  }, [open]);
  const changeType = (id: string) => { const t = types.find(t=>t.id===id); if(t) setInput(p=>({...p,type_id:id,location:t.location,length_minutes:t.length_minutes,scheduled_time:t.default_time.slice(0,5),scheduled_date:weekdayDate(t.days_ahead)})); };
  const save = async (print: boolean) => {
    if (!input.type_id || (!editing && !selected.length)) { toast.error('Choose a detention type and at least one pupil.'); return; }
    setBusy(true);
    try {
      let rows: Detention[];
      if(editing) { await edit(records.map(r=>r.id),input); rows=records.map(r=>({...r,...input})); }
      else rows = await award(selected,input);
      if(print) printDetentions(rows,new Map(pupils.map(p=>[p.id,`${p.firstName} ${p.lastName}`])),schoolName);
      onOpenChange(false);
    } catch { /* errors displayed by provider */ } finally { setBusy(false); }
  };
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{editing ? `Edit ${records.length} detention${records.length===1?'':'s'}` : 'Award a detention'}</DialogTitle></DialogHeader>
    {!editing && <div className="space-y-2"><Input aria-label="Search pupils" placeholder="Search pupil name or form…" value={search} onChange={e=>setSearch(e.target.value)}/><div className="max-h-40 overflow-y-auto border border-border rounded divide-y divide-border">{pupils.filter(p=>`${p.firstName} ${p.lastName} ${p.form}`.toLowerCase().includes(search.toLowerCase()) && (search.length>1 || selected.includes(p.id))).slice(0,40).map(p=><label key={p.id} className="flex items-center gap-2 px-3 py-2 text-sm"><input type="checkbox" checked={selected.includes(p.id)} onChange={e=>setSelected(v=>e.target.checked?[...v,p.id]:v.filter(id=>id!==p.id))}/>{p.firstName} {p.lastName} · {p.form}</label>)}</div><p className="text-xs text-muted-foreground">{selected.length} pupils selected</p></div>}
    <label className="space-y-1 text-sm">Detention type<select aria-label="Detention type" className="w-full h-9 border border-input rounded bg-background px-2" value={input.type_id} onChange={e=>changeType(e.target.value)}>{types.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
    <div className="grid grid-cols-2 gap-3"><label className="text-sm">Date<Input aria-label="Detention date" type="date" value={input.scheduled_date??''} onChange={e=>setInput(p=>({...p,scheduled_date:e.target.value||null}))}/></label><label className="text-sm">Time<Input aria-label="Detention time" type="time" required value={input.scheduled_time} onChange={e=>setInput(p=>({...p,scheduled_time:e.target.value}))}/></label></div>
    <label className="text-sm">Location<Input aria-label="Detention location" value={input.location} onChange={e=>setInput(p=>({...p,location:e.target.value}))}/></label>
    <label className="text-sm">Length (minutes)<Input aria-label="Detention length" type="number" min={1} max={240} value={input.length_minutes} onChange={e=>setInput(p=>({...p,length_minutes:Number(e.target.value)}))}/></label>
    <label className="text-sm">Note<Textarea aria-label="Detention note" value={input.note} onChange={e=>setInput(p=>({...p,note:e.target.value}))}/></label>
    <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={!input.scheduled_date} onChange={e=>setInput(p=>({...p,scheduled_date:e.target.checked?null:weekdayDate(0)}))}/>Leave unscheduled</label>
    <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={busy} onClick={()=>void save(true)}><Printer/>Save & print slip</Button><Button className="cc-btn-green" disabled={busy || !input.scheduled_time || input.length_minutes<1 || input.length_minutes>240} onClick={()=>void save(false)}>{busy?'Saving…':editing?'Save changes':'Create detention'}</Button></div>
  </DialogContent></Dialog>;
}
