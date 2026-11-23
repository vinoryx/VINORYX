'use strict';

const { createRuntime } = require('../server/runtime.cjs');
const { createVercelHandler } = require('../server/vercel-handler.cjs');

module.exports = createVercelHandler(createRuntime);
