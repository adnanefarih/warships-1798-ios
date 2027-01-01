# Warships 1798: Sea Battle — iOS & iPadOS App Store Package

This archive contains a complete, zero-dependency native Swift `WKWebView` + `CoreHaptics` Xcode project (`Warships1798.xcodeproj`), a 1024×1024 opaque RGB App Icon, App Store Connect metadata, and the updated game build featuring the optional interactive **Quarterdeck Sea Trials** tutorial.

---

## 1. Quick Desktop Preview (Before Opening Xcode)
To test the updated title tableau and the optional **Quarterdeck Sea Trials (Interactive Tutorial)** immediately on Mac or Windows, open:
`Warships1798/WebBundle/index.html` in Safari, Chrome, or Edge.

---

## 2. Archive & Upload to App Store Connect (Xcode 15 / 16+)
1. Open **`Warships1798.xcodeproj`** in Xcode on your Mac.
2. Click the **`Warships1798`** project root in the left Navigator → select the **`Warships1798`** target → open the **`Signing & Capabilities`** tab.
3. Check **`Automatically manage signing`**, select your **Apple Developer Team**, and change **`Bundle Identifier`** from `com.yourstudio.warships1798` to your own unique Bundle ID (for example, `com.yourname.warships1798`).
4. In Xcode's top toolbar, set the run destination to **`Any iOS Device (arm64)`** (or connect your iPhone/iPad via cable to test live **Core Haptics** broadside recoil directly on hardware).
5. Choose **`Product → Archive`** from the Xcode menu bar. Once the Organizer window opens, click **`Distribute App → App Store Connect → Upload`**.
   - *Note:* `ITSAppUsesNonExemptEncryption` is pre-set to `NO` in `Info.plist`, which skips the manual export-compliance prompt in App Store Connect.
