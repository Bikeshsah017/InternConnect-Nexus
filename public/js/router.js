const routes = new Set(['/','/register','/registration','/dashboard','/registrations','/features','/about','/dashboard/registrations','/dashboard/analytics','/dashboard/domains','/dashboard/settings','/dashboard/new','/api-docs']);
export function startRouter(mount) {
  let page = mount(), current = location.href, index = history.state?.index || 0;
  let request, restoring = false;
  const positions = new Map();
  history.replaceState({index},'',current);
  history.scrollRestoration = 'manual';
  window.addEventListener('scroll',()=>positions.set(index,scrollY),{passive:true});
  function syncLocation(url) {
    const path = ({'/register':'/registration','/registrations':'/dashboard'})[url.pathname] || url.pathname;
    const links = [...document.querySelectorAll('#menu .nav-link')];
    const selected = links.find(a=>a.pathname===path && a.hash===url.hash) || links.find(a=>a.pathname===path && !a.hash);
    for (const link of links) {
      if(link === selected) link.setAttribute('aria-current',link.hash ? 'location' : 'page');
      else link.removeAttribute('aria-current');
    }
    if(url.hash === '#registration' && document.querySelector('#inline-form')) document.querySelector('#inline-form').open = true;
  }
  syncLocation(new URL(current));
  function scroll(url, y) {
    syncLocation(url);
    const target = document.getElementById(url.hash.slice(1));
    if (target && y===undefined) target.scrollIntoView();
    else window.scrollTo({top:y || 0,behavior:'instant'});
  }
  async function navigate(url, popIndex) {
    const pop = popIndex !== undefined;
    if (url.pathname+url.search === new URL(current).pathname+new URL(current).search && url.hash!==new URL(current).hash) {
      if (!pop) history.pushState({index:index+1},'',url);
      index=pop?popIndex:index+1; current=url.href; scroll(url,pop?positions.get(index):undefined); return;
    }
    if (page.wizard && !page.wizard.mayLeave()) {
      if (pop) { restoring=true; history.go(index-popIndex); }
      return;
    }
    request?.abort();
    const controller=new AbortController(); request=controller;
    const main=document.querySelector('main');
    main.setAttribute('aria-busy','true'); document.body.classList.add('loading');
    try {
      const response=await fetch(url,{signal:controller.signal,headers:{Accept:'text/html'}});
      if (!response.ok && response.status!==404) throw Error('Page unavailable');
      const html=new DOMParser().parseFromString(await response.text(),'text/html');
      const next=html.querySelector('main');
      if (!next) throw Error('Page unavailable');
      page.wizard?.leave(); page.dispose();
      if (!pop) history.pushState({index:index+1},'',url);
      index=pop?popIndex:index+1; current=url.href;
      main.replaceWith(next); document.title=html.title;
      document.querySelector('.site-header').replaceWith(html.querySelector('.site-header'));
      page=mount();
      next.tabIndex=-1; next.focus({preventScroll:true}); scroll(url,pop?positions.get(index):undefined);
    } catch(error) {
      if (error.name!=='AbortError') {
        if(pop) { restoring=true; history.go(index-popIndex); }
        const toast=document.querySelector('#themeToast'); toast.querySelector('.toast-body').textContent='Unable to open this page. Please try again.';
        bootstrap.Toast.getOrCreateInstance(toast).show();
      }
    } finally {
      if(request===controller) { document.body.classList.remove('loading'); main.removeAttribute('aria-busy'); }
    }
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey ||
       link.target || link.hasAttribute('download')) return;
    const url=new URL(link.href);
    if (url.origin!==location.origin || (!routes.has(url.pathname) && !/^\/success\/[\da-f-]{36}$/.test(url.pathname))) return;
    event.preventDefault();
    if (url.href!==current) navigate(url);
    else scroll(url);
  });
  window.addEventListener('popstate',event=>{
    if (restoring) { restoring=false; return; }
    navigate(new URL(location.href),event.state?.index ?? index-1);
  });
}
