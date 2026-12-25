set(COOKIE_CODE_REPO_ROOT "${CMAKE_CURRENT_LIST_DIR}/../../../../..")
set(COOKIE_CODE_GHOSTTY_JNILIBS "${COOKIE_CODE_REPO_ROOT}/apps/mobile/modules/cookie-terminal/android/src/main/jniLibs")

add_library(cookie-ghostty-vt SHARED IMPORTED)
set_target_properties(
  cookie-ghostty-vt
  PROPERTIES IMPORTED_LOCATION "${COOKIE_CODE_GHOSTTY_JNILIBS}/${ANDROID_ABI}/libghostty-vt.so"
)

target_include_directories(
  CookieTerminal
  PRIVATE "${COOKIE_CODE_REPO_ROOT}/native/libghostty-vt/include"
)

target_link_libraries(CookieTerminal cookie-ghostty-vt log)

# CookieTerminal is linked into NitroUIRuntime as a STATIC archive without --whole-archive,
# so lld drops CookieTerminalJni.cpp.o because its Java_* JNI exports are only resolved via dlsym.
target_sources(
  NitroUIRuntime
  PRIVATE "${CMAKE_CURRENT_LIST_DIR}/src/main/cpp/CookieTerminalJni.cpp"
)
target_include_directories(
  NitroUIRuntime
  PRIVATE "${COOKIE_CODE_REPO_ROOT}/native/libghostty-vt/include"
)
target_link_libraries(NitroUIRuntime PRIVATE cookie-ghostty-vt log)
