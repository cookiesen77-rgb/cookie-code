#pragma once

#include <react/renderer/components/CookieSourceTextSpec/EventEmitters.h>
#include <react/renderer/components/CookieSourceTextSpec/Props.h>
#include <react/renderer/components/CookieSourceTextSpec/States.h>
#include <react/renderer/components/view/ConcreteViewShadowNode.h>

namespace facebook::react {
extern const char CookieSourceTextRunComponentName[];

using CookieSourceTextRunShadowNode =
    ConcreteViewShadowNode<CookieSourceTextRunComponentName, CookieSourceTextRunProps,
                           CookieSourceTextRunEventEmitter, CookieSourceTextRunState>;
} // namespace facebook::react
