import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import RoundsListScreen from '../RoundsListScreen';
import ScorecardDetailScreen from '../ScorecardDetailScreen';

const Stack = createNativeStackNavigator();

const App = () => {
  return (
      <Stack.Navigator>
        <Stack.Screen
          name="RoundsList"
          component={RoundsListScreen}
          // --- UPDATED: Hide the default header for this screen ---
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ScorecardDetail"
          component={ScorecardDetailScreen}
          options={{ title: 'Scorecard Details' }}
        />
      </Stack.Navigator>
  );
};

export default App;