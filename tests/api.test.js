const {test}=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {randomUUID}=require('node:crypto');
const app=require('../server');
const example=require('../docs/example-registration.json');
test('isolated Task 5 API lifecycle',async t=>{
  const server=app.listen(0,'127.0.0.1'); await once(server,'listening');
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port+'/api/v1';
  async function call(method,path,status,body,raw=false){
    const response=await fetch(base+path,{method,headers:body?{'Content-Type':'application/json'}:{},body:raw?body:JSON.stringify(body)});
    assert.match(response.headers.get('content-type'),/application\/json/);
    const result=await response.json();assert.equal(response.status,status,JSON.stringify(result));
    assert.equal(result.success,status<400);assert.equal(typeof result.message,'string');return result;
  }
  const p='/registrations', profile={...example,graduation:String(new Date().getFullYear()+2)};
  let record,id;
  await t.test('empty list and metadata',async()=>assert.deepEqual((await call('GET',p,200)).metadata,{page:1,pages:1,total:0,size:10}));
  await t.test('create and read',async()=>{record=(await call('POST',p,201,profile)).data;id=p+'/'+record.id;assert.deepEqual((await call('GET',id,200)).data,record);assert.equal(record.status,'Pending');});
  await t.test('duplicate email ignores case',()=>call('POST',p,409,{...profile,email:profile.email.toUpperCase()}));
  await t.test('reject invalid fields, conditional track, media, JSON and protected fields',async()=>{
    for(const body of [{},{...profile,skills:'CSS'},{...profile,domain:'Cloud Computing'},{...profile,password:'invalid'},{...profile,hours:41},{...profile,portfolio:'file:///x'}]) await call('POST',p,400,body);
    await call('POST',p,400,'{',true);await call('POST',p,415);
    for(const key of ['createdAt','password','id','fullName'])await call('PATCH',id,400,{[key]:'test'});
    await call('PATCH',id,400,{status:'Selected'});await call('PUT',id,400,{fullName:'Alex'});
  });
  await t.test('replace and partial update preserve identity',async()=>{
    const changed=(await call('PUT',id,200,{...profile,experience:'Intermediate'})).data;
    assert.equal(changed.id,record.id);assert.equal(changed.createdAt,record.createdAt);assert.ok(changed.updatedAt>=record.updatedAt);
    assert.equal((await call('PATCH',id,200,{status:'Approved',hours:12})).data.hours,12);
  });
  await t.test('search, filter, order, page and duplicate update',async()=>{
    for(let i=0;i<5;i++)await call('POST',p,201,{...profile,email:'sample'+i+'@example.com',fullName:'Zoe Example'});
    assert.equal((await call('GET',p+'?search=IC-00001&status=Approved&mode=Remote',200)).data.length,1);
    assert.equal((await call('GET',p+'?domain=Data+Science',200)).metadata.total,0);
    assert.equal((await call('GET',p+'?sort=fullName&order=asc&size=5',200)).data[0].id,record.id);
    assert.equal((await call('GET',p+'?size=5&page=2',200)).data.length,1);
    await call('PUT',id,409,{...profile,email:'sample1@example.com'});
    for(const q of ['size=1','page=0','order=no','status=no','sort=id','foo=1','size=5&size=10']) await call('GET',p+'?'+q,400);
  });
  await t.test('stats, domains, health and password exclusion',async()=>{
    const s=(await call('GET','/dashboard/stats',200)).data;assert.equal(s.total,6);assert.equal(s.approved,1);assert.equal(s.pending,5);assert.equal(s.selectedDomains,1);assert.equal(Object.values(s.activity)[0],6);
    assert.equal((await call('GET','/domains',200)).data.length,s.availableDomains);
    assert.equal((await call('GET','/health',200)).data.version,'v1');
    for(const r of (await call('GET',p,200)).data)for(const key of ['password','confirmation'])assert.ok(!Object.hasOwn(r,key));
  });
  await t.test('deletion, missing records, invalid IDs and unknown routes',async()=>{
    await call('DELETE',id,200);await call('GET',id,404);await call('DELETE',p+'/'+randomUUID(),404);
    await call('GET',p+'/invalid',400);await call('GET','/missing',404);
  });
});
