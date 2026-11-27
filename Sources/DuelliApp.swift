import SwiftUI

@main
struct DuelliApp: App {
    var body: some Scene {
        WindowGroup {
            GameWebView()
                .ignoresSafeArea(.all)
                .statusBarHidden(true)
                .persistentSystemOverlays(.hidden)
        }
    }
}
