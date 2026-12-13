import * as api from './apiService.js';
import {skillsFor} from './rules.mjs';

function node(tag,text,className) {
  const el=document.createElement(tag);
  if (text != null) el.textContent=text;
  if (className) el.className=className;
  return el;
}
const date=value=>new Date(value).toLocaleDateString(undefined,{dateStyle:'medium'});
const statusColor={'Pending':'warning','Approved':'success','Rejected':'danger','Under Review':'info'};

export function mountWorkspace(signal) {
  const $=selector=>document.querySelector(selector);
  const on=(el,event,fn)=>el?.addEventListener(event,fn,{signal});
  const page=$('#workspace').dataset.page;
  let pageNumber=1, listController, debounce, charts=[], stats, refreshToken=0;
  const filters=$('#filters'), dialog=$('#recordDialog');
  const errorBox=$('#workspaceError');
  const error=err=>{if(!signal.aborted){errorBox.hidden=false; errorBox.textContent=err.message+' Use Refresh to retry.';}};
  const clearError=()=>{errorBox.hidden=true;};
  function renderCharts() {
    if (!$('#chartState') || !stats) return;
    charts.forEach(chart=>chart.destroy()); charts=[];
    $('#chartState').textContent=stats.total ? '' : 'No analytics data yet. Create a fictional registration to see activity.';
    $('.chart-grid').hidden=!stats.total;
    if (!stats.total) return;
    const color=getComputedStyle(document.body).color;
    const colors=['#4f46e5','#06b6d4','#10b981','#ef4444','#7c3aed','#f59e0b','#0e7490','#64748b','#a855f7'];
    for (const canvas of document.querySelectorAll('[data-chart]')) {
      const key=canvas.dataset.chart, entries=Object.entries(stats[key]);
      const labels=entries.map(([name])=>name), data=entries.map(([,n])=>n);
      $('[data-values="'+key+'"]').replaceChildren(...entries.map(([name,n])=>node('li',name+' · '+n)));
      const type={status:'doughnut',domains:'bar',experience:'pie',activity:'line'}[key];
      const axes=['bar','line'].includes(type);
      charts.push(new Chart(canvas,{type,data:{labels,datasets:[{label:'Registrations',data,backgroundColor:type==='line'?colors[0]:colors,borderColor:type==='line'?colors[0]:undefined}]},
        options:{color,responsive:true,maintainAspectRatio:false,animation:!matchMedia('(prefers-reduced-motion: reduce)').matches,
          plugins:{legend:{display:!axes,labels:{color}}},...(axes && {scales:{x:{ticks:{color}},y:{beginAtZero:true,ticks:{precision:0,color}}}})}}));
    }
  }
  const themeWatch=new MutationObserver(renderCharts);
  if ($('#chartState')) themeWatch.observe(document.documentElement,{attributes:true,attributeFilter:['data-bs-theme']});
  function row(record) {
    const tr=node('tr');
    for (const text of [record.publicId,record.fullName,record.domain,record.experience,date(record.createdAt)]) tr.append(node('td',text));
    const status=node('td'); status.append(node('span',record.status,'badge text-bg-'+statusColor[record.status]));
    const actions=node('td'), group=node('div',null,'row-actions');
    for (const action of ['View','Edit','Status','Delete']) {
      const button=node('button',action,'btn btn-sm btn-outline-secondary');
      button.dataset.action=action; button.dataset.id=record.id; button.setAttribute('aria-label',action+' '+record.fullName);
      group.append(button);
    }
    actions.append(group); tr.append(status,actions); return tr;
  }
  async function list() {
    if (!filters) return;
    listController?.abort();
    const active=new AbortController(); listController=active;
    const combined=AbortSignal.any([signal,active.signal]);
    $('#tableMessage').textContent='Loading registrations…';
    const query=Object.fromEntries([...new FormData(filters)].filter(([,v])=>v));
    try {
      const {data,metadata:m}=await api.getRegistrations({...query,page:pageNumber},combined);
      if (combined.aborted) return;
      pageNumber=m.page;
      $('tbody').replaceChildren(...data.map(row));
      $('#tableMessage').textContent=data.length ? '' : Object.keys(query).some(k=>['search','domain','experience','status','mode'].includes(k)) ? 'No matching registrations.' : 'No registrations yet.';
      $('#pageLabel').textContent='Page '+m.page+' of '+m.pages+' · '+m.total+' matching';
      $('#prevPage').disabled=m.page<=1; $('#nextPage').disabled=m.page>=m.pages;
    } catch(err){if(!combined.aborted){$('#tableMessage').textContent='Unable to load registrations.';error(err);}}
  }
  async function refresh() {
    const token=++refreshToken;
    clearError();
    try {
      if ($('[data-stat]')) {
        const [,result]=await Promise.all([list(),api.getDashboardStats(signal)]);
        if(signal.aborted || token!==refreshToken) return;
        stats=result.data;
        for(const el of document.querySelectorAll('[data-stat]')){el.classList.remove('placeholder');el.textContent=stats[el.dataset.stat];}
        $('#recent')?.replaceChildren(...(stats.recent.length ? stats.recent.map(r=>node('li',r.fullName+' · '+r.publicId+' · '+date(r.createdAt))) : [node('li','No registrations yet.')]));
        renderCharts();
      } else if ($('#domainList')) {
        const {data}=await api.getDomains(signal);
        $('#domainList').replaceChildren(...data.map(d=>{const card=node('article',null,'panel');card.append(node('h2',d.name),node('p',d.description),node('small',d.skills.join(' · ')));return card;}));
      } else if ($('#health')) {
        const {data}=await api.checkApiHealth(signal);
        $('#health').textContent='API '+data.version+' · '+data.status+' · Checked '+new Date(data.timestamp).toLocaleTimeString();
      }
    } catch(err){error(err);}
  }
  on($('#refreshData'),'click',refresh);
  const schedule=(delay)=>{clearTimeout(debounce);listController?.abort();pageNumber=1;debounce=setTimeout(list,delay);};
  on(filters,'input',e=>schedule(e.target.name==='search'?220:0));
  on(filters,'reset',()=>schedule(0));
  on(filters,'submit',e=>{e.preventDefault();schedule(0);});
  on($('#prevPage'),'click',()=>{pageNumber--;list();}); on($('#nextPage'),'click',()=>{pageNumber++;list();});

  let selection, dialogRequest, saving=false;
  function editField(label,name,choices,value) {
    const wrap=node('label',label);
    const control=node(choices?'select':'input',null,choices?'form-select':'form-control');
    control.name=name;
    if(choices) for(const option of choices) control.add(new Option(option,option));
    else {control.type='number';control.min='1';control.max='40';control.required=true;}
    control.value=value;wrap.append(control);return wrap;
  }
  async function openRecord(action,id) {
    const content=$('#dialogContent'),commit=$('#commit');
    dialogRequest?.abort(); dialogRequest=new AbortController();
    const combined=AbortSignal.any([signal,dialogRequest.signal]);
    selection=null;$('#dialogError').textContent='';$('#dialogTitle').textContent=action+' registration';
    content.textContent='Loading registration…';commit.hidden=true;$('#closeDialog').textContent='Close';dialog.showModal();
    try {
      const {data:r}=await api.getRegistrationById(id,combined);
      if(combined.aborted)return;
      selection={action,id};content.replaceChildren();
      if(action==='View'){
        const dl=node('dl');
        for(const [key,value] of Object.entries(r)){
          const label=key.replace(/([A-Z])/g,' $1');
          dl.append(node('dt',label[0].toUpperCase()+label.slice(1)),node('dd',Array.isArray(value)?value.join(', '):value || '—'));
        }
        content.append(dl);return;
      }
      content.append(node('p',r.fullName+' · '+r.publicId));
      if(action==='Delete') content.append(node('p','Delete this registration from this session? This action is permanent.'));
      else if(action==='Status') content.append(editField('Review status','status',Object.keys(statusColor),r.status));
      else {
        content.append(editField('Experience level','experience',['Beginner','Intermediate','Advanced'],r.experience),editField('Weekly hours','hours',null,r.hours));
        const group=node('fieldset');group.append(node('legend','Technical skills'));
        for(const skill of skillsFor(r.domain)){
          const label=node('label');const box=node('input');box.type='checkbox';box.name='skills';box.value=skill;box.checked=r.skills.includes(skill);label.append(box,' '+skill);group.append(label);
        }
        content.append(group);
      }
      commit.hidden=false;commit.textContent=action==='Delete'?'Confirm delete':'Save changes';commit.className='btn btn-'+(action==='Delete'?'danger':'primary');$('#closeDialog').textContent='Cancel';
    } catch(err){if(!combined.aborted)$('#dialogError').textContent=err.message;}
  }
  on($('tbody'),'click',e=>{const b=e.target.closest('[data-action]');if(b)openRecord(b.dataset.action,b.dataset.id);});
  on($('#closeDialog'),'click',()=>dialog.close());
  on(dialog,'close',()=>{if(!dialog.open)dialogRequest?.abort();});
  on(dialog,'cancel',e=>{if(saving)e.preventDefault();});
  on($('#commit'),'click',async()=>{
    if(!selection || saving)return;
    const {action,id}=selection;
    const invalid=dialog.querySelector(':invalid');if(invalid){invalid.reportValidity();return;}
    saving=true;$('#commit').disabled=true;$('#closeDialog').disabled=true;
    try{
      if(action==='Delete')await api.deleteRegistration(id,signal);
      else {
        const body=action==='Status'?{status:dialog.querySelector('[name=status]').value}:{
          experience:dialog.querySelector('[name=experience]').value,hours:dialog.querySelector('[name=hours]').value,
          skills:[...dialog.querySelectorAll('[name=skills]:checked')].map(el=>el.value)};
        await api.patchRegistration(id,body,signal);
      }
      dialog.close();api.notify(action==='Delete'?'Registration deleted.':'Registration updated.');await refresh();
    }catch(err){if(!signal.aborted)$('#dialogError').textContent=Object.values(err.errors || {}).join(' ') || err.message;}
    finally{saving=false;if(dialog.isConnected){$('#commit').disabled=false;$('#closeDialog').disabled=false;}}
  });
  on($('#docs'),'click',async e=>{
    const button=e.target.closest('[data-copy]');if(!button)return;
    try{await navigator.clipboard.writeText(button.dataset.copy==='url'?location.origin+button.previousElementSibling.textContent:button.previousElementSibling.textContent);api.notify('Copied to clipboard.');}
    catch{api.notify('Select the example and copy it manually.');}
  });
  signal.addEventListener('abort',()=>{clearTimeout(debounce);themeWatch.disconnect();charts.forEach(chart=>chart.destroy());},{once:true});
  refresh();
}
