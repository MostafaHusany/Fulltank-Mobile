import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';

import LoginScreen from '../screens/auth/LoginScreen';
import DriverDashboard from '../screens/driver/DriverDashboard';
import CreateRequest from '../screens/driver/CreateRequest';
import RequestConfirmation from '../screens/driver/RequestConfirmation';
import HistoryScreen from '../screens/driver/HistoryScreen';
import StationsScreen from '../screens/driver/StationsScreen';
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

  const renderDriverScreens = () => (
    <Stack.Group>
      <Stack.Screen 
        name="DriverDashboard" 
        component={DriverDashboard} 
      />
      <Stack.Screen 
        name="CreateRequest" 
        component={CreateRequest} 
      />
      <Stack.Screen 
        name="RequestConfirmation" 
        component={RequestConfirmation} 
      />
      <Stack.Screen 
        name="HistoryScreen" 
        component={HistoryScreen} 
      />
      <Stack.Screen 
        name="StationsScreen" 
        component={StationsScreen} 
      />
    </Stack.Group>
  );

  const renderWorkerScreens = () => (
    <Stack.Group>
      <Stack.Screen 
        name="WorkerDashboard" 
        component={WorkerDashboard} 
      />
    </Stack.Group>
  );

  const renderAuthScreens = () => (
    <Stack.Group>
      <Stack.Screen 
        name="Login" 
        component={LoginScreen} 
      />
    </Stack.Group>
  );

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_left',
      }}
    >
      {!isAuthenticated 
        ? renderAuthScreens()
        : userCategory === 'driver' 
          ? renderDriverScreens()
          : userCategory === 'worker'
            ? renderWorkerScreens()
            : renderAuthScreens()
      }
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
