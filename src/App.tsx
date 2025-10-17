import React, { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Home from "./screens/Home";
import Login from "./screens/Login";
import Onboarding from "./screens/Onboarding";
import TreatmentPlans from "./screens/TreatmentPlans";
import PersonalInfo from "./screens/PersonalInfo";
import WeightTracking from "./screens/WeightTracking";
import MedicationDetail from "./screens/MedicationDetail";
import AdminDashboard from "./screens/AdminDashboard";
import AdminTreatments from "./screens/AdminTreatments";
import AdminAddTreatment from "./screens/AdminAddTreatment";
import AdminProducts from "./screens/AdminProducts";
import AdminAddProduct from "./screens/AdminAddProduct";
import WaterTracking from "./screens/WaterTracking";
import ExerciseTracking from "./screens/ExerciseTracking";
import { AddExercise } from "./screens/AddExercise";
import { auth } from "./api/client";
import api from "./api/client";
import { ActivityIndicator, View } from "react-native";
import ExerciseGoals from "./screens/ExerciseGoals";

const Stack = createNativeStackNavigator();
const queryClient = new QueryClient();

export default function App() {
  const [ready, setReady] = useState(false);
  const [initialRoute, setInitialRoute] = useState<'Login' | 'Home'>("Login");
  
  useEffect(() => {
    (async () => {
      await auth.bootstrap();
      const token = auth.getAccess();
      console.log("[DEBUG] Restored token:", token);
      
      // Try to validate token using /profile/
      try {
        const res = await api.get("/profile/");
        console.log("[DEBUG] /profile/ response:", res?.data);
        if (res?.data) {
          setInitialRoute("Home");
        } else {
          setInitialRoute("Login");
        }
      } catch (err) {
        console.log("[DEBUG] /profile/ error:", err?.response?.data || err?.message);
        setInitialRoute("Login");
      }
      setReady(true);
    })();
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <NavigationContainer>
        <Stack.Navigator 
          screenOptions={{ headerShown: true }} 
          initialRouteName={initialRoute}
        >
          {/* Auth */}
          <Stack.Screen 
            name="Login" 
            component={Login} 
            options={{ headerShown: false }} 
          />
          
          {/* Main */}
          <Stack.Screen 
            name="Home" 
            component={Home} 
            options={{ headerShown: false }} 
          />
          
          {/* Onboarding & Treatment */}
          <Stack.Screen 
            name="Onboarding" 
            component={Onboarding} 
            options={{ 
              title: "Setup Treatment Plan", 
              headerBackTitle: "Back" 
            }} 
          />
          <Stack.Screen 
            name="TreatmentPlans" 
            component={TreatmentPlans} 
            options={{ 
              title: "Treatment Plans", 
              headerBackTitle: "Home" 
            }} 
          />
          <Stack.Screen 
            name="MedicationDetail" 
            component={MedicationDetail} 
            options={{ title: "Medication Detail" }} 
          />
          
          {/* Profile */}
          <Stack.Screen 
            name="PersonalInfo" 
            component={PersonalInfo} 
            options={{ 
              title: "Personal Information", 
              headerBackTitle: "Home" 
            }} 
          />
          
          {/* Health Tracking */}
          <Stack.Screen 
            name="WeightTracking" 
            component={WeightTracking} 
            options={{ 
              title: "Weight Tracking", 
              headerBackTitle: "Home", 
              headerStyle: { backgroundColor: '#f8f9fa' }, 
              headerTitleStyle: { fontWeight: '700', color: '#333' } 
            }} 
          />
          <Stack.Screen 
            name="WaterTracking" 
            component={WaterTracking}
            options={{ 
              title: "Water Tracking",
              headerBackTitle: "Home"
            }}
          />
          <Stack.Screen 
            name="ExerciseTracking" 
            component={ExerciseTracking}
            options={{ 
              title: "Exercise Tracking",
              headerBackTitle: "Home",
              headerStyle: { backgroundColor: '#f8f9fa' }, 
              headerTitleStyle: { fontWeight: '700', color: '#333' }
            }}
          />
          <Stack.Screen 
            name="AddExercise" 
            component={AddExercise}
            options={{ 
              title: "Log Exercise",
              headerBackTitle: "Back"
            }}
          />
          
          {/* Admin */}
          <Stack.Screen 
            name="AdminDashboard" 
            component={AdminDashboard} 
            options={{ title: "Admin Dashboard" }} 
          />
          <Stack.Screen 
            name="AdminTreatments" 
            component={AdminTreatments} 
            options={{ title: "Manage Treatments" }} 
          />
          <Stack.Screen 
            name="AdminAddTreatment" 
            component={AdminAddTreatment} 
            options={{ title: "Add Treatment" }} 
          />
          <Stack.Screen 
            name="AdminEditTreatment" 
            component={AdminAddTreatment} 
            options={{ title: "Edit Treatment" }} 
          />
          <Stack.Screen 
            name="AdminProducts" 
            component={AdminProducts} 
            options={{ title: "Manage Medications" }} 
          />
          <Stack.Screen 
            name="AdminAddProduct" 
            component={AdminAddProduct} 
            options={{ title: "Add Medication" }} 
          />
          <Stack.Screen 
            name="AdminEditProduct" 
            component={AdminAddProduct} 
            options={{ title: "Edit Medication" }} 
          />
          <Stack.Screen 
  name="ExerciseGoals" 
  component={ExerciseGoals}
  options={{ 
    title: "Exercise Goals",
    headerBackTitle: "Back"
  }}
/>
        </Stack.Navigator>
      </NavigationContainer>
    </QueryClientProvider>
  );
}