import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  Dimensions,
  Modal,
  TextInput
} from 'react-native';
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
  status: string;
  notes: string;
};

type DoseEvent = {
  id: number;
  plan: number;
  scheduled_at: string;
  status: string;
  taken_at?: string;
  actual_dose_amount?: string;
  reason_if_skipped?: string;
  side_effects?: string;
  notes?: string;
};

const { width: screenWidth } = Dimensions.get('window');

interface StatBoxProps {
  label: string;
  value: string;
  color: string;
  icon: string;
}

function StatBox({ label, value, color, icon }: StatBoxProps) {
  return (
    <View style={{
      flex: 1,
      backgroundColor: color + '15',
      padding: 16,
      borderRadius: 12,
      alignItems: 'center',
      borderWidth: 2,
      borderColor: color + '30',
    }}>
      <Text style={{ fontSize: 28, marginBottom: 8 }}>{icon}</Text>
      <Text style={{ fontSize: 24, fontWeight: '700', color, marginBottom: 4 }}>
        {value}
      </Text>
      <Text style={{ fontSize: 12, color: '#666', textAlign: 'center' }}>
        {label}
      </Text>
    </View>
  );
}

interface DoseEventItemProps {
  event: DoseEvent;
  onMarkTaken: (id: number) => void;
  isLoading: boolean;
}

function DoseEventItem({ event, onMarkTaken, isLoading }: DoseEventItemProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'taken': return '#00b894';
      case 'scheduled': return '#74b9ff';
      case 'skipped': return '#ff7675';
      case 'late': return '#fdcb6e';
      default: return '#999';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'taken': return '✓';
      case 'scheduled': return '⏰';
      case 'skipped': return '⊘';
      case 'late': return '⚠';
      default: return '•';
    }
  };

  const getStatusLabel = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const isPast = new Date(event.scheduled_at) < new Date();
  const canTake = event.status === 'scheduled' && isPast;

  return (
    <View style={{
      backgroundColor: '#fff',
      padding: 16,
      borderRadius: 12,
      marginBottom: 12,
      borderLeftWidth: 4,
      borderLeftColor: getStatusColor(event.status),
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between'
    }}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
          <View style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: getStatusColor(event.status),
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 8
          }}>
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>
              {getStatusIcon(event.status)}
            </Text>
          </View>
          <Text style={{ fontSize: 14, fontWeight: '600', color: '#333' }}>
            {new Date(event.scheduled_at).toLocaleDateString('en-GB', {
              weekday: 'short',
              month: 'short',
              day: 'numeric'
            })}
          </Text>
          <Text style={{ fontSize: 14, color: '#666', marginLeft: 8 }}>
            {new Date(event.scheduled_at).toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: true
            })}
          </Text>
          
          {/* Debug info - remove this later */}
          <Text style={{ fontSize: 10, color: '#999', marginLeft: 8 }}>
            (Scheduled: {event.scheduled_at})
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{
            paddingHorizontal: 8,
            paddingVertical: 2,
            borderRadius: 8,
            backgroundColor: getStatusColor(event.status) + '20'
          }}>
            <Text style={{ 
              fontSize: 11, 
              fontWeight: '600', 
              color: getStatusColor(event.status) 
            }}>
              {getStatusLabel(event.status)}
            </Text>
          </View>

          {event.taken_at && (
            <Text style={{ fontSize: 11, color: '#999' }}>
              Taken at {new Date(event.taken_at).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit'
              })} on {new Date(event.taken_at).toLocaleDateString('en-GB', {
                month: 'short',
                day: 'numeric'
              })}
            </Text>
          )}
        </View>

        {/* Show side effects if any */}
        {event.side_effects && (
          <View style={{ marginTop: 8, padding: 8, backgroundColor: '#fff3cd', borderRadius: 6 }}>
            <Text style={{ fontSize: 11, fontWeight: '600', color: '#856404', marginBottom: 2 }}>
              Side Effects:
            </Text>
            <Text style={{ fontSize: 11, color: '#856404' }}>
              {event.side_effects}
            </Text>
          </View>
        )}

        {/* Show additional notes if any */}
        {event.notes && (
          <View style={{ marginTop: 8, padding: 8, backgroundColor: '#e8f4f8', borderRadius: 6 }}>
            <Text style={{ fontSize: 11, fontWeight: '600', color: '#0c5460', marginBottom: 2 }}>
              Notes:
            </Text>
            <Text style={{ fontSize: 11, color: '#0c5460' }}>
              {event.notes}
            </Text>
          </View>
        )}
      </View>

      {canTake && (
        <Pressable
          onPress={() => onMarkTaken(event.id)}
          disabled={isLoading}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 16,
            backgroundColor: isLoading ? '#ddd' : '#00b894',
            borderRadius: 8
          }}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>
              Mark Taken
            </Text>
          )}
        </Pressable>
      )}
    </View>
  );
}

export default function MedicationDetail({ route, navigation }: { route: any; navigation: any }) {
  const queryClient = useQueryClient();
  const { planId } = route.params;
  const [markingDose, setMarkingDose] = useState<number | null>(null);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'all'>('week');
  const [sideEffectModalVisible, setSideEffectModalVisible] = useState(false);
  const [sideEffectText, setSideEffectText] = useState('');
  const [pendingEventId, setPendingEventId] = useState<number | null>(null);

  const { data: plan, isLoading: planLoading } = useQuery({
    queryKey: ['medication-plan', planId],
    queryFn: async () => {
      const response = await api.get(`/meds/plans/${planId}/`);
      return response.data as MedicationPlan;
    },
  });

  // Use /meds/events/?limit=100 to get all dose events for this plan
  const { data: allDoseEvents, isLoading: historyLoading } = useQuery({
    queryKey: ['dose-history', planId],
    queryFn: async () => {
      const response = await api.get('/meds/events/?limit=100');
      return (response.data as DoseEvent[]).filter(d => d.plan === planId);
    },
  });

  // Filter to show only actual dose history (past events that have been acted upon)
  const doseHistory = allDoseEvents?.filter(event => {
    const eventDate = new Date(event.scheduled_at);
    const now = new Date();
    
    // Show taken doses regardless of date, and past events that were skipped or are overdue
    return (
      event.status === 'taken' ||  // Always show taken doses
      event.status === 'skipped' || 
      event.status === 'late' ||
      (event.status === 'scheduled' && eventDate < now) // Overdue scheduled doses
    );
  }) || [];

  const markTaken = async (eventId: number) => {
    // Show side effect modal first
    setPendingEventId(eventId);
    setSideEffectModalVisible(true);
  };

  const handleSubmitDose = async () => {
    if (!pendingEventId) return;
    
    try {
      setMarkingDose(pendingEventId);
      const payload: any = { 
        event_id: pendingEventId,
        taken_at: new Date().toISOString()
      };
      
      // Add side effects if provided
      if (sideEffectText.trim()) {
        payload.side_effects = sideEffectText.trim();
      }
      
      await api.post('/meds/mark-taken/', payload);
      
      // Invalidate multiple related queries to ensure data is refreshed
      await queryClient.invalidateQueries({ queryKey: ['dose-history', planId] });
      await queryClient.invalidateQueries({ queryKey: ['meds-upcoming'] });
      await queryClient.invalidateQueries({ queryKey: ['meds-upcoming-all'] });
      await queryClient.invalidateQueries({ queryKey: ['meds-dose-history'] });
      
      // Close modal and reset state
      setSideEffectModalVisible(false);
      setSideEffectText('');
      setPendingEventId(null);
      
      Alert.alert('Success! 🎉', 'Dose marked as taken');
    } catch (error) {
      Alert.alert('Error', 'Failed to mark dose as taken');
    } finally {
      setMarkingDose(null);
    }
  };

  const handleCancelDose = () => {
    setSideEffectModalVisible(false);
    setSideEffectText('');
    setPendingEventId(null);
    setMarkingDose(null);
  };

  const getAdherenceStats = () => {
    if (!doseHistory || doseHistory.length === 0) {
      return {
        totalDoses: 0,
        takenDoses: 0,
        missedDoses: 0,
        adherenceRate: 0,
        currentStreak: 0
      };
    }

    const total = doseHistory.length;
    const taken = doseHistory.filter(d => d.status === 'taken').length;
    const missed = doseHistory.filter(d => d.status === 'skipped' || (d.status === 'scheduled' && new Date(d.scheduled_at) < new Date())).length;
    const rate = total > 0 ? Math.round((taken / total) * 100) : 0;

    // Calculate streak (consecutive taken doses from most recent)
    let streak = 0;
    const sortedHistory = [...doseHistory].sort((a, b) => 
      new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime()
    );
    
    for (const dose of sortedHistory) {
      if (dose.status === 'taken') {
        streak++;
      } else if (dose.status !== 'scheduled') {
        break;
      }
    }

    return {
      totalDoses: total,
      takenDoses: taken,
      missedDoses: missed,
      adherenceRate: rate,
      currentStreak: streak
    };
  };

  const stats = getAdherenceStats();

  if (planLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa' }}>
        <ActivityIndicator size="large" color="#74b9ff" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading plan details...</Text>
      </View>
    );
  }

  if (!plan) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <Text style={{ color: '#ff7675', fontSize: 16 }}>Plan not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      {/* Header Card */}
      <View style={{
        backgroundColor: '#fff',
        padding: 20,
        marginBottom: 16
      }}>
        <Text style={{ fontSize: 24, fontWeight: '700', color: '#333', marginBottom: 8 }}>
          {plan.name}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <View style={{
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 12,
            backgroundColor: plan.status === 'active' ? '#e8f5e8' : '#fff3cd'
          }}>
            <Text style={{
              fontSize: 12,
              fontWeight: '600',
              color: plan.status === 'active' ? '#2d5a2d' : '#856404'
            }}>
              {plan.status === 'active' ? '✓ Active' : '⏸ Paused'}
            </Text>
          </View>
        </View>
        
        <View style={{
          backgroundColor: '#f8f9fa',
          padding: 12,
          borderRadius: 8
        }}>
          <Text style={{ fontSize: 14, color: '#666' }}>
            <Text style={{ fontWeight: '600' }}>Dose:</Text> {plan.dose_amount} {plan.dose_unit}
          </Text>
          <Text style={{ fontSize: 14, color: '#666', marginTop: 4 }}>
            <Text style={{ fontWeight: '600' }}>Schedule:</Text> Every {plan.interval_days} day{plan.interval_days !== 1 ? 's' : ''} at {plan.time_of_day}
          </Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: 16 }}>
        {/* Stats Grid */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
          <StatBox
            label="Adherence Rate"
            value={`${stats.adherenceRate}%`}
            color={stats.adherenceRate >= 80 ? '#00b894' : stats.adherenceRate >= 60 ? '#fdcb6e' : '#e17055'}
            icon="🎯"
          />
          <StatBox
            label="Current Streak"
            value={`${stats.currentStreak}`}
            color="#74b9ff"
            icon="🔥"
          />
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 20 }}>
          <StatBox
            label="Doses Taken"
            value={`${stats.takenDoses}`}
            color="#00b894"
            icon="✓"
          />
          <StatBox
            label="Doses Missed"
            value={`${stats.missedDoses}`}
            color="#e17055"
            icon="✗"
          />
          <StatBox
            label="Total Doses"
            value={`${stats.totalDoses}`}
            color="#74b9ff"
            icon="💊"
          />
        </View>

        {/* Time Range Selector */}
        <View style={{
          flexDirection: 'row',
          backgroundColor: '#fff',
          padding: 4,
          borderRadius: 10,
          marginBottom: 16
        }}>
          {(['week', 'month', 'all'] as const).map((range) => (
            <Pressable
              key={range}
              onPress={() => setTimeRange(range)}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: 8,
                backgroundColor: timeRange === range ? '#74b9ff' : 'transparent',
                alignItems: 'center'
              }}
            >
              <Text style={{
                color: timeRange === range ? '#fff' : '#666',
                fontWeight: timeRange === range ? '600' : '400',
                fontSize: 14
              }}>
                {range === 'week' ? 'This Week' : range === 'month' ? 'This Month' : 'All Time'}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Dose History */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 12, color: '#333' }}>
            📋 Dose History {doseHistory.length > 0 && `(${doseHistory.length})`}
          </Text>

          {historyLoading ? (
            <View style={{ padding: 20, alignItems: 'center' }}>
              <ActivityIndicator color="#74b9ff" />
            </View>
          ) : !doseHistory || doseHistory.length === 0 ? (
            <View style={{
              backgroundColor: '#fff',
              padding: 32,
              borderRadius: 12,
              alignItems: 'center'
            }}>
              <Text style={{ fontSize: 48, marginBottom: 12 }}>📅</Text>
              <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 6 }}>
                No dose history yet
              </Text>
              <Text style={{ fontSize: 14, color: '#666', textAlign: 'center' }}>
                Your actual dose history will appear here once you start taking or missing doses
              </Text>
            </View>
          ) : (
            doseHistory.map((event) => (
              <DoseEventItem
                key={event.id}
                event={event}
                onMarkTaken={markTaken}
                isLoading={markingDose === event.id}
              />
            ))
          )}
        </View>

        <View style={{ height: 32 }} />
      </View>

      {/* Side Effect Modal */}
      <Modal
        visible={sideEffectModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCancelDose}
      >
        <View style={{ 
          flex: 1, 
          justifyContent: 'center', 
          alignItems: 'center', 
          backgroundColor: 'rgba(0,0,0,0.5)' 
        }}>
          <View style={{ 
            backgroundColor: '#fff', 
            padding: 24, 
            borderRadius: 16, 
            width: '85%',
            maxWidth: 400
          }}>
            <Text style={{ 
              fontSize: 20, 
              fontWeight: '700', 
              marginBottom: 16, 
              color: '#333',
              textAlign: 'center'
            }}>
              Mark Dose as Taken
            </Text>
            
            <Text style={{ 
              fontSize: 16, 
              fontWeight: '600', 
              marginBottom: 12, 
              color: '#333'
            }}>
              Any side effects? (Optional)
            </Text>
            
            <TextInput
              value={sideEffectText}
              onChangeText={setSideEffectText}
              placeholder="Describe any side effects you experienced..."
              style={{ 
                borderWidth: 1, 
                borderColor: '#e0e0e0', 
                borderRadius: 12, 
                padding: 12, 
                marginBottom: 20,
                minHeight: 80,
                textAlignVertical: 'top'
              }}
              multiline
              numberOfLines={3}
            />
            
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable
                onPress={handleCancelDose}
                style={{
                  flex: 1,
                  paddingVertical: 14,
                  borderRadius: 10,
                  backgroundColor: '#f8f9fa',
                  borderWidth: 1,
                  borderColor: '#e0e0e0',
                  alignItems: 'center'
                }}
              >
                <Text style={{ color: '#666', fontWeight: '600', fontSize: 16 }}>
                  Cancel
                </Text>
              </Pressable>
              
              <Pressable
                onPress={handleSubmitDose}
                disabled={markingDose !== null}
                style={{
                  flex: 1,
                  paddingVertical: 14,
                  borderRadius: 10,
                  backgroundColor: markingDose !== null ? '#ddd' : '#00b894',
                  alignItems: 'center'
                }}
              >
                {markingDose !== null ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>
                    Mark Taken
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}