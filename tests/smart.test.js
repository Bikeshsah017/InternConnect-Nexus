const {test}=require('node:test');
const assert=require('node:assert/strict');
const {validateRegistration}=require('../utils/validators');
const {applicant}=require('./fixture');
const store=require('../storage/registrationStore');
for(const [field,value] of [['fullName','Alex123'],['graduation','1900'],['semester','12'],['displayName','  '],
  ['password','abc'],['password','Password1234!'],['password','Ax1!Ax1!Ax1!'],['confirmation','Different!']]) {
  test('enforces '+field+' rule for '+(field==='password'?'fictional input':value),()=>{
    assert.ok(validateRegistration({...applicant,[field]:value}).errors[field]);
  });
}
test('course and domain determine applicable fields and skills',()=>{
  const {errors,values}=validateRegistration({...applicant,domain:'Cloud Computing',course:'Diploma',fullName:'Zoë O’Neil'});
  assert.ok(errors.cloudPlatform && errors.cloudInterests && errors.skills);
  assert.equal(errors.fullName,undefined); assert.equal(values.specialization,undefined);
});
test('successful record excludes both password fields and irrelevant domain values',()=>{
  const {values,errors}=validateRegistration({...applicant,cloudPlatform:'unused'});
  assert.deepEqual(errors,{});
  const record=store.add(values);
  for(const key of ['password','confirmation','cloudPlatform']) assert.equal(Object.hasOwn(record,key),false);
});
test('direct routes and validation responses',async t=>{
  const app=require('../server');const server=app.listen(0,'127.0.0.1');
  await require('node:events').once(server,'listening');
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const origin='http://127.0.0.1:'+server.address().port;
  for(const route of ['/','/registration','/dashboard','/features','/about','/register','/registrations']) {
    const res=await fetch(origin+route); assert.equal(res.status,200,route);assert.match(await res.text(),/<main/);
  }
  const res=await fetch(origin+'/submit',{method:'POST',body:new URLSearchParams({...applicant,email:'invalid'})});
  assert.equal(res.status,400);assert.ok(!(await res.text()).includes(applicant.password));
});
