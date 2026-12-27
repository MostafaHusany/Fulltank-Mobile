import React, { useEffect, useCallback, useState } from 'react';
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
import { getDriverDashboard } from '../../api/driverApi';
import { checkActiveRequest } from '../../api/fuel';

const getFuelTypeIcon = (fuelType) => {
  if (!fuelType) return '⛽';
  const type = fuelType.toLowerCase();
  if (type.includes('ديزل') || type.includes('diesel')) return '🛢️';
  return '⛽';
};

const getResetCycleLabel = (resetCycle) => {
  switch (resetCycle) {
    case 'daily':
      return { label: 'الحد اليومي', subtext: 'متبقي من الحصة اليومية' };
    case 'weekly':
      return { label: 'الحد الأسبوعي', subtext: 'متبقي من الحصة الأسبوعية' };
    case 'monthly':
      return { label: 'الحد الشهري', subtext: 'متبقي من الحصة الشهرية' };
    case 'one_time':
      return { label: 'الحد الإجمالي', subtext: 'متبقي من الحصة المخصصة' };
    default:
      return { label: 'الحد الشهري', subtext: 'متبقي من الحصة الشهرية' };
  }
};

function SkeletonLoader() {
  return (
    <View style={styles.skeletonContainer}>
      <View style={[styles.skeleton, styles.skeletonVehicleCard]} />
      <View style={[styles.skeleton, styles.skeletonBalanceCard]} />
      <View style={[styles.skeleton, styles.skeletonActionButton]} />
      <View style={[styles.skeleton, styles.skeletonSection]} />
    </View>
  );
}

export default function DriverDashboard({ navigation }) {
  const { logout, user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCheckingActiveRequest, setIsCheckingActiveRequest] = useState(true);

  const fetchDashboardData = useCallback(async (showLoading = true) => {
    if (showLoading && !dashboardData) {
      setIsLoading(true);
    }
    
    const result = await getDriverDashboard();
    
    if (result.success) {
      setDashboardData(result.data);
    } else if (!result.unauthorized) {
      Alert.alert('خطأ', result.message);
    }
    
    setIsLoading(false);
    setIsRefreshing(false);
  }, [dashboardData]);

  const checkForActiveRequest = useCallback(async () => {
    setIsCheckingActiveRequest(true);
    const result = await checkActiveRequest();
    
    if (result.success && result.hasActiveRequest && result.request) {
      const request = result.request;
      
      if (request.expires_in_seconds <= 0) {
        Alert.alert('انتهت صلاحية الطلب', 'انتهت صلاحية طلب التموين السابق');
        setIsCheckingActiveRequest(false);
        return;
      }
      
      const requestData = {
        request_id: request.id,
        otp_code: request.otp_code,
        requested_liters: request.requested_liters,
        estimated_cost: request.estimated_cost,
        fuel_type: request.fuel_type,
        expires_at: request.expires_at,
        expires_in_seconds: request.expires_in_seconds,
      };
      
      navigation.navigate('RequestConfirmation', {
        requestData: requestData,
        vehicleData: dashboardData?.vehicle || null,
        fromActiveCheck: true,
      });
    }
    
    setIsCheckingActiveRequest(false);
  }, [navigation, dashboardData]);

  useEffect(() => {
    const initializeDashboard = async () => {
      await fetchDashboardData();
      await checkForActiveRequest();
    };
    initializeDashboard();
  }, []);

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchDashboardData(false);
  }, [fetchDashboardData]);

  const formatNumber = (num) => {
    if (num === undefined || num === null) return '٠';
    const formatted = parseFloat(num).toFixed(2);
    return formatted.replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  };

  const formatNumberInt = (num) => {
    if (num === undefined || num === null) return '٠';
    return Math.floor(num).toString().replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  };

  const getQuotaColor = (remaining, limit) => {
    if (!limit || limit === 0) return '#10B981';
    const percentage = (remaining / limit) * 100;
    if (percentage > 50) return '#10B981';
    if (percentage > 25) return '#F59E0B';
    return '#EF4444';
  };

  const getProgressColor = (remaining, limit) => {
    if (!limit || limit === 0) return '#10B981';
    const percentage = (remaining / limit) * 100;
    if (percentage > 50) return '#10B981';
    if (percentage > 25) return '#F59E0B';
    return '#EF4444';
  };

  const vehicle = dashboardData?.vehicle;
  const quota = dashboardData?.quota;
  const remaining = quota?.remaining_amount ?? 0;
  const consumed = quota?.consumed_amount ?? 0;
  const limit = quota?.amount_limit ?? 0;
  const resetCycle = quota?.reset_cycle || 'monthly';
  const progressPercentage = limit > 0 ? (remaining / limit) * 100 : 0;
  const consumedPercentage = limit > 0 ? (consumed / limit) * 100 : 0;
  const quotaColor = getQuotaColor(remaining, limit);
  const progressColor = getProgressColor(remaining, limit);
  const cycleLabels = getResetCycleLabel(resetCycle);

  const fuelType = vehicle?.fuel_type || 'بنزين';
  const fuelIcon = getFuelTypeIcon(fuelType);

  const handleNewRequest = async () => {
    setIsCheckingActiveRequest(true);
    const result = await checkActiveRequest();
    
    if (result.success && result.hasActiveRequest && result.request) {
      const request = result.request;
      
      if (request.expires_in_seconds > 0) {
        Alert.alert(
          'يوجد طلب نشط',
          'لديك طلب تموين نشط بالفعل. هل تريد عرضه؟',
          [
            { text: 'إلغاء', style: 'cancel' },
            { 
              text: 'عرض الطلب', 
              onPress: () => {
                const requestData = {
                  request_id: request.id,
                  otp_code: request.otp_code,
                  requested_liters: request.requested_liters,
                  estimated_cost: request.estimated_cost,
                  fuel_type: request.fuel_type,
                  expires_at: request.expires_at,
                  expires_in_seconds: request.expires_in_seconds,
                };
                navigation.navigate('RequestConfirmation', {
                  requestData: requestData,
                  vehicleData: dashboardData?.vehicle || null,
                  fromActiveCheck: true,
                });
              }
            },
          ]
        );
        setIsCheckingActiveRequest(false);
        return;
      }
    }
    
    setIsCheckingActiveRequest(false);
    navigation.navigate('CreateRequest');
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

  const handleHistory = () => {
    navigation.navigate('HistoryScreen');
  };

  const handleStations = () => {
    navigation.navigate('StationsScreen');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerButtons}>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
            <Text style={styles.logoutText}>خروج</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={onRefresh} 
            style={styles.refreshButton}
            disabled={isRefreshing}
          >
            {isRefreshing ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.refreshIcon}>🔄</Text>
            )}
          </TouchableOpacity>
        </View>
        <Text style={styles.headerTitle}>
          مرحباً، {user?.name || 'أيها السائق'}
        </Text>
      </View>

      {isLoading || isCheckingActiveRequest ? (
        <SkeletonLoader />
      ) : (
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
          {vehicle && (
            <View style={styles.vehicleCard}>
              <View style={styles.vehicleHeader}>
                <View style={styles.fuelTypeBadge}>
                  <Text style={styles.fuelTypeIcon}>{fuelIcon}</Text>
                  <Text style={styles.fuelTypeText}>{fuelType}</Text>
                </View>
                <Text style={styles.vehicleLabel}>المركبة</Text>
              </View>
              <Text style={styles.vehicleName}>
                {vehicle.model}
              </Text>
              <Text style={styles.vehiclePlate}>
                {vehicle.plate_number}
              </Text>
            </View>
          )}

          <View style={styles.balanceCard}>
            <View style={styles.balanceHeader}>
              <Text style={styles.balanceLabel}>الرصيد المتبقي</Text>
            </View>
            <View style={styles.balanceAmountContainer}>
              <Text style={[styles.balanceAmount, { color: quotaColor }]}>
                {formatNumber(remaining)}
              </Text>
              <Text style={[styles.balanceUnit, { color: quotaColor }]}>ج.م</Text>
            </View>
            <Text style={styles.balanceSubtext}>{cycleLabels.subtext}</Text>
            
            <View style={styles.progressBarContainer}>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill, 
                    { width: `${progressPercentage}%`, backgroundColor: progressColor }
                  ]} 
                />
              </View>
              <View style={styles.progressLabels}>
                <Text style={styles.progressLabelLeft}>٠</Text>
                <Text style={styles.progressLabelRight}>{formatNumberInt(limit)} ج.م</Text>
              </View>
            </View>

            <View style={styles.quotaDetails}>
              <View style={styles.quotaDetailItem}>
                <View style={styles.quotaIconContainer}>
                  <Text style={styles.quotaIcon}>💰</Text>
                </View>
                <Text style={styles.quotaDetailLabel}>{cycleLabels.label}</Text>
                <Text style={styles.quotaDetailValue}>{formatNumber(limit)} ج.م</Text>
              </View>
              <View style={styles.quotaDetailDivider} />
              <View style={styles.quotaDetailItem}>
                <View style={styles.quotaIconContainer}>
                  <Text style={styles.quotaIcon}>📉</Text>
                </View>
                <Text style={styles.quotaDetailLabel}>المستهلك</Text>
                <Text style={[styles.quotaDetailValue, styles.consumedText]}>
                  {formatNumber(consumed)} ج.م
                </Text>
              </View>
              <View style={styles.quotaDetailDivider} />
              <View style={styles.quotaDetailItem}>
                <View style={styles.quotaIconContainer}>
                  <Text style={styles.quotaIcon}>✅</Text>
                </View>
                <Text style={styles.quotaDetailLabel}>المتبقي</Text>
                <Text style={[styles.quotaDetailValue, { color: quotaColor }]}>
                  {formatNumber(remaining)} ج.م
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity style={styles.actionButton} onPress={handleNewRequest}>
            <View style={styles.actionIconContainer}>
              <Text style={styles.actionIcon}>⛽</Text>
            </View>
            <Text style={styles.actionButtonText}>طلب تموين جديد</Text>
          </TouchableOpacity>

          <View style={styles.quickActions}>
            <Text style={styles.quickActionsTitle}>إجراءات سريعة</Text>
            <View style={styles.quickActionsGrid}>
              <TouchableOpacity style={styles.quickActionItem} onPress={handleHistory}>
                <Text style={styles.quickActionIcon}>📋</Text>
                <Text style={styles.quickActionText}>سجل العمليات</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickActionItem} onPress={handleStations}>
                <Text style={styles.quickActionIcon}>📍</Text>
                <Text style={styles.quickActionText}>المحطات القريبة</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickActionItem}>
                <Text style={styles.quickActionIcon}>⚙️</Text>
                <Text style={styles.quickActionText}>الإعدادات</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickActionItem}>
                <Text style={styles.quickActionIcon}>📞</Text>
                <Text style={styles.quickActionText}>الدعم</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      )}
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
  headerTitle: {
    fontSize: 20,
    fontFamily: 'Cairo-Bold',
    color: '#FFFFFF',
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
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  refreshButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  refreshIcon: {
    fontSize: 18,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  skeletonContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  skeleton: {
    backgroundColor: '#E5E7EB',
    borderRadius: 16,
    overflow: 'hidden',
  },
  skeletonVehicleCard: {
    height: 100,
    marginBottom: 16,
  },
  skeletonBalanceCard: {
    height: 200,
    marginBottom: 16,
  },
  skeletonActionButton: {
    height: 70,
    marginBottom: 16,
  },
  skeletonSection: {
    height: 150,
  },
  vehicleCard: {
    backgroundColor: '#1E3A8A',
    borderRadius: 16,
    padding: 16,
    marginTop: 20,
  },
  vehicleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vehicleLabel: {
    fontSize: 12,
    fontFamily: 'Cairo',
    color: 'rgba(255, 255, 255, 0.7)',
  },
  vehicleName: {
    fontSize: 18,
    fontFamily: 'Cairo-Bold',
    color: '#FFFFFF',
    marginTop: 8,
    textAlign: 'right',
  },
  vehiclePlate: {
    fontSize: 16,
    fontFamily: 'Cairo-SemiBold',
    color: '#10B981',
    marginTop: 4,
    textAlign: 'right',
  },
  fuelTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  fuelTypeIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  fuelTypeText: {
    fontSize: 12,
    fontFamily: 'Cairo-SemiBold',
    color: '#FFFFFF',
  },
  balanceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  balanceHeader: {
    alignItems: 'flex-end',
  },
  balanceLabel: {
    fontSize: 16,
    fontFamily: 'Cairo',
    color: '#6B7280',
  },
  balanceAmountContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'flex-end',
    marginTop: 8,
  },
  balanceAmount: {
    fontSize: 48,
    fontFamily: 'Cairo-Bold',
    marginLeft: 8,
  },
  balanceUnit: {
    fontSize: 20,
    fontFamily: 'Cairo-SemiBold',
  },
  balanceSubtext: {
    fontSize: 13,
    fontFamily: 'Cairo',
    color: '#9CA3AF',
    textAlign: 'right',
    marginTop: 4,
  },
  progressBarContainer: {
    marginTop: 20,
  },
  progressBar: {
    height: 12,
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressLabelLeft: {
    fontSize: 11,
    fontFamily: 'Cairo',
    color: '#9CA3AF',
  },
  progressLabelRight: {
    fontSize: 11,
    fontFamily: 'Cairo',
    color: '#9CA3AF',
  },
  quotaDetails: {
    flexDirection: 'row',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  quotaDetailItem: {
    flex: 1,
    alignItems: 'center',
  },
  quotaIconContainer: {
    marginBottom: 6,
  },
  quotaIcon: {
    fontSize: 20,
  },
  quotaDetailDivider: {
    width: 1,
    backgroundColor: '#E5E7EB',
  },
  quotaDetailLabel: {
    fontSize: 12,
    fontFamily: 'Cairo',
    color: '#9CA3AF',
    marginBottom: 4,
  },
  quotaDetailValue: {
    fontSize: 16,
    fontFamily: 'Cairo-Bold',
    color: '#1F2937',
  },
  consumedText: {
    color: '#EF4444',
  },
  actionButton: {
    backgroundColor: '#10B981',
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 24,
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  actionIconContainer: {
    marginLeft: 12,
  },
  actionIcon: {
    fontSize: 28,
  },
  actionButtonText: {
    fontSize: 20,
    fontFamily: 'Cairo-Bold',
    color: '#FFFFFF',
  },
  quickActions: {
    marginTop: 24,
    marginBottom: 32,
  },
  quickActionsTitle: {
    fontSize: 18,
    fontFamily: 'Cairo-Bold',
    color: '#1F2937',
    textAlign: 'right',
    marginBottom: 16,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionItem: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  quickActionIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  quickActionText: {
    fontSize: 14,
    fontFamily: 'Cairo-SemiBold',
    color: '#374151',
  },
});
