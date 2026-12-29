import { useState } from "react";
import {
  Alert, Box, Button, Chip, Divider, MenuItem, Paper, TextField, Typography,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAccess } from "../../auth/hooks/useAccess";
import { useAuth } from "../../auth/hooks/useAuth";
import { performanceRequest } from "../api/performanceHttp";
import { apiClient } from "../../../services/apiClient";

type Value = string | number | boolean | null | undefined;
type Row = Record<string, Value>;
type Detail = { period: Row; members: Row[]; entries: Row[]; types: Row[]; grades: Row[]; cash: Row[]; run: Row[]; groups: Row[]; financial: boolean };
type Column = [string, string];
const root = "/production";
const periodMonth = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; };
const label = (v: Value) => v == null ? "—" : String(v);
const errorText = (e: unknown) => {
  const err=e as {response?:{data?:{message?:string}};message?:string};
  return err?.response?.data?.message ?? err?.message ?? "Request failed";
};
const ratio = (a: Value,b: Value) => a!=null&&Number(b)>0 ? (100*Number(a)/Number(b)).toFixed(2)+"%" : "—";
const fmt = (v: Value) => typeof v==="number" ? v.toLocaleString("en-IN",{maximumFractionDigits:6}) : label(v);

function GridTable({rows,columns,onSelect,selected}:{rows:Row[];columns:Column[];onSelect?:(r:Row)=>void;selected?:number|null}){
  return <TableContainer component={Paper} variant="outlined" sx={{maxHeight:460}}>
    <Table size="small" stickyHeader sx={{whiteSpace:"nowrap"}}>
      <TableHead><TableRow>{columns.map(([key,name])=><TableCell key={key} sx={{fontWeight:600}}>{name}</TableCell>)}{onSelect&&<TableCell>Action</TableCell>}</TableRow></TableHead>
      <TableBody>{rows.map((r,i)=><TableRow key={i} hover selected={selected!=null&&Number(r.id)===selected}>
        {columns.map(([key])=><TableCell key={key}>{fmt(r[key])}</TableCell>)}
        {onSelect&&<TableCell><Button size="small" onClick={()=>onSelect(r)}>Open</Button></TableCell>}
      </TableRow>)}
      {rows.length===0&&<TableRow><TableCell colSpan={columns.length+(onSelect?1:0)}>No records</TableCell></TableRow>}</TableBody>
    </Table>
  </TableContainer>;
}
const panel={p:2,display:"flex",flexDirection:"column",gap:1.5,borderRadius:2} as const;
const fields={display:"grid",gridTemplateColumns:{xs:"1fr",sm:"repeat(auto-fit,minmax(150px,1fr))"},gap:1.5} as const;
const moneyColumns:Column[]=[["paid_salary","Paid salary"],["wastage_cost","Wastage cost"],["total_cost","Total cost"],["costing","Costing"],["cash","Cash"]];
const groupColumns:Column[]=[["group_name","Main Karigar"],["member_count","Members"],["month_target","Month target"],["available_target","Available target"],["equivalent_days","Equivalent days"],["production","Production"],["actual_loss","Loss"],["allowed_wastage","Allowed wastage"],["day_average","Day avg"],["performance","Performance %"],["grade","Grade"]];
const memberColumns:Column[]=[["punch_no","Punch no"],["employee_name","Karigar"],["group_name","Main Karigar"],["source_attendance_days","Complete punches"],["source_missing_punch_days","Missing punches"],["source_ot_minutes","Payable OT min"],["source_ot_unresolved","Pending OT"],["source_ot_multiple_days","Multiple OT/day"],["working_days","Reviewed days"],["ot_days","Reviewed OT days"],["paid_days","Paid days"],["day_target","Day target"],["available_target","Available target"]];

// Delimited input deliberately accepts only simple numeric IDs and decimal values.
// Identifiers are selected from the current period; backend checks each row again.
function parseRows(raw:string,keys:string[],idFields:string[],signed:string[]=[]){
  const lines=raw.trim().split(/\r?\n/).filter(l=>l.trim());
  if(!raw.trim()||lines.length>2000)throw new Error("Enter 1–2000 rows");
  return lines.map((line,i)=>{
    const cells=line.split(line.includes("\t")?"\t":",").map(v=>v.trim());
    if(cells.length!==keys.length)throw new Error(`Row ${i+1}: expected ${keys.length} columns`);
    return Object.fromEntries(keys.map((k,j)=>{
      const val=cells[j];
      if(idFields.includes(k)){
        if(!/^\d+$/.test(val)||!Number.isSafeInteger(Number(val))||Number(val)<1)throw new Error(`Row ${i+1}: invalid ${k}`);
        return [k,Number(val)];
      }
      if(k==="grade"){if(!val||val.length>20)throw new Error("Invalid grade");return [k,val];}
      if(!(signed.includes(k)?/^-?\d+(\.\d+)?$/:/^\d+(\.\d+)?$/).test(val))throw new Error(`Row ${i+1}: invalid ${k}`);
      return [k,val]; // exact decimal as text; server BigDecimal
    }));
  });
}
const formats={
  members:{keys:["employeeId","salary","dayTarget","workingDays","otDays","paidDays","availableTarget","paidSalary"],ids:["employeeId"],signed:[]},
  entries:{keys:["groupEmployeeId","purityId","production","actualLoss","allowedWastage","wastageCost"],ids:["groupEmployeeId","purityId"],signed:[]},
  grades:{keys:["minimumPercentage","grade"],ids:[],signed:[]},
  cash:{keys:["groupEmployeeId","cash"],ids:["groupEmployeeId"],signed:["cash"]},
};
type EditKind=keyof typeof formats;
function BatchEditor({kind,detail,busy,save}:{kind:EditKind;detail:Detail;busy:boolean;save:(rows:Record<string,string|number>[])=>void}){
  const [raw,setRaw]=useState("");const [err,setErr]=useState("");
  const format=formats[kind];
  function prefill(){
    const blank=(v:Value)=>v==null?"":String(v);
    if(kind==="members")setRaw(detail.members.map(m=>[m.employee_id,m.salary,m.day_target,m.working_days,m.ot_days,m.paid_days,m.available_target,m.paid_salary].map(blank).join("\t")).join("\n"));
    if(kind==="entries"){
      const leaders=detail.members.filter(m=>m.employee_id===m.group_employee_id);
      setRaw(leaders.flatMap(g=>detail.types.map(t=>{
        const e=detail.entries.find(r=>r.group_employee_id===g.employee_id&&r.purity_id===t.purity_id);
        return [g.employee_id,t.purity_id,e?.production,e?.actual_loss,e?.allowed_wastage,e?.wastage_cost].map(blank).join("\t");
      })).join("\n"));
    }
    if(kind==="grades")setRaw(detail.grades.map(g=>[g.minimum_percentage,g.grade].join("\t")).join("\n"));
    if(kind==="cash")setRaw(detail.members.filter(m=>m.employee_id===m.group_employee_id).map(m=>[m.employee_id,detail.cash.find(c=>c.group_employee_id===m.employee_id)?.cash].map(blank).join("\t")).join("\n"));
    setErr("");
  }
  return <Paper variant="outlined" sx={panel}>
    <Typography variant="subtitle1" sx={{fontWeight:600}}>{kind==="members"?"Reviewed employee metrics":kind==="entries"?"Production, loss and wastage":kind==="grades"?"Grade thresholds (minimum %)":"Verified group cash"}</Typography>
    <Typography variant="body2" color="text.secondary">Paste tab-separated Excel cells or simple comma-separated rows without headers. Blank values must be reviewed; enter zero only when confirmed. Columns: {format.keys.join(" | ")}</Typography>
    <Box><Button size="small" onClick={prefill} disabled={busy}>Load current rows / template</Button></Box>
    <TextField multiline minRows={4} maxRows={12} value={raw} onChange={e=>setRaw(e.target.value)} placeholder={format.keys.join("\t")} slotProps={{htmlInput:{"aria-label":kind+" rows"}}} />
    {err&&<Alert severity="error">{err}</Alert>}
    <Box><Button size="small" variant="contained" disabled={busy||!raw.trim()} onClick={()=>{try{const rows=parseRows(raw,format.keys,format.ids,format.signed);setErr("");save(rows);}catch(e){setErr(errorText(e));}}}>Save {kind}</Button></Box>
  </Paper>;
}

export default function ProductionPage(){
  const {user}=useAuth();const access=useAccess();const permissions=access.data?.permissions??[];
  const has=(p:string)=>!!user&&permissions.includes(p);
  const global=has("WORKFORCE_SCOPE_ALL"); const owner=global&&has("PERFORMANCE_CELL_OWNER_MANAGE");const config=global&&has("PERFORMANCE_CONFIGURATION_MANAGE");
  const financial=has("EMPLOYEE_SALARY_VIEW")&&has("PERFORMANCE_COSTING");
  const update=financial&&has("PERFORMANCE_PRODUCTION_UPDATE");
  const canRun=financial&&has("PERFORMANCE_CALCULATION_RUN");
  const [month,setMonth]=useState(periodMonth);const [selected,setSelected]=useState<number|null>(null);
  const [ownerFilter,setOwnerFilter]=useState("");const [groupFilter,setGroupFilter]=useState("");
  const [tab,setTab]=useState("results");
  const [form,setForm]=useState({departmentId:"",ownerEmployeeId:"",unit:"",comparisonKey:"",defaultDayTarget:"",standardDays:"",minutesPerDay:""});
  const [type,setType]=useState({code:"",name:""});
  const [reviewed,setReviewed]=useState(false);
  const [notice,setNotice]=useState("");const [localError,setLocalError]=useState("");
  const qc=useQueryClient();
  const enabled=has("PERFORMANCE_PRODUCTION_VIEW");
  const key=["production",user?.id??null,[...permissions].sort().join("|")] as const;
  const get=<T,>(path:string,params?:Record<string,string>,signal?:AbortSignal)=>performanceRequest<T>({url:root+path,method:"GET",params,signal});
  const queryOpts={retry:false,staleTime:0,gcTime:0} as const;
  const periods=useQuery({queryKey:[...key,"periods",month],queryFn:({signal})=>get<Row[]>("/periods",{month:month+"-01"},signal),enabled:enabled&&/^\d{4}-(0[1-9]|1[0-2])$/.test(month),refetchInterval:15000,...queryOpts});
  const summary=useQuery({queryKey:[...key,"summary",month],queryFn:({signal})=>get<Row[]>("/owners/summary",{month:month+"-01"},signal),enabled:enabled&&/^\d{4}-(0[1-9]|1[0-2])$/.test(month),refetchInterval:15000,...queryOpts});
  const departments=useQuery({queryKey:[...key,"departments"],queryFn:({signal})=>get<Row[]>("/departments",undefined,signal),enabled:enabled&&owner,...queryOpts});
  const owners=useQuery({queryKey:[...key,"owners"],queryFn:({signal})=>get<Row[]>("/owners",undefined,signal),enabled:enabled&&owner,...queryOpts});
  const types=useQuery({queryKey:[...key,"types"],queryFn:({signal})=>get<Row[]>("/types",undefined,signal),enabled:enabled&&config,...queryOpts});
  const detailQ=useQuery({queryKey:[...key,"detail",selected],queryFn:({signal})=>get<Detail>("/periods/"+selected,undefined,signal),enabled:enabled&&selected!==null,refetchInterval:15000,...queryOpts});
  const detail=detailQ.data;
  const mutation=useMutation({mutationFn:({path,method,data}:{path:string;method:"POST"|"PUT";data:unknown})=>performanceRequest<unknown>({url:root+path,method,data}),
    onSuccess:async()=>{setNotice("Saved. Latest revision loaded.");setLocalError("");await qc.invalidateQueries({queryKey:key});},
    onError:e=>{setLocalError(errorText(e));setNotice("");}
  });
  const write=(path:string,data:unknown,method:"POST"|"PUT"="POST")=>{setNotice("");setLocalError("");mutation.mutate({path,method,data});};
  const prefix="/periods/"+selected;
  const action=(name:string)=>{if(detail)write(prefix+"/"+name,{expectedRevision:detail.period.revision});};
  const saveBatch=(kind:EditKind,rows:Record<string,string|number>[])=>{if(detail)write(prefix+"/"+kind,{expectedRevision:detail.period.revision,rows},"PUT");};
  const locked=detail?.period.state==="APPROVED"||detail?.period.state==="QUEUED";
  const busy=mutation.isPending||detailQ.isFetching;
  const choose=(r:Row)=>{setSelected(Number(r.id));setTab("results");setGroupFilter("");setReviewed(false);setLocalError("");};
  async function exportXlsx(){
    try{const response=await apiClient.get("/performance/production"+prefix+"/export",{responseType:"blob"});
      const url=URL.createObjectURL(response.data);const a=document.createElement("a");a.href=url;a.download=`production-period-${selected}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch(e){setLocalError(errorText(e));}
  }
  if(!enabled)return <Alert severity="info">Production performance permission required.</Alert>;
  const cells=(periods.data??[]).filter(r=>!ownerFilter||String(r.owner_employee_id)===ownerFilter);
  const ownerOptions=Array.from(new Map((periods.data??[]).map(r=>[String(r.owner_employee_id),r.owner_name])).entries());
  return <Box sx={{display:"flex",flexDirection:"column",gap:2}}>
    <Typography variant="h5" sx={{fontWeight:700}}>Production Performance</Typography>
    <Alert severity="info">Reviewed monthly inputs. Salary, available target, loss allowance, wastage cost and cash are not inferred from unconfirmed Excel formulas. Results are grouped by matching unit and calculation basis.</Alert>
    {localError&&<Alert severity="error">{localError}</Alert>}{notice&&<Alert severity="success">{notice}</Alert>}
    {[periods,summary,departments,owners,types,detailQ].map((q,i)=>q.isError?<Alert key={i} severity="error">{errorText(q.error)}</Alert>:null)}
    <Box sx={fields}>
      <TextField size="small" label="Period (YYYY-MM)" value={month} onChange={e=>{setMonth(e.target.value);setSelected(null);setOwnerFilter("");}} />
      <TextField select size="small" label="Cell owner" value={ownerFilter} onChange={e=>setOwnerFilter(e.target.value)}>
        <MenuItem value="">All visible owners</MenuItem>{ownerOptions.map(([id,name])=><MenuItem key={id} value={id}>{label(name)}</MenuItem>)}
      </TextField>
      <Button onClick={()=>qc.invalidateQueries({queryKey:key})}>Refresh reports</Button>
    </Box>
    <Typography variant="subtitle1" sx={{fontWeight:600}}>Company / Cell Owner totals — calculated cells only</Typography>
    <GridTable rows={(summary.data??[]).filter(r=>!ownerFilter||String(r.owner_employee_id)===ownerFilter)} columns={[["owner_name","Cell owner"],["unit","Unit"],["comparison_key","Calculation basis"],["state","State"],["cell_count","Cells"],["production","Production"],["available_target","Target"],["performance","Performance %"],...(financial?[["total_cost","Total cost"],["costing","Costing"]] as Column[]:[])]}/>
    <Typography variant="subtitle1" sx={{fontWeight:600}}>Cells / calculation jobs</Typography>
    <GridTable rows={cells.map(r=>({...r,performance_pct:ratio(r.production,r.available_target)}))} columns={[["department_code","Cell"],["department_name","Department"],["owner_name","Owner"],["state","State"],["production","Production"],["available_target","Target"],["performance_pct","Performance"],["revision","Revision"]]} onSelect={choose} selected={selected}/>
    {config&&<Paper variant="outlined" sx={panel}><Typography variant="subtitle1" sx={{fontWeight:600}}>Production types</Typography>
      <Box sx={fields}><TextField size="small" label="Code (e.g. 14K)" value={type.code} onChange={e=>setType({...type,code:e.target.value})}/><TextField size="small" label="Name" value={type.name} onChange={e=>setType({...type,name:e.target.value})}/><Button variant="outlined" disabled={mutation.isPending||!type.code.trim()||!type.name.trim()} onClick={()=>write("/types",type)}>Add type</Button></Box>
      <GridTable rows={types.data??[]} columns={[["id","ID"],["code","Code"],["name","Name"],["active","Active"]]}/>
      <Box sx={{display:"flex",gap:1,flexWrap:"wrap"}}>{(types.data??[]).map(t=><Button key={String(t.id)} size="small" disabled={mutation.isPending} onClick={()=>write("/types/"+t.id+"/status",{active:!t.active},"PUT")}>{t.active?"Deactivate ":"Activate "}{label(t.code)}</Button>)}</Box>
    </Paper>}
    {owner&&<Paper variant="outlined" sx={panel}><Typography variant="subtitle1" sx={{fontWeight:600}}>Assign Cell Owner / create monthly period</Typography>
      <Box sx={fields}>
        <TextField select size="small" label="Cell" value={form.departmentId} onChange={e=>setForm({...form,departmentId:e.target.value})}><MenuItem value="">Select</MenuItem>{(departments.data??[]).map(d=><MenuItem key={String(d.id)} value={String(d.id)}>{label(d.code)} — {label(d.name)}</MenuItem>)}</TextField>
        <TextField select size="small" label="Cell Owner" value={form.ownerEmployeeId} onChange={e=>setForm({...form,ownerEmployeeId:e.target.value})}><MenuItem value="">Select</MenuItem>{(owners.data??[]).map(o=><MenuItem key={String(o.id)} value={String(o.id)}>{label(o.full_name)}</MenuItem>)}</TextField>
        {([["unit","Production unit"],["comparisonKey","Comparison basis"],["defaultDayTarget","Day target"],["standardDays","Standard month days"],["minutesPerDay","Minutes per OT day"]] as const).map(([k,name])=><TextField key={k} size="small" label={name} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/>)}
      </Box>
      <Typography variant="body2" color="text.secondary">One owner per cell/month. Use the same comparison key only when units and performance definitions are compatible.</Typography>
      <Box><Button variant="contained" disabled={mutation.isPending||Object.values(form).some(v=>!v.trim())||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)} onClick={()=>write("/periods",{...form,departmentId:Number(form.departmentId),ownerEmployeeId:Number(form.ownerEmployeeId),minutesPerDay:Number(form.minutesPerDay),periodStart:month+"-01"})}>Create period</Button></Box>
    </Paper>}
    {detail&&<Paper variant="outlined" sx={panel}>
      <Box sx={{display:"flex",alignItems:"center",gap:2,flexWrap:"wrap"}}><Typography variant="h6" sx={{fontWeight:700}}>Cell {label(detail.period.department_code)} — {label(detail.period.owner_name)}</Typography><Chip size="small" label={label(detail.period.state)}/></Box>
      <Typography variant="body2" color="text.secondary">Revision {label(detail.period.revision)} · {detail.members.length} roster members · Unit {label(detail.period.unit)}</Typography>
      {detail.run[0]&&<Alert severity={detail.run[0].complete?"success":"warning"}>{label(detail.run[0].message)}</Alert>}
      <Box sx={{display:"flex",gap:1,flexWrap:"wrap"}}>
        {owner&&!locked&&<Button size="small" variant="outlined" disabled={busy} onClick={()=>action("roster")}>Add current eligible roster</Button>}
        {owner&&!locked&&<Button size="small" variant="outlined" disabled={busy||!reviewed||!detail.members.length} onClick={()=>{action("review-roster");setReviewed(false);}}>Confirm reviewed roster</Button>}
        {update&&!locked&&<Button size="small" variant="outlined" disabled={busy} onClick={()=>action("refresh-sources")}>Refresh attendance / OT</Button>}
        {canRun&&!locked&&<Button size="small" variant="contained" disabled={busy} onClick={()=>action("queue")}>Queue calculation</Button>}
        {canRun&&detail.period.state==="QUEUED"&&<Button size="small" disabled={busy} onClick={()=>action("cancel")}>Cancel queued job</Button>}
        {financial&&has("PERFORMANCE_PRODUCTION_APPROVE")&&detail.period.state==="CALCULATED"&&<Button color="success" size="small" disabled={busy} onClick={()=>{if(window.confirm("Approve and permanently lock this monthly snapshot?"))action("approve");}}>Approve and lock</Button>}
        {has("PERFORMANCE_PRODUCTION_EXPORT")&&<Button size="small" onClick={exportXlsx}>Excel export</Button>}
      </Box>
      {owner&&!locked&&<Box component="label" sx={{display:"flex",gap:1,alignItems:"center"}}><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/> I verified the roster belongs to this historical period, including membership and exclusions.</Box>}
      <Divider/>
      <Box sx={{display:"flex",gap:1,flexWrap:"wrap"}}>
        {["results","members","entries","grades","cash"].filter(t=>t!=="cash"||financial).map(t=><Button key={t} size="small" variant={t===tab?"contained":"outlined"} onClick={()=>setTab(t)}>{t}</Button>)}
      </Box>
      {tab==="results"&&<><Typography variant="body2">Main Karigar results (latest calculated revision)</Typography><GridTable rows={detail.groups} columns={[...groupColumns,...(detail.financial?moneyColumns:[])]} onSelect={r=>{setGroupFilter(String(r.group_employee_id));setTab("members");}}/></>}
      {tab==="members"&&<>
        <TextField select size="small" label="Main Karigar" value={groupFilter} onChange={e=>setGroupFilter(e.target.value)}><MenuItem value="">All groups</MenuItem>{detail.members.filter(m=>m.employee_id===m.group_employee_id).map(m=><MenuItem key={String(m.employee_id)} value={String(m.employee_id)}>{label(m.group_name)}</MenuItem>)}</TextField>
        <GridTable rows={detail.members.filter(m=>!groupFilter||String(m.group_employee_id)===groupFilter)} columns={[["employee_id","Employee ID"],...memberColumns,...(detail.financial?[["salary","Salary"],["source_ot_amount","Source OT amount"],["paid_salary","Paid salary"]] as Column[]:[])]}/>
        {update&&!locked&&<BatchEditor key={selected+"-"+detail.period.revision+"-members"} kind="members" detail={detail} busy={busy} save={rows=>saveBatch("members",rows)}/>}
      </>}
      {tab==="entries"&&<><GridTable rows={detail.types} columns={[["purity_id","Type ID"],["code","Type"]]}/><GridTable rows={detail.entries} columns={[["group_employee_id","Group ID"],["purity_id","Type ID"],["production","Production"],["actual_loss","Actual loss"],["allowed_wastage","Allowed wastage"],...(detail.financial?[["wastage_cost","Wastage cost"]] as Column[]:[])]}/>{update&&!locked&&<BatchEditor key={selected+"-"+detail.period.revision+"-entries"} kind="entries" detail={detail} busy={busy} save={rows=>saveBatch("entries",rows)}/>}</>}
      {tab==="grades"&&<><GridTable rows={detail.grades} columns={[["minimum_percentage","Minimum %"],["grade","Grade"]]}/>{config&&!locked&&<BatchEditor key={selected+"-"+detail.period.revision+"-grades"} kind="grades" detail={detail} busy={busy} save={rows=>saveBatch("grades",rows)}/>}</>}
      {tab==="cash"&&<><GridTable rows={detail.cash} columns={[["group_employee_id","Group ID"],["cash","Verified cash"]]}/>{update&&!locked&&<BatchEditor key={selected+"-"+detail.period.revision+"-cash"} kind="cash" detail={detail} busy={busy} save={rows=>saveBatch("cash",rows)}/>}</>}
    </Paper>}
  </Box>;
}
