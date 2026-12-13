const store = require('../storage/registrationStore');
const catalog = require('../utils/catalog');
const {statuses,filters} = require('./registrationService');
function stats() {
  const records = store.latestFirst();
  function distribution(key, labels) {
    const counts = Object.fromEntries(labels.map(v=>[v,0]));
    for (const record of records) counts[record[key]]++;
    return counts;
  }
  const status = distribution('status',statuses);
  const activity = {};
  for (const r of records.slice().reverse()) {
    const day = r.createdAt.slice(0,10);
    activity[day] = (activity[day] || 0) + 1;
  }
  return {total:records.length,pending:status.Pending,approved:status.Approved,rejected:status.Rejected,
    availableDomains:catalog.length,selectedDomains:new Set(records.map(r=>r.domain)).size,
    status,domains:distribution('domain',filters.domain),experience:distribution('experience',filters.experience),
    activity,recent:records.slice(0,5).map(({publicId,fullName,createdAt})=>({publicId,fullName,createdAt}))};
}
module.exports = {stats};
