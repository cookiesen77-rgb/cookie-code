import Foundation

/// Hands an intent to the app's JS runtime and waits for its answer.
///
/// Intents never go through the public URL scheme: any web page can open `cookienitro://`, and these
/// send prompts and run tasks. The app installs `handler` at launch; extensions leave it nil.
nonisolated enum CookieIntentDispatch {
  nonisolated(unsafe) static var handler: (@Sendable (String) async throws -> String)?

  struct Reply: Decodable {
    var ok: Bool
    var message: String?
  }

  static func perform(_ request: [String: String]) async throws -> String? {
    guard let handler else { throw CookieIntentError.appUnavailable }
    let data = try JSONSerialization.data(withJSONObject: request)
    let replyJSON = try await handler(String(decoding: data, as: UTF8.self))
    guard let reply = try? JSONDecoder().decode(Reply.self, from: Data(replyJSON.utf8)) else {
      throw CookieIntentError.failed(nil)
    }
    guard reply.ok else { throw CookieIntentError.failed(reply.message) }
    return reply.message
  }
}

nonisolated enum CookieIntentError: Error, CustomLocalizedStringResourceConvertible {
  case appUnavailable
  case timedOut
  case failed(String?)

  var localizedStringResource: LocalizedStringResource {
    switch self {
    case .appUnavailable: "Open Cookie Code and try again."
    case .timedOut: "Cookie Code didn't answer in time. Check that your environment is connected."
    case .failed(let message?): "\(message)"
    case .failed(nil): "Cookie Code couldn't do that."
    }
  }
}
