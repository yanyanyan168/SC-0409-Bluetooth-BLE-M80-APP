import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {I18N, useAppStore} from '@/store/useAppStore';
import {colors} from '@/theme/colors';
import type {DeviceInfo} from '@/types';

interface BluetoothModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function BluetoothModal({visible, onClose}: BluetoothModalProps) {
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const language = useAppStore(state => state.language);
  const t = I18N[language];

  const devices = useAppStore(state => state.devices);
  const nearbyDevices = useAppStore(state => state.nearbyDevices);
  const scanning = useAppStore(state => state.scanning);
  const scanMessage = useAppStore(state => state.scanMessage);
  const startScan = useAppStore(state => state.startScan);
  const stopScan = useAppStore(state => state.stopScan);
  const connectDevice = useAppStore(state => state.connectDevice);
  const disconnectDevice = useAppStore(state => state.disconnectDevice);
  const connectedDevice = useAppStore(state => state.connectedDevice);

  useEffect(() => {
    if (visible) {
      if (connectedDevice) {
        // 已连接时只显示“点击断开连接”，不再触发搜索，避免误导用户。
        void stopScan();
      } else {
        // 未连接时打开弹窗自动开始搜索，目标设备和其它附近设备会分区显示。
        void startScan().catch(() => {});
      }
    } else {
      setConnectingId(null);
      void stopScan();
    }
  }, [visible, connectedDevice, startScan, stopScan]);

  const handleConnect = (device: DeviceInfo) => {
    // 只有 M80/M90/D9000 会进入可点击列表，其它附近设备只展示不允许连接。
    setConnectingId(device.id);
    void connectDevice(device)
      .then(onClose)
      .catch(() => setConnectingId(null));
  };

  const getDeviceLabel = (device: DeviceInfo): string => {
    // 附近设备优先显示广播名称；没有名称时才显示“未知设备”。
    const name = device.name && device.name !== 'Unknown' ? device.name : device.localName;
    return name?.trim() || t.bt.unknownDevice;
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.content}>
          <Text style={styles.title}>{t.bt.title}</Text>

          {connectedDevice ? (
            <Pressable
              onPress={() => {
                // 点击已连接横条：直接断开并关闭弹窗，主页回到未连接状态。
                void disconnectDevice().finally(onClose);
              }}
              style={({pressed}) => [styles.connectedBanner, pressed && {opacity: 0.75}]}
            >
              <Text style={styles.connectedText}>{t.bt.connected}: {connectedDevice.name}</Text>
              <Text style={styles.disconnectHint}>{t.bt.disconnect}</Text>
            </Pressable>
          ) : (
            <ScrollView style={styles.scroll} contentContainerStyle={styles.list}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{t.bt.targetTitle}</Text>
                {scanning && <ActivityIndicator color={colors.primary} size="small" />}
              </View>

              {devices.length > 0 ? (
                devices.map(item => (
                  <Pressable
                    key={item.id}
                    onPress={() => handleConnect(item)}
                    disabled={connectingId !== null}
                    style={({pressed}) => [styles.deviceItem, pressed && {opacity: 0.78}]}
                  >
                    <Text numberOfLines={1} style={styles.deviceName}>{getDeviceLabel(item)}</Text>
                    <Text style={styles.deviceRssi}>
                      {connectingId === item.id ? t.bt.connecting : `${t.bt.rssi}: ${item.rssi ?? '--'}`}
                    </Text>
                  </Pressable>
                ))
              ) : (
                <View style={styles.empty}>
                  {scanning ? (
                    <>
                      <Text style={styles.emptyText}>{t.bt.searching}</Text>
                      <Text style={styles.nearbyHint}>{t.bt.nearbyHint}</Text>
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

              {nearbyDevices.length > 0 && (
                <View style={styles.nearbySection}>
                  <Text style={styles.nearbyTitle}>{t.bt.nearbyTitle}</Text>
                  <Text style={styles.nearbyHint}>{t.bt.nearbyHint}</Text>
                  {nearbyDevices.map(item => (
                    <View key={item.id} style={styles.nearbyItem}>
                      <Text numberOfLines={1} style={styles.nearbyName}>{getDeviceLabel(item)}</Text>
                      <Text style={styles.nearbyRssi}>{t.bt.rssi}: {item.rssi ?? '--'}</Text>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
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
  overlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center'},
  content: {width: '85%', maxHeight: '74%', backgroundColor: colors.card, borderRadius: 24, padding: 24, elevation: 10},
  title: {fontSize: 20, fontWeight: '800', color: colors.text, marginBottom: 16, textAlign: 'center'},
  connectedBanner: {backgroundColor: colors.softGreen, padding: 10, borderRadius: 10, marginBottom: 16},
  connectedText: {color: colors.green, fontWeight: '700', fontSize: 14, textAlign: 'center'},
  disconnectHint: {color: colors.green, opacity: 0.72, fontWeight: '700', fontSize: 12, marginTop: 4, textAlign: 'center'},
  scroll: {maxHeight: 430},
  list: {paddingBottom: 10},
  sectionHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10},
  sectionTitle: {fontSize: 15, fontWeight: '900', color: colors.text},
  deviceItem: {padding: 16, backgroundColor: colors.cardSoft, borderRadius: 14, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  deviceName: {fontSize: 16, fontWeight: '700', color: colors.text, flex: 1, marginRight: 8},
  deviceRssi: {fontSize: 12, color: colors.muted},
  empty: {paddingVertical: 24, alignItems: 'center'},
  emptyText: {color: colors.muted, textAlign: 'center', lineHeight: 20},
  nearbySection: {marginTop: 12, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border},
  nearbyTitle: {fontSize: 13, fontWeight: '900', color: colors.subtext, marginBottom: 4},
  nearbyHint: {fontSize: 11, color: colors.muted, lineHeight: 16, textAlign: 'center'},
  nearbyItem: {marginTop: 8, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.42)', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  nearbyName: {fontSize: 13, color: colors.subtext, flex: 1, marginRight: 8},
  nearbyRssi: {fontSize: 11, color: colors.muted},
  retryBtn: {marginTop: 14, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999, backgroundColor: colors.softBlue},
  retryText: {color: colors.primary, fontWeight: '800'},
  closeBtn: {marginTop: 10, padding: 14, alignItems: 'center'},
  closeBtnText: {color: colors.primary, fontWeight: '700', fontSize: 16},
});
