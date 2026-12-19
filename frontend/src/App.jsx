import React, { createContext, useContext, useEffect, useState } from "react";
import { Routes, Route, Navigate, NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, Users, GraduationCap, BookOpen, CalendarDays, ClipboardCheck, Wallet, FileText, LogOut, Menu, X, Bell, Search, Plus, Pencil, Trash2, ShieldCheck } from "lucide-react";
import api from "./api";

const AuthContext = createContext(null);
const useAuth = () => useContext(AuthContext);
const nav = [
  ["Dashboard","/","dashboard"],["Students","/students","students"],["Teachers","/teachers","teachers"],
  ["Courses","/courses","courses"],["Attendance","/attendance","attendance"],["Fees","/fees","fees"]
];
const icons = { dashboard:LayoutDashboard, students:Users, teachers:GraduationCap, courses:BookOpen, attendance:ClipboardCheck, fees:Wallet };

// BrightPath Academy logo: a gold rising path over an open book,
// on a navy-to-blue rounded square. Inline SVG so it stays sharp.
function LogoMark({ size = 42 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="BrightPath Academy logo">
      <defs>
        <linearGradient id="bp-logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#16283f" />
          <stop offset="1" stopColor="#3468d7" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="12" fill="url(#bp-logo-g)" />
      <path d="M11 30 C17 30 19 22 25 18.5 C29 16.2 32 14.5 35.5 11.5" fill="none" stroke="#f6b73c" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="37.5" cy="10" r="2.7" fill="#ffd166" />
      <path d="M9 35.5 C14 33 19.5 33 24 35.8 C28.5 33 34 33 39 35.5 L39 40.5 C34 38 28.5 38 24 40.8 C19.5 38 14 38 9 40.5 Z" fill="#ffffff" />
      <path d="M24 35.8 L24 40.8" stroke="#3468d7" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function Login() {
  const [email,setEmail]=useState(""), [password,setPassword]=useState(""), [error,setError]=useState(""), [busy,setBusy]=useState(false);
  const { login }=useAuth();
  async function submit(e){e.preventDefault();setError("");setBusy(true);try{await login(email,password)}catch(err){setError(err.response?.data?.message||"Unable to sign in")}finally{setBusy(false)}}
  return <div className="login-wrap"><div className="login-card"><div className="brand-mark login-logo"><LogoMark size={56}/></div><p className="eyebrow">BRIGHTPATH ACADEMY</p><h1>Welcome back</h1><p className="muted">Sign in to manage your tuition institute.</p><form onSubmit={submit}><label>Email address</label><input type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)} required/><label>Password</label><input type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={e=>setPassword(e.target.value)} required/><button className="primary full" disabled={busy}>{busy?"Signing in…":"Sign in"}</button>{error&&<p className="error">{error}</p>}</form></div></div>
}

function Shell(){
  const {user,logout}=useAuth(); const [open,setOpen]=useState(false); const navigate=useNavigate();
  return <div className="app-shell"><aside className={`sidebar ${open?"sidebar-open":""}`}><div className="brand"><div className="brand-mark"><LogoMark size={42}/></div><div><b>BrightPath</b><small>ACADEMY CMS</small></div><button className="mobile-close" onClick={()=>setOpen(false)}><X/></button></div><div className="side-label">WORKSPACE</div><nav>{nav.map(([label,path,key])=>{const Icon=icons[key];return <NavLink end={path==="/"} to={path} key={path} onClick={()=>setOpen(false)} className={({isActive})=>isActive?"nav-link active":"nav-link"}><Icon size={18}/><span>{label}</span></NavLink>})}</nav><div className="sidebar-bottom"><div className="secure"><ShieldCheck size={17}/><span>Secure workspace</span></div><button className="nav-link logout" onClick={()=>{logout();navigate("/login")}}><LogOut size={18}/>Sign out</button></div></aside>{open&&<div className="scrim" onClick={()=>setOpen(false)}/>}<main className="main"><header className="topbar"><button className="mobile-menu" onClick={()=>setOpen(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> Management</div><div className="top-actions"><button className="icon-btn"><Bell size={18}/></button><div className="avatar">{user?.name?.[0]?.toUpperCase()||"B"}</div><div className="user-meta"><b>{user?.name}</b><small>{user?.role}</small></div></div></header><div className="page-wrap"><Routes><Route path="/" element={<Dashboard/>}/>{nav.slice(1).map(([label,path,key])=><Route key={path} path={path} element={<Records resource={key} title={label}/>}/>)}<Route path="*" element={<Navigate to="/" replace/>}/></Routes></div></main></div>
}

function Dashboard(){
 const [data,setData]=useState(null),[recent,setRecent]=useState([]);
 useEffect(()=>{api.get("/dashboard").then(r=>setData(r.data)).catch(()=>{});api.get("/records/students").then(r=>setRecent(r.data.slice(0,5))).catch(()=>{})},[]);
 const cards=[["Active students",data?.students??"—",Users,"blue"],["Teachers",data?.teachers??"—",GraduationCap,"violet"],["Courses",data?.courses??"—",BookOpen,"orange"],["Collected fees",data?`Rs. ${Number(data.collectedFees).toLocaleString()}`:"—",Wallet,"green"]];
 return <><div className="page-heading"><div><p className="eyebrow">OVERVIEW</p><h1>Dashboard</h1><p className="muted">Here’s what’s happening at your academy today.</p></div><span className="date-pill">{new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric",year:"numeric"})}</span></div><div className="stats-grid">{cards.map(([label,value,Icon,color])=><div className="stat-card" key={label}><div className={`stat-icon ${color}`}><Icon size={20}/></div><p>{label}</p><h2>{value}</h2><small>Current records</small></div>)}</div><div className="dashboard-grid"><section className="panel"><div className="panel-head"><div><h3>Recently added students</h3><p className="muted">Latest student registrations</p></div><a href="/students">View all</a></div>{recent.length?<div className="table-scroll"><table><thead><tr><th>Student</th><th>Course</th><th>Status</th></tr></thead><tbody>{recent.map(s=><tr key={s._id}><td><b>{s.name}</b><small>{s.email||s.phone||"—"}</small></td><td>{s.course||"—"}</td><td><span className={`status ${s.status==="Active"?"paid":"pending"}`}>{s.status}</span></td></tr>)}</tbody></table></div>:<div className="empty">Student records will appear here once added.</div>}</section><section className="panel quick-panel"><h3>Academy snapshot</h3><p className="muted">A quick look at daily operations.</p>{[["Pending fee records",data?.pendingFees],["Attendance entries",data?.attendance]].map(([k,v])=><div className="snapshot-row" key={k}><span>{k}</span><b>{v??"—"}</b></div>)}</section></div></>
}

const fields={
 students:[["name","Full name","text",true],["email","Email","email"],["phone","Phone","text"],["guardian","Parent / guardian","text"],["course","Course","text"],["className","Class","text"],["monthlyFee","Monthly fee (PKR)","number"],["status","Status","select",false,["Active","Inactive"]]],
 teachers:[["name","Full name","text",true],["email","Email address","email",true],["phone","Phone","text"],["subject","Subject","text"],["qualification","Qualification","text"],["salary","Monthly salary (PKR)","number"],["password","Login password (optional, 8+ chars)","password"]],
 courses:[["name","Course name","text",true],["subject","Subject","text"],["duration","Duration","text"],["monthlyFee","Monthly fee (PKR)","number"],["description","Description","textarea"]],

 attendance:[["student","Student name","text",true],["className","Class","text"],["date","Date","date",true],["status","Attendance status","select",true,["Present","Absent","Late"]],["markedBy","Marked by","text"]],
 fees:[["student","Student name","text",true],["amount","Amount (PKR)","number",true],["month","Fee month","month",true],["dueDate","Due date","date"],["paidDate","Paid date","date"],["status","Payment status","select",true,["Paid","Pending","Overdue"]],["method","Payment method","text"]]
};
// Today's date in the user's local timezone as YYYY-MM-DD (for date inputs).
// Built from local date parts — toISOString() is UTC and can be a day off in Pakistan.
function todayLocal(){const d=new Date();const p=n=>String(n).padStart(2,"0");return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`}
// "2026-12-19" -> "19 Dec 2026" for table display (stored value unchanged).
function formatDate(value){if(!value)return "—";const d=new Date(`${value}T00:00:00`);return isNaN(d)?String(value):d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}
function Records({resource,title}){
 const {user}=useAuth();const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[modal,setModal]=useState(false),[editing,setEditing]=useState(null),[form,setForm]=useState({}),[search,setSearch]=useState(""),[error,setError]=useState("");
 const schema=fields[resource]; const canEdit=user?.role==="admin"||resource==="attendance"; const canDelete=user?.role==="admin";
 async function load(){setLoading(true);try{const r=await api.get(`/records/${resource}`);setRows(r.data)}catch(e){setError(e.response?.data?.message||"Could not load records")}finally{setLoading(false)}}
 useEffect(()=>{load();setSearch("");},[resource]);
 function start(row=null){setEditing(row);setForm(row?Object.fromEntries(schema.map(f=>[f[0],row[f[0]]??""])):resource==="attendance"?{date:todayLocal()}:{});setError("");setModal(true)}
 async function save(e){e.preventDefault();setError("");try{const payload={...form};if(resource==="teachers"&&!editing&&payload.password){await api.post("/auth/create-teacher",payload)}else{delete payload.password;if(editing)await api.put(`/records/${resource}/${editing._id}`,payload);else await api.post(`/records/${resource}`,payload)}setModal(false);load()}catch(err){setError(err.response?.data?.message||"Unable to save record")}}
 async function remove(id){if(!confirm("Delete this record permanently?"))return;try{await api.delete(`/records/${resource}/${id}`);load()}catch(e){alert(e.response?.data?.message||"Delete failed")}}
 const filtered=rows.filter(row=>schema.filter(f=>f[0]!=="password").some(f=>String(row[f[0]]??"").toLowerCase().includes(search.toLowerCase())));
 return <><div className="page-heading"><div><p className="eyebrow">ACADEMY MANAGEMENT</p><h1>{title}</h1><p className="muted">Manage and maintain your {title.toLowerCase()} records.</p></div>{canEdit&&<button className="primary" onClick={()=>start()}><Plus size={17}/> Add {title.replace(/s$/,"")}</button>}</div><section className="panel records-panel"><div className="toolbar"><div className="searchbox"><Search size={17}/><input placeholder={`Search ${title.toLowerCase()}…`} value={search} onChange={e=>setSearch(e.target.value)}/></div><span className="record-count">{filtered.length} records</span></div>{error&&!modal&&<p className="error">{error}</p>}{loading?<div className="empty">Loading records…</div>:filtered.length?<div className="table-scroll"><table><thead><tr>{schema.filter(f=>f[0]!=="password").map(f=><th key={f[0]}>{f[1]}</th>)}{(canEdit||canDelete)&&<th>Actions</th>}</tr></thead><tbody>{filtered.map(row=><tr key={row._id}>{schema.filter(f=>f[0]!=="password").map(f=><td key={f[0]}>{f[0]==="status"?<span className={`status ${["Paid","Present","Active"].includes(row[f[0]])?"paid":["Absent","Overdue","Inactive"].includes(row[f[0]])?"danger":"pending"}`}>{row[f[0]]||"—"}</span>:resource==="attendance"&&f[0]==="date"?formatDate(row[f[0]]):f[0].toLowerCase().includes("fee")||f[0]==="amount"||f[0]==="salary"?`Rs. ${Number(row[f[0]]||0).toLocaleString()}`:String(row[f[0]]??"—")}</td>)}{(canEdit||canDelete)&&<td><div className="actions">{canEdit&&<button className="action-btn" title="Edit" onClick={()=>start(row)}><Pencil size={16}/></button>}{canDelete&&<button className="action-btn danger" title="Delete" onClick={()=>remove(row._id)}><Trash2 size={16}/></button>}</div></td>}</tr>)}</tbody></table></div>:<div className="empty">No {title.toLowerCase()} found. {canEdit?"Add your first record to get started.":"Records will appear here when available."}</div>}</section>{modal&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setModal(false)}><div className="modal"><div className="modal-head"><div><h2>{editing?"Edit":"Add"} {title.replace(/s$/,"")}</h2><p className="muted">Enter the details below.</p></div><button className="icon-btn" onClick={()=>setModal(false)}><X/></button></div><form onSubmit={save}><div className="form-grid">{schema.map(([key,label,type,required,options])=><div className={type==="textarea"?"field span-2":"field"} key={key}><label>{label}{required?" *":""}</label>{type==="select"?<select required={required} value={form[key]??options[0]} onChange={e=>setForm({...form,[key]:e.target.value})}>{options.map(o=><option key={o}>{o}</option>)}</select>:type==="textarea"?<textarea rows="3" value={form[key]??""} onChange={e=>setForm({...form,[key]:e.target.value})}/>:<input type={type} required={required} min={type==="number"?0:undefined} value={form[key]??""} onChange={e=>setForm({...form,[key]:e.target.value})}/>}</div>)}</div>{error&&<p className="error">{error}</p>}<div className="modal-actions"><button type="button" className="secondary" onClick={()=>setModal(false)}>Cancel</button><button className="primary">{editing?"Save changes":"Create record"}</button></div></form></div></div>}</>
}

export default function App(){
 const [user,setUser]=useState(null),[checking,setChecking]=useState(true);
 useEffect(()=>{const token=localStorage.getItem("bp_token");if(token)api.get("/auth/me").then(r=>setUser(r.data.user)).catch(()=>localStorage.removeItem("bp_token")).finally(()=>setChecking(false));else setChecking(false)},[]);
 async function login(email,password){const r=await api.post("/auth/login",{email,password});localStorage.setItem("bp_token",r.data.token);setUser(r.data.user)}
 function logout(){localStorage.removeItem("bp_token");setUser(null)}
 if(checking)return <div className="loading-screen">Loading BrightPath Academy…</div>;
 return <AuthContext.Provider value={{user,login,logout}}>{user?<Shell/>:<Routes><Route path="/login" element={<Login/>}/><Route path="*" element={<Navigate to="/login" replace/>}/></Routes>}</AuthContext.Provider>
}
