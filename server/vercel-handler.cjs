'use strict';

function createVercelHandler(createRuntime) {
  if (typeof createRuntime !== 'function') throw new Error('Runtime factory is required.');
  let runtime;
  return async (req, res) => {
    try {
      runtime ||= createRuntime();
      const active = await runtime;
      return await active.handler(req, res);
    } catch (error) {
      const code = typeof error.code === 'string' && /^[A-Z0-9_]{1,32}$/.test(error.code) ? error.code : 'CONFIGURATION';
      console.error(`Deal API runtime unavailable (${code}).`);
      res.writeHead(503, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      return res.end('{"error":"Service unavailable."}');
    }
  };
}

module.exports = { createVercelHandler };
