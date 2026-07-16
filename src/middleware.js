function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function notFound(_req, res) {
  res.status(404).json({ message: 'Ruta no encontrada' });
}

function errorHandler(error, _req, res, _next) {
  console.error(error);
  res.status(error.status || 500).json({
    message: error.message || 'Error interno del servidor',
  });
}

function badRequest(message, details) {
  const error = new Error(message);
  error.status = 400;
  if (details) error.details = details;
  return error;
}

module.exports = { asyncHandler, notFound, errorHandler, badRequest };
