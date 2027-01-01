import UIKit
import WebKit

final class GameViewController: UIViewController, WKNavigationDelegate {

    private var webView: WKWebView!
    private let schemeHandler = LocalSchemeHandler()
    private let hapticsBridge = HapticsBridge()

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { [.bottom, .top] }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { [.landscapeLeft, .landscapeRight] }

    private static let iosCompactHUDScript: String = #"""
    (function () {
      document.documentElement.style.webkitTouchCallout = 'none';
      document.documentElement.style.webkitUserSelect = 'none';

      if (!document.getElementById('ios-iphone-compact-hud')) {
        var style = document.createElement('style');
        style.id = 'ios-iphone-compact-hud';
        style.textContent = `
          /* 1-Tap Clear Decks Cinema Toggle (Top-Right Eye Watch Bezel) */
          body.decks-cleared #hud-bottom-dock,
          body.decks-cleared #codec-panel,
          body.decks-cleared #spyglass-panel,
          body.decks-cleared #objective-popover {
            opacity: 0 !important;
            pointer-events: none !important;
            transform: translateY(16px);
            transition: opacity 0.24s ease, transform 0.24s ease;
          }
          body.decks-cleared .logbook-ribbon {
            opacity: 0.32;
            transition: opacity 0.24s ease;
          }

          /* Compact iPhone Landscape HUD (Viewports up to 520px tall) */
          @media screen and (max-height: 520px) and (orientation: landscape) {
            #cabin-bezel {
              box-shadow:
                inset 0 0 44px rgba(2, 5, 10, 0.70),
                inset 0 0 14px rgba(18, 11, 5, 0.72),
                inset 0 0 0 1.5px rgba(201, 156, 74, 0.20) !important;
            }

            /* Top Ribbon & 32px Pocket-Watch Controls */
            #top-bar {
              top: calc(4px + var(--sat)) !important;
              left: calc(8px + var(--sal)) !important;
              right: calc(8px + var(--sar)) !important;
              gap: 6px !important;
            }
            .logbook-ribbon {
              min-height: 26px !important;
              padding: 2px 9px 2px 7px !important;
              gap: 6px !important;
            }
            .live-lamp-dot { width: 7px !important; height: 7px !important; }
            .plate-title {
              font-size: 9.5px !important;
              letter-spacing: 1.1px !important;
              max-width: 205px !important;
              overflow: hidden !important;
              text-overflow: ellipsis !important;
            }
            .telemetry-pill { font-size: 8px !important; padding: 1px 5px !important; }
            .wax-mini-btn { width: 21px !important; height: 21px !important; font-size: 10.5px !important; }

            .top-actions { gap: 4px !important; }
            .watch-bezel-btn {
              width: 32px !important;
              height: 32px !important;
              font-size: 11px !important;
              border-width: 1.5px !important;
            }
            .watch-bezel-btn .ic-svg { width: 12px !important; height: 12px !important; }

            #order-toast {
              top: calc(34px + var(--sat)) !important;
              padding: 3px 14px !important;
              font-size: 10px !important;
            }
            #objective-popover {
              top: calc(36px + var(--sat)) !important;
              left: calc(8px + var(--sal)) !important;
              width: min(275px, 54vw) !important;
              padding: 10px 14px !important;
            }
            .obj-pop-text { font-size: 10.5px !important; line-height: 1.32 !important; }

            /* Compact Officer Codec Whisper Strip */
            #codec-panel {
              top: calc(34px + var(--sat)) !important;
              left: calc(8px + var(--sal)) !important;
              width: min(264px, 43vw) !important;
              border-width: 1.5px !important;
            }
            .codec-portrait-wrap {
              width: 38px !important;
              min-width: 38px !important;
              max-height: 52px !important;
              border-right-width: 1.5px !important;
            }
            .codec-body { padding: 3px 7px !important; }
            .codec-header { margin-bottom: 1px !important; padding-bottom: 1px !important; }
            .codec-speaker {
              font-size: 8px !important;
              letter-spacing: 0.5px !important;
              white-space: nowrap !important;
              overflow: hidden !important;
              text-overflow: ellipsis !important;
            }
            .codec-freq { display: none !important; }
            .codec-text {
              font-size: 9.2px !important;
              line-height: 1.22 !important;
              display: -webkit-box !important;
              -webkit-line-clamp: 2 !important;
              -webkit-box-orient: vertical !important;
              overflow: hidden !important;
            }

            /* Edge-Hugging Bottom Quarterdeck Dock */
            #hud-bottom-dock {
              padding: 0 calc(8px + var(--sar)) calc(4px + var(--sab)) calc(8px + var(--sal)) !important;
              gap: 6px !important;
            }
            .hud-zone { gap: 4px !important; }

            /* Left Thumb: Slim Flag Halyard + 78px Binnacle + Low-Profile Sail Telegraph */
            .helm-rig {
              gap: 4px !important;
              padding: 2px !important;
              background: radial-gradient(ellipse at 45% 65%, rgba(5, 9, 14, 0.48) 0%, transparent 72%) !important;
            }
            .pendant-halyard {
              gap: 2px !important;
              padding: 2px 2px 2px 4px !important;
              margin-right: 0 !important;
            }
            .pendant-halyard::before { left: 7px !important; width: 1px !important; }
            .pen-tab {
              min-height: 22px !important;
              padding: 1px 4px 1px 2px !important;
              gap: 2px !important;
            }
            .pen-num { font-size: 7.5px !important; min-width: 8px !important; }
            .pen-cloth-cv { width: 22px !important; height: 12px !important; }
            .pen-tab .pen-slip,
            .pen-tab.selected .pen-slip,
            .pen-tab:hover .pen-slip {
              display: none !important;
            }

            .binnacle-pedestal { gap: 2px !important; }
            .rig-tag { font-size: 7.5px !important; letter-spacing: 0.8px !important; }
            .binnacle-wrap {
              width: 78px !important;
              height: 78px !important;
            }
            .binnacle-readout {
              font-size: 7.5px !important;
              padding: 0 6px !important;
              bottom: -3px !important;
              border-width: 1px !important;
            }

            .telegraph-column { gap: 3px !important; padding-bottom: 0 !important; }
            .sail-quadrant { gap: 2px !important; }
            .sail-notch {
              min-height: 19px !important;
              min-width: 52px !important;
              padding: 1px 7px 1px 5px !important;
              font-size: 7.8px !important;
              gap: 4px !important;
            }
            .sail-notch.n3 { transform: translateX(-2px) !important; }
            .sail-notch.n2 { transform: translateX(2px) !important; }
            .sail-notch.n1 { transform: translateX(2px) !important; }
            .sail-notch.n0 { transform: translateX(-2px) !important; }
            .notch-pip { width: 4.5px !important; height: 4.5px !important; }

            .anchor-shackle-btn {
              min-height: 24px !important;
              padding: 2px 8px !important;
              font-size: 7.8px !important;
              gap: 3px !important;
              border-width: 1px !important;
            }
            .anchor-shackle-btn .ic-svg { width: 10px !important; height: 10px !important; }

            /* Center Zone: Compact 30px Signal Lantern Pill & Unfolded Folio */
            .context-action-bar { gap: 4px !important; }
            .context-action-bar .brass-switch,
            .compact-sw {
              min-height: 26px !important;
              padding: 3px 8px !important;
              font-size: 8.5px !important;
            }

            .signals-fab {
              min-height: 30px !important;
              padding: 2px 11px 2px 7px !important;
              gap: 5px !important;
              border-width: 1.5px !important;
            }
            #fab-lantern-canvas { width: 22px !important; height: 25px !important; }
            .fab-text { font-size: 8.8px !important; letter-spacing: 0.8px !important; }
            .fab-sub { font-size: 7.5px !important; }

            #signals-drawer {
              bottom: calc(38px + var(--sab)) !important;
              width: min(395px, calc(100vw - 20px - var(--sal) - var(--sar))) !important;
              padding: 11px 15px 10px 15px !important;
            }
            .folio-candle { width: 32px !important; height: 38px !important; top: -14px !important; left: 8px !important; }
            .folio-header { padding: 0 0 3px 26px !important; margin-bottom: 4px !important; }
            .folio-title { font-size: 9px !important; letter-spacing: 1.2px !important; }
            .folio-min-btn { padding: 1px 7px !important; font-size: 8.5px !important; }
            .signal-grid { gap: 4px !important; margin-bottom: 4px !important; }
            .sig-btn {
              min-height: 29px !important;
              padding: 3px 5px !important;
              font-size: 9px !important;
              gap: 4px !important;
            }
            .hoist-pips { width: 9px !important; min-height: 18px !important; }
            .lp { width: 4px !important; height: 4px !important; }
            .wax-crest { width: 17px !important; height: 17px !important; }
            .folio-rule { margin: 3px 0 4px !important; }
            .ruse-row { gap: 4px !important; }
            .folio-ruse-btn {
              min-height: 25px !important;
              padding: 2px 7px !important;
              font-size: 8.2px !important;
            }

            /* Right Thumb: Compact 62px Broadside Medallions & 25px Shot/Auto Pills */
            .gunnery-rig {
              gap: 3px !important;
              padding: 2px !important;
              background: radial-gradient(ellipse at 55% 65%, rgba(5, 9, 14, 0.48) 0%, transparent 72%) !important;
            }
            .lanyard-pair { gap: 7px !important; }
            .medallion-lanyard {
              width: 62px !important;
              height: 62px !important;
            }
            .med-dir { font-size: 8.2px !important; letter-spacing: 0.5px !important; }
            .med-sub { font-size: 7.2px !important; max-width: 50px !important; margin-top: 1px !important; }

            .shot-tray { gap: 4px !important; }
            #btn-ammo-cycle.compact-ammo {
              min-height: 25px !important;
              padding: 2px 9px !important;
              font-size: 8.5px !important;
              gap: 5px !important;
              border-width: 1px !important;
            }
            .cycle-ic { font-size: 10.5px !important; }
            .auto-clasp-btn {
              min-height: 25px !important;
              padding: 2px 9px !important;
              font-size: 8.2px !important;
              border-width: 1px !important;
            }

            /* Spyglass, 1798 Chart, Tutorial Card, Title Screen & Cabin Modals */
            #spyglass-panel {
              top: calc(40px + var(--sat)) !important;
              right: calc(8px + var(--sar)) !important;
              width: min(220px, 40vw) !important;
              max-height: calc(100vh - 140px) !important;
              padding: 6px 8px !important;
            }
            .spy-title { font-size: 11.5px !important; }
            .spy-sub { font-size: 8.5px !important; }
            .spy-rows { font-size: 9.2px !important; gap: 2px !important; }
            .spy-note { font-size: 8.8px !important; padding: 3px 5px !important; margin-top: 4px !important; }

            #admiralty-chart-panel.stage-corner {
              top: calc(42px + var(--sat)) !important;
              right: calc(8px + var(--sar)) !important;
              width: 176px !important;
            }
            #admiralty-chart-panel.stage-corner .ac-sheet-wrap { height: 114px !important; }
            .ac-brass-clasp { top: -11px !important; right: 10px !important; gap: 4px !important; }
            .ac-clasp-btn { min-height: 19px !important; padding: 1px 7px !important; font-size: 8px !important; }
            .ac-wax-close { width: 21px !important; height: 21px !important; font-size: 11.5px !important; }

            #admiralty-chart-panel.stage-table {
              width: min(510px, calc(100vw - 20px - var(--sal) - var(--sar))) !important;
            }
            #admiralty-chart-panel.stage-table .ac-sheet-wrap {
              height: min(300px, calc(100vh - 54px - var(--sat) - var(--sab))) !important;
            }
            body.corner-chart-open #spyglass-panel {
              top: calc(164px + var(--sat)) !important;
              max-height: calc(100vh - 265px) !important;
            }

            #tutorial-card {
              top: calc(36px + var(--sat)) !important;
              width: min(350px, calc(100vw - 24px - var(--sal) - var(--sar))) !important;
              padding: 5px 10px !important;
            }
            .tut-head { padding-bottom: 2px !important; margin-bottom: 3px !important; }
            .tut-kicker { font-size: 7.5px !important; }
            .tut-officer { font-size: 8.5px !important; }
            .tut-pip { width: 6.5px !important; height: 6.5px !important; }
            .tut-title { font-size: 11px !important; margin-bottom: 2px !important; }
            .tut-body { font-size: 10px !important; line-height: 1.26 !important; }
            .tut-foot { margin-top: 4px !important; padding-top: 3px !important; }
            .tut-status-pill { font-size: 8.5px !important; padding: 1px 6px !important; }
            .tut-link-btn, .tut-cta-btn { min-height: 23px !important; padding: 2px 7px !important; font-size: 8.8px !important; }

            #title-overlay {
              padding: calc(6px + var(--sat)) calc(14px + var(--sar)) calc(6px + var(--sab)) calc(18px + var(--sal)) !important;
              overflow-y: auto !important;
            }
            .tm-words { font-size: clamp(21px, 4.0vw, 32px) !important; }
            .tm-year { font-size: clamp(14px, 2.4vw, 20px) !important; }
            .title-sub { margin: 3px 0 5px !important; font-size: 11px !important; }
            .title-rule { margin-bottom: 5px !important; }
            .title-epigraph { margin-bottom: 6px !important; min-height: 40px !important; gap: 2px !important; }
            .tq-text { font-size: 10.5px !important; line-height: 1.28 !important; }
            .tq-author { font-size: 8.8px !important; }
            .title-dispatch-stack { margin-bottom: 5px !important; gap: 6px !important; }
            .dispatch-cta { min-height: 48px !important; padding: 6px 18px 6px 12px !important; width: min(265px, 56vw) !important; }
            .dispatch-seal { width: 30px !important; height: 30px !important; }
            .dispatch-kicker { font-size: 8px !important; }
            .dispatch-label { font-size: 12px !important; }
            .title-copperplate-nav { gap: 1px !important; }
            .cp-item { min-height: 24px !important; padding: 2px 8px 2px 2px !important; font-size: 10px !important; }
            #title-lantern-canvas { width: 72px !important; height: 104px !important; }

            .modal-card { padding: 10px 14px !important; max-height: 92vh !important; }
            .modal-card h2 { font-size: 14px !important; margin-bottom: 5px !important; padding-bottom: 5px !important; }
            .cabin-tab { min-height: 28px !important; padding: 4px 9px !important; font-size: 9.5px !important; }
            .med-chart-wrap { height: 132px !important; margin-bottom: 6px !important; }
            .chapter-brief-box { padding: 7px 10px !important; }
            .cb-desc { font-size: 10.5px !important; line-height: 1.35 !important; margin: 4px 0 !important; }
            .refit-grid { max-height: 148px !important; }
          }
        `;
        (document.head || document.documentElement).appendChild(style);
      }

      /* Inject 1-Tap Clear Decks Eye Button in Top-Right Watch Cluster */
      var topActions = document.querySelector('.top-actions');
      if (topActions && !document.getElementById('btn-hud-toggle')) {
        var btn = document.createElement('button');
        btn.id = 'btn-hud-toggle';
        btn.className = 'watch-bezel-btn';
        btn.title = 'Clear Decks — Hide / Show Quarterdeck HUD';
        btn.innerHTML = '<svg class="ic-svg" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 3.2C4.4 3.2 1.5 5.8.6 8c.9 2.2 3.8 4.8 7.4 4.8s6.5-2.6 7.4-4.8c-.9-2.2-3.8-4.8-7.4-4.8zm0 7.8a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm0-4.7a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z"/></svg>';
        topActions.insertBefore(btn, topActions.firstChild);
        btn.addEventListener('click', function (e) {
          e.currentTarget.blur();
          if (window.WW && WW.Audio) {
            WW.Audio.init();
            WW.Audio.playBrassTick();
          }
          var cleared = document.body.classList.toggle('decks-cleared');
          btn.classList.toggle('active', cleared);
        });
      }

      /* Pull Default Camera Out on iPhone Landscape & Shorten Codec Banner Hold */
      function isPhoneLandscape() {
        return window.innerHeight <= 520 && window.innerWidth > window.innerHeight;
      }

      try {
        if (window.WW && WW.BattleEngine) {
          var origLoad = WW.BattleEngine.loadChapter;
          if (typeof origLoad === 'function' && !origLoad._iosCompactPatched) {
            var patchedLoad = function () {
              document.body.classList.remove('decks-cleared');
              var hb = document.getElementById('btn-hud-toggle');
              if (hb) hb.classList.remove('active');
              var res = origLoad.apply(this, arguments);
              if (isPhoneLandscape() && WW.BattleEngine.state && WW.BattleEngine.state.chapter) {
                var bz = WW.BattleEngine.state.chapter.defaultZoom || 0.54;
                WW.BattleEngine.state.cam.zoom = bz * 0.76;
              }
              return res;
            };
            patchedLoad._iosCompactPatched = true;
            WW.BattleEngine.loadChapter = patchedLoad;
          }

          var origCodec = WW.BattleEngine.pushCodec;
          if (typeof origCodec === 'function' && !origCodec._iosCompactPatched) {
            var patchedCodec = function () {
              var res = origCodec.apply(this, arguments);
              if (isPhoneLandscape() && WW.BattleEngine.state && WW.BattleEngine.state.codecTimer > 4.8) {
                WW.BattleEngine.state.codecTimer = 4.8;
              }
              return res;
            };
            patchedCodec._iosCompactPatched = true;
            WW.BattleEngine.pushCodec = patchedCodec;
          }

          if (isPhoneLandscape() && WW.BattleEngine.state && WW.BattleEngine.state.chapter) {
            var initBz = WW.BattleEngine.state.chapter.defaultZoom || 0.54;
            WW.BattleEngine.state.cam.zoom = initBz * 0.76;
          }
        }
      } catch (err) {}
    })();
    """#

    override func viewDidLoad() {
        super.viewDidLoad()

        let abyssColor = UIColor(red: 5.0 / 255.0, green: 12.0 / 255.0, blue: 21.0 / 255.0, alpha: 1.0)
        view.backgroundColor = abyssColor

        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.setURLSchemeHandler(schemeHandler, forURLScheme: "app")

        let contentController = WKUserContentController()
        contentController.add(hapticsBridge, name: "haptics")

        let lockScript = WKUserScript(
            source: Self.iosCompactHUDScript,
            injectionTime: .atDocumentEnd,
            forMainFrameOnly: true
        )
        contentController.addUserScript(lockScript)
        config.userContentController = contentController

        let wv = WKWebView(frame: view.bounds, configuration: config)
        wv.translatesAutoresizingMaskIntoConstraints = false
        wv.navigationDelegate = self
        wv.isOpaque = false
        wv.backgroundColor = abyssColor
        wv.scrollView.backgroundColor = abyssColor
        wv.scrollView.isScrollEnabled = false
        wv.scrollView.bounces = false
        wv.scrollView.contentInsetAdjustmentBehavior = .never
        wv.allowsLinkPreview = false

        view.addSubview(wv)
        NSLayoutConstraint.activate([
            wv.topAnchor.constraint(equalTo: view.topAnchor),
            wv.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            wv.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            wv.trailingAnchor.constraint(equalTo: view.trailingAnchor)
        ])

        self.webView = wv

        if let startURL = URL(string: "app://localhost/index.html") {
            wv.load(URLRequest(url: startURL))
        }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        // Automatic recovery if iOS reclaims WebContent memory while suspended in background
        webView.reload()
    }
}
