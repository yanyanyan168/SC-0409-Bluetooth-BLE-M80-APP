import React from 'react';
import {Alert, FlatList, Pressable, Text, View, StyleSheet} from 'react-native';
import {useAppStore, I18N} from '@/store/useAppStore';
import {colors} from '@/theme/colors';
import {formatDateTime} from '@/utils/time';
import {formatResult, getResultColor} from '@/utils/units';

export default function RecordsScreen(): React.JSX.Element {
  const records = useAppStore(state => state.records);
  const currentUnit = useAppStore(state => state.unit);
  const language = useAppStore(state => state.language);
  const exportRecords = useAppStore(state => state.exportRecords);
  const clearRecords = useAppStore(state => state.clearRecords);

  const t = I18N[language];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={() => void exportRecords().then(csv => Alert.alert(t.records.success, t.records.msg))}
          style={[styles.btn, {backgroundColor: colors.primary}]}>
          <Text style={styles.btnText}>{t.records.export}</Text>
        </Pressable>
        <Pressable
          onPress={() => void clearRecords()}
          style={[styles.btn, {borderWidth: 1, borderColor: colors.red}]}>
          <Text style={[styles.btnText, {color: colors.red}]}>{t.records.clear}</Text>
        </Pressable>
      </View>

      <FlatList
        data={records}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={<Text style={styles.emptyText}>{t.records.empty}</Text>}
        renderItem={({item}) => {
          const displayValue = formatResult(item.rawResult, currentUnit);
          const displayColor = getResultColor(item.rawResult, currentUnit);
          const hexColor = displayColor === 'red' ? colors.red : displayColor === 'yellow' ? colors.yellow : colors.green;

          return (
            <View style={styles.card}>
              <View style={styles.recordHeader}>
                <View style={[styles.indicator, {backgroundColor: hexColor}]} />
                <Text style={[styles.valueText, {color: hexColor}]}>
                  {displayValue} <Text style={styles.unitLabel}>{currentUnit}</Text>
                </Text>
              </View>
              <View style={styles.details}>
                <Text style={styles.infoText}>{t.records.time}{formatDateTime(item.timestamp)}</Text>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', gap: 12, padding: 16 },
  btn: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: colors.card, fontWeight: '700', fontSize: 15 },
  listContent: { paddingHorizontal: 16, paddingBottom: 30 },
  emptyText: { color: colors.subtext, textAlign: 'center', marginTop: 60, fontSize: 15 },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 16, marginBottom: 12, elevation: 3 },
  recordHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  indicator: { width: 4, height: 16, borderRadius: 2, marginRight: 10 },
  valueText: { fontSize: 24, fontWeight: '800' },
  unitLabel: { fontSize: 14, fontWeight: '600', color: colors.subtext },
  details: { paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  infoText: { color: colors.subtext, fontSize: 13 },
});
