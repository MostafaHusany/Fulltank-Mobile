import apiClient from './client';

export const getDriverDashboard = async () => {
  try {
    const response = await apiClient.get('/driver/dashboard');
    return {
      success: true,
      data: response.data.data,
    };
  } catch (error) {
    let errorMessage = 'حدث خطأ في جلب البيانات';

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
