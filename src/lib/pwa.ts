export async function registerOfflineApp() {
  if (!("serviceWorker" in navigator)) return;
  const swUrl = `${import.meta.env.BASE_URL}sw.js`;
  const refused = !import.meta.env.PROD || window.self !== window.top || new URLSearchParams(window.location.search).get("sw") === "off";
  if (refused) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.filter((r) => [r.active, r.waiting, r.installing].some((w) => w && new URL(w.scriptURL).pathname === new URL(swUrl, location.origin).pathname)).map((r) => r.unregister()));
    return;
  }
  const registration = await navigator.serviceWorker.register(swUrl, { scope: import.meta.env.BASE_URL });
  await registration.update();
}
