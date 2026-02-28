import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';

import LoginScreen from '../screens/auth/LoginScreen';
import DriverDashboard from '../screens/driver/DriverDashboard';
import WorkerDashboard from '../screens/worker/WorkerDashboard';

const Stack = createNativeStackNavigator();

function LoadingScreen() {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#1E3A8A" />
    </View>
  );
}

export default function AppNavigator() {
  const { isLoading, isAuthenticated, getUserCategory } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  const userCategory = getUserCategory();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_left',
      }}
    >
      {!isAuthenticated ? (
        <Stack.Screen 
          name="Login" 
          component={LoginScreen} 
        />
      ) : userCategory === 'driver' ? (
        <Stack.Screen 
          name="DriverDashboard" 
          component={DriverDashboard} 
        />
      ) : userCategory === 'worker' ? (
        <Stack.Screen 
          name="WorkerDashboard" 
          component={WorkerDashboard} 
        />
      ) : (
        <Stack.Screen 
          name="Login" 
          component={LoginScreen} 
        />
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
});
