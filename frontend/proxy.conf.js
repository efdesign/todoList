/** @type {import('http-proxy-middleware').Options[]} */
module.exports = [
    {
        context: ['/api'],
        target: `http://127.0.0.1:${process.env.BACKEND_PORT ?? '8000'}`,
        changeOrigin: false,
        secure: false,
    },
];
