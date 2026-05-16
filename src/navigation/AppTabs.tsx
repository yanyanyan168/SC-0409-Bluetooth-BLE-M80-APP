import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import ConnectionScreen from '@/screens/ConnectionScreen';
import TestScreen from '@/screens/TestScreen';
import RecordsScreen from '@/screens/RecordsScreen';
import SettingsScreen from '@/screens/SettingsScreen';
import {colors} from '@/theme/colors';

const Tab = createBottomTabNavigator();

export default function AppTabs(): React.JSX.Element {
  // 底部 4 页签已经对应需求里的主要功能：连接、测试、记录、设置。
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: {backgroundColor: colors.panel},
        headerTintColor: colors.text,
        tabBarStyle: {backgroundColor: colors.panel, borderTopColor: colors.border},
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.subtext,
      }}>
      <Tab.Screen name="Connection" component={ConnectionScreen} />
      <Tab.Screen name="Test" component={TestScreen} />
      <Tab.Screen name="Records" component={RecordsScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}
