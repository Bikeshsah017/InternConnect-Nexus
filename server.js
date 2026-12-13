const express = require('express');
const path = require('node:path');
const { sections } = require('./utils/validators');
const app = express();
app.disable('x-powered-by');
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
Object.assign(app.locals, {
  catalog: require('./utils/catalog'),
  sections,
  exampleRegistration:require('./docs/example-registration.json'),
  skillsFor: require('./public/js/rules.mjs').skillsFor,
  dateLabel: (iso) =>
    new Date(iso).toLocaleString('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }),
});
app.use('/vendor/bootstrap', express.static(path.join(__dirname, 'node_modules/bootstrap/dist')));
app.get('/postman.json',(req,res)=>res.sendFile(path.join(__dirname,'docs/InternConnect-Nexus.postman_collection.json')));
app.use('/api',require('./routes/apiRoutes'));
app.get('/vendor/chart.js',(req,res)=>res.sendFile(path.join(__dirname,'node_modules/chart.js/dist/chart.umd.js')));
app.use('/vendor/icons', express.static(path.join(__dirname, 'node_modules/bootstrap-icons/font')));
app.use(express.static(path.join(__dirname, 'public')));
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  res.locals.current = req.path;
  next();
});
app.use(
  express.urlencoded({ extended: false, limit: '16kb', parameterLimit: 60 }),
);
app.use(require('./routes/registrationRoutes'));
app.use((req, res) => res.status(404).render('404'));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if ([400, 413, 415].includes(err.status)) {
    return res
      .status(400)
      .render('registration', {
        values: {},
        errors: {
          form: 'Unable to read this form. Check its size and submit again.',
        },
      });
  }
  res.status(500).render('error');
});
if (require.main === module) {
  const server = app.listen(Number(process.env.PORT || 3000), '127.0.0.1', () =>
    console.log('InternConnect Nexus: http://127.0.0.1:' + server.address().port),
  );
}
module.exports = app;
