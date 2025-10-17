import React, { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, ScrollView } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import api from '../api/client';
import ExerciseWidget from '../widgets/ExerciseWidget';

type Weight = { id: number; value_kg: string | number; occurred_at: string; created_at: string };
type MedicationPlan = { id: number; name: string; status: string };

type WaterSummary = {
  today_total_ml: number;
  goal_ml: number;
  progress_percentage: number;
  entries_count: number;
  goal_achieved: boolean;
  streak_days: number;
};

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

function WaterSummaryWidget() {
  const { data: waterSummary, isLoading: waterLoading, error } = useQuery({
    queryKey: ['water-summary'],
    queryFn: async () => {
      const response = await api.get<WaterSummary>('/water/summary/');
      return response.data;
    },
    retry: (failureCount, err: any) => {
      const status = err?.response?.status;
      if (status === 401) return false;
      return failureCount < 2;
    },
  });

  if (waterLoading) {
    return <ActivityIndicator size="small" />;
  }

  if (error || !waterSummary) {
    return (
      <View>
        <Text style={{ fontSize: 16, fontWeight: '500', color: '#74b9ff', marginBottom: 4 }}>
          Start tracking your hydration
        </Text>
        <Text style={{ fontSize: 14, color: '#666' }}>
          Tap to log your first water intake
        </Text>
      </View>
    );
  }

  // Fix NaN issues by providing safe defaults and use the backend calculated percentage
  const todayTotal = waterSummary.today_total_ml || 0;
  const goalMl = waterSummary.goal_ml || 2000;
  const progressPercentage = Math.round(waterSummary.progress_percentage || 0);
  const entriesCount = waterSummary.entries_count || 0;
  const streakDays = waterSummary.streak_days || 0;
  const goalAchieved = waterSummary.goal_achieved || false;

  // Get appropriate water drop icon based on progress
  const getWaterIcon = () => {
    if (progressPercentage >= 100) return '💧'; // Full drop - goal achieved
    if (progressPercentage >= 75) return '🌊'; // Wave - almost there
    if (progressPercentage >= 50) return '💙'; // Blue heart - halfway
    if (progressPercentage >= 25) return '🔵'; // Blue circle - quarter way
    return '⚪'; // Empty circle - just started
  };

  const getProgressColor = () => {
    if (progressPercentage >= 100) return '#00b894'; // Green - completed
    if (progressPercentage >= 75) return '#0984e3'; // Deep blue - almost there
    if (progressPercentage >= 50) return '#74b9ff'; // Light blue - halfway
    if (progressPercentage >= 25) return '#a29bfe'; // Purple - getting started
    return '#ddd'; // Gray - minimal progress
  };
  
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 20, fontWeight: '600', marginBottom: 4, color: '#74b9ff' }}>
          {todayTotal}ml today
        </Text>
        <Text style={{ fontSize: 14, color: '#666', marginBottom: 2 }}>
          {progressPercentage}% of {goalMl}ml goal
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Text style={{ fontSize: 12, color: '#999' }}>
            {entriesCount} {entriesCount === 1 ? 'entry' : 'entries'}
          </Text>
          {streakDays > 0 && (
            <Text style={{ fontSize: 12, color: '#00b894', fontWeight: '500' }}>
              🔥 {streakDays} day streak
            </Text>
          )}
        </View>
        {waterSummary.goal_achieved && (
          <Text style={{ fontSize: 12, color: '#00b894', fontWeight: '600', marginTop: 2 }}>
            ✓ Goal achieved today!
          </Text>
        )}
      </View>
      
      {/* Water progress icon */}
      <View style={{ alignItems: 'center', marginLeft: 16 }}>
        <View style={{
          width: 60,
          height: 60,
          borderRadius: 30,
          backgroundColor: getProgressColor(),
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 2,
        }}>
          <Text style={{ fontSize: 24 }}>
            {getWaterIcon()}
          </Text>
          <View style={{
            position: 'absolute',
            bottom: -8,
            backgroundColor: '#fff',
            paddingHorizontal: 6,
            paddingVertical: 2,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: getProgressColor(),
          }}>
            <Text style={{ fontSize: 10, fontWeight: '600', color: getProgressColor() }}>
              {progressPercentage}%
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function Home({ navigation }: { navigation: any }) {
  // Get recent weight entries (just the latest 3)
  const { data: weights, isLoading: weightsLoading } = useQuery({
    queryKey: ['weight-recent'],
    queryFn: async () => {
      const response = await api.get('/weight/');
      return (response.data as Weight[]).slice(0, 3);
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
    <ScrollView style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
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

      {/* Widgets */}
      <View style={{ paddingHorizontal: 16, paddingBottom: 32 }}>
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

        {/* Exercise Widget */}
        <ExerciseWidget 
          onPress={() => navigation.navigate('ExerciseTracking')}
        />

        {/* Water Tracking Widget */}
        <WidgetCard 
          title="💧 Water Tracking" 
          onPress={() => navigation.navigate('WaterTracking')}
          showArrow={true}
        >
          <WaterSummaryWidget />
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
            <Text style={{ fontSize: 16, color: '#333' }}>
              {activePlansCount} active / {totalPlansCount} total
            </Text>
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

            <Pressable
              onPress={() => navigation.navigate('AddExercise')}
              style={{
                paddingVertical: 12,
                paddingHorizontal: 16,
                backgroundColor: '#55efc4',
                borderRadius: 8,
                alignItems: 'center'
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '500', fontSize: 16 }}>
                Log Exercise
              </Text>
            </Pressable>
          </View>
        </WidgetCard>
      </View>
    </ScrollView>
  );
}