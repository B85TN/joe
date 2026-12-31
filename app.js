const $ = s => document.querySelector(s)
const cities = ['Hyderabad','Visakhapatnam','Bengaluru']
const roles = ['Analytical R&D','Quality Assurance','Regulatory Affairs','Pharmacovigilance','Clinical Data Management']
const labRoles = ['Quality Control','R&D','Microbiology','Clinical Research','Medical Writing']
const checks = {
  fresher:'Accepts zero years of experience',
  degree:'Degree, batch and all other criteria match',
  shift:'Fixed day shift',
  direct:'Direct full-time hire, not contract or internship',
  bond:'No bond or acceptable terms up to one year',
  open:'Confirmed open'
}
const stages = ['Saved','Applied','Interview','Offer','Rejected','Closed']
const tabs = ['Home','Jobs','Tracker','Practice','Health','Me']
const topics = ['HPLC','Reading a chromatogram','Validation and assay','Calculations','UV-Vis and TLC','Spectroscopy','Polarimetry and titrations','Quality assurance','Documentation','Industry','HR round']
const cards = [...questions,
  ['Tell me about yourself.','About 45 seconds: your degree and specialisation, your HPLC project and what you did yourself, your industrial training as an observer, then why you want this role.'],
  ['Why should we hire you?','Give one piece of evidence from your project, say honestly where your experience ends, and explain that you will learn their procedures before working alone.'],
  ['Why did you choose this role?','Link one task you enjoyed, such as checking whether results met the criteria, to what this job does every day.'],
  ['What did you do in your industrial training?','Say which departments you observed and what you learned. Do not present observation as hands-on work.'],
  ['What salary do you expect?','Ask for the budgeted range, monthly take-home and benefits first. Then consider the role and relocation cost together.'],
  ['Can you work in shifts?','Be clear and polite: you are looking for a fixed day shift. Ask what cover the role really needs.'],
  ['Will you continue working after marriage?','You plan a long-term career and are happy to discuss the attendance the role needs. Private plans can stay private.'],
  ['Do you have any questions for us?','Ask about training for new joiners, who you would report to, the shift and when they will give a decision.']]
const topicOf = i => i>=questions.length?10:Math.min(9,Math.floor(i/10))
const topicFor = {'Analytical R&D':'Validation and assay','Quality Assurance':'Quality assurance','Regulatory Affairs':'Documentation','Quality Control':'Calculations'}
const resumeNames = ['Analytical R&D resume','QA resume','Office roles resume']
const resumeFor = role => role==='Quality Assurance'?resumeNames[1]:['Regulatory Affairs','Pharmacovigilance','Clinical Data Management','Clinical Research','Medical Writing'].includes(role)?resumeNames[2]:resumeNames[0]

const key = 'joe-local-v1'
let data = {jobs:[], cities, roles, name:'', question:0, known:{}, topic:'All topics', seen:0}
try {
  const stored = localStorage.getItem(key)
  if (stored) data = {...data,...JSON.parse(stored)}
} catch(error) {
  alert('Cannot read local data. Check browser storage settings. '+error.message)
  throw error
}
const lastSeen = data.seen
function save(next) {
  try { localStorage.setItem(key,JSON.stringify(next)) }
  catch(error) { alert('Changes not saved: '+error.message); return false }
  data = next
  return true
}
const esc = value => String(value??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const today = () => new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'})
const dayGap = date => Math.round((Date.parse(date)-Date.parse(today()))/86400000)
const addDays = (date,n) => new Date(Date.parse(date)+n*86400000).toISOString().slice(0,10)
const niceDate = date => new Date(date+'T00:00:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'})
const safeUrl = value => { try { const u=new URL(value); return u.protocol==='https:'&&!u.username&&!u.password?u.href:'' } catch { return '' } }
const external = (url,label,cls='') => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
const act = (name,label,arg='',cls='') => `<button type="button" class="${cls}" data-act="${name}" data-arg="${esc(arg)}">${label}</button>`
const options = (values,current) => values.map(v=>`<option ${v===current?'selected':''}>${esc(v)}</option>`).join('')
const select = (id,label,values,current) => `<label>${label}<select name="${id}">${options(values,current)}</select></label>`
const tagClass = {'Good match':'','Check first':'warn','Other role':'warn','Not for you':'no','Date over':'no',Ready:'',Verify:'warn',Skip:'no',Expired:'no'}
const tag = text => `<span class="tag ${tagClass[text]??''}">${text}</span>`
const google = text => 'https://www.google.com/search?'+new URLSearchParams({q:text})
function toast(text){
  $('#toast').textContent=text
  $('#toast').classList.add('show')
  clearTimeout(toast.timer)
  toast.timer=setTimeout(()=>$('#toast').classList.remove('show'),3500)
}

/* Screening of collected notices */
const otherRole = 'Not one of your chosen roles'
function checkPosition(p,post){
  const fail=[],ask=[]
  if(!data.roles.includes(p.role)) fail.push(otherRole)
  if(p.men) fail.push('Invites men only')
  if(p.min>0) fail.push(`Needs experience: ${p.exp}`)
  else if(p.min===null) ask.push('Are freshers accepted? The notice does not say.')
  if(p.pharm===false) fail.push(`Asks for ${p.degrees.join(' / ')||'another degree'}`)
  else if(p.pharm===null) ask.push('Is M.Pharm (Pharmaceutical Analysis) accepted?')
  if(p.away) fail.push(`Job is in ${p.away}`)
  else if(!p.cities.length) ask.push('Which city is the job in?')
  else if(!p.cities.some(c=>data.cities.includes(c))) fail.push('Outside your cities')
  if(post.temporary==='title') fail.push('Internship or apprenticeship')
  if(post.shift) ask.push('Is a fixed day shift possible? The notice mentions night or rotating shifts.')
  return {p,fail,ask}
}
function judge(post){
  const rows=post.positions.map(p=>checkPosition(p,post)).sort((a,b)=>a.fail.length-b.fail.length||a.ask.length-b.ask.length)
  const mine=rows.filter(r=>data.roles.includes(r.p.role))
  const best=mine[0]
  const other=rows.find(r=>labRoles.includes(r.p.role)&&r.p.min===0&&r.fail.length===1&&r.fail[0]===otherRole)
  const last=post.end||post.deadline
  let level='Not for you',why='None of your chosen roles is in this notice.'
  if(best){
    level=best.fail.length?'Not for you':best.ask.length?'Check first':'Good match'
    why=`${best.p.role}: ${best.fail.length?best.fail.join('. '):best.ask.length?best.ask.join(' '):'freshers accepted, degree and city fit.'}`
  }
  if(level==='Not for you'&&other) [level,why]=['Other role',`${other.p.role} accepts freshers here, but it is not one of your chosen roles.`]
  if(last&&last<today()) [level,why]=['Date over','This date has passed.']
  return {level,why,best,rows,other}
}
const advice = {'Good match':'Worth applying.','Check first':'Call or email first.','Other role':'Only if you want to widen your search.','Not for you':'Skip this one.','Date over':'Too late for this one.'}
const adviceFor = (post,j) => post.official&&j.level==='Check first'?'Open the posting and check the years of experience.':advice[j.level]
const lead = j => ['Other role'].includes(j.level)?j.other:j.best||j.rows[0]
const when = post => {
  if(!post.start) return post.deadline?`Apply by ${niceDate(post.deadline)}`:''
  const gap=dayGap(post.start), range=niceDate(post.start)+(post.end>post.start?` to ${niceDate(post.end)}`:'')
  return range+(gap>1?` (in ${gap} days)`:gap===1?' (tomorrow)':post.end>today()?` (open now, ${dayGap(post.end)} more day${dayGap(post.end)===1?'':'s'})`:post.end===today()?' (last day today)':'')
}

/* Resumes are stored only on this device, in IndexedDB */
const resumeFiles = {}
const store = (mode,run) => new Promise((resolve,reject)=>{
  const open=indexedDB.open('joe-files',1)
  open.onupgradeneeded=()=>open.result.createObjectStore('resumes')
  open.onerror=()=>reject(open.error)
  open.onsuccess=()=>{
    const db=open.result, transaction=db.transaction('resumes',mode), request=run(transaction.objectStore('resumes'))
    transaction.oncomplete=()=>{db.close();resolve(request.result)}
    transaction.onerror=()=>{db.close();reject(transaction.error)}
  }
})
async function loadResumes(){
  for(const name of resumeNames){
    const file=await store('readonly',s=>s.get(name))
    if(file) resumeFiles[name]=file
  }
}
function openFile(file){
  const url=URL.createObjectURL(file), link=document.createElement('a')
  Object.assign(link,{href:url,download:file.name})
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}
const resumeButtons = name => resumeFiles[name]
  ? act('shareResume','Share or attach PDF',name,'primary')+act('openResume','Download',name)
  : act('goMe','Add this PDF to JOE')

/* Links prepared from a notice */
function calendar({text,start,end,details='',location='',daily=false}){
  const plain=d=>d.replaceAll('-','')
  const query={action:'TEMPLATE',text,details,location,dates:daily?`${plain(start)}T080000/${plain(start)}T081000`:`${plain(start)}/${plain(addDays(end||start,1))}`,ctz:'Asia/Kolkata'}
  if(daily) query.recur='RRULE:FREQ=DAILY'
  return 'https://calendar.google.com/calendar/render?'+new URLSearchParams(query)
}
const mail = (to,subject,body) => `mailto:${encodeURIComponent(to||'').replace('%40','@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
const signature = () => `Regards,\n${data.name||'[Your full name]'}\n[Your phone number]`
const evidence = role => role==='Quality Assurance'
  ? 'My academic project included evaluating accuracy, precision and system suitability of an HPLC method against acceptance criteria, and I observed QA and QC teams during industrial training.'
  : resumeFor(role)===resumeNames[2]
  ? 'I have completed Good Clinical Practice training, have experience searching scientific literature, and my academic work required careful documentation.'
  : 'My academic project covered RP-HPLC method development and validation using Shimadzu HPLC and LabSolutions, along with UV-visible spectroscopy.'
function applyMail(post,role){
  return mail(post.emails?.[0],`Application for ${role} - M.Pharm Pharmaceutical Analysis (2026)`,
`Dear Hiring Team,

I completed my M.Pharm in Pharmaceutical Analysis in 2026 and would like to apply for the ${role} position${post.company?` at ${post.company}`:''}. ${evidence(role)}

I am a fresher and can join within 15 days. Could you please confirm that freshers are considered, along with the work location and shift timing?

My resume is attached.

${signature()}`)
}
const shareLink = post => location.origin+location.pathname+'#job='+encodeURIComponent(post.url)
const whatsapp = text => 'https://wa.me/?text='+encodeURIComponent(text)

/* Collected notices */
let feed, feedError='', view='For you'
const views=['For you','Walk-ins','Other lab roles','Not for you','Job portals']
let judged=[]
const isSaved = post => data.jobs.some(j=>j.url&&canonical(j.url)===canonical(post.url))
function visible(name){
  /* Good matches first, then notices that clearly accept freshers, then the unknown ones */
  const order=x=>x.j.level==='Good match'?0:x.j.best.p.min===0?1:2
  if(name==='For you') return judged.filter(x=>['Good match','Check first'].includes(x.j.level)).sort((a,b)=>order(a)-order(b)||b.post.published-a.post.published)
  if(name==='Walk-ins') return judged.filter(x=>x.post.kind==='Walk-in'&&x.post.start&&x.j.level!=='Date over'&&(x.j.best||x.j.other)).sort((a,b)=>a.post.start.localeCompare(b.post.start))
  if(name==='Other lab roles') return judged.filter(x=>x.j.level==='Other role')
  return judged.filter(x=>x.j.level==='Not for you'&&x.j.best)
}
function noticeCard({post,j,i}){
  const best=lead(j)
  return `<article>${tag(j.level)} ${post.kind==='Walk-in'?'<span class="tag warn">Walk-in</span>':''} ${post.official?'<span class="tag">Company site</span>':''} ${lastSeen&&post.published>lastSeen?'<span class="tag">New</span>':''}
    <h3>${esc(post.company||post.title)}</h3>
    ${post.company?`<small>${esc(post.title)}</small>`:''}
    ${when(post)?`<p><b>${esc(when(post))}</b> ${esc(post.time)}</p>`:''}
    <p><b>${adviceFor(post,j)}</b> ${esc(j.why)}</p>
    ${best&&['Good match','Check first','Other role'].includes(j.level)?`<p>Use: <b>${resumeFor(best.p.role)}</b></p>`:''}
    <div class="row">${act('detail','See details',i,'primary')}${isSaved(post)?act('tab','In tracker','Tracker'):act('saveNotice','Save',i)}</div></article>`
}
function detailHtml(post,index){
  const j=judge(post), best=lead(j), role=best?.p.role||'', resume=resumeFor(role), skip=['Not for you','Date over'].includes(j.level)
  const place=post.venue||post.jobPlace, walkIn=post.kind==='Walk-in'
  const contact=[...(post.phones||[]).map(n=>`<a href="tel:+91${n}">Call ${n}</a>`),...(post.emails||[]).map(e=>`<span>${esc(e)}</span>`)].join(' ')
  const extra=(post.documents||[]).filter(d=>!/resume|certificat|photo|aadh?ar|id proof/i.test(d))
  const facts=[['When',when(post)],['Time',post.time],[walkIn?'Venue':'Address',place],['Job city',best?.p.cities.join(', ')||best?.p.away||'Not stated'],['Contact',null]]
  return `<div class="row">${tag(j.level)}<button type="button" data-act="close" style="margin-left:auto">Close</button></div>
    <h2>${esc(post.company||post.title)}</h2><small>${esc(post.title)}</small>
    <p class="note"><b>${adviceFor(post,j)}</b> ${esc(j.why)}</p>
    ${post.official?`<p>This link goes to the company's own posting, found through the career-ops job map. It may have closed.</p><div class="row">${external(post.url,'Open company posting &#8599;','primary')}</div>`:''}
    ${post.agency?'<p class="note">Posted by a consultancy or training institute, not the employer. Ask for the company name before you go, and never pay for a job or an interview.</p>':''}
    <dl>${facts.filter(f=>f[1]).map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}${contact?`<dt>Contact</dt><dd class="row">${contact}</dd>`:''}</dl>
    <h3>Jobs in this notice</h3>
    ${j.rows.length?[...j.rows].sort((a,b)=>data.roles.includes(b.p.role)-data.roles.includes(a.p.role)).slice(0,12).map(r=>`<div class="jobrow">${tag(r.fail.length?'Not for you':r.ask.length?'Check first':'Good match')} <b>${esc(r.p.role)}</b>
      <p>${esc(r.p.exp||'Experience not stated')} &middot; ${esc(r.p.degrees.join(' / ')||'Degree not stated')}</p><small>${esc([...r.fail,...r.ask].join('. ').replaceAll('..','.'))}</small></div>`).join(''):'<p>JOE could not read separate jobs here. Open the original notice.</p>'}
    ${skip?'<details><summary>If you still want to try</summary>':''}
    ${role?`<h3>Which resume</h3><p>Use your <b>${resume}</b>.</p><div class="row">${resumeButtons(resume)}</div>`:''}
    ${walkIn?`<h3>Take with you</h3><ul><li>3 printed copies of your ${resume}</li><li>M.Pharm and B.Pharm certificates and mark sheets: originals and copies</li><li>Photo ID original and copy, 4 passport photos</li><li>Your project summary, a pen and a calculator</li>
      ${extra.map(d=>`<li>Notice asks for: ${esc(d)}${/increment|salary|pay ?slip|reliev|experience|offer/i.test(d)?' <small>(for experienced people; freshers will not have this)</small>':''}</li>`).join('')}</ul>`:''}
    <h3>Ask before you ${walkIn?'travel':'apply'}</h3><ul>${(best&&!best.fail.filter(f=>f!==otherRole).length?best.ask:[]).map(a=>`<li>${esc(a)}</li>`).join('')}
      ${post.shift&&best&&!best.fail.length?'':`<li>Is it a fixed day shift?${post.shift?' <b>This notice mentions night or rotating shifts.</b>':''}</li>`}
      <li>Is it permanent, on company payroll?${post.temporary?' <b>This notice mentions contract, intern or apprentice terms.</b>':''}</li>
      <li>Is there a bond?${post.bond?' <b>This notice mentions one.</b>':''}</li></ul>
    ${topicFor[role]?`<div class="row">${act('topic',`Practise: ${topicFor[role]}`,topicFor[role])}</div>`:''}
    ${skip?'</details>':''}
    <h3>${skip?'More':'Next step'}</h3><div class="row">
      ${isSaved(post)?act('tab','In tracker','Tracker'):act('saveNotice','Save to tracker',index,skip?'':'primary')}
      ${post.emails?.length&&!skip?`<a href="${esc(applyMail(post,role||'advertised'))}">Email application</a>`:''}
      ${post.start?external(calendar({text:`Walk-in: ${post.company||post.title}`,start:post.start,end:post.end,details:`${post.time}\nTake: ${resume}\n${post.url}`,location:place}),'Add to calendar'):''}
      ${place?external('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place),'Map'):''}
      ${external(whatsapp(`${post.company||post.title}\n${when(post)}\n${j.level}: ${j.why}\n${shareLink(post)}`),'WhatsApp')}
      ${external(post.url,'Original notice &#8599;')}</div>
    <p><small>JOE read this automatically and can make mistakes. Check the original notice before you travel or apply.</small></p>`
}
function showDetail(html){ $('#detail').innerHTML=html; if(!$('#detail').open)$('#detail').showModal(); $('#detail').scrollTop=0 }

/* Job portals */
const portalQuery={'Analytical R&D':['analytical-r-d','pharma analytical R&D'],'Quality Assurance':['pharma-quality-assurance','pharma quality assurance'],'Regulatory Affairs':['regulatory-affairs','pharma regulatory affairs'],'Pharmacovigilance':['pharmacovigilance','pharmacovigilance drug safety'],'Clinical Data Management':['clinical-data-management','clinical data management']}
let portalRole=data.roles[0], portalCity=data.cities[0]
const employers=[['Dr. Reddy\'s','https://careers.drreddys.com/'],['Aurobindo','https://www.aurobindo.com/careers'],['Gland Pharma','https://glandpharma.com/careers'],['Aragen','https://www.aragen.com/careers/'],['Sai Life Sciences','https://sailife.com/careers/'],['Biological E','https://www.biologicale.com/careers.html'],['Optimus','https://optimuspharma.com/careers/'],['Mana Pharma','https://mana-pharma.com/careers/'],['Syngene','https://careers.syngeneintl.com/'],['Eurofins','https://careers.smartrecruiters.com/Eurofins'],['Pfizer','https://pfizer.wd1.myworkdayjobs.com/PfizerCareers'],['Sanofi','https://jobs.sanofi.com/en/search-jobs/India'],['Novartis','https://www.novartis.com/careers/career-search'],['Amgen','https://careers.amgen.com/en/search-jobs/India'],['IQVIA','https://jobs.iqvia.com/en'],['ICON','https://careers.iconplc.com/'],['Parexel','https://jobs.parexel.com/en/search-jobs/India'],['Thermo Fisher','https://jobs.thermofisher.com/global/en'],['Accenture','https://www.accenture.com/in-en/careers/jobsearch?jk=pharmacovigilance'],['Cognizant','https://careers.cognizant.com/india-en/jobs/?keyword=pharmacovigilance'],['Indegene','https://careers.indegene.com/'],
  ...['Divi\'s Laboratories','Laurus Labs','Hetero','MSN Laboratories','Natco Pharma','Granules India','Bharat Biotech','Biocon'].map(n=>[n,google(n+' careers official site')])]
function portals(){
  const [slug,words]=portalQuery[portalRole], city=portalCity==='Bengaluru'?'Bangalore':portalCity, q=encodeURIComponent
  const links=[['Naukri',`https://www.naukri.com/${slug}-jobs-in-${city.toLowerCase()}?experience=0`],
    ['LinkedIn',`https://www.linkedin.com/jobs/search/?keywords=${q(words)}&location=${q(portalCity+', India')}&f_E=1%2C2&f_TPR=r604800`],
    ['Indeed',`https://in.indeed.com/jobs?q=${q(words+' fresher')}&l=${q(city)}&fromage=7`],
    ['Foundit',`https://www.foundit.in/srp/results?query=${q(words)}&locations=${q(city)}&experienceRanges=0~1`],
    ['Google Jobs',`https://www.google.com/search?q=${q(words+' fresher jobs '+city)}&udm=8`],
    ['National Career Service','https://www.ncs.gov.in/']]
  return `<p>These portals do not let other apps copy their jobs, so JOE opens them with your role, city and fresher filter filled in. Found one? Use <b>+ Add job</b> and JOE will track it.</p>
    <article>${select('portalRole','Role',data.roles,portalRole)}${select('portalCity','City',data.cities,portalCity)}
    <div class="row">${links.map(([n,u])=>external(u,n+' &#8599;')).join('')}</div>
    <p><small>Tip: turn on job alerts in Naukri and LinkedIn after searching, so new jobs reach you as notifications.</small></p></article>
    <h2>Company career pages</h2><article><div class="row">${employers.map(([n,u])=>external(u,esc(n))).join('')}</div></article>`
}
function jobs(){
  const count=name=>name==='Job portals'||!feed?'':` (${visible(name).length})`
  const help={'For you':'Freshers accepted or not stated, in your roles and cities.','Walk-ins':'Upcoming dates with a pharmacy lab or office role. Read the verdict before travelling.','Other lab roles':'Open to freshers, but outside the roles you chose. Only if you want to widen the search.','Not for you':'Your roles, but something does not fit. Shown so you can see why.'}
  const chips=`<div class="chips">${views.map(v=>`<button data-act="view" data-arg="${v}" aria-pressed="${v===view}">${v}${count(v)}</button>`).join('')}</div>`
  if(view==='Job portals') return `<h2>Find jobs</h2>${chips}${portals()}`
  if(feedError) return `<h2>Find jobs</h2>${chips}<p role="alert">${esc(feedError)}. Try Job portals.</p>`
  if(!feed) return `<h2>Find jobs</h2>${chips}<p>Loading notices...</p>`
  const list=visible(view), down=feed.sources.filter(s=>!s.ok).map(s=>s.name), checked=new Date(feed.checked)
  return `<h2>Find jobs</h2>${chips}<p>${help[view]}</p><div class="grid">${list.map(noticeCard).join('')||`<article><h3>Nothing here today</h3><p>JOE read ${feed.posts.length} notices. Try the portals, where most fresher jobs are posted.</p>${act('view','Open job portals','Job portals','primary')}</article>`}</div>
    <small>${feed.posts.length} notices from ${feed.sources.filter(s=>s.ok).length} sites, checked ${esc(checked.toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}))}.${down.length?` Not reachable: ${esc(down.join(', '))}.`:''}</small>
    ${Date.now()-checked>129600000?'<p role="alert">This list is more than a day old. Check dates in the original notice.</p>':''}`
}
async function loadFeed(){
  try {
    const embedded=$('#snapshot')
    let snapshot
    if(embedded) snapshot=JSON.parse(embedded.textContent)
    else {
      const response=await fetch('leads.json',{cache:'no-store'})
      if(!response.ok)throw new Error(`Notices unavailable (${response.status})`)
      snapshot=await response.json()
    }
    if(snapshot.version!==2)throw new Error('Notices are being updated')
    snapshot.posts=snapshot.posts.filter(p=>safeUrl(p.url))
    feed=snapshot
    rejudge()
  }catch(error){feedError=error.message}
  render()
  openShared()
}
const rejudge = () => { if(feed) judged=feed.posts.map((post,i)=>({post,i,j:judge(post)})) }
function openShared(){
  const match=location.hash.match(/^#job=(.+)$/)
  if(!match) return
  history.replaceState(null,'',location.pathname+location.search)
  let url=''
  try { url=safeUrl(decodeURIComponent(match[1])) } catch { /* malformed link: handled below */ }
  const index=feed?feed.posts.findIndex(p=>p.url===url):-1
  if(index>=0) showDetail(detailHtml(feed.posts[index],index))
  else toast('That shared job is no longer in the list.')
}

/* Tracker */
function screenJob(job) {
  if(job.date && job.date < today() && (job.stage||'Saved')==='Saved') return ['Expired','Date has passed']
  const failed = [], unknown = []
  if(job.city==='Confirm city') unknown.push('Work city')
  else if(!data.cities.includes(job.city)) failed.push('Location outside preferences')
  if(job.role==='Confirm role') unknown.push('Role')
  else if(!data.roles.includes(job.role)) failed.push('Role outside preferences')
  for(const [id,label] of Object.entries(checks)) {
    if(job[id]==='No') failed.push(label)
    else if(job[id]!=='Yes') unknown.push(label)
  }
  if(failed.length) return ['Skip','Unmet: '+failed.join('; ')]
  if(unknown.length) return ['Verify','Still to confirm: '+unknown.join('; ')]
  return ['Ready','All checks marked yes by you']
}
const followUpDue = j => j.stage==='Applied'&&j.applied&&!j.followed&&dayGap(j.applied)<=-7
const followMail = j => mail(j.notice?.emails?.[0],`Follow-up: ${j.title}`,`Dear Hiring Team,\n\nI applied for the ${j.title} position${j.applied?` on ${niceDate(j.applied)}`:''} and remain interested. Could you please share the status of my application or let me know if you need anything further?\n\nThank you for your time.\n\n${signature()}`)
let filter='All'
function jobCard(job) {
  const [result,reason] = screenJob(job), i=data.jobs.indexOf(job), saved=(job.stage||'Saved')==='Saved'
  return `<article>${tag(result)} <span class="tag">${esc(job.stage)}</span> ${followUpDue(job)?'<span class="tag warn">Follow up now</span>':''}
    <h3>${esc(job.title)}</h3>${esc(job.company)} &middot; ${esc(job.city)}
    ${job.date?`<p><b>${esc(job.kind)}: ${niceDate(job.date)}</b>${dayGap(job.date)>=0?` (${dayGap(job.date)} days left)`:''}</p>`:''}
    ${job.applied?`<p>Applied ${niceDate(job.applied)}${job.followed?`, followed up ${niceDate(job.followed)}`:''}</p>`:''}
    ${saved?`<p>${esc(reason)}</p>`:''}<p>Use: <b>${resumeFor(job.role)}</b></p>${job.notes?`<p><small>${esc(job.notes)}</small></p>`:''}
    <div class="row">${saved?act('applied','I applied today',i,'primary'):''}${followUpDue(job)?`<a class="primary" href="${esc(followMail(job))}">Write follow-up</a>${act('followed','Done',i)}`:''}
    ${job.notice?act('savedDetail','Details',i):safeUrl(job.url)?external(job.url,'Open link &#8599;'):''}${act('edit','Edit',i)}</div></article>`
}
function tracker(){
  const shown=data.jobs.filter(j=>filter==='All'||j.kind===filter||j.stage===filter||(filter==='Follow up now'?followUpDue(j):screenJob(j)[0]===filter))
  const n=s=>data.jobs.filter(j=>s.includes(j.stage)).length, sent=n(['Applied','Interview','Offer','Rejected'])
  return `<h2>My applications</h2><div class="stats"><div><b>${sent}</b>Applied</div><div><b>${n(['Interview'])}</b>Interviews</div><div><b>${n(['Offer'])}</b>Offers</div><div><b>${sent?Math.round(100*n(['Interview','Offer','Rejected'])/sent):0}%</b>Replied</div></div>
    ${select('filter','Show',['All','Follow up now','Walk-in','Ready','Verify','Skip','Expired',...stages],filter)}
    <div class="grid">${shown.map(jobCard).join('')||'<article>Nothing here yet. Save a job from Jobs, or use + Add job.</article>'}</div>`
}

/* Home */
function home() {
  const due=data.jobs.filter(followUpDue), soon=data.jobs.filter(j=>j.stage==='Saved'&&j.date&&dayGap(j.date)>=0&&dayGap(j.date)<=7)
  const good=visible('For you'), fresh=lastSeen?good.filter(x=>x.post.published>lastSeen).length:good.length
  const learnt=Object.values(data.known).filter(Boolean).length
  const steps=[...due.map(j=>`Follow up with ${esc(j.company)}`),...soon.map(j=>`${esc(j.kind)} at ${esc(j.company)}: ${niceDate(j.date)}`)]
  const missing=resumeNames.slice(0,2).filter(n=>!resumeFiles[n])
  return `<section class="hero"><h1>${data.name?'Hello, '+esc(data.name.split(' ')[0]):'Hello'}</h1>
    <p>${!feed?'Checking notices...':fresh?`${fresh} ${lastSeen?'new ':''}job${fresh>1?'s':''} to look at.`:'No new jobs in your roles since your last visit.'}</p>${act('tab','See jobs','Jobs')}</section>
    <div class="grid"><article><h3>Today</h3>${steps.length?`<ul>${steps.map(s=>`<li>${s}</li>`).join('')}</ul>${act('tab','Open tracker','Tracker')}`:'<p>No follow-ups or walk-ins due.</p>'}
      ${missing.length?`<p class="note">Add your ${missing.join(' and ')} in Me, so you can attach the right one quickly.</p>${act('tab','Add resumes','Me')}`:''}</article>
    <article><h3>Interview practice</h3><progress max="${cards.length}" value="${learnt}"></progress><p>${learnt} of ${cards.length} questions known.</p>${act('tab','Practise 10 minutes','Practice')}</article></div>
    ${good.length?`<h2>Look at these first</h2><div class="grid">${good.slice(0,3).map(noticeCard).join('')}</div>`:''}`
}

/* Practice */
let hideKnown=true
const pool = () => cards.map((_,i)=>i).filter(i=>(data.topic==='All topics'||topics[topicOf(i)]===data.topic)&&!(hideKnown&&data.known[i]))
function practice(){
  const list=pool(), i=list.includes(data.question)?data.question:list[0]
  const inTopic=cards.map((_,n)=>n).filter(n=>data.topic==='All topics'||topics[topicOf(n)]===data.topic), learnt=inTopic.filter(n=>data.known[n]).length
  return `<h2>Interview practice</h2>${select('topic','Topic',['All topics',...topics],data.topic)}
    <progress max="${inTopic.length}" value="${learnt}"></progress><p>${learnt} of ${inTopic.length} known <label><input type="checkbox" name="hideKnown" ${hideKnown?'checked':''}>Hide questions I know</label></p>
    ${i===undefined?`<article><h3>You know every question here.</h3><p>Choose another topic or untick the box to revise.</p></article>`:`<article><span class="tag">${topics[topicOf(i)]}</span><h2>${esc(cards[i][0])}</h2>
    <p>Say your answer aloud first.</p><details><summary>Show answer</summary>${esc(cards[i][1])}</details>
    <div class="row">${act('know','I know this',i,'primary')}${act('again','Practise again',i)}</div></article>`}`
}

/* Me */
function me(){
  const sent=data.jobs.filter(j=>['Applied','Interview','Offer','Rejected'].includes(j.stage)).length, interviews=data.jobs.filter(j=>j.stage==='Interview').length
  return `<h2>My resumes</h2><p>Files stay on this phone only. JOE tells you which one to use for each job.</p>
    <div class="grid">${resumeNames.map((n,i)=>`<article><h3>${n}</h3><p><small>${['Analytical R&D, method validation, QC','Quality Assurance, IPQA, documentation','Regulatory, drug safety, clinical data'][i]}</small></p>
      ${resumeFiles[n]?`<p>${esc(resumeFiles[n].name)}</p><div class="row">${resumeButtons(n)}${act('removeResume','Remove',n)}</div>`:`<label>Choose PDF<input type="file" accept="application/pdf,.pdf" data-resume="${n}"></label>`}</article>`).join('')}</div>
    <h2>My preferences</h2><article>${esc(data.name||'No name added')}<p>${data.cities.join(', ')}</p><p>${data.roles.map(esc).join(', ')}</p>${act('profile','Edit')}</article>
    <h2>Reminders and backup</h2><article><p>JOE cannot send notifications, so set a daily calendar reminder to open it.</p>
    <div class="row">${external(calendar({text:'Open JOE and check jobs',start:addDays(today(),1),details:location.origin+location.pathname,daily:true}),'Remind me daily at 8 AM')}
    ${external(whatsapp(`My job search: ${sent} applied, ${interviews} interviews, ${Object.values(data.known).filter(Boolean).length} practice questions known.`),'Share my progress')}</div>
    <p>Clearing browser data deletes your tracker. Save a backup sometimes. Health records are not in this backup.</p>
    <div class="row">${act('backup','Save backup')}<label>Restore backup<input type="file" accept="application/json,.json" data-restore></label></div></article>`
}

/* Health: stored apart from job data, never shared and never part of the job backup */
const healthKey='joe-health-v1'
const moods=['Not set','Great','Good','Okay','Low','Stressed']
const symptomNames=['Cramps','Headache','Tired','Bloating','Back pain','Acne','Mood swings']
/* Approximate kcal for one usual portion; every value can be changed when adding */
const foods={'Idli (1)':60,'Plain dosa (1)':150,'Masala dosa (1)':330,'Pesarattu (1)':150,'Vada (1)':135,'Upma (1 bowl)':250,'Poha (1 plate)':250,'Puri (1)':100,'Chapati (1)':110,'Plain paratha (1)':200,'Aloo paratha (1)':290,'Bread (1 slice)':75,'Cooked rice (1 cup)':200,'Curd rice (1 cup)':210,'Pulihora or lemon rice (1 cup)':280,'Veg biryani (1 plate)':450,'Chicken biryani (1 plate)':550,'Dal (1 cup)':180,'Sambar (1 cup)':130,'Rasam (1 cup)':50,'Vegetable curry (1 cup)':150,'Paneer curry (1 cup)':350,'Chicken curry (1 cup)':280,'Fish curry (1 cup)':230,'Boiled egg (1)':75,'Omelette (2 eggs)':190,'Curd (1 cup)':130,'Milk (1 glass)':130,'Buttermilk (1 glass)':40,'Tea with milk and sugar (1 cup)':70,'Coffee with milk and sugar (1 cup)':80,'Banana (1)':105,'Apple (1)':95,'Orange (1)':60,'Guava (1)':40,'Papaya (1 cup)':60,'Mango (1 cup)':100,'Peanuts (1 handful)':170,'Almonds (10)':70,'Biscuits (2)':90,'Samosa (1)':260,'Instant noodles (1 pack)':310,'Chips (small pack)':160,'Ice cream (1 scoop)':140,'Gulab jamun (1)':150,'Soft drink (300 ml)':130,'Ghee (1 teaspoon)':45}
let health={periods:[],usual:28,target:'',days:{}}, healthBlocked=''
try {
  const stored=localStorage.getItem(healthKey)
  if(stored)health={...health,...JSON.parse(stored)}
} catch(error) { healthBlocked=error.message }
function saveHealth(next){
  if(healthBlocked){alert('Health records could not be read, so nothing was changed: '+healthBlocked);return false}
  try { localStorage.setItem(healthKey,JSON.stringify(next)) }
  catch(error) { alert('Not saved: '+error.message); return false }
  health=next
  return true
}
let healthView='Period', healthDay=today()
const between=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)
const plural=(n,word)=>`${n} ${word}${n===1?'':'s'}`
const dayLog=date=>({foods:[],water:0,sleep:'',move:'',mood:'Not set',symptoms:[],note:'',...health.days[date]})
const calories=date=>dayLog(date).foods.reduce((sum,f)=>sum+f.kcal,0)
function cycleInfo(){
  const list=[...health.periods].sort((a,b)=>a.start.localeCompare(b.start)), last=list.at(-1)
  const gaps=list.slice(1).map((p,i)=>between(list[i].start,p.start))
  /* Very long gaps usually mean a period was not logged, so they do not move the estimate */
  const used=gaps.filter(n=>n>=15&&n<=90).slice(-6)
  const length=used.length?Math.round(used.reduce((a,b)=>a+b,0)/used.length):health.usual
  const spread=used.length>1?Math.min(7,Math.max(2,Math.ceil((Math.max(...used)-Math.min(...used))/2))):4
  if(!last)return {list,gaps,used,length}
  const day=between(last.start,today())+1, active=!last.end&&day<=14
  const notes=[]
  if(gaps.slice(-6).some(n=>n<21||n>35))notes.push('A recent gap between periods was shorter than 21 or longer than 35 days.')
  if(list.slice(-6).some(p=>p.end&&between(p.start,p.end)+1>7)||active&&day>7)notes.push('A period lasted more than 7 days.')
  if(day>90)notes.push('No period is recorded for more than 90 days.')
  return {list,gaps,used,length,last,day,active,notes,from:addDays(last.start,length-spread),to:addDays(last.start,length+spread)}
}
function periodView(){
  const c=cycleInfo()
  let status='<p>Add the first day of your last period to begin.</p>'
  if(c.last){
    const late=between(c.to,today()), clash=data.jobs.filter(j=>j.stage!=='Closed'&&j.date>=today()&&j.date>=c.from&&j.date<=c.to)
    status=`<h3>${c.active?`Period day ${c.day}`:`Day ${c.day} of your cycle`}</h3>
      <p>${late>0?`Your period is ${plural(late,'day')} past the expected dates.`:`Next period likely between <b>${niceDate(c.from)}</b> and <b>${niceDate(c.to)}</b>.`}</p>
      <p><small>${c.used.length?`Based on ${plural(c.used.length,'recorded cycle')}, average ${c.length} days.`:`Based on a ${c.length}-day cycle until you record more.`} This is only an estimate. Do not use it to avoid or plan pregnancy.</small></p>
      ${clash.map(j=>`<p class="note">${esc(j.company)} on ${niceDate(j.date)} falls in these dates. Pack what you need.</p>`).join('')}
      ${c.notes.length?`<p class="note">${c.notes.join(' ')} It is worth talking to a doctor, and sooner if you have severe pain, very heavy bleeding or bleeding between periods.</p>`:''}`
  }
  return `<article>${status}<div class="row">${c.active?act('periodEnd','Period ended today','','primary'):act('periodStart','Period started today','','primary')}</div></article>
    <article><h3>Add or correct dates</h3><label>First day<input type="date" id="pStart" max="${today()}"></label><label>Last day, if finished<input type="date" id="pEnd" max="${today()}"></label>${act('periodAdd','Save dates')}
      <label>My usual cycle length in days<input type="number" min="15" max="90" data-health="usual" value="${esc(health.usual)}"></label></article>
    ${c.list.length?`<article><h3>History</h3>${c.list.map((p,i)=>`<div class="jobrow row"><span>${niceDate(p.start)} ${p.start.slice(0,4)}${p.end?`, ${plural(between(p.start,p.end)+1,'day')}`:''}${c.gaps[i]?` <small>Next came after ${c.gaps[i]} days</small>`:''}</span>${act('periodRemove','Delete',p.start)}</div>`).reverse().join('')}</article>`:''}`
}
const dayPicker=()=>`<label>Day<input type="date" data-health="day" max="${today()}" value="${healthDay}"></label>`
const lastWeek=()=>Array.from({length:7},(_,i)=>addDays(today(),-i))
function foodView(){
  const log=dayLog(healthDay), total=calories(healthDay), target=Number(health.target)||0, logged=lastWeek().filter(d=>dayLog(d).foods.length)
  return `<article>${dayPicker()}<h3>${total} kcal${target?` of ${target}`:''}</h3>${target?`<progress max="${target}" value="${Math.min(total,target)}"></progress>`:''}
      ${log.foods.map((f,i)=>`<div class="jobrow row"><span>${esc(f.name)} <small>${f.kcal} kcal</small></span>${act('foodRemove','Remove',i)}</div>`).join('')||'<p>Nothing added for this day.</p>'}</article>
    <article><h3>Add food</h3><label>Food<input id="foodName" list="foodList" maxlength="60" placeholder="Type or choose" data-health="food"></label><datalist id="foodList">${Object.keys(foods).map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
      <label>Portions<input id="foodCount" type="number" min="0.25" max="20" step="0.25" value="1"></label><label>Calories in one portion<input id="foodKcal" type="number" min="0" max="3000"></label>${act('foodAdd','Add','','primary')}
      <p><small>Values are rough. Oil, portion size and recipe change them, so correct any number.</small></p></article>
    <article><h3>Last 7 days</h3>${logged.length?`${logged.map(d=>`<p>${niceDate(d)}: <b>${calories(d)}</b> kcal</p>`).join('')}<p>Average on days you logged: <b>${Math.round(logged.reduce((s,d)=>s+calories(d),0)/logged.length)}</b> kcal</p>`:'<p>No food recorded yet.</p>'}
      <label>Daily calorie goal, optional<input type="number" min="0" max="6000" data-health="target" value="${esc(health.target)}"></label>
      ${target&&target<1200?'<p class="note">That is low for most adults. Please check it with a doctor or dietitian first.</p>':'<p><small>JOE does not suggest a goal. A doctor or dietitian can help you choose one.</small></p>'}</article>`
}
function dailyView(){
  const log=dayLog(healthDay), week=lastWeek().map(dayLog)
  const average=(field,unit)=>{const v=week.map(d=>Number(d[field])).filter(Boolean);return v.length?`${(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1)} ${unit}`:'not recorded'}
  return `<article>${dayPicker()}<h3>Water: ${log.water} ${log.water===1?'glass':'glasses'}</h3><div class="row">${act('water','Add a glass',1,'primary')}${act('water','Remove one',-1)}</div>
      <label>Sleep in hours<input type="number" min="0" max="24" step="0.5" data-health="sleep" value="${esc(log.sleep)}"></label>
      <label>Walking or exercise in minutes<input type="number" min="0" max="600" data-health="move" value="${esc(log.move)}"></label>
      <label>Mood<select data-health="mood">${options(moods,log.mood)}</select></label>
      <h3>How do you feel?</h3>${symptomNames.map(s=>`<label><input type="checkbox" data-health="symptom" value="${s}" ${log.symptoms.includes(s)?'checked':''}>${s}</label>`).join('')}
      <label>Private note<textarea rows="2" maxlength="500" data-health="note">${esc(log.note)}</textarea></label></article>
    <article><h3>Last 7 days, average</h3><p>Water: ${average('water','glasses')}</p><p>Sleep: ${average('sleep','hours')}</p><p>Exercise: ${average('move','minutes')}</p></article>`
}
function healthTab(){
  const show={Period:periodView,Food:foodView,Daily:dailyView}
  return `<h2>My health</h2><div class="chips">${Object.keys(show).map(v=>`<button data-act="healthView" data-arg="${v}" aria-pressed="${v===healthView}">${v}</button>`).join('')}</div>
    <div class="grid">${show[healthView]()}</div>
    <details><summary>Privacy and backup</summary><p>These records stay in this browser on this phone. JOE does not send them anywhere, and they are not in the job backup or your progress message. Anyone who can unlock this phone can open them.</p>
    <div class="row">${act('healthBackup','Save health backup')}${act('healthClear','Delete all health records')}</div><label>Restore health backup<input type="file" accept="application/json,.json" data-health="restore"></label></details>`
}
const isDay=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))
function addPeriod(start,end=''){
  if(!isDay(start)||start>today())return toast('Choose a first day that is not in the future.')
  if(end&&(!isDay(end)||end<start||end>today()||between(start,end)>30))return toast('Check the last day.')
  const others=health.periods.filter(p=>p.start!==start)
  if(others.some(p=>Math.abs(between(p.start,start))<10||start<=p.end&&(end||start)>=p.start))return toast('This is too close to another recorded period. Delete that one first if it is wrong.')
  if(saveHealth({...health,periods:[...others,{start,end}]})){render();toast('Saved on this phone.')}
}
const editDay=(fields,date=healthDay)=>saveHealth({...health,days:{...health.days,[date]:{...dayLog(date),...fields}}})
const bounded=(value,max)=>value===''?'':Math.min(max,Math.max(0,Number(value)||0))
async function healthChange(input){
  const field=input.dataset.health, value=input.value
  if(field==='food'){if(foods[value]!==undefined)$('#foodKcal').value=foods[value];return}
  if(field==='day')healthDay=isDay(value)&&value<=today()?value:today()
  else if(field==='usual')saveHealth({...health,usual:Math.min(90,Math.max(15,Math.round(Number(value))||28))})
  else if(field==='target')saveHealth({...health,target:bounded(value,6000)||''})
  else if(field==='sleep')editDay({sleep:bounded(value,24)})
  else if(field==='move')editDay({move:bounded(value,600)})
  else if(field==='mood')editDay({mood:value})
  else if(field==='note')editDay({note:value})
  else if(field==='symptom')editDay({symptoms:symptomNames.filter(s=>s===value?input.checked:dayLog(healthDay).symptoms.includes(s))})
  else if(field==='restore'&&input.files[0])return restoreHealth(input.files[0])
  render()
}
async function restoreHealth(file){
  try {
    const next=JSON.parse(await file.text())
    if(next.type!=='joe-health'||!Array.isArray(next.periods)||!next.periods.every(p=>isDay(p.start)&&(!p.end||isDay(p.end)))||typeof next.days!=='object'||!next.days)throw new Error('This is not a JOE health backup')
    if(!confirm('Replace the health records on this phone with this backup?'))return
    const days={}
    for(const [date,d] of Object.entries(next.days)) if(isDay(date))days[date]={foods:(Array.isArray(d.foods)?d.foods:[]).map(f=>({name:String(f.name).slice(0,60),kcal:Math.round(Number(f.kcal))||0})),water:Number(d.water)||0,sleep:bounded(d.sleep??'',24),move:bounded(d.move??'',600),mood:moods.includes(d.mood)?d.mood:'Not set',symptoms:symptomNames.filter(s=>d.symptoms?.includes(s)),note:String(d.note??'').slice(0,500)}
    if(saveHealth({periods:next.periods.map(p=>({start:p.start,end:p.end||''})),usual:Number(next.usual)||28,target:Number(next.target)||'',days})){render();toast('Health backup restored.')}
  } catch(error) { toast('Not restored: '+error.message) }
}
const healthActions={
  healthView:v=>{healthView=v;render()},
  periodStart:()=>addPeriod(today()),
  periodAdd:()=>addPeriod($('#pStart').value,$('#pEnd').value),
  periodEnd:()=>{const last=cycleInfo().last;if(saveHealth({...health,periods:health.periods.map(p=>p.start===last.start?{...p,end:today()}:p)}))render()},
  periodRemove:start=>{if(confirm('Delete this period record?')&&saveHealth({...health,periods:health.periods.filter(p=>p.start!==start)}))render()},
  foodAdd:()=>{
    const name=$('#foodName').value.trim(), count=Number($('#foodCount').value), kcal=$('#foodKcal').value
    if(!name||kcal===''||!(count>0&&count<=20)||!(Number(kcal)>=0&&Number(kcal)<=3000))return toast('Enter a food, portions and calories.')
    if(editDay({foods:[...dayLog(healthDay).foods,{name:count===1?name:`${name} x ${count}`,kcal:Math.round(count*Number(kcal))}]}))render()
  },
  foodRemove:i=>{if(editDay({foods:dayLog(healthDay).foods.filter((_,n)=>n!==Number(i))}))render()},
  water:n=>{if(editDay({water:Math.min(30,Math.max(0,dayLog(healthDay).water+Number(n)))}))render()},
  healthBackup:()=>openFile(new File([JSON.stringify({type:'joe-health',...health})],`JOE-health-${today()}.json`,{type:'application/json'})),
  healthClear:()=>{
    if(!confirm('Delete all period, food and daily records from this phone? This cannot be undone.'))return
    localStorage.removeItem(healthKey)
    health={periods:[],usual:28,target:'',days:{}};healthBlocked='';render();toast('Health records deleted.')
  }
}

let tab='Home'
function render(){
  $('nav').innerHTML=tabs.map(t=>`<button data-act="tab" data-arg="${t}" aria-current="${t===tab}">${t}</button>`).join('')
  $('main').innerHTML=({Home:home,Jobs:jobs,Tracker:tracker,Practice:practice,Health:healthTab,Me:me})[tab]()
}

/* Forms */
const editor=$('#editor'), form=$('form')
let editing
function openForm(title,fields,index){
  editing=index
  $('#editor h2').textContent=title
  $('#fields').innerHTML=fields
  $('#editor [role=alert]').textContent=''
  editor.showModal()
}
function jobForm(index=-1){
  const j=data.jobs[index]||{}
  const field=(id,label,type='text',required=false)=>`<label>${label}<input type="${type}" name="${id}" value="${esc(j[id])}" ${required?'required':''}></label>`
  openForm(index<0?'Add a job':'Update job',
    select('stage','Status',stages,j.stage)+field('company','Company','text',true)+field('title','Job title','text',true)+
    field('url','Link, if there is one (https://)','url')+select('kind','Type',['Vacancy','Walk-in'],j.kind)+
    field('date','Last date or walk-in date','date')+field('applied','Date applied','date')+
    select('city','Work city',['Confirm city',...cities,'Other'],j.city)+
    select('role','Role',['Confirm role',...roles,'Other'],j.role)+
    `<label>Notes: contact person, questions they asked, feedback<textarea name="notes" rows="3">${esc(j.notes)}</textarea></label>`+
    `<details ${index<0?'open':''}><summary>Is it right for you?</summary><p>Read the full notice. Leave Unknown if it does not say.</p>${Object.entries(checks).map(([id,label])=>select(id,label,['Unknown','Yes','No'],j[id])).join('')}</details>`+
    (index>=0?act('remove','Delete this job'):''),index)
}
function editProfile(){
  const choices=(id,list)=>list.map(v=>`<label><input type="checkbox" name="${id}" value="${esc(v)}" ${data[id].includes(v)?'checked':''}>${esc(v)}</label>`).join('')
  openForm('My preferences',`<label>Your full name, used in email drafts<input name="name" maxlength="60" value="${esc(data.name)}"></label>
    <h3>Cities</h3>${choices('cities',cities)}<h3>Roles</h3>${choices('roles',roles)}`,null)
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
  const warn=text=>{$('#editor [role=alert]').textContent=text}
  if(editing===null){
    const cities=fields.getAll('cities'),roles=fields.getAll('roles')
    if(!cities.length||!roles.length)return warn('Choose at least one city and role.')
    if(save({...data,cities,roles,name:fields.get('name').trim()})){portalRole=roles[0];portalCity=cities[0];rejudge();editor.close();render()}
    return
  }
  const j=Object.fromEntries(fields)
  if(!j.company.trim()||!j.title.trim())return warn('Enter a company and job title.')
  if(j.url&&!safeUrl(j.url))return warn('Use a public link that starts with https://')
  if(j.kind==='Walk-in'&&!j.date)return warn('Choose the walk-in date.')
  if(j.url&&data.jobs.some((v,i)=>i!==editing&&v.url&&canonical(v.url)===canonical(j.url)))return warn('This link is already in your tracker.')
  if(j.stage==='Applied'&&!j.applied)j.applied=today()
  const list=[...data.jobs]
  if(editing<0)list.unshift(j)
  else list[editing]={...list[editing],...j}
  if(save({...data,jobs:list})){editor.close();tab='Tracker';filter='All';render()}
}
function saveNotice(i){
  const post=feed.posts[i], j=judge(post), best=lead(j)
  if(isSaved(post))return
  const job={stage:'Saved',company:post.company||'Company not named',title:best?`${best.p.role} - ${post.title}`.slice(0,120):post.title.slice(0,120),url:post.url,kind:post.kind,date:post.end||post.deadline,
    city:best?.p.cities.find(c=>data.cities.includes(c))||(best?.p.away?'Other':'Confirm city'),role:best?(roles.includes(best.p.role)?best.p.role:'Other'):'Confirm role',
    fresher:best?.p.min===0?'Yes':best?.p.min>0?'No':'Unknown',notice:post}
  for(const id of Object.keys(checks)) job[id]??='Unknown'
  if(save({...data,jobs:[job,...data.jobs]})){toast('Saved to your tracker.');render();if($('#detail').open)showDetail(detailHtml(post,i))}
}
const change=(i,fields,text)=>{if(save({...data,jobs:data.jobs.map((j,n)=>n===i?{...j,...fields}:j)})){render();toast(text)}}
function learn(i,known){
  const list=pool(), next=list[(list.indexOf(i)+1)%list.length]
  if(save({...data,known:{...data.known,[i]:known},question:next??i}))render()
}
const actions={
  ...healthActions,
  tab:t=>{for(const d of [editor,$('#detail')])if(d.open)d.close();if(t==='Jobs'&&feed)save({...data,seen:Date.now()/1000});tab=t;render();scrollTo(0,0)},
  view:v=>{tab='Jobs';view=v;render()},
  detail:i=>showDetail(detailHtml(feed.posts[i],i)),
  savedDetail:i=>showDetail(detailHtml(data.jobs[i].notice,-1)),
  saveNotice:i=>saveNotice(Number(i)),
  add:()=>jobForm(), edit:i=>jobForm(Number(i)), profile:editProfile,
  close:()=>{for(const d of [editor,$('#detail')])if(d.open)d.close()},
  remove:()=>{if(confirm('Delete this job?')&&save({...data,jobs:data.jobs.filter((_,i)=>i!==editing)})){editor.close();render()}},
  applied:i=>change(Number(i),{stage:'Applied',applied:today()},'Marked as applied. JOE will remind you to follow up in 7 days.'),
  followed:i=>change(Number(i),{followed:today()},'Follow-up recorded.'),
  know:i=>learn(Number(i),true), again:i=>learn(Number(i),false),
  topic:t=>{if(save({...data,topic:t}))actions.tab('Practice')},
  goMe:()=>actions.tab('Me'),
  openResume:n=>openFile(resumeFiles[n]),
  async shareResume(n){
    const files=[resumeFiles[n]]
    if(!navigator.canShare?.({files})){openFile(files[0]);return toast('Downloaded. Attach it from your Downloads folder.')}
    try { await navigator.share({files}) } catch(error) { if(error.name!=='AbortError')toast('Could not share: '+error.message) }
  },
  async removeResume(n){
    if(!confirm(`Remove ${n} from JOE?`))return
    try { await store('readwrite',s=>s.delete(n)); delete resumeFiles[n]; render() } catch(error) { toast('Not removed: '+error.message) }
  },
  backup:()=>openFile(new File([JSON.stringify(data)],`JOE-backup-${today()}.json`,{type:'application/json'}))
}
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-act]')
  if(button)actions[button.dataset.act](button.dataset.arg)
})
async function restore(file){
  try {
    const next=JSON.parse(await file.text())
    if(!Array.isArray(next.jobs)||!next.jobs.every(j=>j&&typeof j.title==='string'&&(!j.url||safeUrl(j.url))&&(!j.notice||safeUrl(j.notice.url))))throw new Error('This is not a JOE backup')
    if(!confirm(`Replace the current tracker with ${next.jobs.length} jobs from this backup?`))return
    const pick=(list,chosen)=>{const kept=list.filter(v=>chosen?.includes(v));return kept.length?kept:list}
    if(save({...data,jobs:next.jobs,name:String(next.name||''),known:next.known||{},cities:pick(cities,next.cities),roles:pick(roles,next.roles)})){rejudge();render();toast('Backup restored.')}
  } catch(error) { toast('Not restored: '+error.message) }
}
$('main').onchange=async e=>{
  if(e.target.dataset.health)return healthChange(e.target)
  const {name,value,dataset,files,checked}=e.target
  if(name==='filter')filter=value
  else if(name==='portalRole')portalRole=value
  else if(name==='portalCity')portalCity=value
  else if(name==='topic')save({...data,topic:value})
  else if(name==='hideKnown')hideKnown=checked
  else if('restore' in dataset)return files[0]&&restore(files[0])
  else if(dataset.resume&&files[0]){
    if(files[0].size>5e6||!/\.pdf$/i.test(files[0].name))return toast('Choose a PDF smaller than 5 MB.')
    try { await store('readwrite',s=>s.put(files[0],dataset.resume)); resumeFiles[dataset.resume]=files[0]; toast('Saved on this phone.') }
    catch(error) { return toast('Not saved: '+error.message) }
  }
  render()
}
render()
loadFeed()
loadResumes().then(render).catch(error=>toast('Resume storage unavailable: '+error.message))
addEventListener('hashchange',openShared)
if('serviceWorker' in navigator && location.protocol!=='file:'){
  navigator.serviceWorker.register('sw.js').catch(error=>{$('footer').append(' Offline support unavailable: '+error.message)})
}
