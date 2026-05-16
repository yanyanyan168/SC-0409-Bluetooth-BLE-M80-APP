const defaultConfig = require('react-native/react-native.config');

module.exports = {
  commands: defaultConfig.commands,
  platforms: defaultConfig.platforms,
  project: {
    android: {
      sourceDir: './android',
      appName: 'app',
      packageName: 'com.d9000base',
    },
    ios: {
      sourceDir: './ios',
    },
  },
  dependencies: {
    // [2026-05-15] UI-only simulator stage: disable heavy Android native deps that are not needed after we switched to local tab state.
    '@react-navigation/bottom-tabs': {platforms: {android: null}},
    '@react-navigation/native': {platforms: {android: null}},
    'react-native-gesture-handler': {platforms: {android: null}},
    'react-native-safe-area-context': {platforms: {android: null}},
    'react-native-screens': {platforms: {android: null}},
    'react-native-svg': {platforms: {android: null}},
  },
};