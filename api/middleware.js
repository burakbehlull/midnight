// Error handling middleware
export const errorHandler = (err, req, res, next) => {
  // SECURITY FIX: Don't expose stack traces in production
  const isDev = process.env.NODE_ENV !== 'production';
  
  // Log error internally
  console.error('[API Error]', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    user: req.user?.userId || req.admin?.username || 'anonymous'
  });
  
  const statusCode = err.statusCode || 500;
  
  // Generic error message for production
  const message = isDev ? err.message : 'Internal server error';
  
  const response = {
    error: message,
    status: statusCode,
    timestamp: new Date().toISOString()
  };
  
  // Only include stack trace in development
  if (isDev && err.stack) {
    response.stack = err.stack.split('\n').slice(0, 5); // Limit stack trace
  }
  
  res.status(statusCode).json(response);
};

export const notFoundHandler = (req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    status: 404,
    path: req.path
  });
};

export const requestLogger = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.headers['user-agent']
    };
    
    // Log only errors and slow requests in production
    if (process.env.NODE_ENV === 'production') {
      if (res.statusCode >= 400 || duration > 1000) {
        console.log('[API]', logData);
      }
    } else {
      console.log('[API]', logData);
    }
  });
  
  next();
};
