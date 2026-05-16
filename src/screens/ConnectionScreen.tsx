import React from 'react';
import {FlatList, Pressable, Text, View} from 'react-native';
import {useAppStore} from '@/store/useAppStore';
import {colors} from '@/theme/colors';

export default function ConnectionScreen(): React.JSX.Element {
  const devices = useAppStore(state => state.devices);
  const current = useAppStore(state => state.connectedDevice);
  const connectionState = useAppStore(state => state.connectionState);
  const startScan = useAppStore(state => state.startScan);
  const connectDevice = useAppStore(state => state.connectDevice);
  const disconnectDevice = useAppStore(state => state.disconnectDevice);

  return (
    <View style={{flex: 1, backgroundColor: colors.bg, padding: 16, gap: 16}}>
      <Pressable onPress={() => void startScan()} style={{backgroundColor: colors.primary, padding: 14, borderRadius: 14}}>
        <Text style={{color: colors.white, textAlign: 'center', fontWeight: '700'}}>扫描设备</Text>
      </Pressable>
      <Text style={{color: colors.text}}>当前状态：{connectionState}</Text>
      <Text style={{color: colors.text}}>当前设备：{current?.name ?? '未连接'}</Text>
      {current ? (
        <Pressable onPress={() => void disconnectDevice()} style={{borderWidth: 1, borderColor: colors.red, padding: 12, borderRadius: 14}}>
          <Text style={{color: colors.red, textAlign: 'center'}}>断开连接</Text>
        </Pressable>
      ) : null}
      <FlatList
        data={devices}
        keyExtractor={item => item.id}
        renderItem={({item}) => (
          <Pressable onPress={() => void connectDevice(item)} style={{backgroundColor: colors.card, padding: 14, borderRadius: 14, marginBottom: 12}}>
            <Text style={{color: colors.text, fontWeight: '700'}}>{item.name}</Text>
            <Text style={{color: colors.subtext}}>RSSI: {item.rssi ?? '--'}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}
