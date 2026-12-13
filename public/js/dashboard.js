export function mountDashboard(signal) {
  const filters=document.querySelector('#filters');
  const table=document.querySelector('#records tbody');
  const rows=[...(table?.rows || [])].map(row=>{
    const [id,name,domain,experience,,status]=[...row.cells].map(cell=>cell.textContent.trim());
    return {row,id,name,domain,experience,status,date:row.dataset.date};
  });
  let page=1;
  const field=name=>filters.elements.namedItem(name).value;
  function counts(records,key) {
    const result=new Map();
    for(const row of records) result.set(row[key],(result.get(row[key]) || 0)+1);
    return [...result].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0]));
  }
  function bars(target,entries,max) {
    const nodes=entries.map(([label,count])=>{
      const row=document.createElement('div'); row.className='chart-row';
      const text=document.createElement('span'); text.textContent=label;
      const meter=document.createElement('progress'); meter.max=max || 1; meter.value=count; meter.setAttribute('aria-label',label);
      const value=document.createElement('b'); value.textContent=count; row.append(text,meter,value); return row;
    });
    document.getElementById(target).replaceChildren(...nodes);
  }
  function update() {
    const query=field('search').trim().toLowerCase();
    const filtered=rows.filter(r=>(r.id+' '+r.name).toLowerCase().includes(query) &&
      ['domain','experience','status'].every(key=>!field(key) || field(key)===r[key]));
    const key=field('sort');
    filtered.sort((a,b)=>a[key].localeCompare(b[key])*(field('order')==='asc'?1:-1));
    const size=Number(field('size')), pages=Math.max(1,Math.ceil(filtered.length/size));
    page=Math.max(1,Math.min(page,pages));
    table?.replaceChildren(...filtered.slice((page-1)*size,page*size).map(r=>r.row));
    const domains=counts(filtered,'domain');
    document.querySelector('#matchCount').textContent=filtered.length+' of '+rows.length+' registrations';
    document.querySelector('#domainSummary').textContent=domains.length+' represented · Most selected: '+(domains.filter(d=>d[1]===domains[0]?.[1]).map(d=>d[0]).join(', ') || '—');
    bars('filteredDomains',domains,filtered.length);
    bars('filteredLevels',counts(filtered,'experience'),filtered.length);
    bars('filteredCount',[['Matching registrations',filtered.length]],rows.length);
    document.querySelector('#noMatches').hidden=!!filtered.length || !rows.length;
    document.querySelector('#pageLabel').textContent='Page '+page+' of '+pages;
    document.querySelector('#prevPage').disabled=page===1;
    document.querySelector('#nextPage').disabled=page===pages;
  }
  filters.hidden=false; document.querySelector('#insights').hidden=false;
  document.querySelector('#pagination').hidden=false;
  filters.addEventListener('input',()=>{ page=1; update(); },{signal});
  filters.addEventListener('reset',()=>queueMicrotask(()=>{page=1;update();}),{signal});
  filters.addEventListener('submit',e=>e.preventDefault(),{signal});
  document.querySelector('#prevPage').addEventListener('click',()=>{page--;update();},{signal});
  document.querySelector('#nextPage').addEventListener('click',()=>{page++;update();},{signal});
  update();
}
