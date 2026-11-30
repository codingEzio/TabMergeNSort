import { t } from "./i18n.js";
import { createSortPreference, sortableWindowIds } from "./src/policy.js";

const byId = (id) => document.getElementById(id);
const buttons = [...document.querySelectorAll("[data-action]")];
const order = byId("order");
const scope = byId("scope");
const run = byId("run");
const result = byId("result");
const preference = createSortPreference(chrome.storage.local);

let action = "sort";
let selectedOrder;
let invocation;
let windows = [];
let busy = false;

function show(message, kind = "") {
  result.textContent = message;
  result.dataset.kind = kind;
}

function render() {
  const sorting = action === "sort";
  const all = sorting && scope.value === "all";
  const merging = action === "merge";
  const incoming = windows.filter((win) => win.id !== invocation?.id)
    .reduce((count, win) => count + win.tabs.length, 0);
  const current = windows.find((win) => win.id === invocation?.id);
  byId("scopeField").hidden = !sorting;
  byId("orderField").hidden = merging;
  byId("parameters").hidden = merging;
  order.disabled = busy || selectedOrder === undefined;
  for (const button of buttons) {
    button.disabled = busy;
    button.setAttribute("aria-pressed", String(button.dataset.action === action));
  }
  scope.disabled = busy;
  run.textContent = t(sorting ? (all ? "sortAll" : "sortCurrent") : (merging ? "mergeCurrent" : "both"));
  run.disabled = busy || !current || selectedOrder === undefined || (!sorting && !incoming);
  byId("plan").textContent = !current ? t("regularOnly") : sorting
    ? (all ? t("planAll", windows.length) : t("planCurrent", current.tabs.length))
    : incoming ? t(merging ? "planMerge" : "planBoth", incoming) : t("nothingToMerge");
}

async function loadWindows() {
  invocation ??= await chrome.windows.getCurrent();
  const live = await chrome.windows.getAll({ windowTypes: ["normal"], populate: true });
  const ids = new Set(sortableWindowIds(live));
  windows = live.filter((win) => ids.has(win.id));
  render();
}

for (const button of buttons) button.addEventListener("click", () => {
  action = button.dataset.action;
  show("");
  render();
});
scope.addEventListener("change", () => { show(""); render(); });
order.addEventListener("change", async () => {
  busy = true;
  render();
  try {
    selectedOrder = await preference.save(order.value);
    show("");
  } catch {
    order.value = selectedOrder;
    show(t("preferenceError"), "error");
  } finally {
    busy = false;
    render();
  }
});

run.addEventListener("click", async () => {
  busy = true;
  const operation = action === "sort" && scope.value === "all" ? "sortall" : action;
  show(t("working"));
  render();
  try {
    const reply = await chrome.runtime.sendMessage({
      type: "run", action: operation, sortBy: selectedOrder, windowId: invocation.id,
    });
    if (!reply?.ok) throw new Error(reply?.code ?? "runtime");
    const data = reply.result;
    const message = operation === "sortall" ? t("sortedAll", data.windows)
      : operation === "sort" ? t("sorted", data.sorted)
      : operation === "merge" ? t("merged", data.merged)
      : t("mergedSorted", data.merged, data.sorted);
    show(data.missing.length ? message + " " + t("missing", data.missing.length) : message, data.missing.length ? "error" : "success");
  } catch {
    show(t("operationError"), "error");
  } finally {
    busy = false;
    try { await loadWindows(); } catch { render(); }
  }
});

try {
  selectedOrder = await preference.load();
  order.value = selectedOrder;
  await loadWindows();
} catch {
  render();
  show(t("loadError"), "error");
}
