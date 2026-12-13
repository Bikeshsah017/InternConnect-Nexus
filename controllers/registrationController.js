const { validateRegistration } = require('../utils/validators');
const store = require('../storage/registrationStore');
exports.home = (req, res) => {
  const records = store.latestFirst();
  res.render('index', { records, values: {}, errors: {} });
};
exports.register = (req, res) => {
  const domain = req.query.domain;
  const values = req.app.locals.catalog.some(([name]) => name === domain) ? { domain } : {};
  res.render('registration', { values, errors: {} });
};
exports.submit = (req, res) => {
  const { values, errors } = validateRegistration(req.body);
  if (req.body) { delete req.body.password; delete req.body.confirmation; }
  if (!req.is('application/x-www-form-urlencoded'))
    errors.form = 'Submit the registration form using the fields below.';
  if (Object.keys(errors).length)
    return res.status(400).render('registration', { values, errors });
  const record = store.add(values);
  if (!record)
    return res
      .status(409)
      .render('registration', {
        values,
        errors: { email: 'This email is already registered.' },
      });
  res.redirect(303, '/success/' + record.id);
};
exports.success = (req, res) => {
  const record = store.find(req.params.id);
  if (!record) return res.status(404).render('404');
  res.render('success', { record });
};
exports.registrations = (req, res) =>
  res.render('registrations', { records: store.latestFirst() });
