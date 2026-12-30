const fs = require('fs');
const path = require('path');
const { withFinalizedMod } = require('expo/config-plugins');
const { default: plist } = require('@expo/plist');

/** The target expo-sharing creates. */
const EXTENSION = 'expo-sharing-extension';

/** The share sheet would otherwise list Octave as "expo-sharing-extension". */
module.exports = (config) =>
  withFinalizedMod(config, [
    'ios',
    (config) => {
      const file = path.join(config.modRequest.platformProjectRoot, EXTENSION, 'Info.plist');
      const info = plist.parse(fs.readFileSync(file, 'utf8'));
      info.CFBundleDisplayName = config.name;
      fs.writeFileSync(file, plist.build(info));
      return config;
    },
  ]);
