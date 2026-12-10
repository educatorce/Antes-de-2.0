const walkthroughAnalytics = (() => {
  const active = !DEV && location.hostname === 'ca7orce.pages.dev';
  let runId = null;

  function send(event, id) {
    // El recorrido sigue funcionando si la red o la analítica no están disponibles.
    fetch('/api/recorrido', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, runId: id }),
      keepalive: true
    }).catch(() => {});
  }

  return {
    start() {
      if (!active || !globalThis.crypto?.randomUUID) return;
      runId = crypto.randomUUID();
      send('start', runId);
    },
    complete() {
      if (!runId) return;
      send('complete', runId);
      runId = null;
    }
  };
})();
