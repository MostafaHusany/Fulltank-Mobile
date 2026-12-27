import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';

const todayStats = {
  totalScans: '٢٤',
  totalLiters: '٣٦٠',
  pendingRequests: '٣',
};

const recentScans = [
  { id: 1, driver: 'أحمد محمد', vehicle: 'شاحنة ١٢٣٤', amount: '٢٠ لتر', time: '١٠:٣٠' },
  { id: 2, driver: 'سعيد علي', vehicle: 'سيارة ٥٦٧٨', amount: '١٥ لتر', time: '١٠:١٥' },
  { id: 3, driver: 'خالد عبدالله', vehicle: 'شاحنة ٩٠١٢', amount: '٢٥ لتر', time: '٠٩:٤٥' },
];

export default function WorkerDashboard() {
  const { logout, getWorkerInfo, user, refreshProfile, isRefreshing } = useAuth();
  const workerInfo = getWorkerInfo();
  const [isInitialLoad, setIsInitialLoad] = React.useState(true);

  const handleRefresh = useCallback(async (showError = true) => {
    const result = await refreshProfile();
    if (!result.success && result.message !== 'انتهت الجلسة' && showError) {
      Alert.alert('خطأ', result.message);
    }
    return result;
  }, [refreshProfile]);

  useEffect(() => {
    const loadInitialData = async () => {
      await handleRefresh(false);
      setIsInitialLoad(false);
    };
    loadInitialData();
  }, []);

  const onRefresh = useCallback(() => {
    handleRefresh(true);
  }, [handleRefresh]);

  const handleScanQR = () => {
    Alert.alert('مسح QR', 'سيتم فتح الكاميرا لمسح الكود');
  };

  const handleLogout = () => {
    Alert.alert(
      'تسجيل الخروج',
      'هل أنت متأكد من رغبتك في تسجيل الخروج؟',
      [
        { text: 'إلغاء', style: 'cancel' },
        { text: 'تأكيد', onPress: logout },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>خروج</Text>
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>بوابة العامل</Text>
          {workerInfo?.station && (
            <Text style={styles.stationName}>{workerInfo.station.name}</Text>
          )}
        </View>
      </View>

      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={['#1E3A8A']}
            tintColor="#1E3A8A"
          />
        }
      >
        {workerInfo?.name && (
          <View style={styles.welcomeCard}>
            <Text style={styles.welcomeText}>مرحباً، {workerInfo.name}</Text>
          </View>
        )}

        <TouchableOpacity style={styles.scanButton} onPress={handleScanQR}>
          <View style={styles.scanIconContainer}>
            <Text style={styles.scanIcon}>📷</Text>
          </View>
          <Text style={styles.scanButtonText}>فتح الكاميرا للمسح (QR)</Text>
          <Text style={styles.scanSubtext}>انقر لمسح كود السائق</Text>
        </TouchableOpacity>

        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>إحصائيات اليوم</Text>
          <View style={styles.statsGrid}>
            <View style={[styles.statCard, styles.statPrimary]}>
              <Text style={styles.statValue}>{todayStats.totalScans}</Text>
              <Text style={styles.statLabel}>عمليات المسح</Text>
            </View>
            <View style={[styles.statCard, styles.statSecondary]}>
              <Text style={styles.statValue}>{todayStats.totalLiters}</Text>
              <Text style={styles.statLabel}>لتر موزّع</Text>
            </View>
            <View style={[styles.statCard, styles.statWarning]}>
              <Text style={styles.statValue}>{todayStats.pendingRequests}</Text>
              <Text style={styles.statLabel}>طلبات معلقة</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <TouchableOpacity>
              <Text style={styles.viewAllText}>عرض الكل</Text>
            </TouchableOpacity>
            <Text style={styles.sectionTitle}>آخر عمليات المسح</Text>
          </View>

          {recentScans.map((scan) => (
            <View key={scan.id} style={styles.scanCard}>
              <View style={styles.scanCardHeader}>
                <Text style={styles.scanTime}>{scan.time}</Text>
                <View style={styles.scanDriverInfo}>
                  <Text style={styles.scanDriver}>{scan.driver}</Text>
                  <Text style={styles.scanVehicle}>{scan.vehicle}</Text>
                </View>
              </View>
              <View style={styles.scanCardFooter}>
                <TouchableOpacity style={styles.detailsButton}>
                  <Text style={styles.detailsButtonText}>التفاصيل</Text>
                </TouchableOpacity>
                <View style={styles.scanAmount}>
                  <Text style={styles.scanAmountText}>{scan.amount}</Text>
                </View>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.quickActions}>
          <Text style={styles.quickActionsTitle}>خيارات أخرى</Text>
          <View style={styles.quickActionsRow}>
            <TouchableOpacity style={styles.quickActionButton}>
              <Text style={styles.quickActionIcon}>📋</Text>
              <Text style={styles.quickActionText}>التقارير</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickActionButton}>
              <Text style={styles.quickActionIcon}>🔔</Text>
              <Text style={styles.quickActionText}>الإشعارات</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickActionButton}>
              <Text style={styles.quickActionIcon}>⚙️</Text>
              <Text style={styles.quickActionText}>الإعدادات</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>ℹ️</Text>
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>تذكير</Text>
            <Text style={styles.infoText}>
              تأكد من التحقق من هوية السائق قبل إتمام عملية التموين
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#1E3A8A',
  },
  headerInfo: {
    alignItems: 'flex-end',
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: 'Cairo-Bold',
    color: '#FFFFFF',
  },
  stationName: {
    fontSize: 14,
    fontFamily: 'Cairo',
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  logoutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  logoutText: {
    fontSize: 14,
    fontFamily: 'Cairo-SemiBold',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  welcomeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
    alignItems: 'flex-end',
  },
  welcomeText: {
    fontSize: 18,
    fontFamily: 'Cairo-SemiBold',
    color: '#1E3A8A',
  },
  scanButton: {
    backgroundColor: '#1E3A8A',
    borderRadius: 20,
    paddingVertical: 32,
    paddingHorizontal: 24,
    marginTop: 16,
    alignItems: 'center',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  scanIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  scanIcon: {
    fontSize: 40,
  },
  scanButtonText: {
    fontSize: 22,
    fontFamily: 'Cairo-Bold',
    color: '#FFFFFF',
  },
  scanSubtext: {
    fontSize: 14,
    fontFamily: 'Cairo',
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
  },
  statsSection: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Cairo-Bold',
    color: '#1F2937',
    textAlign: 'right',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  statPrimary: {
    backgroundColor: '#EFF6FF',
  },
  statSecondary: {
    backgroundColor: '#ECFDF5',
  },
  statWarning: {
    backgroundColor: '#FEF3C7',
  },
  statValue: {
    fontSize: 28,
    fontFamily: 'Cairo-Bold',
    color: '#1F2937',
  },
  statLabel: {
    fontSize: 12,
    fontFamily: 'Cairo',
    color: '#6B7280',
    marginTop: 4,
    textAlign: 'center',
  },
  section: {
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  viewAllText: {
    fontSize: 14,
    fontFamily: 'Cairo',
    color: '#1E3A8A',
  },
  scanCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  scanCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  scanDriverInfo: {
    alignItems: 'flex-end',
  },
  scanDriver: {
    fontSize: 16,
    fontFamily: 'Cairo-SemiBold',
    color: '#1F2937',
  },
  scanVehicle: {
    fontSize: 14,
    fontFamily: 'Cairo',
    color: '#6B7280',
    marginTop: 2,
  },
  scanTime: {
    fontSize: 12,
    fontFamily: 'Cairo',
    color: '#9CA3AF',
  },
  scanCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 12,
  },
  scanAmount: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  scanAmountText: {
    fontSize: 16,
    fontFamily: 'Cairo-Bold',
    color: '#10B981',
  },
  detailsButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  detailsButtonText: {
    fontSize: 14,
    fontFamily: 'Cairo',
    color: '#1E3A8A',
  },
  quickActions: {
    marginTop: 24,
  },
  quickActionsTitle: {
    fontSize: 18,
    fontFamily: 'Cairo-Bold',
    color: '#1F2937',
    textAlign: 'right',
    marginBottom: 16,
  },
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickActionButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  quickActionIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  quickActionText: {
    fontSize: 12,
    fontFamily: 'Cairo-SemiBold',
    color: '#374151',
  },
  infoCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    padding: 16,
    marginTop: 24,
    marginBottom: 32,
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIcon: {
    fontSize: 24,
    marginLeft: 12,
  },
  infoContent: {
    flex: 1,
    alignItems: 'flex-end',
  },
  infoTitle: {
    fontSize: 14,
    fontFamily: 'Cairo-Bold',
    color: '#1E3A8A',
  },
  infoText: {
    fontSize: 12,
    fontFamily: 'Cairo',
    color: '#374151',
    textAlign: 'right',
    marginTop: 4,
  },
});
