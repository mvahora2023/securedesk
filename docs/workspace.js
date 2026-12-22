/* All workspace actions are local, simulated and resettable. */
let guideIndex=-1;
const isSecurity=Boolean(baseline.findings);
const toggleTheme=()=>{
    const cls=isSecurity?'light':'dark';
    const active=document.body.classList.toggle(cls);
    const dark=isSecurity?!active:active;
    byId('theme').textContent=dark?'Theme: light':'Theme: dark';
    byId('theme').setAttribute('aria-pressed',String(dark));
};
byId('theme').addEventListener('click',toggleTheme);
if(isSecurity){byId('theme').textContent='Theme: light';byId('theme').setAttribute('aria-pressed','true');}
function jump(id){const e=byId(id);e.scrollIntoView({block:'start'});}
function showGuide(){
    const s=guideSteps[guideIndex];
    byId('guided').hidden=guideIndex<0;
    if(!s)return;
    byId('guide-step').textContent='GUIDED DEMO · '+(guideIndex+1)+' / '+guideSteps.length;
    byId('guide-title').textContent=s.title;byId('guide-text').textContent=s.text;
    byId('guide-next').textContent=s.button;
}
function exitGuide(){guideIndex=-1;showGuide();}
byId('start-demo').addEventListener('click',()=>{reset();resetWorkspace();guideIndex=0;guideSteps[0].enter?.();showGuide();jump('guided');byId('guide-next').focus();});
byId('guide-next').addEventListener('click',()=>{const s=guideSteps[guideIndex];if(!s)return;s.run?.();if(++guideIndex>=guideSteps.length){exitGuide();byId('start-demo').focus();return;}guideSteps[guideIndex].enter?.();showGuide();});
byId('guide-exit').addEventListener('click',()=>{exitGuide();byId('start-demo').focus();});
byId('reset').addEventListener('click',()=>{resetWorkspace();exitGuide();});
for(const a of document.querySelectorAll('nav a'))a.addEventListener('click',()=>{for(const link of document.querySelectorAll('nav a'))link.removeAttribute('aria-current');a.setAttribute('aria-current','true');});
const stepsByCategory={
    Connectivity:['Confirm the scope and affected users','Review adapter and connectivity evidence','Verify DNS and resource availability with approved tools','Document findings; escalate if outside authority'],
    Service:['Confirm the affected service','Review service state and event summary','Check approved recovery procedure','Record result and escalate if necessary'],
    Storage:['Confirm required disk capacity','Review available free space','Identify authorized cleanup or expansion','Retest through approved process'],
    Security:['Preserve the reported evidence','Confirm the reporting user and scope','Follow security escalation procedure','Avoid unauthorized changes'],
    Deployment:['Confirm request and approved application','Check endpoint and disk prerequisites','Preview the simulated deployment','Record result and next step'],
    Help:['Confirm the user request','Review approved knowledge guidance','Document the response','Confirm resolution']
};
let checklist={},deploymentPreview=null,deploymentEvents=[];
function resetWorkspace(){
    checklist={};deploymentPreview=null;deploymentEvents=[];
    options('deploy-device',baseline.devices.map(d=>d.id));byId('deploy-run').disabled=true;
    byId('deploy-result').textContent='Choose an endpoint and preview before recording a simulation.';
    byId('endpoint-profile').textContent='Select an endpoint to review its evidence.';render();
}
function syncWorkspace(){
    const t=find(state.tickets,selected);
    const steps=stepsByCategory[t?.category]||[];
    byId('checklist').innerHTML=steps.map((s,i)=>'<label><input type="checkbox" data-check="'+i+'"'+((checklist[selected]||[]).includes(i)?' checked':'')+' '+(t.status==='Resolved'?'disabled':'')+'>'+esc(s)+'</label>').join('');
    byId('kb').innerHTML=Object.entries(stepsByCategory).map(([k,v])=>'<article class="device"><h3>'+esc(k)+'</h3><ol>'+v.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol></article>').join('');
    // Preserve click order across ticket and deployment events via the chronological session log.
    byId('activity-log').innerHTML=(sessionLog.length?timeline(sessionLog):'<p class="muted">No session activity yet.</p>');
}
let sessionLog=[];
const originalAction=action;
action=function(kind){
    const before=find(state.tickets,selected);if(!before||before.status==='Resolved')return;
    originalAction(kind);const last=activities[selected]?.at(-1);
    if(last){if(kind==='review'){const steps=stepsByCategory[before.category]||[];const done=(checklist[selected]||[]).filter(i=>i>=0&&i<steps.length);last[1]+=' Checklist: '+done.length+'/'+steps.length+' reviewed.';render();}sessionLog.push([selected+' · '+kind,last[1]]);syncWorkspace();}
};
const originalResetWorkspace=resetWorkspace;
resetWorkspace=function(){sessionLog=[];originalResetWorkspace();};
byId('checklist').addEventListener('change',e=>{
    const i=Number(e.target.dataset.check);if(!Number.isInteger(i)||!find(state.tickets,selected))return;
    const a=new Set(checklist[selected]||[]);e.target.checked?a.add(i):a.delete(i);checklist[selected]=[...a];
});
byId('devices').addEventListener('click',e=>{
    const b=e.target.closest('[data-select]');const d=b&&find(state.devices,b.dataset.select);if(!d)return;
    byId('endpoint-profile').innerHTML='<h3>'+esc(d.id+' · '+d.client)+'</h3>'+tag(d.health)+kv({'Connectivity':d.online,'Free disk':d.freeGB+' GB','Service':d.service,'Event errors':d.errors})+'<p>'+esc(d.health==='Offline'?'Confirm outage scope and route to authorized support.':d.health==='Attention'?'Review capacity, services and event evidence.':'No synthetic health exception found.')+'</p>';
});
function clearDeployment(){deploymentPreview=null;byId('deploy-run').disabled=true;byId('deploy-result').textContent='Endpoint changed. Preview again.';}
byId('deploy-device').addEventListener('change',clearDeployment);
byId('deploy-preview').addEventListener('click',()=>{
    const d=find(state.devices,byId('deploy-device').value);if(!d)return;
    const reason=d.online!=='Yes'?'Endpoint offline':Number(d.freeGB)<20?'Insufficient free disk (<20 GB)':'Online and at least 20 GB free';
    deploymentPreview={id:d.id,result:d.online==='Yes'&&Number(d.freeGB)>=20?'Success':'Failure',reason};
    byId('deploy-result').textContent='Preview · '+d.id+' · '+reason+'. No installation performed.';byId('deploy-run').disabled=false;
});
byId('deploy-run').addEventListener('click',()=>{
    if(!deploymentPreview)return;const d=deploymentPreview;
    const text='Demo Viewer · '+d.id+' · '+d.result+' — '+d.reason+'. No changes made.';
    deploymentEvents.push(text);sessionLog.push(['Deployment simulation',text]);byId('deploy-result').textContent=text;deploymentPreview=null;byId('deploy-run').disabled=true;syncWorkspace();
});
const guideSteps=[
    {title:'Investigate the outage',text:'SD-101 is an urgent shared-drive issue with an offline endpoint. Review the evidence and checklist.',button:'Record diagnostic review',enter:()=>{selected='SD-101';render();jump('queue');},run:()=>action('review')},
    {title:'Record an escalation',text:'The endpoint remains offline. Route the fictional ticket to authorized support with evidence.',button:'Record escalation',run:()=>action('escalate')},
    {title:'Review the outcome',text:'The simulated review and escalation are in the timeline and session activity log. No machine changes occurred.',button:'Finish demo'}
];
resetWorkspace();
