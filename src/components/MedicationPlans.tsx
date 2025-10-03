import React, { useState } from 'react';
import { View, Text, FlatList, Pressable, Alert, ActivityIndicator } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';

type MedicationPlan = {
  id: number;
  name: string;
  route: string;
  dose_amount: string;
  dose_unit: string;
  schedule_type: string;
  interval_days: number;
  time_of_day: string;
  start_date: string;
  end_date?: string;
  status: string;
  notes: string;
  created_at: string;
  updated_at: string;
};

interface MedicationPlansProps {
  navigation: any;
}

export default function MedicationPlans({ navigation }: MedicationPlansProps) {
  const queryClient = useQueryClient();
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const { data: plans, isLoading, error, refetch } = useQuery({
    queryKey: ['medication-plans'],
    queryFn: async () => {
      try {
        console.log('Fetching medication plans...');
        const response = await api.get<MedicationPlan[]>('/meds/plans/');
        console.log('Plans response:', response.data);
        return response.data;
      } catch (err) {
        console.error('Error fetching plans:', err);
        throw err;
      }
    },
    retry: (failureCount, err: any) => {
      const status = err?.response?.status;
      if (status === 401) return false;
      return failureCount < 2;
    },
  });

  const togglePlanStatus = async (planId: number, currentStatus: string) => {
    try {
      setActionLoading(planId);
      const newStatus = currentStatus === 'active' ? 'paused' : 'active';
      
      await api.patch(`/meds/plans/${planId}/`, {
        status: newStatus
      });
      
      await refetch();
      
      Alert.alert(
        'Success', 
        `Plan ${newStatus === 'active' ? 'activated' : 'paused'} successfully`
      );
    } catch (error: any) {
      Alert.alert('Error', 'Failed to update plan status');
      console.error(error);
    } finally {
      setActionLoading(null);
    }
  };

  const deletePlan = async (planId: number, planName: string) => {
    Alert.alert(
      'Delete Plan',
      `Are you sure you want to delete "${planName}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionLoading(planId);
              await api.delete(`/meds/plans/${planId}/`);
              await refetch();
              Alert.alert('Success', 'Plan deleted successfully');
            } catch (error: any) {
              Alert.alert('Error', 'Failed to delete plan');
              console.error(error);
            } finally {
              setActionLoading(null);
            }
          }
        }
      ]
    );
  };

  const formatTime = (timeString: string) => {
    try {
      const time = new Date(`2000-01-01T${timeString}`);
      return time.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return timeString;
    }
  };

  const getFrequencyText = (intervalDays: number, scheduleType: string) => {
    if (scheduleType === 'prn') return 'As needed';
    if (intervalDays === 1) return 'Daily';
    if (intervalDays === 7) return 'Weekly';
    if (intervalDays === 14) return 'Bi-weekly';
    if (intervalDays === 30) return 'Monthly';
    return `Every ${intervalDays} days`;
  };

  const renderPlan = ({ item }: { item: MedicationPlan }) => {
    const isLoading = actionLoading === item.id;

    return (
      <View style={{
        backgroundColor: '#fff',
        marginBottom: 12,
        padding: 16,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        opacity: item.status === 'paused' ? 0.6 : 1
      }}>
        {/* Plan Header */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 4 }}>
              {item.name}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 12,
                backgroundColor: item.status === 'active' ? '#e8f5e8' : '#fff3cd'
              }}>
                <Text style={{
                  fontSize: 12,
                  fontWeight: '500',
                  color: item.status === 'active' ? '#2d5a2d' : '#856404'
                }}>
                  {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Plan Details */}
        <View style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 14, color: '#666', marginBottom: 2 }}>
            <Text style={{ fontWeight: '500' }}>Dose:</Text> {item.dose_amount} {item.dose_unit}
          </Text>
          <Text style={{ fontSize: 14, color: '#666', marginBottom: 2 }}>
            <Text style={{ fontWeight: '500' }}>Frequency:</Text> {getFrequencyText(item.interval_days, item.schedule_type)}
          </Text>
          <Text style={{ fontSize: 14, color: '#666', marginBottom: 2 }}>
            <Text style={{ fontWeight: '500' }}>Time:</Text> {formatTime(item.time_of_day)}
          </Text>
          {item.notes && (
            <Text style={{ fontSize: 14, color: '#666', marginTop: 4, fontStyle: 'italic' }}>
              {item.notes}
            </Text>
          )}
        </View>

        {/* Action Buttons */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={() => togglePlanStatus(item.id, item.status)}
            disabled={isLoading}
            style={{
              flex: 1,
              paddingVertical: 8,
              paddingHorizontal: 12,
              borderRadius: 6,
              backgroundColor: item.status === 'active' ? '#ffeaa7' : '#74b9ff',
              alignItems: 'center'
            }}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={{ color: '#fff', fontWeight: '500' }}>
                {item.status === 'active' ? 'Pause' : 'Resume'}
              </Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => {
              console.log('Delete button pressed for plan:', item.id, item.name);
              console.log('isLoading:', isLoading);
              console.log('actionLoading:', actionLoading);
              deletePlan(item.id, item.name);
            }}
            disabled={isLoading}
            style={{
              paddingVertical: 8,
              paddingHorizontal: 12,
              borderRadius: 6,
              backgroundColor: isLoading ? '#ccc' : '#ff7675',
              alignItems: 'center'
            }}
          >
            <Text style={{ color: '#fff', fontWeight: '500' }}>
              {isLoading ? 'Loading...' : 'Delete'}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={{ padding: 16, alignItems: 'center' }}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 8, color: '#666' }}>Loading your medication plans...</Text>
      </View>
    );
  }

  if (error) {
    console.log('Query error:', error);
    return (
      <View style={{ padding: 16, alignItems: 'center' }}>
        <Text style={{ color: '#ff7675', marginBottom: 12 }}>Failed to load medication plans</Text>
        <Text style={{ color: '#666', marginBottom: 12, fontSize: 12 }}>
          {error instanceof Error ? error.message : 'Unknown error'}
        </Text>
        <Pressable
          onPress={() => refetch()}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 16,
            backgroundColor: '#74b9ff',
            borderRadius: 6
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '500' }}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {/* Header */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, paddingBottom: 8 }}>
        <Text style={{ fontSize: 18, fontWeight: '600' }}>My Medication Plans</Text>
        <Pressable
          onPress={() => navigation.navigate('Onboarding')}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 12,
            backgroundColor: '#74b9ff',
            borderRadius: 6
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '500' }}>Add More</Text>
        </Pressable>
      </View>

      {/* Plans List */}
      {!plans || plans.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 }}>
          <Text style={{ fontSize: 16, color: '#666', textAlign: 'center', marginBottom: 16 }}>
            No medication plans yet
          </Text>
          <Pressable
            onPress={() => navigation.navigate('Onboarding')}
            style={{
              paddingVertical: 12,
              paddingHorizontal: 24,
              backgroundColor: '#74b9ff',
              borderRadius: 8
            }}
          >
            <Text style={{ color: '#fff', fontWeight: '500', fontSize: 16 }}>
              Create Your First Plan
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={plans}
          renderItem={renderPlan}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ padding: 16, paddingTop: 8 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}