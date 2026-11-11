export async function registerOfflineApp() {
  if (!("serviceWorker" in navigator)) return;
  const host = window.location.hostname.toLowerCase();
  const platform = ["lovable.app", "gpt-eng.com", "gptengineer.run"].some((d) => host.endsWith(`.${d}`));
  const label = host.split(".")[0] ?? "";
  const preview = platform && (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) || /^project--.+-dev$/.test(label));
  const restricted = ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"].some((d) => host === d || host.endsWith(`.${d}`));
  const refused = !import.meta.env.PROD || window.self !== window.top || preview || restricted || new URLSearchParams(window.location.search).get("sw") === "off";
  if (refused) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.filter((r) => [r.active, r.waiting, r.installing].some((w) => w && new URL(w.scriptURL).pathname === "/sw.js")).map((r) => r.unregister()));
    return;
  }
  const registration = await navigator.serviceWorker.register("/sw.js");
  await registration.update();
}