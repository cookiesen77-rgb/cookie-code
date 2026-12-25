#pragma once

#include "HybridCookieHighlightsSpec.hpp"

namespace margelo::nitro::cookiehighlights {

class HybridCookieHighlights : public HybridCookieHighlightsSpec {
public:
  HybridCookieHighlights() : HybridObject(TAG) {}

  std::optional<std::shared_ptr<ArrayBuffer>> tokenize(SourceText source,
                                                       double language) override;
};

} // namespace margelo::nitro::cookiehighlights
