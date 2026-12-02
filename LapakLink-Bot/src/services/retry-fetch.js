const RETRY_DELAYS_MS = [500, 1500];

function createRetryFetch(fetchImpl = globalThis.fetch) {
  if (typeof fetchImpl !== 'function') {
    throw new TypeError('A fetch implementation is required.');
  }

  return async function retryFetch(input, init = {}) {
    const method = (init.method || (input && input.method) || 'GET').toUpperCase();
    const canRetry = method === 'GET';
    let attempt = 0;

    while (true) {
      try {
        return await fetchImpl(input, init);
      } catch (error) {
        if (!canRetry || attempt >= RETRY_DELAYS_MS.length) {
          throw error;
        }

        const delay = RETRY_DELAYS_MS[attempt];
        attempt += 1;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  };
}

module.exports = { createRetryFetch };
