import React, {useState} from 'react';
import {Pressable, Text, View, StyleSheet, FlatList, Alert} from 'react-native';
import ProgressRing from '@/components/ProgressRing';
import BluetoothModal from '@/components/BluetoothModal';
import {colors} from '@/theme/colors';
import {useAppStore, I18N} from '@/store/useAppStore';
import {formatDateTimeShort} from '@/utils/time';
import {formatResult, getResultColor} from '@/utils/units';

interface TestScreenProps {
  onOpenRecords?: () => void;
}

/**
 * 实时测试主页面 (D9000)
 */
export default function TestScreen({onOpenRecords}: TestScreenProps): React.JSX.Element {
  const language = useAppStore(state => state.language);
  const t = I18N[language];

  // 状态
  const progressState = useAppStore(state => state.progressState);
  const progressPercent = useAppStore(state => state.progressPercent);
  const latestRawResult = useAppStore(state => state.latestRawResult);
  const unit = useAppStore(state => state.unit);
  const connectionState = useAppStore(state => state.connectionState);
  const syncStatus = useAppStore(state => state.syncStatus);
  const recentRecords = useAppStore(state => state.recentRecords);

  // 方法
  const syncTime = useAppStore(state => state.syncTime);

  // 本地 UI 状态
  const [btModalVisible, setBtModalVisible] = useState(false);

  // 处理同步时间点击
  const handleSyncTime = async () => {
    try {
      await syncTime();
    } catch (e: any) {
      if (e.message === 'connectFirst') {
        Alert.alert(String(t.appName), String(t.sync.connectFirst));
      }
    }
  };

  // 渲染单条记录
  const renderRecordItem = ({item}: any) => {
    // 主页最近记录只展示 0x04 实时测试结果，不主动查询设备历史。
    const val = formatResult(item.rawResult, unit);
    const colorType = getResultColor(item.rawResult, unit);
    const hex = colorType === 'red' ? colors.red : colorType === 'yellow' ? colors.yellow : colors.green;
    return (
      <View style={styles.recordRow}>
        <View style={[styles.recordIndicator, {backgroundColor: hex}]} />
        <Text style={styles.recordTime}>{formatDateTimeShort(item.timestamp)}</Text>
        <Text style={[styles.recordValue, {color: hex}]}>{val}</Text>
        <Text style={styles.recordUnit}>{String(unit)}</Text>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.topGlow} />
      <View pointerEvents="none" style={styles.bottomGlow} />

      <View style={styles.header}>
        <View style={styles.headerTitleBox}>
          <Text numberOfLines={1} style={styles.headerTitle}>{String(t.appName)}</Text>
        </View>
        <Pressable
          // 右上角蓝牙状态入口：打开设备弹窗，不跳转到连接页。
          onPress={() => setBtModalVisible(true)}
          style={styles.btStatus}
          hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
        >
          <Text style={styles.btDot}>●</Text>
          <Text numberOfLines={1} style={[styles.btText, {color: connectionState === 'connected' ? colors.green : colors.subtext}]}>
            {connectionState === 'connected' ? String(t.bt.connected) : connectionState === 'scanning' ? String(t.bt.scanning) : String(t.bt.unconnected)}
          </Text>
        </Pressable>
      </View>

      <View style={styles.centerArea}>
        <View style={styles.glassCard}>
          <ProgressRing
            // 圆环只接收已经整理好的状态和结果，具体协议处理在 useAppStore 里。
            status={progressState}
            progress={progressPercent}
            rawResult={latestRawResult}
            unit={unit}
            language={language}
          />
        </View>

      </View>

      <View style={styles.bottomHalf}>
        <View style={styles.recordsPanel}>
          <View style={styles.recordsHeader}>
            <Text style={styles.recordsTitle}>{String(t.records.title)}</Text>
            <Pressable onPress={onOpenRecords} style={styles.recordsMoreBtn}>
              <Text style={styles.recordsMoreText}>{t.records.all}</Text>
            </Pressable>
          </View>
          <FlatList
            data={recentRecords}
            keyExtractor={item => item.id}
            renderItem={renderRecordItem}
            ListEmptyComponent={() => <Text style={styles.emptyText}>{String(t.records.empty)}</Text>}
            scrollEnabled={false}
            style={styles.recordList}
          />
        </View>

      </View>

      <BluetoothModal
        visible={btModalVisible}
        onClose={() => setBtModalVisible(false)}
      />

      <Pressable
        // 手动同步时间：未连接时弹提示，已连接时发送 0x01 时间同步帧。
        onPress={() => void handleSyncTime()}
        disabled={syncStatus === 'syncing'}
        style={({pressed}) => [
          styles.syncBtn,
          syncStatus === 'syncing' && {opacity: 0.6},
          pressed && {transform: [{scale: 0.98}]}
        ]}
      >
        <Text style={styles.syncBtnText}>
          {syncStatus === 'syncing' ? String(t.sync.loading) : syncStatus === 'success' ? String(t.sync.success) : syncStatus === 'failed' ? String(t.sync.failed) : String(t.sync.btn)}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, overflow: 'hidden' },
  topGlow: { position: 'absolute', top: -120, right: -95, width: 290, height: 290, borderRadius: 145, backgroundColor: colors.softBlue, opacity: 0.45 },
  bottomGlow: { position: 'absolute', bottom: -135, left: -110, width: 340, height: 340, borderRadius: 170, backgroundColor: colors.softGreen, opacity: 0.38 },

  header: { height: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22 },
  headerTitleBox: { flex: 1, minWidth: 0, marginRight: 12 },
  headerTitle: { fontSize: 24, fontWeight: '900', color: colors.text },
  btStatus: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, maxWidth: 128, elevation: 2, shadowColor: '#000', shadowOffset: {width: 0, height: 1}, shadowOpacity: 0.1, shadowRadius: 2 },
  btDot: { fontSize: 10, marginRight: 6, color: colors.primary },
  btText: { fontSize: 12, fontWeight: '800', flexShrink: 1 },

  centerArea: { alignItems: 'center', marginTop: 6 },
  glassCard: { padding: 8, marginBottom: 10 },
  syncBtn: { position: 'absolute', right: 20, bottom: 28, backgroundColor: colors.cardSoft, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 22, borderWidth: 1, borderColor: colors.border, elevation: 4 },
  syncBtnText: { color: colors.primaryDark, fontSize: 14, fontWeight: '800' },

  bottomHalf: { flex: 1, marginTop: 22, paddingHorizontal: 20 },
  recordsPanel: { backgroundColor: colors.card, borderRadius: 18, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6, elevation: 2 },
  recordsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  recordsTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  recordsMoreBtn: { paddingVertical: 6, paddingHorizontal: 8 },
  recordsMoreText: { color: colors.primaryDark, fontSize: 13, fontWeight: '800' },
  recordList: { flexGrow: 0 },
  recordRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)', backgroundColor: 'transparent' },
  recordIndicator: { width: 5, height: 20, borderRadius: 3, marginRight: 15 },
  recordTime: { flex: 1, fontSize: 14, color: colors.subtext, fontWeight: '500' },
  recordValue: { fontSize: 20, fontWeight: '900', marginRight: 5 },
  recordUnit: { fontSize: 12, fontWeight: '700', color: colors.muted, paddingTop: 5 },
  emptyText: { textAlign: 'center', color: colors.muted, marginTop: 30, fontSize: 15 },

});
