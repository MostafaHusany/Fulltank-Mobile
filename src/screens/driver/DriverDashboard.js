import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';

const transactionHistory = [
  { id: 1, date: '٢٠٢٦/٠٢/٢٥', amount: '١٥ لتر', station: 'محطة الرياض' },
  { id: 2, date: '٢٠٢٦/٠٢/٢٠', amount: '٢٠ لتر', station: 'محطة جدة' },
  { id: 3, date: '٢٠٢٦/٠٢/١٥', amount: '١٠ لتر', station: 'محطة الدمام' },
];

export default function DriverDashboard() {
  const { logout, getDriverInfo, user } = useAuth();
  const driverInfo = getDriverInfo();

  const formatNumber = (num) => {
    if (num === undefined || num === null) return '٠';
    return num.toString().replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  };

  const remainingQuota = driverInfo?.remainingQuota ?? 0;
  const monthlyQuota = driverInfo?.monthlyQuota ?? 100;
  const progressPercentage = monthlyQuota > 0 ? (remainingQuota / monthlyQuota) * 100 : 0;

  const handleNewRequest = () => {
    Alert.alert('طلب تموين جديد', 'سيتم تفعيل هذه الميزة قريباً');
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
        <Text style={styles.headerTitle}>
          مرحباً، {driverInfo?.name || 'أيها السائق'}
        </Text>
      </View>

      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {driverInfo?.vehicle && (
          <View style={styles.vehicleCard}>
            <Text style={styles.vehicleLabel}>المركبة</Text>
            <Text style={styles.vehicleName}>
              {driverInfo.vehicle.make} {driverInfo.vehicle.model}
            </Text>
            <Text style={styles.vehiclePlate}>
              {driverInfo.vehicle.plate_number}
            </Text>
          </View>
        )}

        <View style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <Text style={styles.balanceLabel}>الرصيد المتبقي</Text>
          </View>
          <View style={styles.balanceAmountContainer}>
            <Text style={styles.balanceAmount}>{formatNumber(remainingQuota)}</Text>
            <Text style={styles.balanceUnit}>لتر</Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progressPercentage}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {formatNumber(remainingQuota)} من {formatNumber(monthlyQuota)} لتر متاح
          </Text>
        </View>

        <TouchableOpacity style={styles.actionButton} onPress={handleNewRequest}>
          <View style={styles.actionIconContainer}>
            <Text style={styles.actionIcon}>⛽</Text>
          </View>
          <Text style={styles.actionButtonText}>طلب تموين جديد</Text>
        </TouchableOpacity>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <TouchableOpacity>
              <Text style={styles.viewAllText}>عرض الكل</Text>
            </TouchableOpacity>
            <Text style={styles.sectionTitle}>آخر العمليات</Text>
          </View>

          {transactionHistory.map((transaction) => (
            <View key={transaction.id} style={styles.transactionCard}>
              <View style={styles.transactionIcon}>
                <Text style={styles.transactionIconText}>🚗</Text>
              </View>
              <View style={styles.transactionDetails}>
                <Text style={styles.transactionStation}>{transaction.station}</Text>
                <Text style={styles.transactionDate}>{transaction.date}</Text>
              </View>
              <View style={styles.transactionAmount}>
                <Text style={styles.transactionAmountText}>{transaction.amount}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.quickActions}>
          <Text style={styles.quickActionsTitle}>إجراءات سريعة</Text>
          <View style={styles.quickActionsGrid}>
            <TouchableOpacity style={styles.quickActionItem}>
              <Text style={styles.quickActionIcon}>📊</Text>
              <Text style={styles.quickActionText}>الإحصائيات</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickActionItem}>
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
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  vehicleCard: {
    backgroundColor: '#1E3A8A',
    borderRadius: 16,
    padding: 16,
    marginTop: 20,
    alignItems: 'flex-end',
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
    marginTop: 4,
  },
  vehiclePlate: {
    fontSize: 14,
    fontFamily: 'Cairo-SemiBold',
    color: '#10B981',
    marginTop: 2,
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
    fontSize: 56,
    fontFamily: 'Cairo-Bold',
    color: '#1E3A8A',
    marginLeft: 8,
  },
  balanceUnit: {
    fontSize: 24,
    fontFamily: 'Cairo',
    color: '#1E3A8A',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginTop: 16,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontFamily: 'Cairo',
    color: '#9CA3AF',
    textAlign: 'right',
    marginTop: 8,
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
  section: {
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Cairo-Bold',
    color: '#1F2937',
  },
  viewAllText: {
    fontSize: 14,
    fontFamily: 'Cairo',
    color: '#1E3A8A',
  },
  transactionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  transactionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  transactionIconText: {
    fontSize: 20,
  },
  transactionDetails: {
    flex: 1,
    marginHorizontal: 12,
    alignItems: 'flex-end',
  },
  transactionStation: {
    fontSize: 16,
    fontFamily: 'Cairo-SemiBold',
    color: '#1F2937',
  },
  transactionDate: {
    fontSize: 12,
    fontFamily: 'Cairo',
    color: '#9CA3AF',
    marginTop: 2,
  },
  transactionAmount: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  transactionAmountText: {
    fontSize: 14,
    fontFamily: 'Cairo-Bold',
    color: '#10B981',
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
