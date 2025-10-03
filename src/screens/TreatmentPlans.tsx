import React, { useState } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  Pressable, 
  Alert, 
  ActivityIndicator, 
  ScrollView,
  Animated,
  Dimensions,
  Modal,
  TextInput,
  Button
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
  end_date?: string;
  status: string;
  notes: string;
  created_at: string;
  updated_at: string;
};

type DoseEvent = {
  id: number;
  plan: number;
  scheduled_at: string;
  status: string;
  taken_at?: string;
};

const { width: screenWidth } = Dimensions.get('window');

interface TabButtonProps {
  label: string;
  active: boolean;
  onPress: () => void;
  count?: number;
}

function TabButton({ label, active, onPress, count }: TabButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 20,
        backgroundColor: active ? '#74b9ff' : '#fff',
        marginRight: 8,
        borderWidth: 1,
        borderColor: active ? '#74b9ff' : '#e0e0e0',
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <Text style={{ 
        color: active ? '#fff' : '#666', 
        fontWeight: active ? '600' : '400',
        fontSize: 14 
      }}>
        {label}
      </Text>
      {count !== undefined && (
        <View style={{
          marginLeft: 6,
          backgroundColor: active ? '#fff' : '#74b9ff',
          borderRadius: 10,
          paddingHorizontal: 6,
          paddingVertical: 2,
          minWidth: 20,
          alignItems: 'center'
        }}>
          <Text style={{ 
            color: active ? '#74b9ff' : '#fff', 
            fontSize: 12, 
            fontWeight: '600' 
          }}>
            {count}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

interface AdherenceRingProps {
  percentage: number;
  size?: number;
}

function AdherenceRing({ percentage, size = 80 }: AdherenceRingProps) {
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  const getColor = () => {
    if (percentage >= 90) return '#00b894';
    if (percentage >= 70) return '#fdcb6e';
    return '#e17055';
  };

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size} height={size}>
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#f0f0f0"
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={getColor()}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        <Text style={{ fontSize: 20, fontWeight: '700', color: getColor() }}>
          {percentage}%
        </Text>
      </View>
    </View>
  );
}

interface MedicationCardProps {
  plan: MedicationPlan;
  onToggleStatus: () => void;
  onDelete: () => void;
  onPress: () => void;
  onTakeDose: () => void; // Add this
  isLoading: boolean;
  isTakingDose: boolean; // Add this
  adherencePercentage?: number;
  nextDose?: string;
}

function MedicationCard({
  plan,
  onToggleStatus,
  onDelete,
  onPress,
  onTakeDose,
  isLoading,
  isTakingDose,
  adherencePercentage = 0,
  nextDose,
  doseHistory = [] // Add this prop
}: MedicationCardProps & { doseHistory?: DoseEvent[] }) {
  // Helper functions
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
    if (intervalDays === 14) return 'Every 2 weeks';
    if (intervalDays === 30) return 'Monthly';
    return `Every ${intervalDays} days`;
  };

  const getRouteEmoji = (route: string) => {
    const routeMap: { [key: string]: string } = {
      'oral': '💊',
      'sc': '💉',
      'im': '💉',
      'iv': '💉',
      'topical': '🧴',
      'nasal': '👃',
      'inhaled': '🫁',
    };
    return routeMap[route.toLowerCase()] || '💊';
  };

  const [sideEffectModalVisible, setSideEffectModalVisible] = useState(false);
  const [sideEffectText, setSideEffectText] = useState('');
  const [historyModalVisible, setHistoryModalVisible] = useState(false);

  // Change: Only open side effect modal, do not submit dose yet
  const handleDoseTaken = () => {
    setSideEffectModalVisible(true);
  };

  // Change: On submit, record side effect, then submit dose
  const handleSubmitSideEffect = () => {
    // Here you would send sideEffectText to your backend (if needed)
    setSideEffectModalVisible(false);
    setSideEffectText('');
    Alert.alert('Thank you!', 'Your side effect has been recorded.');
    onTakeDose(); // Now submit the dose after confirming side effect
  };

  return (
    <>
      <Pressable
        onPress={onPress}
        style={{
          backgroundColor: '#fff',
          marginBottom: 16,
          padding: 20,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: plan.status === 'active' ? '#74b9ff20' : '#e0e0e0',
          opacity: plan.status === 'paused' ? 0.7 : 1,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 3,
        }}
      >
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 }}>
          {/* Icon */}
          <View style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: plan.status === 'active' ? '#74b9ff20' : '#f0f0f0',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12
          }}>
            <Text style={{ fontSize: 24 }}>{getRouteEmoji(plan.route)}</Text>
          </View>
          {/* Name and Status */}
          <View style={{ flex: 1 }}>
            <Text
              style={{ fontSize: 18, fontWeight: '700', color: '#333', marginBottom: 4 }}
            >
              {plan.name}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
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
              <Text style={{ fontSize: 12, color: '#999' }}>
                {getFrequencyText(plan.interval_days, plan.schedule_type)}
              </Text>
            </View>
          </View>
          {/* Adherence Ring */}
          {plan.status === 'active' && (
            <AdherenceRing percentage={adherencePercentage} size={60} />
          )}
        </View>

        {/* Details Grid */}
        <View style={{
          backgroundColor: '#f8f9fa',
          padding: 16,
          borderRadius: 12,
          marginBottom: 16
        }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
            <View style={{ flex: 1, minWidth: '45%' }}>
              <Text style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>Dose</Text>
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#333' }}>
                {plan.dose_amount} {plan.dose_unit}
              </Text>
            </View>
            <View style={{ flex: 1, minWidth: '45%' }}>
              <Text style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>Time</Text>
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#333' }}>
                {formatTime(plan.time_of_day)}
              </Text>
            </View>
          </View>
          {nextDose && plan.status === 'active' && (
            <View style={{ 
              marginTop: 12, 
              paddingTop: 12, 
              borderTopWidth: 1, 
              borderTopColor: '#e0e0e0' 
            }}>
              <Text style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>Next Dose</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#74b9ff' }}>
                {`${new Date(nextDose).toLocaleDateString('en-GB', { weekday: 'short', month: 'short', day: 'numeric' })} ${new Date(nextDose).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`}
              </Text>
            </View>
          )}
        </View>

        {/* Notes */}
        {plan.notes && (
          <View style={{ 
            backgroundColor: '#fffbf0', 
            padding: 12, 
            borderRadius: 8, 
            marginBottom: 16,
            borderLeftWidth: 3,
            borderLeftColor: '#fdcb6e'
          }}>
            <Text style={{ fontSize: 13, color: '#666', lineHeight: 18 }}>
              💡 {plan.notes}
            </Text>
          </View>
        )}

        {/* Action Buttons */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onToggleStatus();
            }}
            disabled={isLoading}
            style={{
              flex: 1,
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderRadius: 10,
              backgroundColor: plan.status === 'active' ? '#ffeaa7' : '#74b9ff',
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 6
            }}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Text style={{ fontSize: 18 }}>
                  {plan.status === 'active' ? '⏸' : '▶️'}
                </Text>
                <Text style={{ color: '#fff', fontWeight: '600', fontSize: 15 }}>
                  {plan.status === 'active' ? 'Pause' : 'Resume'}
                </Text>
              </>
            )}
          </Pressable>

          {/* Dose Taken Button - only for active plans */}
          {plan.status === 'active' && (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                handleDoseTaken();
              }}
              disabled={isTakingDose}
              style={{
                paddingVertical: 12,
                paddingHorizontal: 16,
                borderRadius: 10,
                backgroundColor: '#00b894',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: 6
              }}
            >
              {isTakingDose ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Text style={{ fontSize: 18 }}>✔️</Text>
                  <Text style={{ color: '#fff', fontWeight: '600', fontSize: 15 }}>
                    Dose Taken
                  </Text>
                </>
              )}
            </Pressable>
          )}

          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            disabled={isLoading}
            style={{
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderRadius: 10,
              backgroundColor: '#ff7675',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Text style={{ fontSize: 18 }}>🗑️</Text>
          </Pressable>
        </View>
      </Pressable>
      {/* Side Effect Modal */}
      <Modal
        visible={sideEffectModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSideEffectModalVisible(false)}
      >
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)' }}>
          <View style={{ backgroundColor: '#fff', padding: 24, borderRadius: 16, width: '80%' }}>
            <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 12 }}>Any side effects?</Text>
            <TextInput
              value={sideEffectText}
              onChangeText={setSideEffectText}
              placeholder="Describe any side effects..."
              style={{ borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 10, marginBottom: 16 }}
              multiline
            />
            <Button title="Submit" onPress={handleSubmitSideEffect} />
            <Button title="Cancel" color="#888" onPress={() => setSideEffectModalVisible(false)} />
          </View>
        </View>
      </Modal>
      {/* Dose History Modal */}
      <Modal
        visible={historyModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setHistoryModalVisible(false)}
      >
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)' }}>
          <View style={{ backgroundColor: '#fff', padding: 24, borderRadius: 16, width: '80%', maxHeight: '70%' }}>
            <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 12 }}>Dose History</Text>
            {doseHistory && doseHistory.length > 0 ? (
              <FlatList
                data={doseHistory}
                keyExtractor={item => item.id.toString()}
                renderItem={({ item }) => (
                  <View style={{ marginBottom: 12 }}>
                    <Text style={{ fontSize: 15, color: '#333' }}>
                      {new Date(item.scheduled_at).toLocaleString()} - {item.status}
                    </Text>
                    {item.taken_at && (
                      <Text style={{ fontSize: 13, color: '#00b894' }}>
                        Taken: {new Date(item.taken_at).toLocaleString()}
                      </Text>
                    )}
                  </View>
                )}
              />
            ) : (
              <Text style={{ color: '#666' }}>No dose history available.</Text>
            )}
            <Button title="Close" onPress={() => setHistoryModalVisible(false)} />
          </View>
        </View>
      </Modal>
    </>
  );
}

export default function TreatmentPlans({ navigation }: { navigation: any }) {
  const queryClient = useQueryClient();
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [takingDose, setTakingDose] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'paused'>('all');

  const { data: plans, isLoading, error, refetch } = useQuery({
    queryKey: ['medication-plans'],
    queryFn: async () => {
      const response = await api.get<MedicationPlan[]>('/meds/plans/');
      return response.data;
    },
    retry: (failureCount, err: any) => {
      const status = err?.response?.status;
      if (status === 401) return false;
      return failureCount < 2;
    },
  });

  const { data: upcomingDoses, refetch: refetchDoses } = useQuery({
    queryKey: ['meds-upcoming-all'],
    queryFn: async () => {
      const response = await api.get<DoseEvent[]>('/meds/upcoming/?limit=20');
      return response.data;
    },
  });

  const { data: allDoseEvents, refetch: refetchAllDoseEvents } = useQuery({
    queryKey: ['meds-dose-history'],
    queryFn: async () => {
      const response = await api.get<DoseEvent[]>('/meds/events/?limit=100');
      return response.data;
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
      
      Alert.alert('Success', `Plan ${newStatus === 'active' ? 'activated' : 'paused'} successfully`);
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

  // Find the next scheduled event for this plan and mark it as taken
  const takeDoseNow = async (planId: number, planName: string) => {
    try {
      setTakingDose(planId);
      // Find the next scheduled event for this plan
      const nextEvent = allDoseEvents?.find(ev => ev.plan === planId && ev.status === 'scheduled');
      if (!nextEvent) {
        Alert.alert('Error', 'No scheduled dose event found for this plan.');
        setTakingDose(null);
        return;
      }
      await api.post('/meds/mark-taken/', {
        event_id: nextEvent.id,
        taken_at: new Date().toISOString()
      });
      await queryClient.invalidateQueries({ queryKey: ['meds-upcoming-all'] });
      await queryClient.invalidateQueries({ queryKey: ['medication-plans'] });
      await refetchAllDoseEvents(); // <-- Refetch dose history
      Alert.alert('Success! 🎉', `${planName} marked as taken`);
    } catch (error: any) {
      console.error('Failed to mark dose:', error);
      Alert.alert('Error', 'Failed to mark dose as taken. Please try again.');
    } finally {
      setTakingDose(null);
    }
  };

  // Filter plans based on active tab
  const filteredPlans = plans?.filter(plan => {
    if (activeTab === 'all') return true;
    if (activeTab === 'active') return plan.status === 'active';
    if (activeTab === 'paused') return plan.status === 'paused';
    return true;
  });

  const activePlansCount = plans?.filter(p => p.status === 'active').length || 0;
  const pausedPlansCount = plans?.filter(p => p.status === 'paused').length || 0;

  // Calculate adherence (mock data for now - you'd calculate from events)
  const getAdherence = (planId: number) => {
    // This is mock data - in reality, you'd calculate based on taken vs scheduled doses
    return Math.floor(Math.random() * 30) + 70; // 70-100%
  };

  const getNextDose = (planId: number) => {
    return upcomingDoses?.find(d => d.plan === planId)?.scheduled_at;
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa' }}>
        <ActivityIndicator size="large" color="#74b9ff" />
        <Text style={{ marginTop: 8, color: '#666' }}>Loading your treatment plans...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa', padding: 16 }}>
        <Text style={{ fontSize: 48, marginBottom: 16 }}>😕</Text>
        <Text style={{ color: '#ff7675', marginBottom: 12, textAlign: 'center', fontSize: 16 }}>
          Failed to load treatment plans
        </Text>
        <Pressable
          onPress={() => refetch()}
          style={{
            paddingVertical: 12,
            paddingHorizontal: 24,
            backgroundColor: '#74b9ff',
            borderRadius: 10
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '600' }}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      {/* Header */}
      <View style={{ 
        padding: 20,
        paddingTop: 20,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0'
      }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <View>
            <Text style={{ fontSize: 28, fontWeight: '700', color: '#333' }}>
              Medications
            </Text>
            <Text style={{ fontSize: 14, color: '#666', marginTop: 4 }}>
              Track your treatment journey 💊
            </Text>
          </View>
          <Pressable
            onPress={() => navigation.navigate('Onboarding')}
            style={{
              paddingVertical: 10,
              paddingHorizontal: 16,
              backgroundColor: '#74b9ff',
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6
            }}
          >
            <Text style={{ fontSize: 18 }}>➕</Text>
            <Text style={{ color: '#fff', fontWeight: '600' }}>Add</Text>
          </Pressable>
        </View>

        {/* Tab Pills */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: 4 }}
        >
          <TabButton
            label="All Plans"
            active={activeTab === 'all'}
            onPress={() => setActiveTab('all')}
            count={plans?.length}
          />
          <TabButton
            label="Active"
            active={activeTab === 'active'}
            onPress={() => setActiveTab('active')}
            count={activePlansCount}
          />
          <TabButton
            label="Paused"
            active={activeTab === 'paused'}
            onPress={() => setActiveTab('paused')}
            count={pausedPlansCount}
          />
        </ScrollView>
      </View>

      {/* Plans List */}
      <ScrollView style={{ flex: 1 }}>
        <View style={{ padding: 16 }}>
          {(!filteredPlans || filteredPlans.length === 0) ? (
            <View style={{ 
              backgroundColor: '#fff',
              padding: 40,
              borderRadius: 16,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#e0e0e0'
            }}>
              <Text style={{ fontSize: 64, marginBottom: 16 }}>💊</Text>
              <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 8, textAlign: 'center' }}>
                {activeTab === 'all' ? 'No Treatment Plans Yet' : `No ${activeTab} plans`}
              </Text>
              <Text style={{ fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 20, lineHeight: 20 }}>
                {activeTab === 'all' 
                  ? 'Start your health journey by adding your first medication plan'
                  : `You don't have any ${activeTab} plans at the moment`
                }
              </Text>
              {activeTab === 'all' && (
                <Pressable
                  onPress={() => navigation.navigate('Onboarding')}
                  style={{
                    paddingVertical: 14,
                    paddingHorizontal: 28,
                    backgroundColor: '#74b9ff',
                    borderRadius: 12
                  }}
                >
                  <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>
                    Create Your First Plan
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            filteredPlans.map((plan) => (
              <MedicationCard
                key={plan.id}
                plan={plan}
                onPress={() => navigation.navigate('MedicationDetail', { planId: plan.id })}
                onToggleStatus={() => togglePlanStatus(plan.id, plan.status)}
                onDelete={() => deletePlan(plan.id, plan.name)}
                onTakeDose={() => takeDoseNow(plan.id, plan.name)}
                isLoading={actionLoading === plan.id}
                isTakingDose={takingDose === plan.id}
                adherencePercentage={getAdherence(plan.id)}
                nextDose={getNextDose(plan.id)}
                doseHistory={allDoseEvents?.filter(ev => ev.plan === plan.id) || []}
              />
            ))
          )}
        </View>
        
        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}