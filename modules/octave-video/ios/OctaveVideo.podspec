Pod::Spec.new do |s|
  s.name           = 'OctaveVideo'
  s.version        = '1.0.0'
  s.summary        = 'Splits videos into songs and shows their picture in step with the audio engine'
  s.author         = 'Octave'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.swift'
end
