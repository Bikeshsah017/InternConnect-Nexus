const service = require('../services/registrationService');
const {success} = require('../utils/apiResponse');
exports.list = (req,res) => {
  const {data,metadata} = service.list(req.query);
  success(res,data,'Registrations retrieved.',200,metadata);
};
exports.detail = (req,res) => success(res,service.lookup(req.params.id),'Registration retrieved.');
exports.save = (req,res) => {
  const record = service.save(req.method,req.body,req.params.id);
  if (req.method === 'POST') res.location('/api/v1/registrations/'+record.id);
  success(res,record,'Registration saved.',req.method === 'POST' ? 201 : 200);
};
exports.remove = (req,res) => {
  const record = service.lookup(req.params.id);
  require('../storage/registrationStore').remove(record.id);
  success(res,{id:record.id},'Registration deleted.');
};
exports.stats = (req,res) => success(res,require('../services/dashboardService').stats(),'Dashboard statistics.');
exports.domains = (req,res) => success(res,require('../utils/catalog').map(([name,,description])=>({
  name,description,skills:req.app.locals.skillsFor(name)
})),'Internship domains.');
exports.health = (req,res) => success(res,{status:'ok',version:'v1',timestamp:new Date().toISOString()},'API available.');
