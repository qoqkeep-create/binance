// Only manages system notifications. Market data and page requests bypass this worker.
self.addEventListener("notificationclick", (event) => {
  const row = event.notification.data;
  event.notification.close();
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const market = self.registration.scope;
    const tab = tabs.find((client) => client.url.startsWith(market));
    if (tab) {
      await tab.focus();
      tab.postMessage({ type: "open-signal", row });
    } else {
      await self.clients.openWindow(market + "#signal=" + encodeURIComponent(JSON.stringify(row)));
    }
  })());
});
