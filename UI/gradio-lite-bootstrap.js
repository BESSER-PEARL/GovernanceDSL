const PREVIEW_BASE = "https://gradio-lite-previews.s3.amazonaws.com/PINNED_HF_HUB/dist/";
const UPSTREAM_WORKER_URL = `${PREVIEW_BASE}assets/webworker-BsZ7XNFH.js`;
// Bump this revision when the worker changes: browsers can cache worker scripts
// independently of a page reload.
const LOCAL_WORKER_URL = new URL("./vendor/gradio-lite/worker.js?v=3", import.meta.url).href;

// Lite imports Gradio before application requirements. Redirect its worker so
// the compatibility pin is installed during that earlier bootstrap phase.
// This preview has no public setting for the worker URL.
export async function loadGradioLite(importLite = () => import(`${PREVIEW_BASE}lite.js`), workerTimeoutMs = 10000) {
    const NativeURL = globalThis.URL;
    let redirected = false;
    let resolveWorker;
    let rejectWorker;
    let timeout;
    const visibilityTarget = typeof document === "undefined" ? null : document;
    const workerSelected = new Promise((resolve, reject) => {
        resolveWorker = resolve;
        rejectWorker = reject;
    });
    const updateWorkerTimeout = () => {
        clearTimeout(timeout);
        // Lite mounts in requestAnimationFrame, which pauses in hidden tabs.
        // Start a fresh deadline when it can mount, including after a tab hides
        // while a previous deadline is already running.
        if (!redirected && !visibilityTarget?.hidden) {
            timeout = setTimeout(() => {
                rejectWorker(new Error("Gradio Lite did not select the patched bootstrap worker."));
            }, workerTimeoutMs);
        }
    };

    globalThis.URL = new Proxy(NativeURL, {
        construct(target, args, newTarget) {
            const url = Reflect.construct(target, args, newTarget);
            if (url.href === UPSTREAM_WORKER_URL) {
                redirected = true;
                // This page has one Lite app; stop intercepting as soon as its
                // worker is selected. Other URLs keep their native behavior.
                globalThis.URL = NativeURL;
                resolveWorker();
                return new NativeURL(LOCAL_WORKER_URL);
            }
            if (url.href.startsWith(`${PREVIEW_BASE}assets/webworker-`)) {
                throw new Error("Gradio Lite's preview worker changed; update the local bootstrap patch.");
            }
            return url;
        },
    });

    try {
        // Lite mounts its custom element in requestAnimationFrame, after the
        // module import resolves. Keep the redirect until that mount selects
        // its worker, while bounding the wait if the upstream loader changes.
        await Promise.all([
            workerSelected,
            Promise.resolve().then(importLite).then(() => {
                if (!redirected) {
                    visibilityTarget?.addEventListener("visibilitychange", updateWorkerTimeout);
                    updateWorkerTimeout();
                }
            }),
        ]);
    } finally {
        clearTimeout(timeout);
        visibilityTarget?.removeEventListener("visibilitychange", updateWorkerTimeout);
        globalThis.URL = NativeURL;
    }
}

if (typeof document !== "undefined") {
    // Wait for the page content before Lite starts mounting its custom element.
    if (document.readyState === "loading") {
        await new Promise(resolve => document.addEventListener("DOMContentLoaded", resolve, { once: true }));
    }
    await loadGradioLite();
}
