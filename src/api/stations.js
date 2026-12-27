import apiClient from './client';

export const getNearbyStations = async ({ lat, lng, radius = 10, fuel_type_id, search, per_page = 15 }) => {
  try {
    const params = { lat, lng, radius, per_page };
    
    if (fuel_type_id) {
      params.fuel_type_id = fuel_type_id;
    }
    if (search) {
      params.search = search;
    }

    const response = await apiClient.get('/driver/nearby-stations', { params });
    
    return {
      success: true,
      stations: response.data.data.stations || [],
      pagination: response.data.data.pagination || null,
      searchParams: response.data.data.search_params || null,
    };
  } catch (error) {
    let errorMessage = 'حدث خطأ في جلب المحطات القريبة';

    if (error.response) {
      if (error.response.status === 401) {
        return { success: false, message: 'انتهت الجلسة', unauthorized: true };
      }
      errorMessage = error.response.data?.message || errorMessage;
    } else if (error.request) {
      errorMessage = 'لا يمكن الاتصال بالخادم';
    }

    return {
      success: false,
      message: errorMessage,
      stations: [],
    };
  }
};
