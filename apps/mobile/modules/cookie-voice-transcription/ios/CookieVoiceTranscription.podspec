Pod::Spec.new do |s|
  s.name = 'CookieVoiceTranscription'
  s.version = '1.0.0'
  s.summary = 'Local recording conversion for Cookie Code dictation.'
  s.author = 'Cookie Code's
  s.homepage = 'https://pvvvv.cc'
  s.platform = :ios, '18.0'
  s.source = { :path => '.' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '*.swift'
  s.frameworks = 'AudioToolbox'
end
