#pragma once

#include <CookieHighlights/HybridCookieHighlightsSpec.hpp>

namespace margelo::nitro::app::cookiehighlights {

class HybridCookieHighlights : public HybridCookieHighlightsSpec {
public:
  HybridCookieHighlights() = default;

  std::optional<ArrayBuffer> tokenize(const std::string& source, double language) override;
};

} // namespace margelo::nitro::app::cookiehighlights
