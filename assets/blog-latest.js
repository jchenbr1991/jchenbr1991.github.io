// The archive is the source of truth. Initial HTML keeps the latest list readable without JS.
(async function () {
  const list = document.querySelector("[data-blog-latest]");
  if (!list) return;
  try {
    const response = await fetch("/blog/");
    if (!response.ok) return;
    const page = new DOMParser().parseFromString(await response.text(), "text/html");
    const items = [...page.querySelectorAll("[data-blog-archive] > article")];
    const date = item => item.querySelector("time")?.dateTime || "";
    const latest = items
      .filter(item => /^\d{4}-\d{2}(?:-\d{2})?$/.test(date(item)))
      .sort((a, b) => date(b).localeCompare(date(a))).slice(0, 3);
    if (latest.length) list.replaceChildren(...latest.map(item => document.importNode(item, true)));
  } catch {
    // Keep the server-rendered links if the archive cannot be fetched.
  }
})();