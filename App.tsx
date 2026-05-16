import React from 'react';
import {Pressable, StatusBar, StyleSheet, Text, View} from 'react-native';
import RecordsScreen from '@/screens/RecordsScreen';
import SettingsScreen from '@/screens/SettingsScreen';
import TestScreen from '@/screens/TestScreen';
import {I18N, useAppStore} from '@/store/useAppStore';
import {colors} from '@/theme/colors';

type TabKey = 'Test' | 'Records' | 'Settings';

export default function App(): React.JSX.Element {
  const boot = useAppStore(state => state.boot);
  const language = useAppStore(state => state.language);
  const [currentTab, setCurrentTab] = React.useState<TabKey>('Test');
  const t = I18N[language];

  React.useEffect(() => {
    void boot();
  }, [boot]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.statusBar} />

      {currentTab !== 'Test' ? (
        <>
          <View style={styles.header}>
            <Pressable onPress={() => setCurrentTab('Test')} style={styles.headerButton}>
              <Text style={styles.headerButtonText}>{'<'}</Text>
            </Pressable>
            <Text style={styles.headerTitle}>
              {currentTab === 'Records' ? t.tabs.records : t.tabs.settings}
            </Text>
            <View style={styles.headerButton} />
          </View>
          {currentTab === 'Records' ? <RecordsScreen /> : <SettingsScreen />}
        </>
      ) : (
        <>
          <TestScreen onOpenRecords={() => setCurrentTab('Records')} />
          <Pressable
            onPress={() => setCurrentTab('Settings')}
            style={styles.settingsButton}
            hitSlop={{top: 12, right: 12, bottom: 12, left: 12}}>
            <View style={styles.settingsIcon}>
              <View style={[styles.settingsIconLine, styles.settingsIconLineTop]} />
              <View style={[styles.settingsIconLine, styles.settingsIconLineMiddle]} />
              <View style={[styles.settingsIconLine, styles.settingsIconLineBottom]} />
            </View>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    height: 56,
    backgroundColor: colors.header,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  headerButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerButtonText: {
    color: colors.white,
    fontSize: 24,
    fontWeight: '800',
  },
  headerTitle: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '800',
  },
  settingsButton: {
    position: 'absolute',
    left: 20,
    bottom: 28,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  settingsIcon: {
    width: 18,
    height: 16,
    justifyContent: 'space-between',
  },
  settingsIconLine: {
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.text,
  },
  settingsIconLineTop: {
    width: 14,
    alignSelf: 'flex-start',
  },
  settingsIconLineMiddle: {
    width: 18,
  },
  settingsIconLineBottom: {
    width: 12,
    alignSelf: 'flex-end',
  },
});
