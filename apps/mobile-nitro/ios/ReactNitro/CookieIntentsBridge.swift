import AppIntents
import CoreSpotlight
import Foundation
import CookiePlatform

/// Connects the shared intents to the JS runtime and keeps Siri and Spotlight in step with the catalog.
enum CookieIntentsBridge {
  private static var refresh: Task<Void, Never>?

  static func install() {
    CookieIntentDispatch.handler = { request in
      do {
        return try await CookieAppEvents.shared.dispatchIntent(request)
      } catch is CookieAppEvents.IntentTimeout {
        throw CookieIntentError.timedOut
      }
    }
    NotificationCenter.default.addObserver(
      forName: CookieAppEvents.intentCatalogDidChange,
      object: nil,
      queue: .main
    ) { _ in
      MainActor.assumeIsolated {
        // One refresh at a time, so an older catalog never re-indexes after a newer one.
        refresh = Task { [previous = refresh] in
          await previous?.value
          await catalogDidChange()
        }
      }
    }
  }

  private static func catalogDidChange() async {
    CookieAppShortcuts.updateAppShortcutParameters()
    if #available(iOS 18.0, *) {
      let threads = CookieIntentCatalog.load().threads.map(ThreadEntity.init)
      try? await CSSearchableIndex.default().deleteAppEntities(ofType: ThreadEntity.self)
      try? await CSSearchableIndex.default().indexAppEntities(threads)
    }
  }
}
