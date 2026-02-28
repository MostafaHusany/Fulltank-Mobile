import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '../api/client';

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

  useEffect(() => {
    checkStoredAuth();
  }, []);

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
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('userData');
      setToken(null);
      setUser(null);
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
    isAuthenticated: !!token,
    login,
    logout,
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
