import React, {useEffect, useState} from 'react';
import {Modal, View, Text, StyleSheet, Pressable, FlatList, ActivityIndicator} from 'react-native';
import {useAppStore, I18N} from '@/store/useAppStore';
import {colors} from '@/theme/colors';

interface BluetoothModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function BluetoothModal({visible, onClose}: BluetoothModalProps) {
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const language = useAppStore(state => state.language);
  const t = I18N[language];

  const devices = useAppStore(state => state.devices);
  const scanning = useAppStore(state => state.scanning);
  const scanMessage = useAppStore(state => state.scanMessage);
  const startScan = useAppStore(state => state.startScan);
  const stopScan = useAppStore(state => state.stopScan);
  const connectDevice = useAppStore(state => state.connectDevice);
  const disconnectDevice = useAppStore(state => state.disconnectDevice);
  const connectedDevice = useAppStore(state => state.connectedDevice);

  useEffect(() => {
    if (visible) {
      // 已连接时打开弹窗只显示“点击断开”，不再触发搜索，避免误导用户。
      if (connectedDevice) {
        void stopScan();
      } else {
        // 未连接时打开弹窗自动开始搜索支持的设备。
        void startScan().catch(() => {});
      }
    } else {
      setConnectingId(null);
      void stopScan();
    }
  }, [visible, connectedDevice, startScan, stopScan]);

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.content}>
          <Text style={styles.title}>{t.bt.title}</Text>

          {connectedDevice && (
            <Pressable
              onPress={() => {
                // 点击已连接横条：直接断开并关闭弹窗，主页会回到未连接状态。
                void disconnectDevice().finally(onClose);
              }}
              style={({pressed}) => [styles.connectedBanner, pressed && {opacity: 0.75}]}
            >
              <Text style={styles.connectedText}>{t.bt.connected}: {connectedDevice.name}</Text>
              <Text style={styles.disconnectHint}>{t.bt.disconnect}</Text>
            </Pressable>
          )}

          {!connectedDevice && (
            <FlatList
              data={devices}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.list}
              renderItem={({item}) => (
                <Pressable
                  onPress={() => {
                    // 点击设备后才真正连接；连接成功会在 store 里自动同步一次时间。
                    setConnectingId(item.id);
                    void connectDevice(item)
                      .then(onClose)
                      .catch(() => setConnectingId(null));
                  }}
                  disabled={connectingId !== null}
                  style={styles.deviceItem}
                >
                  <Text style={styles.deviceName}>{item.name}</Text>
                  <Text style={styles.deviceRssi}>
                    {connectingId === item.id ? t.bt.connecting : `${t.bt.rssi}: ${item.rssi ?? '--'}`}
                  </Text>
                </Pressable>
              )}
              ListEmptyComponent={() => (
                <View style={styles.empty}>
                  {scanning ? (
                    <>
                      <ActivityIndicator color={colors.primary} />
                      <Text style={styles.emptyText}>{t.bt.searching}</Text>
                    </>
                  ) : (
                    <>
                      <Text style={styles.emptyText}>{scanMessage ?? t.bt.empty}</Text>
                      <Pressable onPress={() => void startScan().catch(() => {})} style={styles.retryBtn}>
                        <Text style={styles.retryText}>{t.bt.retry}</Text>
                      </Pressable>
                    </>
                  )}
                </View>
              )}
            />
          )}

          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>{t.bt.close}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  content: { width: '85%', maxHeight: '70%', backgroundColor: colors.card, borderRadius: 24, padding: 24, elevation: 10 },
  title: { fontSize: 20, fontWeight: '800', color: colors.text, marginBottom: 16, textAlign: 'center' },
  connectedBanner: { backgroundColor: colors.softGreen, padding: 10, borderRadius: 10, marginBottom: 16 },
  connectedText: { color: colors.green, fontWeight: '700', fontSize: 14, textAlign: 'center' },
  disconnectHint: { color: colors.green, opacity: 0.72, fontWeight: '700', fontSize: 12, marginTop: 4, textAlign: 'center' },
  list: { paddingBottom: 10 },
  deviceItem: { padding: 16, backgroundColor: colors.cardSoft, borderRadius: 14, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  deviceName: { fontSize: 16, fontWeight: '700', color: colors.text },
  deviceRssi: { fontSize: 12, color: colors.muted },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: colors.muted, textAlign: 'center', marginTop: 12, lineHeight: 20 },
  retryBtn: { marginTop: 14, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999, backgroundColor: colors.softBlue },
  retryText: { color: colors.primary, fontWeight: '800' },
  closeBtn: { marginTop: 10, padding: 14, alignItems: 'center' },
  closeBtnText: { color: colors.primary, fontWeight: '700', fontSize: 16 },
});
