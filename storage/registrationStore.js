const {randomUUID} = require('node:crypto');
const records = new Map();
let sequence = 0;
function duplicate(email, except) {
  return [...records.values()].some(r=>r.id !== except && r.email.toLowerCase() === email.toLowerCase());
}
function add(values) {
  if (duplicate(values.email)) return null;
  const now = new Date().toISOString();
  const record = {...values,hours:Number(values.hours),status:'Pending',id:randomUUID(),
    publicId:'IC-'+String(++sequence).padStart(5,'0'),createdAt:now,updatedAt:now};
  records.set(record.id,record);
  return record;
}
function replace({id,publicId,createdAt},values) {
  const record = {...values,hours:Number(values.hours),id,publicId,createdAt,updatedAt:new Date().toISOString()};
  records.set(id,record);
  return record;
}
module.exports = {add,replace,duplicate,find:id=>records.get(id),remove:id=>records.delete(id),
  latestFirst:()=>[...records.values()].reverse()};
