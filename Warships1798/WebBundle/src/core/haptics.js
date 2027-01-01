// WARSHIPS 1798: SEA BATTLE — NATIVE iOS CORE HAPTICS & TAPTIC ENGINE BRIDGE
// Communicates directly with HapticsBridge.swift in the native iOS WKWebView wrapper; safe no-op on desktop browsers.
window.WW = window.WW || {};

WW.Haptics = (function () {
  let enabled = true;
  let lastTickAt = 0;

  function post(type, intensity = 1.0) {
    if (!enabled) return;
    try {
      const handler = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.haptics;
      if (handler && typeof handler.postMessage === "function") {
        handler.postMessage({ type, intensity: Math.max(0.1, Math.min(1.0, intensity)) });
      }
    } catch (e) {}
  }

  return {
    setEnabled: (flag) => { enabled = !!flag; },
    isEnabled: () => enabled,
    tick: () => {
      const now = performance.now();
      if (now - lastTickAt < 38) return; // Prevent high-frequency drag spam
      lastTickAt = now;
      post("tick", 0.55);
    },
    clunk: () => post("clunk", 0.78),
    flint: () => post("flint", 0.90),
    anchor: () => post("anchor", 0.95),
    impact: (heavy = false) => post("impact", heavy ? 0.92 : 0.60),
    broadside: (power = 1.0) => post("broadside", power),
    rake: () => post("rake", 1.0),
    detonation: () => post("detonation", 1.0),
  };
})();
