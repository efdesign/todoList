const backendPort = process.env.TODO_BACKEND_PORT ?? '8000';

module.exports = {
  '/api': {
    target: `http://127.0.0.1:${backendPort}`,
    changeOrigin: true,
    secure: false
  }
};
