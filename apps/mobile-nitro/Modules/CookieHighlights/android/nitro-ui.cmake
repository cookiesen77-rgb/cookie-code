set(CookieH_LEXER "${CMAKE_CURRENT_LIST_DIR}/../lexer")

add_library(CookieHighlightsLexer STATIC
  "${CookieH_LEXER}/cookie__highlights.c"
  "${CookieH_LEXER}/Vendor/highlights/highlights.c"
  "${CookieH_LEXER}/Vendor/wasm2c/wasm-rt-impl.c"
  "${CookieH_LEXER}/Vendor/wasm2c/wasm-rt-mem-impl.c"
)

set_target_properties(CookieHighlightsLexer PROPERTIES
  C_STANDARD 99
  C_EXTENSIONS ON
)

target_include_directories(CookieHighlightsLexer
  PUBLIC "${CookieH_LEXER}/include"
  PRIVATE
    "${CookieH_LEXER}"
    "${CookieH_LEXER}/Vendor"
    "${CookieH_LEXER}/Vendor/highlights"
    "${CookieH_LEXER}/Vendor/wasm2c"
)

# Plain malloc memory with explicit bounds checks: no guard-page signal handlers competing with ART.
target_compile_definitions(CookieHighlightsLexer PRIVATE
  WASM_RT_USE_MMAP=0
  WASM_RT_MEMCHECK_BOUNDS_CHECK=1
  WASM_RT_SKIP_SIGNAL_RECOVERY=1
)

# Generated lexers are several times slower unoptimized, so Debug builds use -O2 too.
target_compile_options(CookieHighlightsLexer PRIVATE -O2)

target_link_libraries(CookieHighlights CookieHighlightsLexer)
