const { createProxyMiddleware } = require("http-proxy-middleware");

// Forward API requests from React dev server to Flask (avoids CORS issues)
module.exports = function (app) {
  app.use(
    ["/summarize", "/email", "/keypoints", "/health"],
    createProxyMiddleware({
      target: "http://127.0.0.1:5001",
      changeOrigin: true,
    })
  );
};
