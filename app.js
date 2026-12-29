const $ = s => document.querySelector(s)
const cities = ['Hyderabad','Visakhapatnam','Bengaluru']
const roles = ['Analytical R&D','Quality Assurance','Regulatory Affairs','Pharmacovigilance','Clinical Data Management']
const checks = {
  fresher:'Accepts zero years of experience',
  degree:'Degree, batch and all other criteria match',
  shift:'Fixed day shift',
  direct:'Direct full-time hire, not contract or internship',
  bond:'No bond or acceptable terms up to one year',
  open:'Confirmed open'
}
const stages = ['Saved','Applied','Interview','Offer','Closed']
const tabs = ['Home','Discover','Tracker','Practice','Profile']
const key = 'joe-local-v1'
let data = {jobs:[], cities, roles, name:'', question:0}
try {
  const stored = localStorage.getItem(key)
  if (stored) data = JSON.parse(stored)
} catch(error) {
  alert('Cannot read local data. Check browser storage settings. '+error.message)
  throw error
}
function save(next) {
  try { localStorage.setItem(key,JSON.stringify(next)) }
  catch(error) { alert('Changes not saved: '+error.message); return false }
  data = next
  return true
}
const esc = value => String(value).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const today = () => new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'})
function screenJob(job) {
  if(job.date && job.date < today()) return ['Expired','Date has passed']
  const failed = [], unknown = []
  if(!data.cities.includes(job.city)) failed.push('Location outside preferences')
  if(!data.roles.includes(job.role)) failed.push('Role outside preferences')
  for(const [id,label] of Object.entries(checks)) {
    if(job[id]==='No') failed.push(label)
    else if(job[id]!=='Yes') unknown.push(label)
  }
  if(failed.length) return ['Skip','Unmet: '+failed.join('; ')]
  if(unknown.length) return ['Verify','Check: '+unknown.join('; ')]
  return ['Ready','All checks marked yes by you']
}
const options = (values,current) => values.map(v=>`<option ${v===current?'selected':''}>${esc(v)}</option>`).join('')
const select = (id,label,values,current) => `<label>${label}<select name="${id}">${options(values,current)}</select></label>`
const external = (url,label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label} &#8599;</a>`
const jump = (tab,label) => `<button data-tab="${tab}">${label}</button>`
let tab='Home', filter='All'
function card(job) {
  const [result,reason] = screenJob(job)
  const resume = ['Analytical RD v1','QA v1'][roles.indexOf(job.role)] || 'Tailor to role'
  return `<article><span class="tag ${result==='Ready'?'':'warn'}">${result}</span> &middot; ${job.stage}
    <h3>${esc(job.title)}</h3>${esc(job.company)} &middot; ${esc(job.city)}
    <p>${esc(job.kind)} ${esc(job.date)}</p><p>${reason}</p>
    <p>Resume: ${resume}</p>
    <div class="row">${external(job.url,'Open source')}<button data-edit="${data.jobs.indexOf(job)}">Edit status</button></div></article>`
}
function home() {
  const active = data.jobs.filter(j=>j.stage==='Saved')
  const ready = active.filter(j=>screenJob(j)[0]==='Ready')
  const verify = active.filter(j=>screenJob(j)[0]==='Verify')
  return `<section class="hero"><div class="tag">YOUR DAILY BRIEF</div>
    <h1>${data.name?'Hello, '+esc(data.name)+'.':'Find your next role.'}</h1>
    <p>${ready.length?`${ready.length} saved roles pass your checks.`:'Check the experience requirement before spending time on an application.'}</p>
    ${jump('Discover','Explore openings &rarr;')}</section>
    <div class="stats"><div><b>${ready.length}</b>Ready</div><div><b>${verify.length}</b>To verify</div><div><b>${data.jobs.filter(j=>['Applied','Interview','Offer'].includes(j.stage)).length}</b>In progress</div></div>
    <h2>Next up</h2><div class="grid">${[...ready,...verify].slice(0,3).map(card).join('')||`<article><h3>No active matches yet</h3><p>Find a listing in Discover, then use + Add job to save and check it here.</p>${jump('Tracker','View tracker')}</article>`}
    <article><span class="tag">INTERVIEW PRACTICE</span><h3>${esc(questions[data.question][0])}</h3>${jump('Practice','Practise now')}</article></div>`
}
let feed, feedError='', leadFilter='Role + city mentions'
const roleTerms=[/\b(analytical|ar&d|adl|method validation)\b/i,/\b(qa|quality assurance)\b/i,/\b(ra|regulatory affairs)\b/i,/\b(pharmacovigilance|drug safety)\b/i,/\b(cdm|clinical data management)\b/i]
const cityTerms=[/hyderabad/i,/visakhapatnam|vizag/i,/bengaluru|bangalore/i]
function hints(title){
  const role = roles.find((v,i)=>data.roles.includes(v)&&roleTerms[i].test(title))
  const city = cities.find((v,i)=>data.cities.includes(v)&&cityTerms[i].test(title))
  const kind = /walk[\s-]?in\b/i.test(title)?'Walk-in':'Vacancy'
  return {role,city,kind}
}
function headlines(){
  if(feedError)return `<p role="alert">${esc(feedError)}. Use the search links below.</p>`
  if(!feed)return '<p>Loading public notices...</p>'
  const checked=new Date(feed.checked)
  const notices=feed.posts.map((post,index)=>{
    const {role,kind}=hints(post.title)
    const signals=post.signals||[]
    const relevant=role||data.roles.some(r=>signals.includes(r))
    if(leadFilter==='Role + city mentions'&&(!relevant||!data.cities.some(c=>signals.includes(c))    ||signals.includes('Eligibility restriction')||post.experienced))return ''
        if(leadFilter==='Role mentions'&&(!relevant||post.experienced))return ''
    if(leadFilter==='Walk-ins'&&kind!=='Walk-in')return ''
    const saved=data.jobs.some(job=>canonical(job.url)===canonical(post.url))
    const date=new Date(post.published*1000).toLocaleDateString('en-IN')
    return `<article><small>${esc(post.source)} &middot; ${date}</small>
      <h3>${esc(post.title)}</h3>
      ${post.experienced?'<span class="tag warn">Asks for experience</span>':''}
      ${signals.length?`<p>Notice mentions: ${signals.map(esc).join(' / ')}</p>`:''}
      <div class="row">${external(post.url,'Read notice')}
      ${saved?jump('Tracker','Tracked'):`<button data-lead="${index}">Review &amp; save</button>`}</div></article>`
  }).join('')
  return `<small>Checked ${esc(checked.toLocaleString('en-IN'))}</small>
    ${Date.now()-checked.getTime()>86400000?'<p role="alert">Snapshot over 24 hours old. Check dates at source.</p>':''}
    ${feed.failed.length?`<p role="alert">Unavailable: ${esc(feed.failed.join(', '))}</p>`:''}
    <p>Role filters hide notices that only ask for experienced people. These are leads, not confirmed matches. A city may be an interview venue. Experience and shifts may refer to different jobs. Check the original notice.</p>
    ${select('leads','Show notices',['Role + city mentions','Role mentions','Walk-ins','All headlines'],leadFilter)}
    <div class="grid">${notices||'<article>No notices for this filter. Try Role mentions or All headlines.</article>'}</div>`
}
async function loadFeed(){
  try {
    const embedded=$('#snapshot')
    let snapshot
    if(embedded){
      snapshot=JSON.parse(embedded.textContent)
    }else{
      const response=await fetch('leads.json',{cache:'no-store'})
      if(!response.ok)throw new Error(`Feed unavailable (${response.status})`)
      snapshot=await response.json()
    }
    for(const post of snapshot.posts){
      const url=new URL(post.url)
      if(url.protocol!=='https:'||!['pharmawisdom.co.in','pharmawalks.in','www.rasayanika.com'].includes(url.host))throw new Error('Invalid notice source')
    }
    feed=snapshot
  }catch(error){feedError=error.message}
  if(tab==='Discover')render()
}
function discover(){
  return `<h2>Discover opportunities</h2>${headlines()}<h2>Search by city</h2><p>Search the past week on Google. These are searches, not verified vacancies. Open the employer notice and save its public URL with + Add job.</p>
    <div class="grid">${data.cities.map(city=>`<article><h3>${city}</h3><div class="row">${[...data.roles,'Walk-in'].map(role=>external('https://www.google.com/search?'+new URLSearchParams({q:`${city} ${role} M.Pharm fresher pharma`,tbs:'qdr:w'}),role)).join('')}</div></article>`).join('')}
    <article><h3>Employer careers</h3><div class="row">${external('https://careers.drreddys.com/',"Dr. Reddy's")}${external('https://careers.syngeneintl.com/','Syngene')}${external('https://mana-pharma.com/careers/','Mana Pharma')}</div><p>Confirm direct payroll, shift and eligibility before travelling. Never pay to interview.</p></article></div>`
}
function tracker(){
  const shown=data.jobs.filter(j=>filter==='All'||j.kind===filter||j.stage===filter||screenJob(j)[0]===filter)
  return `<h2>Application tracker</h2>${select('filter','Show',['All','Walk-in','Ready','Verify','Skip','Expired',...stages],filter)}
    <div class="grid">${shown.map(card).join('')||'<article>No records here. Use + Add job to start.</article>'}</div>`
}
function practice(){
  const [q,a]=questions[data.question]
  return `<h2>Interview practice</h2><article><span class="tag">${data.question+1} / ${questions.length}</span><h2>${esc(q)}</h2>
    <details><summary>Reveal answer</summary>${esc(a)}</details><p>Try saying it aloud in your own words.</p>
    <div class="row"><button data-step="-1">Previous</button><button class="primary" data-step="1">Next question</button></div></article>`
}
function profile(){
  return `<h2>Preferences</h2><article>${esc(data.name)}<p>${data.cities.join(' / ')}</p><p>${data.roles.join(' / ')}</p>
    <p>Fresher &middot; Fixed day shift &middot; Direct employment</p><button data-profile>Edit preferences</button></article>
    <h3>Install JOE</h3><p>On HTTPS or localhost, use your browser menu to install or add to your home screen. This preview has no login or cloud sync. Use a private device.</p>`
}
function render(){
  $('nav').innerHTML=tabs.map(t=>`<button data-tab="${t}" aria-current="${t===tab}">${t}</button>`).join('')
  $('main').innerHTML=({Home:home,Discover:discover,Tracker:tracker,Practice:practice,Profile:profile})[tab]()
}
const dialog=$('dialog'), form=$('form')
let editing
function openForm(title,fields,index){
  editing=index
  $('dialog h2').textContent=title
  $('#fields').innerHTML=fields
  $('[role=alert]').textContent=''
  dialog.showModal()
}
function jobForm(index=-1,lead=null){
  const j=lead?{...lead,...hints(lead.title)}:data.jobs[index]||{}
  const field=(id,label,type='text',required=true)=>`<label>${label}<input type="${type}" name="${id}" value="${esc(j[id]||'')}" ${required?'required':''}></label>`
  openForm(index<0?'Save an opportunity':'Update opportunity',
    select('stage','Status',stages,j.stage)+field('company','Employer')+field('title','Position')+
    field('url','Public job link (https://)','url')+select('kind','Type',['Vacancy','Walk-in'],j.kind)+
    field('date','Deadline or walk-in date (India)','date',false)+
    select('city','Work city',['Confirm city',...cities,'Other'],j.city)+
    select('role','Role family',['Confirm role',...roles,'Other'],j.role)+
    '<p>Check the full notice. Leave missing information as Unknown.</p>'+
    Object.entries(checks).map(([id,label])=>select(id,label,['Unknown','Yes','No'],j[id])).join('')+
    (index>=0?'<button type="button" id="remove">Delete record</button>':''),index)
}
function editProfile(){
  const choices=(id,list)=>list.map(v=>`<label><input type="checkbox" name="${id}" value="${esc(v)}" ${data[id].includes(v)?'checked':''}>${esc(v)}</label>`).join('')
  openForm('Your preferences',`<label>First name (optional)<input name="name" maxlength="25" value="${esc(data.name)}"></label>
    <h3>Cities</h3>${choices('cities',cities)}<h3>Roles</h3>${choices('roles',roles)}`,null)
}
function finish(next){
  if(!save(next)) return
  dialog.close()
  if(editing!==null){tab='Tracker';filter='All'}
  render()
}
function canonical(url){
  const u=new URL(url)
  for(const k of [...u.searchParams.keys()]) if(/^utm_/i.test(k)) u.searchParams.delete(k)
  u.searchParams.sort()
  return u.href
}
form.onsubmit=e=>{
  e.preventDefault()
  const fields=new FormData(form)
  const warn=text=>{$('[role=alert]').textContent=text}
  if(editing===null){
    const cities=fields.getAll('cities'),roles=fields.getAll('roles')
    if(!cities.length||!roles.length)return warn('Choose at least one city and role.')
    return finish({...data,cities,roles,name:fields.get('name').trim()})
  }
  const j=Object.fromEntries(fields)
  if(j.city==='Confirm city'||j.role==='Confirm role')return warn('Confirm the work city and role from the notice.')
  if(!j.company.trim()||!j.title.trim())return warn('Enter an employer and title.')
  const link=new URL(j.url)
  if(link.protocol!=='https:'||link.username||link.password)return warn('Use a public HTTPS link without credentials.')
  if(j.kind==='Walk-in'&&!j.date)return warn('Choose a walk-in date.')
  if(data.jobs.some((v,i)=>i!==editing&&canonical(v.url)===canonical(j.url)))return warn('This link is already in your tracker.')
  const jobs=[...data.jobs]
  if(editing<0)jobs.unshift(j)
  else jobs[editing]=j
  finish({...data,jobs})
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  const action=b.dataset
  if(action.tab){tab=action.tab;render();scrollTo(0,0)}
  if(action.step&&save({...data,question:(data.question+Number(action.step)+questions.length)%questions.length}))render()
  if('profile' in action)editProfile()
  if('edit' in action)jobForm(Number(action.edit))
  if('lead' in action)jobForm(-1,feed.posts[Number(action.lead)])
  if(b.id==='add')jobForm()
  if(b.id==='cancel')dialog.close()
  if(b.id==='remove'&&confirm('Delete this job?'))finish({...data,jobs:data.jobs.filter((_,i)=>i!==editing)})
})
$('main').onchange=e=>{
  if(e.target.name==='filter'){filter=e.target.value;render()}
  if(e.target.name==='leads'){leadFilter=e.target.value;render()}
}
render()
loadFeed()
if('serviceWorker' in navigator && location.protocol!=='file:'){
  navigator.serviceWorker.register('sw.js').catch(error=>{$('footer').append(' Offline support unavailable: '+error.message)})
}
