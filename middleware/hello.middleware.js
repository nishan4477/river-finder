export const helloRequestLogger = (req, res, next) => {
  console.log(`[HelloRoute] ${req.method} ${req.originalUrl}`);
  next();
};
