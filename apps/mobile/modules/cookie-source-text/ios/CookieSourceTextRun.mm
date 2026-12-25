#import "CookieSourceTextRun.h"
#import <React/RCTFabricComponentsPlugins.h>
#import "CookieSourceTextRunComponentDescriptor.h"
#import <react/renderer/components/CookieSourceTextSpec/Props.h>
#import <react/renderer/components/CookieSourceTextSpec/RCTComponentViewHelpers.h>

using namespace facebook::react;

@interface CookieSourceTextRun () <RCTCookieSourceTextRunViewProtocol>

@end

@implementation CookieSourceTextRun {
  NSString *_text;
}

+ (ComponentDescriptorProvider)componentDescriptorProvider {
  return concreteComponentDescriptorProvider<
      CookieSourceTextRunComponentDescriptor>();
}

- (instancetype)initWithFrame:(CGRect)frame {
  if (self = [super initWithFrame:frame]) {
    static const auto defaultProps =
        std::make_shared<const CookieSourceTextRunProps>();
    _props = defaultProps;
  }
  return self;
}

- (void)updateProps:(Props::Shared const &)props
           oldProps:(Props::Shared const &)oldProps {
  const auto &oldViewProps =
      *std::static_pointer_cast<CookieSourceTextRunProps const>(_props);
  const auto &newViewProps =
      *std::static_pointer_cast<CookieSourceTextRunProps const>(props);

  if (newViewProps.text != oldViewProps.text) {
    NSString *text = [NSString stringWithUTF8String:newViewProps.text.c_str()];
    _text = text;
  }

  [super updateProps:props oldProps:oldProps];
}

+ (BOOL)shouldBeRecycled {
  return NO;
}

Class<RCTComponentViewProtocol> CookieSourceTextRunCls(void) {
  return CookieSourceTextRun.class;
}

@end
