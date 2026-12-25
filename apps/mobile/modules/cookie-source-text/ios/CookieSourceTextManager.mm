#import <React/RCTUIManager.h>
#import <React/RCTViewManager.h>

@interface CookieSourceTextManager : RCTViewManager
@end

@implementation CookieSourceTextManager

RCT_EXPORT_MODULE(CookieSourceText)

- (UIView *)view {
  return [[UIView alloc] init];
}

@end

@interface CookieSourceTextRunManager : RCTViewManager
@end

@implementation CookieSourceTextRunManager

RCT_EXPORT_MODULE(CookieSourceTextRun)

- (UIView *)view {
  return nil;
}

@end
