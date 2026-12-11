const { AsyncLocalStorage } = require('node:async_hooks');

const enrichmentContext = new AsyncLocalStorage();

function runWithProfileEnricher(enricher, callback) {
  return enrichmentContext.run(enricher, callback);
}

function getProfileEnricher() {
  return enrichmentContext.getStore();
}

module.exports = { getProfileEnricher, runWithProfileEnricher };
