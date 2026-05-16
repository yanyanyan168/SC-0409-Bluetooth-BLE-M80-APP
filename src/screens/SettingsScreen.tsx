import React from 'react';
import {Pressable, Text, View, StyleSheet} from 'react-native';
import {AppLanguage, useAppStore, I18N} from '@/store/useAppStore';
import {colors} from '@/theme/colors';
import type {UnitType} from '@/types';

const units: UnitType[] = ['mg/100mL', '%BAC', 'mg/L', 'g/L'];
const languages: {label: string; value: AppLanguage}[] = [
  {label: '简体中文', value: 'zh'},
  {label: 'English', value: 'en'},
];

export default function SettingsScreen(): React.JSX.Element {
  const unit = useAppStore(state => state.unit);
  const language = useAppStore(state => state.language);
  const changeUnit = useAppStore(state => state.changeUnit);
  const setLanguage = useAppStore(state => state.setLanguage);

  const t = I18N[language];

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{t.settings.unit}</Text>
        <View style={styles.grid}>
          {units.map(item => {
            const isSelected = unit === item;
            return (
              <Pressable key={item} onPress={() => changeUnit(item)} style={[styles.item, isSelected ? styles.itemSelected : styles.itemUnselected]}>
                <Text style={[styles.itemText, isSelected ? styles.textSelected : styles.textUnselected]}>{item}</Text>
                <View style={[styles.radio, isSelected && styles.radioSelected]}>{isSelected && <View style={styles.radioInner} />}</View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>{t.settings.language}</Text>
        <View style={styles.grid}>
          {languages.map(item => {
            const isSelected = language === item.value;
            return (
              <Pressable key={item.value} onPress={() => setLanguage(item.value)} style={[styles.item, isSelected ? styles.itemSelected : styles.itemUnselected]}>
                <Text style={[styles.itemText, isSelected ? styles.textSelected : styles.textUnselected]}>{item.label}</Text>
                <View style={[styles.radio, isSelected && styles.radioSelected]}>{isSelected && <View style={styles.radioInner} />}</View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: 16, gap: 16 },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 20, elevation: 3 },
  title: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 18 },
  grid: { gap: 12 },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 16, borderRadius: 12, borderWidth: 2 },
  itemSelected: { backgroundColor: '#F0F7FF', borderColor: colors.primary },
  itemUnselected: { backgroundColor: colors.card, borderColor: '#E2E8F0' },
  itemText: { fontSize: 16, fontWeight: '600' },
  textSelected: { color: colors.primary },
  textUnselected: { color: colors.subtext },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' },
  radioSelected: { borderColor: colors.primary },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
});
