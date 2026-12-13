import {createRegistration,notify} from './apiService.js';
import { applicable, fieldError, semesters, skillsFor, passwordChecks, passwordLabels } from './rules.mjs';

let draft;
export function mountWizard(form, signal) {
  const root = form.closest('.layout');
  const get = selector => root.querySelector(selector);
  const all = selector => [...root.querySelectorAll(selector)];
  const schema = JSON.parse(form.dataset.schema);
  const groups = new Map(all('[data-key]').map(el => [el.dataset.key, el]));
  const panels = all('form > section');
  const links = all('.overview li a');
  const touched = new Set(all('[data-state=invalid]').map(el => el.dataset.key));
  const initialErrors = new Map([...touched].map(key => [key, groups.get(key).querySelector('.error').textContent]));
  const firstError = get('[data-state=invalid]');
  let step = firstError ? panels.indexOf(firstError.closest('section')) : 0;
  let dirty = !!get('.alert');
  const controls = name => [...groups.get(name).querySelectorAll('[name]')];
  function data() {
    const entries = new FormData(form);
    const result = Object.fromEntries(entries);
    result.skills = entries.getAll('skills');
    for (const f of schema) if (f.name !== 'skills' && f.type !== 'password') result[f.name] = (result[f.name] || '').trim();
    return result;
  }
  function assign(name, value) {
    for (const el of controls(name)) {
      if (['checkbox','radio'].includes(el.type)) el.checked = [].concat(value).includes(el.value);
      else el.value = value || '';
    }
  }
  if (draft && !dirty) {
    for (const [name,value] of Object.entries(draft.values)) assign(name,value);
    step = draft.step;
    dirty = true;
    const domain = new URLSearchParams(location.search).get('domain');
    if (domain) {
      if ([...form.elements.domain.options].some(o=>o.value===domain)) form.elements.domain.value=domain;
    }
  }
  function beforeUnload(event) { event.preventDefault(); event.returnValue = ''; }
  function markDirty(value) {
    dirty = value;
    window.removeEventListener('beforeunload',beforeUnload);
    if (dirty) window.addEventListener('beforeunload',beforeUnload,{signal});
  }
  function conditional() {
    const values = data();
    for (const f of schema) {
      const active = applicable(f,values) && (f.name !== 'focus' || !!values.domain);
      groups.get(f.name).hidden = !active;
      if (!active) assign(f.name,'');
      for (const el of controls(f.name)) el.disabled = !active;
    }
    for (const option of form.elements.semester.options) {
      option.disabled = +option.value > (semesters[values.course] || 0);
      if (option.disabled && option.selected) form.elements.semester.value = '';
    }
    for (const el of controls('skills')) {
      el.disabled = !skillsFor(values.domain).includes(el.value);
      if (el.disabled) el.checked = false;
      el.closest('label').hidden = el.disabled || !el.value.toLowerCase().includes(get('#skillSearch').value.trim().toLowerCase());
    }
  }
  function item(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  }
  function details(target, entries) {
    const nodes = [];
    for (const [label,value] of entries) nodes.push(item('dt',label),item('dd',value || '—'));
    target.replaceChildren(...nodes);
  }
  function show(focus = false) {
    panels.forEach((panel,i) => {
      panel.hidden = i !== step;
      links[i].toggleAttribute('data-complete', i < step);
      if (i === step) links[i].setAttribute('aria-current','step');
      else links[i].removeAttribute('aria-current');
      links[i].querySelector('span').textContent = i < step ? '✓' : i+1;
    });
    get('#previous').hidden = !step;
    get('#next').hidden = step === 3;
    get('[type=submit]').hidden = step !== 3;
    if (focus) {
      const heading = panels[step].querySelector('h2');
      heading.tabIndex = -1;
      heading.focus();
    }
  }
  function refresh() {
    conditional();
    const values = data();
    let valid = 0, required = 0;
    const invalid = [];
    for (const f of schema) {
      const group = groups.get(f.name);
      const error = initialErrors.get(f.name) || fieldError(f,values[f.name],values);
      if (!group.hidden && !f.optional) { required++; if (!error) valid++; }
      if (!group.hidden && error) invalid.push(group);
      if (touched.has(f.name)) {
        group.dataset.state = error ? 'invalid' : 'valid';
        group.querySelector('.error').textContent = error;
        controls(f.name).forEach(el => el.setAttribute('aria-invalid',String(!!error)));
      }
    }
    const percent = Math.round(100*valid/required);
    get('#percent').textContent = percent+'%';
    get('#completion progress').value = percent;
    get('#completion .progress-bar').style.width = percent+'%';
    const count = form.elements.motivation.value.length;
    get('#chars').textContent = count+' / 500'+(count<20 ? ' · '+(20-count)+' more needed' : count===500 ? ' · Limit reached' : '');
    get('#charProgress').value = count;
    get('#skillCount').textContent = '('+values.skills.length+' selected)';
    get('#skillTags').replaceChildren(...values.skills.map(skill => {
      const button = item('button',skill+' ×');
      button.type = 'button'; button.dataset.remove = skill;
      button.setAttribute('aria-label','Remove '+skill);
      return button;
    }));
    details(get('#preview'),[['Applicant',values.displayName],['Education',[values.course,values.college].filter(Boolean).join(' · ')],
      ['Domain',values.domain],['Experience',values.experience],['Skills',values.skills.join(', ')],['Duration',values.duration]]);
    const checks = passwordChecks(values.password || '');
    const score = checks.filter(Boolean).length;
    const level = score===6 ? 4 : score>=5 ? 3 : score>=3 ? 2 : 1;
    get('#strengthLabel').textContent = ['Weak','Fair','Good','Strong'][level-1];
    all('.segments i').forEach((el,i) => el.classList.toggle('filled',i<level && !!values.password));
    all('#checklist li').forEach((el,i) => { el.textContent=(checks[i]?'✓ ':'○ ')+passwordLabels[i]; });
    if (step===3) {
      const nodes = panels.slice(0,3).map((panel,i) => {
        const section = item('section',''), edit = item('button','Edit '+panel.querySelector('h2').textContent);
        edit.type='button'; edit.dataset.edit=i; edit.className='link-button';
        const dl=item('dl','');
        details(dl,schema.filter(f=>panel.contains(groups.get(f.name)) && !groups.get(f.name).hidden && values[f.name]?.length)
          .map(f=>[f.label,[].concat(values[f.name]).join(', ')]));
        section.append(edit,dl); return section;
      });
      get('#review').replaceChildren(...nodes);
    }
    return invalid;
  }
  function advance(target) {
    const invalid = refresh().filter(group=>panels.indexOf(group.closest('section'))<target);
    if (invalid.length) {
      invalid.forEach(group=>touched.add(group.dataset.key));
      step=panels.indexOf(invalid[0].closest('section')); show(); refresh();
      controls(invalid[0].dataset.key)[0].focus(); return false;
    }
    if (target<4) { step=target; show(true); refresh(); }
    return true;
  }
  function changed(event) {
    if (event.target.id === 'skillSearch') { conditional(); return; }
    if (!event.target.name) return;
    touched.add(event.target.name); initialErrors.delete(event.target.name);
    if (event.target.name==='domain') { form.elements.focus.value=''; get('#skillSearch').value=''; }
    markDirty(true); refresh();
  }
  form.addEventListener('input',changed,{signal});
  form.addEventListener('change',changed,{signal});
  root.addEventListener('click',event=>{
    const button=event.target.closest('button,a');
    if (!button) return;
    if (button.matches('.overview a')) { event.preventDefault(); advance(links.indexOf(button)); }
    if (button.id==='previous') advance(step-1);
    if (button.id==='next') advance(step+1);
    if (button.dataset.edit!==undefined) advance(Number(button.dataset.edit));
    if (button.dataset.remove) {
      controls('skills').find(el=>el.value===button.dataset.remove).checked=false;
      markDirty(true); refresh(); get('#skillSearch').focus();
    }
    if (button.matches('.visibility')) {
      const input=form.elements[button.getAttribute('aria-controls')];
      const reveal=input.type==='password';
      input.type=reveal?'text':'password'; button.setAttribute('aria-pressed',String(reveal));
      button.textContent=(reveal?'Hide ':'Show ')+schema.find(f=>f.name===input.name).label.toLowerCase();
    }
  },{signal});
  form.addEventListener('reset',event=>{
    event.preventDefault();
    if (!confirm('Clear all fields in this registration?')) return;
    for (const f of schema) {
      assign(f.name,''); groups.get(f.name).dataset.state='';
      groups.get(f.name).querySelector('.error').textContent='';
      controls(f.name).forEach(el=>el.removeAttribute('aria-invalid'));
    }
    get('#skillSearch').value=''; get('.alert')?.remove();
    all('.visibility[aria-pressed=true]').forEach(b=>b.click());
    touched.clear(); initialErrors.clear(); draft=undefined; markDirty(false); step=0; show(true); refresh();
  },{signal});
  let submitting=false, saved=false;
  const feedback=item('p','');
  feedback.setAttribute('role','status');form.append(feedback);
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(submitting || saved)return;
    if(step<3){advance(step+1);return;}
    if(!advance(4))return;
    const values=data();
    for(const f of schema) if(f.type==='password' || !applicable(f,values))delete values[f.name];
    const button=get('[type=submit]');
    submitting=true;button.disabled=true;form.setAttribute('aria-busy','true');feedback.textContent='Saving registration...';
    try{
      const {data:record}=await createRegistration(values,signal);
      saved=true;markDirty(false);draft=undefined;assign('password','');assign('confirmation','');
      const receipt=item('a','View registration receipt');receipt.href='/success/'+record.id;
      feedback.replaceChildren(record.fullName+' / '+record.publicId+' / '+record.status+' ',receipt);
      notify('Registration created.');receipt.click();
    }catch(error){
      if(signal.aborted)return;
      feedback.textContent=error.message;
      for(const [key,message] of Object.entries(error.errors || {})){
        if(groups.has(key)){initialErrors.set(key,message);touched.add(key);}
      }
      advance(4);
    }finally{submitting=false;button.disabled=saved;form.removeAttribute('aria-busy');}
  },{signal});
  window.addEventListener('pagehide',()=>{assign('password','');assign('confirmation','');},{signal});
  all('#completion,.live-preview,#review,#strength,.visibility,#skill-search-label,#charProgress').forEach(el=>el.hidden=false);
  get('#checklist').replaceChildren(...passwordLabels.map(label=>item('li',label)));
  markDirty(dirty); show(); refresh();
  if (firstError) controls(firstError.dataset.key)[0].focus();
  return {
    mayLeave:()=> !dirty || confirm('Leave this form? Your fictional profile stays in this tab. Demonstration passwords will clear.'),
    leave(){
      if (dirty) {
        const values=data(); delete values.password; delete values.confirmation;
        draft={values,step};
      }
      assign('password',''); assign('confirmation',''); markDirty(false);
    }
  };
}
