import React from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import AppHeader from './AppHeader';
import BottomTabBar, { TabKey } from './BottomTabBar';
import Colors from '../../theme/Colors';

interface AppLayoutProps {
  children: React.ReactNode;
  activeTab: TabKey;
  onTabPress: (tab: TabKey) => void;
  headerProps?: React.ComponentProps<typeof AppHeader>;
}

const AppLayout: React.FC<AppLayoutProps> = ({
  children,
  activeTab,
  onTabPress,
  headerProps = {},
}) => {
  return (
    <SafeAreaView style={styles.container}>
      <AppHeader {...headerProps} />
      <View style={styles.content}>{children}</View>
      <BottomTabBar activeTab={activeTab} onTabPress={onTabPress} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { flex: 1 },
});

export default AppLayout;