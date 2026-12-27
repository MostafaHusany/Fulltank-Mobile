import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { createFuelRequest } from '../../api/fuel';
import { getDriverDashboard } from '../../api/driverApi';

export default function CreateRequest({ navigation }) {
  const [amount, setAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingData, setIsFetchingData] = useState(true);
  const [vehicleData, setVehicleData] = useState(null);
  const [quotaData, setQuotaData] = useState(null);
  const [location, setLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
    requestLocationPermission();
  }, []);

  const fetchDashboardData = async () => {
    setIsFetchingData(true);
    const result = await getDriverDashboard();
    if (result.success) {
      setVehicleData(result.data.vehicle);
      setQuotaData(result.data.quota);
    }
    setIsFetchingData(false);
  };

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const currentLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setLocation({
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
        });
      } else {
        setLocationError('لم يتم منح إذن الموقع');
      }
    } catch (error) {
      setLocationError('تعذر الحصول على الموقع');
      console.error('Location error:', error);
    }
  };

  const formatNumber = (num) => {
    if (num === undefined || num === null) return '٠';
    const formatted = parseFloat(num).toFixed(2);
    return formatted.replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  };

  const validateAmount = (value) => {
    const numValue = parseFloat(value);
    if (isNaN(numValue) || numValue < 1 || numValue > 500) {
      return false;
    }
    return true;
  };

  const handleAmountChange = (value) => {
    const numericValue = value.replace(/[^0-9.]/g, '');
    setAmount(numericValue);
  };

  const getFuelTypeId = () => {
    return vehicleData?.fuel_type_id || null;
  };

  const getFuelPricePerLiter = () => {
    return vehicleData?.fuel_price_per_liter || 0;
  };

  const calculateEstimatedCost = () => {
    const amountValue = parseFloat(amount) || 0;
    const pricePerLiter = getFuelPricePerLiter();
    return amountValue * pricePerLiter;
  };

  const getRemainingQuota = () => {
    return quotaData?.remaining_amount ?? 0;
  };

  const hasEnoughBalance = () => {
    const estimatedCost = calculateEstimatedCost();
    const remainingBalance = getRemainingQuota();
    return estimatedCost <= remainingBalance;
  };

  const getBalanceError = () => {
    const estimatedCost = calculateEstimatedCost();
    const remainingBalance = getRemainingQuota();
    if (estimatedCost > remainingBalance && estimatedCost > 0) {
      return `الرصيد غير كافي. المتاح: ${formatNumber(remainingBalance)} ج.م، المطلوب: ${formatNumber(estimatedCost)} ج.م`;
    }
    return null;
  };

  const handleSubmit = async () => {
    if (!amount || !validateAmount(amount)) {
      Alert.alert('خطأ', 'يرجى إدخال كمية صحيحة (١ - ٥٠٠ لتر)');
      return;
    }

    const fuelTypeId = getFuelTypeId();
    if (!fuelTypeId) {
      Alert.alert('خطأ', 'لا يمكن تحديد نوع الوقود للمركبة');
      return;
    }

    const balanceError = getBalanceError();
    if (balanceError) {
      Alert.alert('رصيد غير كافي', balanceError);
      return;
    }

    setIsLoading(true);

    const result = await createFuelRequest({
      amount: parseFloat(amount),
      fuel_type_id: fuelTypeId,
      latitude: location?.latitude || null,
      longitude: location?.longitude || null,
    });

    setIsLoading(false);

    if (result.success) {
      navigation.replace('RequestConfirmation', {
        requestData: result.data,
        vehicleData: vehicleData,
      });
    } else {
      Alert.alert('خطأ', result.message);
    }
  };

  const handleGoBack = () => {
    navigation.goBack();
  };

  if (isFetchingData) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1E3A8A" />
          <Text style={styles.loadingText}>جاري تحميل البيانات...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>رجوع</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>طلب تموين جديد</Text>
        <View style={styles.placeholder} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {vehicleData && (
            <View style={styles.vehicleInfo}>
              <Text style={styles.vehicleInfoLabel}>المركبة</Text>
              <Text style={styles.vehicleInfoValue}>{vehicleData.model}</Text>
              <Text style={styles.vehiclePlate}>{vehicleData.plate_number}</Text>
            </View>
          )}

          <View style={styles.fuelTypeCard}>
            <View style={styles.fuelTypeHeader}>
              <Text style={styles.fuelTypeLabel}>نوع الوقود</Text>
              <View style={styles.autoSelectBadge}>
                <Text style={styles.autoSelectText}>تلقائي</Text>
              </View>
            </View>
            <View style={styles.fuelTypeDisplay}>
              <Text style={styles.fuelTypeIcon}>⛽</Text>
              <Text style={styles.fuelTypeValue}>{vehicleData?.fuel_type || 'غير محدد'}</Text>
            </View>
            <Text style={styles.fuelTypeHint}>يتم تحديد نوع الوقود تلقائياً حسب المركبة</Text>
          </View>

          <View style={styles.quotaCard}>
            <Text style={styles.quotaLabel}>الرصيد المتاح</Text>
            <Text style={styles.quotaValue}>{formatNumber(getRemainingQuota())} ج.م</Text>
          </View>

          <View style={styles.inputCard}>
            <Text style={styles.inputLabel}>الكمية المطلوبة (باللتر)</Text>
            <TextInput
              style={[
                styles.input,
                amount && !hasEnoughBalance() && styles.inputError
              ]}
              placeholder="أدخل الكمية (١ - ٥٠٠)"
              placeholderTextColor="#9CA3AF"
              value={amount}
              onChangeText={handleAmountChange}
              keyboardType="numeric"
              maxLength={6}
              textAlign="right"
              editable={!isLoading}
            />
            <Text style={styles.inputHint}>
              الحد الأقصى للطلب الواحد: ٥٠٠ لتر
            </Text>
          </View>

          {getFuelPricePerLiter() > 0 && (
            <View style={styles.priceCard}>
              <View style={styles.priceRow}>
                <Text style={styles.priceValue}>
                  {formatNumber(getFuelPricePerLiter())} ج.م
                </Text>
                <Text style={styles.priceLabel}>سعر اللتر</Text>
              </View>
              <View style={styles.priceDivider} />
              <View style={styles.priceRow}>
                <Text style={[
                  styles.priceValue, 
                  styles.estimatedCost,
                  amount && !hasEnoughBalance() && styles.priceError
                ]}>
                  {formatNumber(calculateEstimatedCost())} ج.م
                </Text>
                <Text style={styles.priceLabel}>التكلفة التقديرية</Text>
              </View>
            </View>
          )}

          {amount && !hasEnoughBalance() && (
            <View style={styles.balanceErrorCard}>
              <Text style={styles.balanceErrorIcon}>⚠️</Text>
              <Text style={styles.balanceErrorText}>{getBalanceError()}</Text>
            </View>
          )}

          {location && (
            <View style={styles.locationCard}>
              <Text style={styles.locationIcon}>📍</Text>
              <Text style={styles.locationText}>تم تحديد موقعك الحالي</Text>
            </View>
          )}

          {locationError && (
            <View style={styles.locationErrorCard}>
              <Text style={styles.locationErrorIcon}>⚠️</Text>
              <Text style={styles.locationErrorText}>{locationError}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.submitButtonIcon}>⛽</Text>
                <Text style={styles.submitButtonText}>إنشاء طلب تموين</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={handleGoBack}
            disabled={isLoading}
          >
            <Text style={styles.cancelButtonText}>إلغاء</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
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
  backButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  backButtonText: {
    fontSize: 14,
    fontFamily: 'Cairo-SemiBold',
    color: '#FFFFFF',
  },
  placeholder: {
    width: 60,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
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
  vehicleInfo: {
    backgroundColor: '#1E3A8A',
    borderRadius: 16,
    padding: 16,
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  vehicleInfoLabel: {
    fontSize: 12,
    fontFamily: 'Cairo',
    color: 'rgba(255, 255, 255, 0.7)',
  },
  vehicleInfoValue: {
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
  fuelTypeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  fuelTypeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  fuelTypeLabel: {
    fontSize: 14,
    fontFamily: 'Cairo',
    color: '#6B7280',
  },
  autoSelectBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  autoSelectText: {
    fontSize: 12,
    fontFamily: 'Cairo-SemiBold',
    color: '#1E40AF',
  },
  fuelTypeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  fuelTypeIcon: {
    fontSize: 24,
    marginLeft: 8,
  },
  fuelTypeValue: {
    fontSize: 18,
    fontFamily: 'Cairo-Bold',
    color: '#1F2937',
  },
  fuelTypeHint: {
    fontSize: 12,
    fontFamily: 'Cairo',
    color: '#9CA3AF',
    textAlign: 'right',
    marginTop: 8,
  },
  quotaCard: {
    backgroundColor: '#ECFDF5',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  quotaLabel: {
    fontSize: 14,
    fontFamily: 'Cairo',
    color: '#065F46',
  },
  quotaValue: {
    fontSize: 20,
    fontFamily: 'Cairo-Bold',
    color: '#10B981',
  },
  inputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  inputLabel: {
    fontSize: 16,
    fontFamily: 'Cairo-SemiBold',
    color: '#374151',
    textAlign: 'right',
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 24,
    fontFamily: 'Cairo-Bold',
    color: '#1F2937',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    textAlign: 'center',
  },
  inputHint: {
    fontSize: 12,
    fontFamily: 'Cairo',
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 8,
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  priceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  priceLabel: {
    fontSize: 14,
    fontFamily: 'Cairo',
    color: '#6B7280',
  },
  priceValue: {
    fontSize: 16,
    fontFamily: 'Cairo-SemiBold',
    color: '#1F2937',
  },
  estimatedCost: {
    fontSize: 20,
    fontFamily: 'Cairo-Bold',
    color: '#10B981',
  },
  priceError: {
    color: '#EF4444',
  },
  priceDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 4,
  },
  balanceErrorCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  balanceErrorIcon: {
    fontSize: 16,
    marginLeft: 8,
  },
  balanceErrorText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Cairo',
    color: '#DC2626',
    textAlign: 'right',
  },
  locationCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  locationIcon: {
    fontSize: 16,
    marginLeft: 8,
  },
  locationText: {
    fontSize: 14,
    fontFamily: 'Cairo',
    color: '#1E40AF',
  },
  locationErrorCard: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  locationErrorIcon: {
    fontSize: 16,
    marginLeft: 8,
  },
  locationErrorText: {
    fontSize: 14,
    fontFamily: 'Cairo',
    color: '#92400E',
  },
  submitButton: {
    backgroundColor: '#10B981',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    backgroundColor: '#9CA3AF',
    shadowOpacity: 0,
  },
  submitButtonIcon: {
    fontSize: 24,
    marginLeft: 10,
  },
  submitButtonText: {
    fontSize: 18,
    fontFamily: 'Cairo-Bold',
    color: '#FFFFFF',
  },
  cancelButton: {
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 32,
  },
  cancelButtonText: {
    fontSize: 16,
    fontFamily: 'Cairo-SemiBold',
    color: '#6B7280',
  },
});
