class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    Object.assign(this, {status, errors});
  }
}
function success(res, data, message, status = 200, metadata) {
  return res.status(status).json({success:true, message, data, metadata});
}
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  const message = err instanceof ApiError ? err.message :
    ({400:'Malformed JSON request.',413:'Request exceeds 16 KB.',415:'Unsupported request encoding.'})[status] || 'Unable to process this request.';
  res.status(status).json({success:false, message, errors:err instanceof ApiError ? err.errors : undefined});
}
module.exports = {ApiError, success, errorHandler};
