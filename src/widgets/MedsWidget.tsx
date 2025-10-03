import React, { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, Alert } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';

type Event = { 
  id: number; 
  scheduled_at: string; 
  plan: number;
  status: string;
  taken_at?: string;
};

type MedicationPlan = {
  id: number;
  name: string;
  dose_amount: string;
  dose_unit: string;
};

export default function MedsWidget() {
  const queryClient = useQueryClient();
  const [takingDose, setTakingDose] = useState<number | null>(null);

  const { data: upcoming, isLoading } = useQuery({
    queryKey: ['meds-upcoming'],
    queryFn: async () => (await api.get<Event[]>('/meds/upcoming/?limit=3')).data,
    retry: (failureCount, err: any) => {
      const status = err?.response?.status;
      if (status === 401) return false;
      return failureCount < 2;
    },
  });

  const { data: plans } = useQuery({
    queryKey: ['medication-plans-summary'],
    queryFn: async () => {
      const response = await api.get('/meds/plans/');
      return response.data as MedicationPlan[];
    },
  });

  const markTaken = async (eventId: number) => {
    try {
      setTakingDose(eventId);
      await api.post('/meds/mark-taken/', { event_id: eventId });
      await queryClient.invalidateQueries({ queryKey: ['meds-upcoming'] });
      Alert.alert('Success! 🎉', 'Dose marked as taken');
    } catch (error) {
      Alert.alert('Error', 'Failed to mark dose as taken');
    } finally {
      setTakingDose(null);
    }
  };

  const getPlanName = (planId: number) => {
    return plans?.find(p => p.id === planId)?.name || 'Medication';
  };

  const getTimeUntil = (scheduledAt: string) => {
    const now = new Date();
    const scheduled = new Date(scheduledAt);
    const diffMs = scheduled.getTime() - now.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 0) return 'Overdue';
    if (diffMins < 60) return `in ${diffMins}m`;
    if (diffHours < 24) return `in ${diffHours}h`;
    return `in ${diffDays}d`;
  };

  const isOverdue = (scheduledAt: string) => {
    return new Date(scheduledAt) < new Date();
  };

  if (isLoading) {
    return (
      <View style={{
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        alignItems: 'center'
      }}>
        <ActivityIndicator color="#74b9ff" />
        <Text style={{ marginTop: 8, color: '#666', fontSize: 14 }}>
          Loading medications...
        </Text>
      </View>
    );
  }

  if (!upcoming || upcoming.length === 0) {
    return (
      <View style={{
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        alignItems: 'center'
      }}>
        <Text style={{ fontSize: 32, marginBottom: 8 }}>✅</Text>
        <Text style={{ fontSize: 16, fontWeight: '600', color: '#00b894', marginBottom: 4 }}>
          All caught up!
        </Text>
        <Text style={{ fontSize: 14, color: '#666', textAlign: 'center' }}>
          No upcoming doses scheduled
        </Text>
      </View>
    );
  }

  return (
    <View style={{
      backgroundColor: '#fff',
      padding: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#e0e0e0',
    }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: '#333' }}>
          💊 Upcoming Medications
        </Text>
        {upcoming.length > 1 && (
          <View style={{
            backgroundColor: '#74b9ff20',
            paddingHorizontal: 8,
            paddingVertical: 2,
            borderRadius: 10
          }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#74b9ff' }}>
              {upcoming.length} doses
            </Text>
          </View>
        )}
      </View>

      {upcoming.map((event, index) => {
        const overdue = isOverdue(event.scheduled_at);
        const loading = takingDose === event.id;

        return (
          <View 
            key={event.id}
            style={{
              paddingVertical: 12,
              paddingHorizontal: 12,
              marginBottom: index < upcoming.length - 1 ? 8 : 0,
              backgroundColor: overdue ? '#fff3cd20' : '#f8f9fa',
              borderRadius: 8,
              borderLeftWidth: 3,
              borderLeftColor: overdue ? '#fdcb6e' : '#74b9ff'
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 2 }}>
                  {getPlanName(event.plan)}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ fontSize: 12, color: '#666' }}>
                    {new Date(event.scheduled_at).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true
                    })}
                  </Text>
                  <View style={{
                    paddingHorizontal: 6,
                    paddingVertical: 2,
                    borderRadius: 8,
                    backgroundColor: overdue ? '#fdcb6e' : '#74b9ff'
                  }}>
                    <Text style={{ 
                      fontSize: 10, 
                      fontWeight: '600', 
                      color: '#fff' 
                    }}>
                      {getTimeUntil(event.scheduled_at)}
                    </Text>
                  </View>
                </View>
              </View>

              <Pressable
                onPress={() => markTaken(event.id)}
                disabled={loading}
                style={{
                  paddingVertical: 8,
                  paddingHorizontal: 16,
                  backgroundColor: loading ? '#ddd' : '#00b894',
                  borderRadius: 8,
                  minWidth: 80,
                  alignItems: 'center'
                }}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>
                    ✓ Take
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
}