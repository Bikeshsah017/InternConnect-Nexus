const store = require('../storage/registrationStore');
const {fields, validateRegistration} = require('../utils/validators');
const {ApiError} = require('../utils/apiResponse');
const statuses = ['Pending','Under Review','Approved','Rejected'];
const editable = fields.filter(f => f.type !== 'password').map(f => f.name);
const patchable = ['domain','skills','experience','status','hours', ...fields.filter(f=>f.track).map(f=>f.name)];
const options = name => fields.find(f => f.name === name).options;
function lookup(id) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) throw new ApiError(400,'Invalid registration UUID.');
  const record = store.find(id);
  if (!record) throw new ApiError(404,'Registration was not found.');
  return record;
}
function save(method, body, id) {
  const previous = id ? lookup(id) : null;
  const permitted = method === 'PATCH' ? patchable : method === 'PUT' ? [...editable,'status'] : editable;
  if (!body || Array.isArray(body) || typeof body !== 'object' || !Object.keys(body).length ||
      Object.keys(body).some(key => !permitted.includes(key))) throw new ApiError(400,'Send an object containing only permitted fields.');
  const data = method === 'PATCH' ? Object.fromEntries(editable.filter(k=>Object.hasOwn(previous,k)).map(k=>[k,previous[k]])) : {};
  Object.assign(data, body);
  const status = Object.hasOwn(body,'status') ? body.status : previous?.status || 'Pending';
  delete data.status;
  if (typeof data.hours === 'number') data.hours = String(data.hours);
  const {values, errors} = validateRegistration(data, {api:true});
  if (!Array.isArray(data.skills)) errors.skills = 'Send an array of skills.';
  if (!statuses.includes(status)) errors.status = 'Choose a listed status.';
  if (Object.keys(errors).length) throw new ApiError(400,'Check the highlighted fields.',errors);
  if (store.duplicate(values.email,id)) throw new ApiError(409,'This email is already registered.',{email:'This email is already registered.'});
  return previous ? store.replace(previous, {...values,status}) : store.add(values);
}
const filters = {domain:options('domain'),experience:options('experience'),mode:options('mode'),status:statuses};
function list(query) {
  const valid = { ...filters, sort:['createdAt','updatedAt','fullName'], order:['asc','desc'], size:['5','10','20','50'] };
  for (const [key,value] of Object.entries(query)) {
    const ok = typeof value === 'string' && (Object.hasOwn(valid,key) ? valid[key].includes(value) :
      key === 'search' ? value.length <= 150 : key === 'page' && /^[1-9]\d{0,7}$/.test(value));
    if (!ok) throw new ApiError(400,'Invalid query parameter.',{[key]:'Unsupported value or parameter.'});
  }
  const {sort='createdAt', order='desc', size='10', search=''} = query;
  const needle = search.trim().toLowerCase();
  const matches = store.latestFirst().filter(r => [r.fullName,r.id,r.publicId,r.domain].some(v=>v.toLowerCase().includes(needle)) &&
    Object.keys(filters).every(k=>!query[k] || r[k] === query[k]));
  matches.sort((a,b)=>a[sort].localeCompare(b[sort]) * (order === 'asc' ? 1 : -1));
  const total = matches.length, pages = Math.max(1,Math.ceil(total / size)), page = Math.min(Number(query.page || 1),pages);
  return {data:matches.slice((page-1)*size,page*size),metadata:{page,pages,total,size:Number(size)}};
}
module.exports = {statuses, filters, lookup, save, list};
