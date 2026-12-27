import apiClient from './client';

export const checkActiveRequest = async () => {
  try {
    const response = await apiClient.get('/driver/request/active');
    const data = response.data.data;
    
    return {
      success: true,
      hasActiveRequest: data.has_active_request,
      request: data.request || null,
    };
  } catch (error) {
    let errorMessage = 'حدث خطأ في التحقق من الطلبات النشطة';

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
      hasActiveRequest: false,
    };
  }
};

export const createFuelRequest = async ({ amount, fuel_type_id, latitude, longitude }) => {
  try {
    const response = await apiClient.post('/driver/request', {
      amount,
      fuel_type_id,
      latitude,
      longitude,
    });

    return {
      success: true,
      data: response.data.data,
      message: response.data.message,
    };
  } catch (error) {
    let errorMessage = 'حدث خطأ في إنشاء الطلب';
    let errorData = null;

    if (error.response) {
      if (error.response.status === 401) {
        return { success: false, message: 'انتهت الجلسة', unauthorized: true };
      }
      errorMessage = error.response.data?.message || errorMessage;
      errorData = error.response.data?.data || null;
    } else if (error.request) {
      errorMessage = 'لا يمكن الاتصال بالخادم';
    }

    return {
      success: false,
      message: errorMessage,
      data: errorData,
    };
  }
};

export const getRequestHistory = async () => {
  try {
    const response = await apiClient.get('/driver/request/history');
    return {
      success: true,
      requests: response.data.data.requests || [],
    };
  } catch (error) {
    let errorMessage = 'حدث خطأ في جلب سجل العمليات';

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
      requests: [],
    };
  }
};

export const cancelFuelRequest = async (requestId) => {
  try {
    const response = await apiClient.post(`/driver/request/${requestId}/cancel`);
    return {
      success: true,
      message: response.data.message || 'تم إلغاء الطلب بنجاح',
    };
  } catch (error) {
    let errorMessage = 'حدث خطأ في إلغاء الطلب';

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
    };
  }
};
