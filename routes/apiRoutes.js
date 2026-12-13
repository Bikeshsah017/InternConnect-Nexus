const express = require('express');
const controller = require('../controllers/apiController');
const {ApiError,errorHandler} = require('../utils/apiResponse');
const router = express.Router();
router.use((req,res,next)=>{
  res.set('Cache-Control','no-store');
  if (['POST','PUT','PATCH'].includes(req.method) && !req.is('application/json')) return next(new ApiError(415,'Use application/json.'));
  next();
});
router.use(express.json({limit:'16kb'}));
router.route('/v1/registrations').get(controller.list).post(controller.save);
router.route('/v1/registrations/:id').get(controller.detail).put(controller.save).patch(controller.save).delete(controller.remove);
router.get('/v1/domains',controller.domains);
router.get('/v1/dashboard/stats',controller.stats);
router.get('/v1/health',controller.health);
router.use((req,res,next)=>next(new ApiError(404,'Unknown API endpoint.')));
router.use(errorHandler);
module.exports = router;
