import { mountWorkspace } from './workspace.js';
import { startRouter } from './router.js';
import { mountWizard } from './registration.js';
import { mountDashboard } from './dashboard.js';

function mount() {
  const controller=new AbortController();
  const {signal}=controller;
  const buttons=document.querySelectorAll('[data-theme-toggle]');
  function sync() {
    const dark=document.documentElement.dataset.bsTheme==='dark';
    for(const button of buttons) {
      button.setAttribute('aria-pressed',String(dark));
      button.querySelector('i').className=dark?'bi bi-sun':'bi bi-moon-stars';
    }
  }
  sync();
  for(const button of buttons) button.addEventListener('click',()=>{
    const theme=document.documentElement.dataset.bsTheme==='dark'?'light':'dark';
    setTheme(theme);
    try { localStorage.setItem('ic-theme',theme); } catch {}
    sync();
    const toast=document.querySelector('#themeToast');
    toast.querySelector('.toast-body').textContent=theme==='dark'?'Dark mode enabled':'Light mode enabled';
    bootstrap.Toast.getOrCreateInstance(toast,{delay:1600}).show();
  },{signal});
  for(const id of ['menu','sidebar']) {
    const el=document.getElementById(id);
    el?.addEventListener('click',event=>{
      if(el.classList.contains('show') && event.target.closest('a')) {
        (id==='menu'?bootstrap.Collapse:bootstrap.Offcanvas).getInstance(el)?.hide();
      }
    },{signal});
  }
  if(location.hash==='#registration' && document.querySelector('#inline-form')) document.querySelector('#inline-form').open=true;
  const form=document.querySelector('#registration');
  if(document.querySelector('#workspace')) mountWorkspace(signal);
  else if(document.querySelector('.dashboard')) mountDashboard(signal);
  return {wizard:form && mountWizard(form,signal),dispose(){controller.abort();}};
}
startRouter(mount);
