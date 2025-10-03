import React, { useState } from 'react';
type UserProfile = {
  id?: number;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string;
  gender: string;
  height_cm: number | null;
  current_weight_kg: number | null;
  mobile_number: string;
  contact_preference: string;
  full_name?: string;
  age?: number;
  bmi?: number;
};
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import api from '../api/client';

type Weight = { id: number; value_kg: string | number; occurred_at: string; created_at: string };
type MedicationPlan = { id: number; name: string; status: string };

interface WidgetCardProps {
  title: string;
  children: React.ReactNode;
  onPress?: () => void;
  showArrow?: boolean;
}

function WidgetCard({ title, children, onPress, showArrow = false }: WidgetCardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor: '#fff',
        marginBottom: 16,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <Text style={{ fontSize: 18, fontWeight: '600', color: '#333' }}>{title}</Text>
        {showArrow && (
          <Text style={{ fontSize: 18, color: '#74b9ff' }}>→</Text>
        )}
      </View>
      {children}
    </Pressable>
  );
}

export default function Home({ navigation }: { navigation: any }) {
  // Get recent weight entries (just the latest 3)
  const { data: weights, isLoading: weightsLoading } = useQuery({
    queryKey: ['weight-recent'],
    queryFn: async () => {
      const response = await api.get('/weight/');
      return (response.data as Weight[]).slice(0, 3); // Only get recent 3
    },
  });

  // Get medication plans summary
  const { data: plans, isLoading: plansLoading } = useQuery({
    queryKey: ['medication-plans-summary'],
    queryFn: async () => {
      const response = await api.get('/meds/plans/');
      return response.data as MedicationPlan[];
    },
    retry: (failureCount, err: any) => {
      const status = err?.response?.status;
      if (status === 401) return false;
      return failureCount < 2;
    },
  });

  const activePlansCount = plans?.filter(plan => plan.status === 'active').length || 0;
  const totalPlansCount = plans?.length || 0;

  return (
    <View style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      {/* Header */}
      <View style={{ padding: 16, paddingTop: 20 }}>
        <Text style={{ fontSize: 24, fontWeight: '700', color: '#333' }}>Health Dashboard</Text>
        <Text style={{ fontSize: 16, color: '#666', marginTop: 4 }}>
          {new Date().toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}
        </Text>
      </View>
      {/* Admin Access Button */}
      <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
        <Pressable
          onPress={() => navigation.navigate('AdminDashboard')}
          style={{ padding: 16, backgroundColor: '#6c5ce7', borderRadius: 8, alignItems: 'center', marginBottom: 12 }}
        >
          <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>Admin Dashboard</Text>
        </Pressable>
      </View>
      {/* Widgets */}
      <View style={{ paddingHorizontal: 16 }}>
        {/* Weight Widget */}
        <WidgetCard 
          title="Weight Tracking" 
          onPress={() => navigation.navigate('WeightTracking')}
          showArrow={true}
        >
          {weightsLoading ? (
            <ActivityIndicator size="small" />
          ) : weights && weights.length > 0 ? (
            <>
              <Text style={{ fontSize: 20, fontWeight: '600', marginBottom: 6, color: '#2d5a2d' }}>
                {weights[0].value_kg} kg
              </Text>
              <Text style={{ fontSize: 14, color: '#666' }}>
                Latest entry • Tap to view progress
              </Text>
              {weights.length > 1 && (
                <Text style={{ fontSize: 12, color: '#999', marginTop: 2 }}>
                  Previous: {weights.slice(1, 3).map(w => `${w.value_kg}kg`).join(', ')}
                </Text>
              )}
            </>
          ) : (
            <View>
              <Text style={{ fontSize: 16, fontWeight: '500', color: '#74b9ff', marginBottom: 4 }}>
                Start tracking your progress
              </Text>
              <Text style={{ fontSize: 14, color: '#666' }}>
                Tap to add your first weight entry
              </Text>
            </View>
          )}
        </WidgetCard>
        {/* Personal Info Widget */}
        <WidgetCard 
          title="Personal Information" 
          onPress={() => navigation.navigate('PersonalInfo')}
          showArrow={true}
        >
          <View>
            <Text style={{ fontSize: 14, color: '#666' }}>
              Set up your health profile
            </Text>
          </View>
        </WidgetCard>
        {/* Treatments Widget */}
        <WidgetCard 
          title="Treatment Plans" 
          onPress={() => navigation.navigate('TreatmentPlans')}
          showArrow={true}
        >
          {plansLoading ? (
            <ActivityIndicator size="small" />
          ) : plans && plans.length > 0 ? (
            <Text style={{ fontSize: 16, color: '#333' }}>{activePlansCount} active / {totalPlansCount} total</Text>
          ) : (
            <Text style={{ fontSize: 14, color: '#666' }}>No treatment plans yet</Text>
          )}
        </WidgetCard>
        {/* Quick Actions Widget */}
        <WidgetCard title="Quick Actions">
          <View style={{ gap: 8 }}>
            <Pressable
              onPress={() => navigation.navigate('Onboarding')}
              style={{
                paddingVertical: 12,
                paddingHorizontal: 16,
                backgroundColor: '#74b9ff',
                borderRadius: 8,
                alignItems: 'center'
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '500', fontSize: 16 }}>
                Add New Treatment Plan
              </Text>
            </Pressable>
          </View>
        </WidgetCard>
      </View>
    </View>
  );
}