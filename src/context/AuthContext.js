import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient, { setLogoutCallback } from '../api/client';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const clearAuthState = useCallback(async () => {
    await AsyncStorage.removeItem('authToken');
    await AsyncStorage.removeItem('userData');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setLogoutCallback(clearAuthState);
    checkStoredAuth();
  }, [clearAuthState]);

  const checkStoredAuth = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('authToken');
      const storedUserData = await AsyncStorage.getItem('userData');

      if (storedToken && storedUserData) {
        setToken(storedToken);
        setUser(JSON.parse(storedUserData));
      }
    } catch (error) {
      console.error('Error checking stored auth:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (username, password) => {
    setIsAuthenticating(true);
    
    try {
      const response = await apiClient.post('/login', {
        username,
        password,
      });

      const { token: authToken, data } = response.data;

      await AsyncStorage.setItem('authToken', authToken);
      await AsyncStorage.setItem('userData', JSON.stringify(data));

      setToken(authToken);
      setUser(data);

      return {
        success: true,
        category: data.category,
        message: response.data.message || 'تم تسجيل الدخول بنجاح',
      };
    } catch (error) {
      let errorMessage = 'حدث خطأ في الاتصال بالخادم';

      if (error.response) {
        if (error.response.status === 401) {
          errorMessage = error.response.data?.message || 'بيانات الدخول غير صحيحة';
        } else if (error.response.status === 422) {
          errorMessage = error.response.data?.message || 'يرجى التحقق من البيانات المدخلة';
        } else if (error.response.status === 500) {
          errorMessage = 'خطأ في الخادم، يرجى المحاولة لاحقاً';
        } else {
          errorMessage = error.response.data?.message || errorMessage;
        }
      } else if (error.request) {
        errorMessage = 'لا يمكن الاتصال بالخادم، تحقق من اتصال الإنترنت';
      }

      return {
        success: false,
        message: errorMessage,
      };
    } finally {
      setIsAuthenticating(false);
    }
  };

  const logout = async () => {
    try {
      await apiClient.post('/logout');
    } catch (error) {
      console.error('Logout API error:', error);
    } finally {
      await clearAuthState();
    }
  };

  const fetchProfile = async () => {
    try {
      const response = await apiClient.get('/profile');
      const userData = response.data.data;

      await AsyncStorage.setItem('userData', JSON.stringify(userData));
      setUser(userData);

      return {
        success: true,
        data: userData,
      };
    } catch (error) {
      let errorMessage = 'حدث خطأ في جلب البيانات';

      if (error.response) {
        if (error.response.status === 401) {
          return { success: false, message: 'انتهت الجلسة' };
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

  const refreshProfile = async () => {
    setIsRefreshing(true);
    try {
      const response = await apiClient.get('/profile/refresh');
      const userData = response.data.data;

      await AsyncStorage.setItem('userData', JSON.stringify(userData));
      setUser(userData);

      return {
        success: true,
        data: userData,
        message: 'تم تحديث البيانات بنجاح',
      };
    } catch (error) {
      let errorMessage = 'حدث خطأ في تحديث البيانات';

      if (error.response) {
        if (error.response.status === 401) {
          return { success: false, message: 'انتهت الجلسة' };
        }
        errorMessage = error.response.data?.message || errorMessage;
      } else if (error.request) {
        errorMessage = 'لا يمكن الاتصال بالخادم';
      }

      return {
        success: false,
        message: errorMessage,
      };
    } finally {
      setIsRefreshing(false);
    }
  };

  const getUserCategory = () => {
    return user?.category || null;
  };

  const getDriverInfo = () => {
    if (user?.category !== 'driver') return null;
    return {
      name: user.name,
      monthlyQuota: user.monthly_quota,
      remainingQuota: user.remaining_quota,
      vehicle: user.vehicle,
    };
  };

  const getWorkerInfo = () => {
    if (user?.category !== 'worker') return null;
    return {
      name: user.name,
      station: user.station,
    };
  };

  const value = {
    user,
    token,
    isLoading,
    isAuthenticating,
    isRefreshing,
    isAuthenticated: !!token,
    login,
    logout,
    fetchProfile,
    refreshProfile,
    getUserCategory,
    getDriverInfo,
    getWorkerInfo,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
