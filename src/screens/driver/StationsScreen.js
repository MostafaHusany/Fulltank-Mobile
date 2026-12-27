import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Linking,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { getNearbyStations } from '../../api/stations';

const RADIUS_OPTIONS = [
  { label: '٥ كم', value: 5 },
  { label: '١٠ كم', value: 10 },
  { label: '٢٠ كم', value: 20 },
];

const toArabicNumerals = (num) => {
  return num.toString().replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
};

const formatDistance = (distance) => {
  if (!distance) return '';
  
  const value = distance.value;
  if (value >= 1000) {
    const km = (value / 1000).toFixed(1);
    return `${toArabicNumerals(km)} كم`;
  }
  return `${toArabicNumerals(value)} م`;
};

const formatPrice = (price) => {
  if (price === undefined || price === null) return '٠';
  const formatted = parseFloat(price).toFixed(2);
  return formatted.replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
};

function StationCard({ station, onNavigate, onCall }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.distanceBadge}>
          <Text style={styles.distanceIcon}>📍</Text>
          <Text style={styles.distanceText}>{formatDistance(station.distance)}</Text>
        </View>
        <Text style={styles.stationName}>{station.name}</Text>
      </View>

      <View style={styles.addressContainer}>
        <Text style={styles.addressIcon}>🏠</Text>
        <View style={styles.addressTextContainer}>
          <Text style={styles.addressMain}>
            {station.district}، {station.governorate}
          </Text>
          <Text style={styles.addressDetail}>{station.address}</Text>
          {station.nearby_landmarks && (
            <Text style={styles.landmarks}>{station.nearby_landmarks}</Text>
          )}
        </View>
      </View>

      <View style={styles.fuelTypesContainer}>
        <Text style={styles.fuelTypesLabel}>أنواع الوقود المتوفرة:</Text>
        <View style={styles.fuelChips}>
          {station.fuel_types?.map((fuel) => (
            <View key={fuel.id} style={styles.fuelChip}>
              <Text style={styles.fuelChipName}>{fuel.name}</Text>
              <Text style={styles.fuelChipPrice}>{formatPrice(fuel.price_per_liter)} ج.م</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.actionsContainer}>
        {(station.contact?.phone_1 || station.contact?.phone_2) && (
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => onCall(station.contact.phone_1 || station.contact.phone_2)}
          >
            <Text style={styles.actionIcon}>📞</Text>
            <Text style={styles.actionText}>اتصال</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity 
          style={[styles.actionButton, styles.navigateButton]}
          onPress={() => onNavigate(station)}
        >
          <Text style={styles.actionIcon}>🧭</Text>
          <Text style={[styles.actionText, styles.navigateText]}>الذهاب للمحطة</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function LoadingState() {
  return (
    <View style={styles.centerContainer}>
      <ActivityIndicator size="large" color="#1E3A8A" />
      <Text style={styles.loadingText}>جاري البحث عن المحطات القريبة...</Text>
      <Text style={styles.loadingSubtext}>يرجى الانتظار</Text>
    </View>
  );
}

function LocationErrorState({ onRetry }) {
  return (
    <View style={styles.centerContainer}>
      <Text style={styles.emptyIcon}>📍</Text>
      <Text style={styles.emptyTitle}>تعذر تحديد الموقع</Text>
      <Text style={styles.emptySubtitle}>
        يرجى تفعيل خدمة الموقع والسماح للتطبيق بالوصول إلى موقعك
      </Text>
      <TouchableOpacity style={styles.retryButton} onPress={onRetry}>
        <Text style={styles.retryButtonText}>إعادة المحاولة</Text>
      </TouchableOpacity>
    </View>
  );
}

function EmptyState({ radius }) {
  return (
    <View style={styles.centerContainer}>
      <Text style={styles.emptyIcon}>⛽</Text>
      <Text style={styles.emptyTitle}>لا توجد محطات قريبة</Text>
      <Text style={styles.emptySubtitle}>
        لا توجد محطات في نطاق {toArabicNumerals(radius)} كم من موقعك الحالي
      </Text>
    </View>
  );
}

export default function StationsScreen({ navigation }) {
  const [stations, setStations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [location, setLocation] = useState(null);
  const [locationError, setLocationError] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRadius, setSelectedRadius] = useState(10);
  const [isSearching, setIsSearching] = useState(false);

  const requestLocation = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationError(true);
        setIsLoading(false);
        return null;
      }

      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      
      setLocation(currentLocation.coords);
      setLocationError(false);
      return currentLocation.coords;
    } catch (error) {
      setLocationError(true);
      setIsLoading(false);
      return null;
    }
  }, []);

  const fetchStations = useCallback(async (coords, radius, search = '') => {
    if (!coords) return;
    
    setIsSearching(true);
    
    const result = await getNearbyStations({
      lat: coords.latitude,
      lng: coords.longitude,
      radius: radius,
      search: search || undefined,
    });
    
    if (result.success) {
      setStations(result.stations);
    } else if (!result.unauthorized) {
      Alert.alert('خطأ', result.message);
    }
    
    setIsLoading(false);
    setIsRefreshing(false);
    setIsSearching(false);
  }, []);

  useEffect(() => {
    const initialize = async () => {
      const coords = await requestLocation();
      if (coords) {
        await fetchStations(coords, selectedRadius);
      }
    };
    initialize();
  }, []);

  useEffect(() => {
    if (location) {
      const timeoutId = setTimeout(() => {
        fetchStations(location, selectedRadius, searchQuery);
      }, 500);
      return () => clearTimeout(timeoutId);
    }
  }, [searchQuery, selectedRadius]);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    const coords = await requestLocation();
    if (coords) {
      await fetchStations(coords, selectedRadius, searchQuery);
    } else {
      setIsRefreshing(false);
    }
  }, [selectedRadius, searchQuery, requestLocation, fetchStations]);

  const handleRetry = useCallback(async () => {
    setIsLoading(true);
    setLocationError(false);
    const coords = await requestLocation();
    if (coords) {
      await fetchStations(coords, selectedRadius);
    }
  }, [selectedRadius, requestLocation, fetchStations]);

  const handleNavigate = useCallback((station) => {
    const { latitude, longitude } = station.location;
    const label = encodeURIComponent(station.name);
    
    const url = Platform.select({
      ios: `maps://app?daddr=${latitude},${longitude}&q=${label}`,
      android: `google.navigation:q=${latitude},${longitude}`,
    });
    
    const fallbackUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&destination_place_id=${label}`;
    
    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) {
          Linking.openURL(url);
        } else {
          Linking.openURL(fallbackUrl);
        }
      })
      .catch(() => Linking.openURL(fallbackUrl));
  }, []);

  const handleCall = useCallback((phoneNumber) => {
    const url = `tel:${phoneNumber}`;
    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) {
          Linking.openURL(url);
        } else {
          Alert.alert('خطأ', 'لا يمكن إجراء المكالمة');
        }
      });
  }, []);

  const handleGoBack = () => {
    navigation.goBack();
  };

  const renderItem = ({ item }) => (
    <StationCard 
      station={item} 
      onNavigate={handleNavigate}
      onCall={handleCall}
    />
  );

  const keyExtractor = (item) => item.id.toString();

  if (isLoading && !isRefreshing) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
            <Text style={styles.backIcon}>→</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>المحطات القريبة</Text>
          <View style={styles.headerSpacer} />
        </View>
        <LoadingState />
      </SafeAreaView>
    );
  }

  const handleRefreshButton = () => {
    onRefresh();
  };

  if (locationError) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
            <Text style={styles.backIcon}>→</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>المحطات القريبة</Text>
          <View style={styles.headerSpacer} />
        </View>
        <LocationErrorState onRetry={handleRetry} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
          <Text style={styles.backIcon}>→</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>المحطات القريبة</Text>
        <TouchableOpacity 
          onPress={handleRefreshButton} 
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

      <View style={styles.filtersContainer}>
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="ابحث عن محطة..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            textAlign="right"
          />
          {isSearching && (
            <ActivityIndicator size="small" color="#1E3A8A" style={styles.searchSpinner} />
          )}
        </View>

        <View style={styles.radiusContainer}>
          <Text style={styles.radiusLabel}>نطاق البحث:</Text>
          <View style={styles.radiusOptions}>
            {RADIUS_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.radiusOption,
                  selectedRadius === option.value && styles.radiusOptionSelected,
                ]}
                onPress={() => setSelectedRadius(option.value)}
              >
                <Text style={[
                  styles.radiusOptionText,
                  selectedRadius === option.value && styles.radiusOptionTextSelected,
                ]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      <FlatList
        data={stations}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={[
          styles.listContainer,
          stations.length === 0 && styles.emptyListContainer
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<EmptyState radius={selectedRadius} />}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={['#1E3A8A']}
            tintColor="#1E3A8A"
          />
        }
      />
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
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  refreshIcon: {
    fontSize: 18,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'Cairo-Bold',
    color: '#FFFFFF',
  },
  headerSpacer: {
    width: 40,
  },
  filtersContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: 'Cairo',
    color: '#1F2937',
  },
  searchSpinner: {
    marginLeft: 8,
  },
  radiusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  radiusLabel: {
    fontSize: 14,
    fontFamily: 'Cairo-SemiBold',
    color: '#374151',
  },
  radiusOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  radiusOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  radiusOptionSelected: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },
  radiusOptionText: {
    fontSize: 14,
    fontFamily: 'Cairo-SemiBold',
    color: '#6B7280',
  },
  radiusOptionTextSelected: {
    color: '#FFFFFF',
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
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  stationName: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Cairo-Bold',
    color: '#1F2937',
    textAlign: 'right',
    marginLeft: 12,
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  distanceIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  distanceText: {
    fontSize: 12,
    fontFamily: 'Cairo-SemiBold',
    color: '#1E40AF',
  },
  addressContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  addressIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  addressTextContainer: {
    flex: 1,
  },
  addressMain: {
    fontSize: 14,
    fontFamily: 'Cairo-SemiBold',
    color: '#374151',
    textAlign: 'right',
  },
  addressDetail: {
    fontSize: 13,
    fontFamily: 'Cairo',
    color: '#6B7280',
    textAlign: 'right',
  },
  landmarks: {
    fontSize: 12,
    fontFamily: 'Cairo',
    color: '#9CA3AF',
    textAlign: 'right',
    marginTop: 4,
  },
  fuelTypesContainer: {
    marginBottom: 12,
  },
  fuelTypesLabel: {
    fontSize: 13,
    fontFamily: 'Cairo-SemiBold',
    color: '#374151',
    textAlign: 'right',
    marginBottom: 8,
  },
  fuelChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'flex-end',
  },
  fuelChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  fuelChipName: {
    fontSize: 12,
    fontFamily: 'Cairo-SemiBold',
    color: '#065F46',
    marginLeft: 6,
  },
  fuelChipPrice: {
    fontSize: 12,
    fontFamily: 'Cairo-Bold',
    color: '#10B981',
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  navigateButton: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
    flex: 2,
  },
  actionIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  actionText: {
    fontSize: 14,
    fontFamily: 'Cairo-SemiBold',
    color: '#374151',
  },
  navigateText: {
    color: '#FFFFFF',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 18,
    fontFamily: 'Cairo-SemiBold',
    color: '#1F2937',
    textAlign: 'center',
  },
  loadingSubtext: {
    marginTop: 8,
    fontSize: 14,
    fontFamily: 'Cairo',
    color: '#6B7280',
    textAlign: 'center',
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
  retryButton: {
    marginTop: 24,
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    fontSize: 16,
    fontFamily: 'Cairo-Bold',
    color: '#FFFFFF',
  },
});
