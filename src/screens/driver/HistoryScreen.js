import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getRequestHistory } from '../../api/fuel';

const ARABIC_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];

const toArabicNumerals = (num) => {
  return num.toString().replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
};

const formatDate = (dateString) => {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();
  
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const period = hours >= 12 ? 'م' : 'ص';
  const hour12 = hours % 12 || 12;
  const timeStr = `${toArabicNumerals(hour12)}:${toArabicNumerals(minutes.toString().padStart(2, '0'))} ${period}`;
  
  if (isToday) {
    return `اليوم، ${timeStr}`;
  } else if (isYesterday) {
    return `أمس، ${timeStr}`;
  } else {
    const day = toArabicNumerals(date.getDate());
    const month = ARABIC_MONTHS[date.getMonth()];
    const year = toArabicNumerals(date.getFullYear());
    return `${day} ${month} ${year}، ${timeStr}`;
  }
};

const formatNumber = (num) => {
  if (num === undefined || num === null) return '٠';
  const formatted = parseFloat(num).toFixed(2);
  return formatted.replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
};

const getStatusConfig = (status) => {
  switch (status) {
    case 'completed':
      return {
        label: 'مكتمل',
        backgroundColor: '#ECFDF5',
        textColor: '#065F46',
        borderColor: '#10B981',
        icon: '✓',
      };
    case 'cancelled':
      return {
        label: 'ملغي',
        backgroundColor: '#FEF2F2',
        textColor: '#991B1B',
        borderColor: '#EF4444',
        icon: '✕',
      };
    case 'expired':
      return {
        label: 'منتهي',
        backgroundColor: '#FFFBEB',
        textColor: '#92400E',
        borderColor: '#F59E0B',
        icon: '⏱',
      };
    default:
      return {
        label: status || 'غير معروف',
        backgroundColor: '#F3F4F6',
        textColor: '#6B7280',
        borderColor: '#9CA3AF',
        icon: '?',
      };
  }
};

function HistoryCard({ item }) {
  const statusConfig = getStatusConfig(item.status);
  
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={[
          styles.statusBadge,
          { backgroundColor: statusConfig.backgroundColor, borderColor: statusConfig.borderColor }
        ]}>
          <Text style={[styles.statusIcon, { color: statusConfig.textColor }]}>
            {statusConfig.icon}
          </Text>
          <Text style={[styles.statusText, { color: statusConfig.textColor }]}>
            {statusConfig.label}
          </Text>
        </View>
        <Text style={styles.requestId}>رقم الطلب: #{toArabicNumerals(item.id)}</Text>
      </View>
      
      <Text style={styles.dateText}>{formatDate(item.created_at)}</Text>
      
      <View style={styles.divider} />
      
      <View style={styles.detailsContainer}>
        <View style={styles.detailRow}>
          <Text style={styles.detailValue}>{formatNumber(item.requested_liters)} لتر</Text>
          <Text style={styles.detailLabel}>الكمية</Text>
        </View>
        
        <View style={styles.detailSeparator} />
        
        <View style={styles.detailRow}>
          <Text style={[styles.detailValue, styles.costValue]}>
            {formatNumber(item.estimated_cost)} ج.م
          </Text>
          <Text style={styles.detailLabel}>التكلفة</Text>
        </View>
      </View>
      
      <View style={styles.fuelTypeContainer}>
        <Text style={styles.fuelTypeIcon}>⛽</Text>
        <Text style={styles.fuelTypeText}>{item.fuel_type}</Text>
      </View>
      
      {item.station && (
        <View style={styles.stationContainer}>
          <Text style={styles.stationIcon}>📍</Text>
          <Text style={styles.stationText}>{item.station}</Text>
        </View>
      )}
      
      {item.completed_at && item.status === 'completed' && (
        <View style={styles.completedAtContainer}>
          <Text style={styles.completedAtLabel}>تم الإكمال:</Text>
          <Text style={styles.completedAtValue}>{formatDate(item.completed_at)}</Text>
        </View>
      )}
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>📋</Text>
      <Text style={styles.emptyTitle}>لا يوجد سجل عمليات</Text>
      <Text style={styles.emptySubtitle}>
        لم تقم بإنشاء أي طلبات تموين حتى الآن
      </Text>
    </View>
  );
}

export default function HistoryScreen({ navigation }) {
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchHistory = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setIsLoading(true);
    }
    
    const result = await getRequestHistory();
    
    if (result.success) {
      setRequests(result.requests);
    }
    
    setIsLoading(false);
    setIsRefreshing(false);
  }, []);

  useEffect(() => {
    fetchHistory();
  }, []);

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchHistory(false);
  }, [fetchHistory]);

  const handleGoBack = () => {
    navigation.goBack();
  };

  const renderItem = ({ item }) => <HistoryCard item={item} />;

  const keyExtractor = (item) => item.id.toString();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
          <Text style={styles.backIcon}>→</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>سجل العمليات</Text>
        <View style={styles.headerSpacer} />
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1E3A8A" />
          <Text style={styles.loadingText}>جاري تحميل السجل...</Text>
        </View>
      ) : (
        <FlatList
          data={requests}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          contentContainerStyle={[
            styles.listContainer,
            requests.length === 0 && styles.emptyListContainer
          ]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={EmptyState}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              colors={['#1E3A8A']}
              tintColor="#1E3A8A"
            />
          }
        />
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
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 20,
    color: '#FFFFFF',
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'Cairo-Bold',
    color: '#FFFFFF',
  },
  headerSpacer: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontFamily: 'Cairo',
    color: '#6B7280',
  },
  listContainer: {
    padding: 16,
  },
  emptyListContainer: {
    flex: 1,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  requestId: {
    fontSize: 16,
    fontFamily: 'Cairo-Bold',
    color: '#1F2937',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusIcon: {
    fontSize: 12,
    marginLeft: 4,
  },
  statusText: {
    fontSize: 12,
    fontFamily: 'Cairo-SemiBold',
  },
  dateText: {
    fontSize: 13,
    fontFamily: 'Cairo',
    color: '#6B7280',
    textAlign: 'right',
    marginBottom: 12,
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginBottom: 12,
  },
  detailsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailRow: {
    alignItems: 'center',
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    fontFamily: 'Cairo',
    color: '#9CA3AF',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 18,
    fontFamily: 'Cairo-Bold',
    color: '#1F2937',
  },
  costValue: {
    color: '#10B981',
  },
  detailSeparator: {
    width: 1,
    height: 40,
    backgroundColor: '#E5E7EB',
  },
  fuelTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  fuelTypeIcon: {
    fontSize: 16,
    marginLeft: 8,
  },
  fuelTypeText: {
    fontSize: 14,
    fontFamily: 'Cairo-SemiBold',
    color: '#374151',
  },
  stationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  stationIcon: {
    fontSize: 14,
    marginLeft: 8,
  },
  stationText: {
    fontSize: 13,
    fontFamily: 'Cairo',
    color: '#1E40AF',
    flex: 1,
    textAlign: 'right',
  },
  completedAtContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 4,
  },
  completedAtLabel: {
    fontSize: 12,
    fontFamily: 'Cairo',
    color: '#9CA3AF',
    marginLeft: 4,
  },
  completedAtValue: {
    fontSize: 12,
    fontFamily: 'Cairo-SemiBold',
    color: '#10B981',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 22,
    fontFamily: 'Cairo-Bold',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    fontFamily: 'Cairo',
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
});
