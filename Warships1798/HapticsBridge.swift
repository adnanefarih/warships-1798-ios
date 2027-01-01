import UIKit
import WebKit
import CoreHaptics

/// Native Core Haptics & Taptic Engine bridge connected to `window.webkit.messageHandlers.haptics`.
/// Uses asynchronous `CHHapticEngine.start(completionHandler:)` so launch and foreground transitions
/// never block the main thread or trigger iOS watchdog terminations.
final class HapticsBridge: NSObject, WKScriptMessageHandler {

    private var engine: CHHapticEngine?
    private var engineStarted = false
    private var engineStartFailed = false
    private let supportsCoreHaptics = CHHapticEngine.capabilitiesForHardware().supportsHaptics

    private let lightGen  = UIImpactFeedbackGenerator(style: .light)
    private let mediumGen = UIImpactFeedbackGenerator(style: .medium)
    private let heavyGen  = UIImpactFeedbackGenerator(style: .heavy)
    private let rigidGen  = UIImpactFeedbackGenerator(style: .rigid)

    override init() {
        super.init()
        prepareGenerators()
        startEngineAsync()

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(appWillEnterForeground),
            name: .warshipsSceneWillEnterForeground,
            object: nil
        )
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(appWillEnterForeground),
            name: UIApplication.willEnterForegroundNotification,
            object: nil
        )
    }

    private func prepareGenerators() {
        lightGen.prepare()
        mediumGen.prepare()
        heavyGen.prepare()
        rigidGen.prepare()
    }

    private func startEngineAsync() {
        guard supportsCoreHaptics else { return }
        if engine == nil {
            do {
                let eng = try CHHapticEngine()
                eng.playsHapticsOnly = true
                eng.isAutoShutdownEnabled = true
                eng.stoppedHandler = { [weak self] _ in
                    DispatchQueue.main.async { self?.engineStarted = false }
                }
                eng.resetHandler = { [weak self] in
                    DispatchQueue.main.async {
                        self?.engineStarted = false
                        self?.startEngineAsync()
                    }
                }
                self.engine = eng
            } catch {
                self.engine = nil
                self.engineStartFailed = true
                return
            }
        }

        engine?.start(completionHandler: { [weak self] error in
            DispatchQueue.main.async {
                if error != nil {
                    self?.engineStarted = false
                    self?.engineStartFailed = true
                } else {
                    self?.engineStarted = true
                    self?.engineStartFailed = false
                }
            }
        })
    }

    @objc private func appWillEnterForeground() {
        prepareGenerators()
        engineStartFailed = false
        if !engineStarted {
            startEngineAsync()
        }
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any],
              let type = body["type"] as? String else { return }
        let rawIntensity = (body["intensity"] as? Double) ?? 1.0
        let intensity = Float(max(0.15, min(1.0, rawIntensity)))

        switch type {
        case "tick":
            lightGen.impactOccurred(intensity: CGFloat(intensity * 0.7))
        case "clunk":
            rigidGen.impactOccurred(intensity: CGFloat(intensity * 0.85))
        case "flint":
            playFlintSpark()
        case "anchor":
            playAnchorDrop()
        case "impact":
            heavyGen.impactOccurred(intensity: CGFloat(intensity))
        case "broadside":
            playBroadside(power: intensity)
        case "rake":
            playSternRake()
        case "detonation":
            playMagazineDetonation()
        default:
            lightGen.impactOccurred()
        }
    }

    private func playEvents(_ events: [CHHapticEvent], fallback: () -> Void) {
        guard supportsCoreHaptics, !engineStartFailed, engineStarted, let engine = engine else {
            fallback()
            if supportsCoreHaptics && !engineStartFailed && !engineStarted {
                startEngineAsync()
            }
            return
        }
        do {
            let pattern = try CHHapticPattern(events: events, parameters: [])
            let player = try engine.makePlayer(with: pattern)
            try player.start(atTime: CHHapticTimeImmediate)
        } catch {
            engineStarted = false
            fallback()
        }
    }

    private func playFlintSpark() {
        let events = [
            CHHapticEvent(eventType: .hapticTransient, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.90),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.95)
            ], relativeTime: 0.0),
            CHHapticEvent(eventType: .hapticTransient, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.65),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.60)
            ], relativeTime: 0.05)
        ]
        playEvents(events) { rigidGen.impactOccurred(intensity: 0.9) }
    }

    private func playAnchorDrop() {
        let events = [
            CHHapticEvent(eventType: .hapticTransient, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.95),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.35)
            ], relativeTime: 0.0),
            CHHapticEvent(eventType: .hapticContinuous, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.55),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.20)
            ], relativeTime: 0.04, duration: 0.24)
        ]
        playEvents(events) { heavyGen.impactOccurred(intensity: 1.0) }
    }

    private func playBroadside(power: Float) {
        let p = max(0.45, min(1.0, power))
        let events = [
            CHHapticEvent(eventType: .hapticTransient, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: p),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.72)
            ], relativeTime: 0.0),
            CHHapticEvent(eventType: .hapticTransient, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: p * 0.92),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.62)
            ], relativeTime: 0.045),
            CHHapticEvent(eventType: .hapticTransient, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: p * 0.86),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.52)
            ], relativeTime: 0.095),
            CHHapticEvent(eventType: .hapticContinuous, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: p * 0.74),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.18)
            ], relativeTime: 0.02, duration: 0.34)
        ]
        playEvents(events) { heavyGen.impactOccurred(intensity: CGFloat(p)) }
    }

    private func playSternRake() {
        let events = [
            CHHapticEvent(eventType: .hapticTransient, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: 1.0),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.92)
            ], relativeTime: 0.0),
            CHHapticEvent(eventType: .hapticTransient, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: 1.0),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.78)
            ], relativeTime: 0.06),
            CHHapticEvent(eventType: .hapticTransient, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.95),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.65)
            ], relativeTime: 0.13),
            CHHapticEvent(eventType: .hapticContinuous, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.90),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.22)
            ], relativeTime: 0.02, duration: 0.52)
        ]
        playEvents(events) { heavyGen.impactOccurred(intensity: 1.0) }
    }

    private func playMagazineDetonation() {
        let events = [
            CHHapticEvent(eventType: .hapticTransient, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: 1.0),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 1.0)
            ], relativeTime: 0.0),
            CHHapticEvent(eventType: .hapticContinuous, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: 1.0),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.28)
            ], relativeTime: 0.03, duration: 0.65),
            CHHapticEvent(eventType: .hapticContinuous, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: 0.55),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.12)
            ], relativeTime: 0.68, duration: 0.60)
        ]
        playEvents(events) { heavyGen.impactOccurred(intensity: 1.0) }
    }
}
