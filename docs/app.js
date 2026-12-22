'use strict';
const baseline = window.LAB_DATA;
const byId = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tag = v => {
    const bad=['P1','Offline','Failure','High','At risk','Noncompliant','Yes (escalate)'];
    const warn=['P2','Attention','Medium','Unknown','Investigating'];
    const good=['Healthy','Success','Compliant','Resolved'];
    return '<span class="tag '+(bad.includes(v)?'bad':warn.includes(v)?'warn':good.includes(v)?'good':'neutral')+'">'+esc(v)+'</span>';
};
const metric = (label,num,note) => '<div class="metric"><span>'+esc(label)+'</span><strong>'+esc(num)+'</strong><small>'+esc(note)+'</small></div>';
const kv = values => '<dl class="kv">'+Object.entries(values).map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>';
const timeline = rows => '<ol class="timeline">'+rows.map(r=>'<li><small>'+esc(r[0])+'</small>'+esc(r[1])+'</li>').join('')+'</ol>';
const options = (id, values) => {
    byId(id).innerHTML=values.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('');
};
const table = (headers,rows) => '<div class="table-wrap"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
const cells = arr => arr.map(v=>'<td>'+v+'</td>').join('');
const choose = (id,label) => '<button type="button" class="linkbtn" data-select="'+esc(id)+'">'+esc(label)+'</button>';
const find = (rows,id) => rows.find(r=>r.id===id);
const count = (rows,key,val) => rows.filter(r=>r[key]===val).length;
let selected, activities, state;
const guides={
    Connectivity:'Confirm scope and adapter status; review connectivity and DNS with approved tools.',
    Service:'Check the service state and relevant event summary; obtain approval before restarting anything.',
    Storage:'Check free space; document approved cleanup options and verify again.',
    Security:'Preserve reported evidence; do not investigate beyond authorization. Escalate to security.',
    Deployment:'Verify prerequisites, preview deployment, and document the simulated result.',
    Help:'Confirm the request and provide the approved knowledge-base instructions.'
};
function reset(){
    state=JSON.parse(JSON.stringify(baseline));activities={};byId('ticket-search').value='';byId('ticket-status').value='All statuses';selected=state.tickets[0]?.id;
    options('client',['All clients',...new Set(state.tickets.map(t=>t.client))]);
    options('priority',['All priorities','P1','P2','P3','Unknown']);
    byId('feedback').textContent='Actions affect browser demo state only.'; render();
}
function render(){
    const m=baseline.metrics;
    byId('metrics').innerHTML=metric('Open / investigating',state.tickets.filter(t=>t.status!=='Resolved').length,'of '+m.tickets+' generated tickets')+metric('P1 tickets',m.p1,'Highest priority')+metric('Escalation flags',count(state.tickets,'escalate','Yes'),'Includes demo escalations')+metric('Offline endpoints',m.offline,'of '+state.devices.length+' devices');
    const c=byId('client').value,p=byId('priority').value,q=byId('ticket-search').value.trim().toLowerCase(),status=byId('ticket-status').value;
    const visible=state.tickets.filter(t=>(c==='All clients'||t.client===c)&&(p==='All priorities'||t.priority===p)&&(!status||status==='All statuses'||t.status===status)&&(!q||[t.id,t.subject,t.client,t.device,t.category].join(' ').toLowerCase().includes(q))).sort((a,b)=>a.priority.localeCompare(b.priority)||a.id.localeCompare(b.id));
    byId('matches').textContent=visible.length+' of '+state.tickets.length+' tickets';
    byId('tickets').innerHTML=table(['Ticket / issue','Client','Priority','Status','Escalate'],visible.map(t=>'<tr'+(t.id===selected?' class="selected"':'')+'>'+cells([choose(t.id,t.id)+'<div>'+esc(t.subject)+'</div>',esc(t.client),tag(t.priority),tag(t.status),tag(t.escalate==='Yes'?'Yes (escalate)':'No')])+'</tr>'));
    const t=find(state.tickets,selected);
    if(t){
        const d=find(state.devices,t.device)||{};
        byId('detail').innerHTML='<p>'+tag(t.priority)+' '+tag(t.status)+'</p><h3>'+esc(t.id+' · '+t.subject)+'</h3>'+kv({'Client':t.client,'Device':t.device,'Impact / urgency':t.impact+' / '+t.urgency,'Endpoint':d.health,'Escalation':t.escalate,'Category':t.category})+'<div class="callout">'+esc(t.reason)+'</div><p>'+esc(guides[t.category]||'Verify intake.')+'</p>';
        byId('timeline').innerHTML=timeline([['Intake • synthetic',t.subject],['Java triage',t.priority+' — '+t.reason],...(activities[t.id]||[])]);
        byId('review').disabled=t.status==='Resolved';byId('escalate').disabled=t.status==='Resolved';byId('resolve').disabled=t.status==='Resolved';
    }else{byId('detail').textContent='No ticket selected.';byId('timeline').textContent='';byId('review').disabled=true;byId('escalate').disabled=true;byId('resolve').disabled=true;}
    byId('devices').innerHTML=state.devices.map(d=>'<article class="device"><div class="device-top"><h3>'+choose(d.id,d.id)+'</h3>'+tag(d.health)+'</div><p>'+esc(d.client)+'</p><p>'+esc(d.freeGB)+' GB free · Service '+esc(d.service)+'</p><p>Online: '+esc(d.online)+' · Errors: '+esc(d.errors)+'</p></article>').join('');
    byId('deployments').innerHTML=table(['Run','Endpoint','Application','Mode','Outcome','Log'],state.deployments.map(d=>'<tr>'+cells([esc(d.id),esc(d.device),esc(d.application),esc(d.mode),tag(d.status),esc(d.detail)])+'</tr>'));
    byId('warnings').textContent='Java validation: '+baseline.warnings.length+' rejected or invalid record warnings. '+baseline.warnings.join('; ');
    if(typeof syncWorkspace==='function')syncWorkspace();
}
function action(kind){
    const t=find(state.tickets,selected);if(!t||t.status==='Resolved')return;
    const events=activities[t.id] ||= [];
    if(kind==='review'){t.status='Investigating';events.push(['Browser demo • step '+(events.length+1),guides[t.category]+' Diagnostic review documented; no machine changes.']);}
    else if(kind==='resolve'){t.status='Resolved';t.escalate='No';events.push(['Browser demo • step '+(events.length+1),'Resolved simulation; document outcome and verify user confirmation.']);}
    else{t.escalate='Yes';t.status='Escalated';t.reason='Manual escalation requested; route with documented evidence.';events.push(['Browser demo • step '+(events.length+1),'Escalation requested; hand off ticket context and evidence to lead.']);}
    byId('feedback').textContent=kind==='review'?'Simulated review recorded.':kind==='resolve'?'Simulated resolution recorded.':'Simulated escalation recorded.';render();
}
byId('tickets').addEventListener('click',e=>{const b=e.target.closest('[data-select]');if(b){selected=b.dataset.select;render();byId('review').focus();}});
for(const id of ['client','priority','ticket-status'])byId(id).addEventListener('change',render);
byId('ticket-search').addEventListener('input',render);byId('resolve').addEventListener('click',()=>action('resolve'));
byId('review').addEventListener('click',()=>action('review'));byId('escalate').addEventListener('click',()=>action('escalate'));byId('reset').addEventListener('click',reset);reset();
