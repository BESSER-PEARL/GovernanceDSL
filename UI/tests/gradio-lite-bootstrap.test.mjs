import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import { loadGradioLite } from "../gradio-lite-bootstrap.js";

const PREVIEW_BASE = "https://gradio-lite-previews.s3.amazonaws.com/PINNED_HF_HUB/dist/";
const WORKER_URL = `${PREVIEW_BASE}assets/webworker-BsZ7XNFH.js`;
const NativeURL = globalThis.URL;

test("redirects only the preview worker and immediately restores native URL", async () => {
    await loadGradioLite(async () => {
        assert.equal(new URL("assets/theme.css", PREVIEW_BASE).href, `${PREVIEW_BASE}assets/theme.css`);
        assert.equal(URL.createObjectURL, NativeURL.createObjectURL);
        // Reproduce Lite's nested URL construction and same-origin worker path.
        const worker = new URL(new URL(WORKER_URL).href, PREVIEW_BASE);
        assert.equal(worker.href, new NativeURL("../vendor/gradio-lite/worker.js?v=3", import.meta.url).href);
        assert.equal(globalThis.URL, NativeURL);
    });
    assert.equal(globalThis.URL, NativeURL);
});

test("keeps the redirect until Lite mounts after the module import resolves", async () => {
    let runAnimationFrame;
    let imported = false;
    const loading = loadGradioLite(async () => {
        runAnimationFrame = () => new URL(WORKER_URL);
        imported = true;
    });
    // Let the importer settle, leaving the animation-frame callback pending.
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(imported, true);
    assert.notEqual(globalThis.URL, NativeURL);
    const worker = runAnimationFrame();
    await loading;
    assert.equal(worker.href, new NativeURL("../vendor/gradio-lite/worker.js?v=3", import.meta.url).href);
    assert.equal(globalThis.URL, NativeURL);
});

test("rejects an unexpected upstream worker and restores native URL", async () => {
    await assert.rejects(loadGradioLite(async () => {
        new URL("assets/webworker-CHANGED.js", PREVIEW_BASE);
    }), /preview worker changed/);
    assert.equal(globalThis.URL, NativeURL);
});

test("restores native URL when the CDN import fails", async () => {
    await assert.rejects(loadGradioLite(async () => {
        throw new Error("CDN unavailable");
    }), /CDN unavailable/);
    assert.equal(globalThis.URL, NativeURL);
});

test("reports a loader change that skips the worker override", async () => {
    await assert.rejects(loadGradioLite(async () => {}, 20), /did not select the patched/);
    assert.equal(globalThis.URL, NativeURL);
});

test("pauses the mount deadline while hidden and cleans up visibility listeners", async () => {
    const previousDocument = globalThis.document;
    class VisibilityDocument extends EventTarget {
        hidden = true;
        visibilityListeners = new Set();
        addEventListener(type, listener, options) {
            if (type === "visibilitychange") this.visibilityListeners.add(listener);
            super.addEventListener(type, listener, options);
        }
        removeEventListener(type, listener, options) {
            if (type === "visibilitychange") this.visibilityListeners.delete(listener);
            super.removeEventListener(type, listener, options);
        }
        setHidden(hidden) {
            this.hidden = hidden;
            this.dispatchEvent(new Event("visibilitychange"));
        }
    }
    const visibilityDocument = new VisibilityDocument();
    globalThis.document = visibilityDocument;
    let settled = false;
    let runAnimationFrame;
    const loading = loadGradioLite(async () => {
        runAnimationFrame = () => new URL(WORKER_URL);
    }, 40);
    loading.then(() => { settled = true; }, () => { settled = true; });
    try {
        await new Promise(resolve => setTimeout(resolve, 60));
        assert.equal(settled, false, "an initially hidden tab has no mount deadline");
        assert.equal(visibilityDocument.visibilityListeners.size, 1);
        visibilityDocument.setHidden(false);
        await new Promise(resolve => setTimeout(resolve, 5));
        visibilityDocument.setHidden(true);
        await new Promise(resolve => setTimeout(resolve, 60));
        assert.equal(settled, false, "hiding the tab cancels an already armed deadline");
        assert.notEqual(globalThis.URL, NativeURL);
        visibilityDocument.setHidden(false);
        runAnimationFrame();
        await loading;
        assert.equal(globalThis.URL, NativeURL);
        assert.equal(visibilityDocument.visibilityListeners.size, 0);
        // Successful selection must cancel the deadline armed on becoming visible.
        await new Promise(resolve => setTimeout(resolve, 60));
        assert.equal(visibilityDocument.visibilityListeners.size, 0);
    } finally {
        globalThis.URL = NativeURL;
        if (previousDocument === undefined) delete globalThis.document;
        else globalThis.document = previousDocument;
    }
});

test("times out after a hidden tab becomes visible and removes its listener", async () => {
    const previousDocument = globalThis.document;
    const visibilityDocument = new EventTarget();
    visibilityDocument.hidden = true;
    let removed = false;
    const removeListener = visibilityDocument.removeEventListener.bind(visibilityDocument);
    visibilityDocument.removeEventListener = (...args) => {
        removed = true;
        removeListener(...args);
    };
    globalThis.document = visibilityDocument;
    try {
        const loading = loadGradioLite(async () => {}, 20);
        await new Promise(resolve => setImmediate(resolve));
        visibilityDocument.hidden = false;
        visibilityDocument.dispatchEvent(new Event("visibilitychange"));
        await assert.rejects(loading, /did not select the patched/);
        assert.equal(globalThis.URL, NativeURL);
        assert.equal(removed, true);
    } finally {
        globalThis.URL = NativeURL;
        if (previousDocument === undefined) delete globalThis.document;
        else globalThis.document = previousDocument;
    }
});

async function createWorkerHarness({ failPin = false } = {}) {
    const events = [];
    const micropip = {
        add_mock_package: async () => {},
        install: {
            callKwargs: async requirements => {
                events.push({ type: "install", requirements: Array.from(requirements) });
                if (failPin && requirements.includes("anyio==4.14.2")) {
                    throw new Error("AnyIO wheel unavailable");
                }
            },
        },
    };
    const pyodide = {
        loadPackage: async () => {},
        loadPackagesFromImports: async () => [],
        pyimport(name) {
            if (name === "micropip") return micropip;
            if (name === "gradio") return { wasm_utils: { register_error_traceback_callback() {} } };
            if (name === "packaging.requirements.Requirement") {
                return requirement => {
                    if (requirement.includes("://")) throw new Error("Wheel URL");
                    return { name: requirement.split(/[<>=!~;]/)[0] };
                };
            }
            throw new Error(`Unexpected import: ${name}`);
        },
        runPythonAsync: async code => events.push({ type: "python", code }),
        runPython() {},
        globals: { get: () => () => {} },
        FS: { mkdir() {} },
    };
    const worker = { postMessage() {} };
    const source = await readFile(new NativeURL("../vendor/gradio-lite/worker.js", import.meta.url), "utf8");
    vm.runInNewContext(source, {
        self: worker,
        URL: NativeURL,
        console: { log() {}, debug() {}, error() {} },
        importScripts: url => events.push({ type: "script", url }),
        loadPyodide: async () => pyodide,
    });
    async function request(type, data) {
        return new Promise((resolve, reject) => {
            worker.onmessage({ data: { type, data }, ports: [{ postMessage: resolve }] }).catch(reject);
        });
    }
    return { events, request };
}

const GRADIO_WHEEL = `${PREVIEW_BASE}assets/gradio-5.45.0-cp312-none-any.whl`;
const CLIENT_WHEEL = `${PREVIEW_BASE}assets/gradio_client-1.13.0-py3-none-any.whl`;

test("worker installs the compatibility pin before Gradio and retains the Hub pin", { timeout: 3000 }, async () => {
    const { events, request } = await createWorkerHarness();
    const reply = await request("init-env", { gradioWheelUrl: GRADIO_WHEEL, gradioClientWheelUrl: CLIENT_WHEEL });
    assert.equal(reply.type, "reply:success");
    const pinIndex = events.findIndex(event => event.requirements?.includes("anyio==4.14.2"));
    const wheelsIndex = events.findIndex(event => event.requirements?.includes(GRADIO_WHEEL));
    const importIndex = events.findIndex(event => event.code === "import gradio");
    assert.ok(pinIndex >= 0 && pinIndex < wheelsIndex && wheelsIndex < importIndex);
    assert.ok(events[pinIndex].requirements.includes("fastapi==0.116.1"));
    assert.ok(events[pinIndex].requirements.includes("safehttpx==0.1.7"));
    assert.ok(events[wheelsIndex].requirements.includes("huggingface-hub==0.35.0"));
    assert.equal(events[0].url, "https://cdn.jsdelivr.net/pyodide/v0.27.3/full/pyodide.js");
    await request("init-app", { files: {}, requirements: ["python-dateutil"] });
    // Echo awaits completion of the asynchronous application initialization.
    await request("echo", null);
    assert.ok(events.findIndex(event => event.requirements?.includes("python-dateutil")) > importIndex);
});

test("worker stops before importing Gradio if installing the pin fails", { timeout: 3000 }, async () => {
    const { events, request } = await createWorkerHarness({ failPin: true });
    const reply = await request("init-env", { gradioWheelUrl: GRADIO_WHEEL, gradioClientWheelUrl: CLIENT_WHEEL });
    assert.equal(reply.type, "reply:error");
    assert.match(reply.error.message, /AnyIO wheel unavailable/);
    assert.equal(events.some(event => event.requirements?.includes(GRADIO_WHEEL)), false);
    assert.equal(events.some(event => event.code === "import gradio"), false);
});
