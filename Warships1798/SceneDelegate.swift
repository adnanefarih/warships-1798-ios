import UIKit

class SceneDelegate: UIResponder, UIWindowSceneDelegate {

    var window: UIWindow?

    func scene(
        _ scene: UIScene,
        willConnectTo session: UISceneSession,
        options connectionOptions: UIScene.ConnectionOptions
    ) {
        guard let windowScene = scene as? UIWindowScene else { return }

        let abyssColor = UIColor(red: 5.0 / 255.0, green: 12.0 / 255.0, blue: 21.0 / 255.0, alpha: 1.0)
        let win = UIWindow(windowScene: windowScene)
        win.backgroundColor = abyssColor
        win.rootViewController = GameViewController()
        win.makeKeyAndVisible()
        self.window = win
    }

    func sceneWillEnterForeground(_ scene: UIScene) {
        NotificationCenter.default.post(name: .warshipsSceneWillEnterForeground, object: nil)
    }
}

extension Notification.Name {
    static let warshipsSceneWillEnterForeground = Notification.Name("warshipsSceneWillEnterForeground")
}
