const router = require('express').Router();
const controller = require('../controllers/registrationController');
router.get('/', controller.home);
router.get(['/register','/registration'], controller.register);
router.post('/submit', controller.submit);
router.get('/success/:id', controller.success);
router.get('/registrations', controller.registrations);
router.get(['/dashboard','/dashboard/registrations','/dashboard/analytics','/dashboard/domains','/dashboard/settings','/dashboard/new','/api-docs'], (req,res) =>
  res.render('workspace',{page:req.path,values:{},errors:{},filters:require('../services/registrationService').filters}));
router.get(['/features','/about'], (req,res) => res.render('guide', { features: req.path === '/features' }));
module.exports = router;
