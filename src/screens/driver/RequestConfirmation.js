import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { cancelFuelRequest } from '../../api/fuel';

export default function RequestConfirmation({ navigation, route }) {
  const { requestData, vehicleData, fromActiveCheck } = route.params;
  const initialTime = requestData.expires_in_seconds || 900;
  const [timeLeft, setTimeLeft] = useState(initialTime);
  const [isExpired, setIsExpired] = useState(initialTime <= 0);
  const [isCancelling, setIsCancelling] = useState(false);
  const timerRef = useRef(null);

  const generateQRData = () => {
    const qrPayload = {
      request_id: requestData.request_id,
      otp_code: requestData.otp_code,
      request: {
        liters: requestData.requested_liters,
        fuel_type: requestData.fuel_type,
        estimated_cost: requestData.estimated_cost,
        expires_at: requestData.expires_at,
      },
      vehicle: vehicleData ? {
        plate_number: vehicleData.plate_number,
        model: vehicleData.model,
        fuel_type: vehicleData.fuel_type,
        fuel_type_id: vehicleData.fuel_type_id,
      } : null,
      generated_at: new Date().toISOString(),
    };
    return JSON.stringify(qrPayload);
  };

  useEffect(() => {
    if (initialTime <= 0) {
      setIsExpired(true);
      if (fromActiveCheck) {
        Alert.alert(
          'انتهت صلاحية الطلب',
          'انتهت صلاحية طلب التموين',
          [{ text: 'حسناً', onPress: () => navigation.navigate('DriverDashboard') }]
        );
      }
      return;
    }
    
    startTimer();
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const startTimer = () => {
    timerRef.current = setInterval(() => {
      setTimeLeft((prevTime) => {
        if (prevTime <= 1) {
          clearInterval(timerRef.current);
          setIsExpired(true);
          return 0;
        }
        return prevTime - 1;
      });
    }, 1000);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    const arabicMins = mins.toString().replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]).padStart(2, '٠');
    const arabicSecs = secs.toString().replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]).padStart(2, '٠');
    return `${arabicMins}:${arabicSecs}`;
  };

  const formatNumber = (num) => {
    if (num === undefined || num === null) return '٠';
    const formatted = parseFloat(num).toFixed(2);
    return formatted.replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  };

  const formatOTP = (otp) => {
    if (!otp) return '';
    return otp.toString().split('').join(' ');
  };

  const handleCancel = () => {
    Alert.alert(
      'إلغاء الطلب',
      'هل أنت متأكد من رغبتك في إلغاء هذا الطلب؟',
      [
        { text: 'لا', style: 'cancel' },
        { 
          text: 'نعم، إلغاء الطلب', 
          style: 'destructive',
          onPress: performCancel,
        },
      ]
    );
  };

  const performCancel = async () => {
    setIsCancelling(true);
    const result = await cancelFuelRequest(requestData.request_id);
    setIsCancelling(false);

    if (result.success) {
      Alert.alert('تم الإلغاء', result.message, [
        { text: 'حسناً', onPress: () => navigation.navigate('DriverDashboard') },
      ]);
    } else {
      Alert.alert('خطأ', result.message);
    }
  };

  const handleBackToDashboard = () => {
    navigation.navigate('DriverDashboard');
  };

  const getTimerColor = () => {
    if (isExpired) return '#EF4444';
    if (timeLeft <= 60) return '#EF4444';
    if (timeLeft <= 180) return '#F59E0B';
    return '#10B981';
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.successIcon}>
          <Text style={styles.successIconText}>✅</Text>
        </View>

        <Text style={styles.title}>تم إنشاء الطلب بنجاح</Text>
        <Text style={styles.subtitle}>قدم هذا الرمز لموظف المحطة</Text>

        <View style={styles.qrContainer}>
          <Text style={styles.qrLabel}>امسح رمز QR</Text>
          <View style={styles.qrCodeWrapper}>
            <QRCode
              value={generateQRData()}
              size={200}
              backgroundColor="#FFFFFF"
              color="#1E3A8A"
              ecl="M"
            />
          </View>
          <Text style={styles.qrHint}>أو استخدم رمز التحقق أدناه</Text>
        </View>

        <View style={styles.otpContainer}>
          <Text style={styles.otpLabel}>رمز التحقق (OTP)</Text>
          <Text style={styles.otpCode}>{formatOTP(requestData.otp_code)}</Text>
        </View>

        <View style={[styles.timerContainer, { borderColor: getTimerColor() }]}>
          <Text style={styles.timerLabel}>
            {isExpired ? 'انتهت صلاحية الرمز' : 'صالح لمدة'}
          </Text>
          <Text style={[styles.timerValue, { color: getTimerColor() }]}>
            {isExpired ? 'منتهي' : formatTime(timeLeft)}
          </Text>
          {!isExpired && (
            <Text style={styles.timerHint}>دقيقة : ثانية</Text>
          )}
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.detailsTitle}>تفاصيل الطلب</Text>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailValue}>
              {formatNumber(requestData.requested_liters)} لتر
            </Text>
            <Text style={styles.detailLabel}>الكمية</Text>
          </View>

          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailValue}>{requestData.fuel_type}</Text>
            <Text style={styles.detailLabel}>نوع الوقود</Text>
          </View>

          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Text style={[styles.detailValue, styles.costValue]}>
              {formatNumber(requestData.estimated_cost)} ج.م
            </Text>
            <Text style={styles.detailLabel}>التكلفة التقديرية</Text>
          </View>

          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailValue}>#{requestData.request_id}</Text>
            <Text style={styles.detailLabel}>رقم الطلب</Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>ℹ️</Text>
          <Text style={styles.infoText}>
            يرجى إظهار رمز التحقق لموظف المحطة قبل انتهاء الصلاحية
          </Text>
        </View>

        {!isExpired && (
          <TouchableOpacity
            style={[styles.cancelButton, isCancelling && styles.cancelButtonDisabled]}
            onPress={handleCancel}
            disabled={isCancelling}
          >
            {isCancelling ? (
              <ActivityIndicator size="small" color="#EF4444" />
            ) : (
              <Text style={styles.cancelButtonText}>إلغاء الطلب</Text>
            )}
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBackToDashboard}
        >
          <Text style={styles.backButtonText}>العودة للرئيسية</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ECFDF5',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingVertical: 32,
    alignItems: 'center',
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  successIconText: {
    fontSize: 40,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Cairo-Bold',
    color: '#065F46',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: 'Cairo',
    color: '#047857',
    textAlign: 'center',
    marginBottom: 24,
  },
  qrContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    marginBottom: 16,
  },
  qrLabel: {
    fontSize: 16,
    fontFamily: 'Cairo-SemiBold',
    color: '#1E3A8A',
    marginBottom: 16,
  },
  qrCodeWrapper: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  qrHint: {
    fontSize: 12,
    fontFamily: 'Cairo',
    color: '#9CA3AF',
    marginTop: 16,
  },
  otpContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    marginBottom: 20,
  },
  otpLabel: {
    fontSize: 14,
    fontFamily: 'Cairo',
    color: '#6B7280',
    marginBottom: 12,
  },
  otpCode: {
    fontSize: 48,
    fontFamily: 'Cairo-Bold',
    color: '#1E3A8A',
    letterSpacing: 8,
  },
  timerContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    alignItems: 'center',
    borderWidth: 2,
    marginBottom: 24,
  },
  timerLabel: {
    fontSize: 14,
    fontFamily: 'Cairo',
    color: '#6B7280',
    marginBottom: 8,
  },
  timerValue: {
    fontSize: 36,
    fontFamily: 'Cairo-Bold',
  },
  timerHint: {
    fontSize: 12,
    fontFamily: 'Cairo',
    color: '#9CA3AF',
    marginTop: 4,
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  detailsTitle: {
    fontSize: 16,
    fontFamily: 'Cairo-Bold',
    color: '#1F2937',
    textAlign: 'right',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  detailLabel: {
    fontSize: 14,
    fontFamily: 'Cairo',
    color: '#6B7280',
  },
  detailValue: {
    fontSize: 16,
    fontFamily: 'Cairo-SemiBold',
    color: '#1F2937',
  },
  costValue: {
    color: '#10B981',
    fontSize: 18,
    fontFamily: 'Cairo-Bold',
  },
  detailDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
  },
  infoCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 16,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  infoIcon: {
    fontSize: 20,
    marginLeft: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Cairo',
    color: '#1E40AF',
    textAlign: 'right',
  },
  cancelButton: {
    borderWidth: 2,
    borderColor: '#EF4444',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 24,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },
  cancelButtonDisabled: {
    borderColor: '#D1D5DB',
  },
  cancelButtonText: {
    fontSize: 16,
    fontFamily: 'Cairo-Bold',
    color: '#EF4444',
  },
  backButton: {
    backgroundColor: '#1E3A8A',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 24,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  backButtonText: {
    fontSize: 16,
    fontFamily: 'Cairo-Bold',
    color: '#FFFFFF',
  },
});
