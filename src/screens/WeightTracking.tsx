import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  Dimensions,
  Animated,
  Platform,
} from 'react-native';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { LineChart } from 'react-native-chart-kit';
import api from '../api/client';
import { WeightGoalForm } from '../components/WeightGoalForm';
import { WeightGoalCard } from '../components/WeightGoalCard';
import { WeightProgressChart } from '../components/WeightProgressChart';
import { WeightStatsOverview } from '../components/WeightStatsOverview';
import { WeightEntry, WeightGoal } from '../types/weight';

// Legacy Weight type for backward compatibility
type Weight = {
  id: number;
  value_kg: string | number;
  occurred_at: string;
  created_at: string;
};

type UserProfile = {
  height_cm: number | null;
  current_weight_kg: number | null;
  [key: string]: any;
};

const { width: screenWidth } = Dimensions.get('window');
const chartWidth = screenWidth - 32;

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  color: string;
  icon: string;
}

function StatCard({ title, value, subtitle, color, icon }: StatCardProps) {
  const scaleValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(scaleValue, {
      toValue: 1,
      tension: 100,
      friction: 8,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View
      style={{
        transform: [{ scale: scaleValue }],
        flex: 1,
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 16,
        marginHorizontal: 4,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: color + '20',
        shadowColor: color,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
      }}
    >
      <Text style={{ fontSize: 24, marginBottom: 8 }}>{icon}</Text>
      <Text style={{ fontSize: 20, fontWeight: '700', color, marginBottom: 4 }}>
        {value}
      </Text>
      <Text style={{ fontSize: 12, fontWeight: '600', color: '#333', textAlign: 'center' }}>
        {title}
      </Text>
      {subtitle && (
        <Text style={{ fontSize: 10, color: '#666', textAlign: 'center', marginTop: 2 }}>
          {subtitle}
        </Text>
      )}
    </Animated.View>
  );
}

function BMIIndicator({ bmi }: { bmi: number | null }) {
  if (!bmi) return null;

  const getBMICategory = (bmi: number) => {
    if (bmi < 18.5) return { category: 'Underweight', color: '#74b9ff', emoji: '🟦' };
    if (bmi < 25) return { category: 'Normal', color: '#00b894', emoji: '🟢' };
    if (bmi < 30) return { category: 'Overweight', color: '#fdcb6e', emoji: '🟡' };
    return { category: 'Obese', color: '#e17055', emoji: '🔴' };
  };

  const { category, color, emoji } = getBMICategory(bmi);
  
  // BMI scale position (18.5 to 35 range)
  const minBMI = 15;
  const maxBMI = 35;
  const position = Math.max(0, Math.min(100, ((bmi - minBMI) / (maxBMI - minBMI)) * 100));

  return (
    <View style={{
      backgroundColor: '#fff',
      padding: 20,
      borderRadius: 16,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: '#f0f0f0'
    }}>
      <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 16, textAlign: 'center' }}>
        BMI Analysis
      </Text>
      
      {/* BMI Value */}
      <View style={{ alignItems: 'center', marginBottom: 20 }}>
        <Text style={{ fontSize: 32, fontWeight: '700', color }}>{bmi.toFixed(1)}</Text>
        <Text style={{ fontSize: 16, color: '#666', marginTop: 4 }}>
          {emoji} {category}
        </Text>
      </View>

      {/* BMI Scale */}
      <View style={{ marginBottom: 12 }}>
        <View style={{
          height: 8,
          backgroundColor: '#f0f0f0',
          borderRadius: 4,
          overflow: 'hidden'
        }}>
          {/* Color bands */}
          <View style={{ position: 'absolute', left: 0, width: '23%', height: '100%', backgroundColor: '#74b9ff' }} />
          <View style={{ position: 'absolute', left: '23%', width: '32%', height: '100%', backgroundColor: '#00b894' }} />
          <View style={{ position: 'absolute', left: '55%', width: '25%', height: '100%', backgroundColor: '#fdcb6e' }} />
          <View style={{ position: 'absolute', left: '80%', width: '20%', height: '100%', backgroundColor: '#e17055' }} />
          
          {/* Current position indicator */}
          <View style={{
            position: 'absolute',
            left: `${position}%`,
            top: -2,
            width: 12,
            height: 12,
            backgroundColor: color,
            borderRadius: 6,
            borderWidth: 2,
            borderColor: '#fff',
            transform: [{ translateX: -6 }]
          }} />
        </View>
        
        {/* Labels */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
          <Text style={{ fontSize: 10, color: '#666' }}>15</Text>
          <Text style={{ fontSize: 10, color: '#666' }}>18.5</Text>
          <Text style={{ fontSize: 10, color: '#666' }}>25</Text>
          <Text style={{ fontSize: 10, color: '#666' }}>30</Text>
          <Text style={{ fontSize: 10, color: '#666' }}>35</Text>
        </View>
      </View>
    </View>
  );
}

export default function WeightTracking({ navigation }: { navigation: any }) {
  const queryClient = useQueryClient();
  const [newWeight, setNewWeight] = useState('');
  const [saving, setSaving] = useState(false);
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<WeightGoal | null>(null);

  // Weight entries query (maintaining backward compatibility)
  const { data: weights, isLoading } = useQuery({
    queryKey: ['weight-all'],
    queryFn: async () => {
      const response = await api.get('/weight/');
      return response.data as Weight[];
    },
  });

  // Weight goals query - get single active goal
  const { data: goals, isLoading: goalsLoading } = useQuery({
    queryKey: ['weight-goals'],
    queryFn: async () => {
      try {
        const response = await api.get('/weight/goals/');
        return response.data as WeightGoal[];
      } catch (error) {
        console.warn('Weight goals not available:', error);
        return [] as WeightGoal[];
      }
    },
  });

  // Get the current active goal (should only be one)
  const currentGoal = goals?.find(goal => goal.is_active) || goals?.[0];

  console.log('WeightTracking render:', {
    showGoalForm,
    currentGoal: currentGoal?.id || 'none',
    goalsCount: goals?.length || 0
  });

  const { data: profile } = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => {
      try {
        const response = await api.get('/profile/');
        return response.data as UserProfile;
      } catch {
        return null;
      }
    },
  });

  // Add weight entry mutation
  const addWeightMutation = useMutation({
    mutationFn: async (weightData: { value_kg: number; occurred_at: string }) => {
      const response = await api.post('/weight/', weightData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['weight-all'] });
      queryClient.invalidateQueries({ queryKey: ['weight-recent'] });
      queryClient.invalidateQueries({ queryKey: ['weight-goals'] });
      setNewWeight('');
      Alert.alert('Success!', 'Weight entry added successfully! 🎉');
    },
    onError: (error: any) => {
      console.error('Error adding weight:', error);
      Alert.alert('Error', 'Failed to add weight entry. Please try again.');
    },
  });

  const addWeight = async () => {
    if (!newWeight.trim()) {
      Alert.alert('Please enter a weight');
      return;
    }

    const weightValue = parseFloat(newWeight);
    if (isNaN(weightValue) || weightValue <= 0 || weightValue > 500) {
      Alert.alert('Please enter a valid weight between 1-500 kg');
      return;
    }

    addWeightMutation.mutate({
      value_kg: weightValue,
      occurred_at: new Date().toISOString(),
    });
  };

  // Convert legacy Weight[] to WeightEntry[] for new components
  const convertToWeightEntries = (weights: Weight[]): WeightEntry[] => {
    if (!weights) return [];
    return weights.map(weight => ({
      id: weight.id,
      value_kg: typeof weight.value_kg === 'string' ? parseFloat(weight.value_kg) : weight.value_kg,
      occurred_at: weight.occurred_at,
      created_at: weight.created_at,
    }));
  };

  // Calculate stats (keeping existing logic)
  const getWeightStats = () => {
    if (!weights || weights.length === 0) return null;

    const latest = parseFloat(weights[0].value_kg.toString());
    const previous = weights.length > 1 ? parseFloat(weights[1].value_kg.toString()) : null;
    const oldest = parseFloat(weights[weights.length - 1].value_kg.toString());
    
    const weeklyChange = previous ? latest - previous : null;
    const totalChange = latest - oldest;
    
    return {
      current: latest,
      weeklyChange,
      totalChange,
      entries: weights.length,
    };
  };

  const stats = getWeightStats();
  const bmi = profile?.height_cm && stats?.current 
    ? (stats.current / Math.pow(profile.height_cm / 100, 2))
    : null;

  // Handle goal form
  const handleEditGoal = (goal?: WeightGoal) => {
    console.log('handleEditGoal called:', goal?.id || 'no goal');
    setEditingGoal(goal || null);
    setShowGoalForm(true);
  };

  const handleCloseGoalForm = () => {
    console.log('Closing goal form');
    setEditingGoal(null);
    setShowGoalForm(false);
  };

  // Loading state
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa' }}>
        <ActivityIndicator size="large" color="#74b9ff" />
        <Text style={{ marginTop: 12, color: '#666', fontSize: 16 }}>Loading your progress...</Text>
      </View>
    );
  }

  const weightEntries = convertToWeightEntries(weights || []);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      {/* Header */}
      <View style={{ 
        padding: 20, 
        paddingTop: 50,
        backgroundColor: '#667eea'
      }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={{ fontSize: 28, fontWeight: '700', color: '#fff', marginBottom: 4 }}>
              Weight Tracking
            </Text>
            <Text style={{ fontSize: 16, color: '#ffffff90' }}>
              Monitor your progress and stay motivated! 💪
            </Text>
          </View>
          <Pressable
            onPress={() => setShowGoalForm(true)}
            style={{
              backgroundColor: '#fff',
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 20,
            }}
          >
            <Text style={{ color: '#667eea', fontWeight: '600', fontSize: 14 }}>
              {currentGoal ? '📝 Update Goal' : '🎯 Set Goal'}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={{ padding: 16 }}>
        {/* Weight Statistics Overview */}
        <WeightStatsOverview entries={weightEntries} goals={goals || []} />

        {/* Add Weight Section */}
        <View style={{
          backgroundColor: '#fff',
          padding: 20,
          borderRadius: 16,
          marginBottom: 20,
          borderWidth: 1,
          borderColor: '#f0f0f0',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
        }}>
          <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 16, textAlign: 'center' }}>
            📊 Add New Weight Entry
          </Text>
          
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <TextInput
                value={newWeight}
                onChangeText={setNewWeight}
                placeholder="Enter weight (kg)"
                keyboardType="decimal-pad"
                style={{
                  borderWidth: 2,
                  borderColor: '#f0f0f0',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  backgroundColor: '#fafafa',
                }}
              />
            </View>
            <Pressable
              onPress={addWeight}
              disabled={addWeightMutation.isPending}
              style={{
                backgroundColor: '#667eea',
                paddingHorizontal: 24,
                paddingVertical: 16,
                borderRadius: 12,
                opacity: addWeightMutation.isPending ? 0.7 : 1,
              }}
            >
              {addWeightMutation.isPending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>Add</Text>
              )}
            </Pressable>
          </View>
        </View>

        {/* Current Goal */}
        {currentGoal && (
          <View style={{ marginBottom: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: '#333' }}>
                🎯 Your Weight Goal
              </Text>
              
            </View>
            <WeightGoalCard
              goal={currentGoal}
              onEdit={handleEditGoal}
            />
          </View>
        )}

        {/* No Goal State */}
        {!currentGoal && (
          <View style={{
            backgroundColor: '#fff',
            borderRadius: 16,
            padding: 24,
            marginBottom: 20,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: '#e0e0e0',
          }}>
            <Text style={{ fontSize: 32, marginBottom: 12 }}>🎯</Text>
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 8, textAlign: 'center' }}>
              Set Your Weight Goal
            </Text>
            <Text style={{ fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 16, lineHeight: 20 }}>
              Having a clear goal helps you stay motivated and track your progress effectively.
            </Text>
            <Pressable
              onPress={() => setShowGoalForm(true)}
              style={{
                backgroundColor: '#667eea',
                paddingHorizontal: 24,
                paddingVertical: 12,
                borderRadius: 8,
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>
                🎯 Set Weight Goal
              </Text>
            </Pressable>
          </View>
        )}

        {/* Progress Chart */}
        {weightEntries.length > 0 && (
          <WeightProgressChart entries={weightEntries} goals={goals || []} />
        )}

        {/* BMI Analysis */}
        {bmi && <BMIIndicator bmi={bmi} />}

        {/* Legacy Stats Cards */}
        {stats && (
          <>
            <Text style={{ fontSize: 20, fontWeight: '700', color: '#333', marginBottom: 16 }}>
              📈 Quick Stats
            </Text>
            
            <View style={{ flexDirection: 'row', marginBottom: 20 }}>
              <StatCard
                title="Current Weight"
                value={`${stats.current} kg`}
                icon="⚖️"
                color="#74b9ff"
              />
              <StatCard
                title="Total Entries"
                value={stats.entries.toString()}
                icon="📝"
                color="#00b894"
              />
              <StatCard
                title="Total Change"
                value={`${stats.totalChange > 0 ? '+' : ''}${stats.totalChange.toFixed(1)} kg`}
                subtitle="Since first entry"
                icon={stats.totalChange >= 0 ? "📈" : "📉"}
                color={stats.totalChange >= 0 ? "#e17055" : "#00b894"}
              />
            </View>
          </>
        )}

        {/* Empty State */}
        {(!weights || weights.length === 0) && (
          <View style={{
            backgroundColor: '#fff',
            borderRadius: 16,
            padding: 40,
            alignItems: 'center',
            marginBottom: 20,
          }}>
            <Text style={{ fontSize: 48, marginBottom: 16 }}>📊</Text>
            <Text style={{ fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 8, textAlign: 'center' }}>
              Start Your Weight Journey
            </Text>
            <Text style={{ fontSize: 14, color: '#666', textAlign: 'center', lineHeight: 20 }}>
              Add your first weight entry to begin tracking your progress and set goals to stay motivated!
            </Text>
          </View>
        )}
      </View>

      {/* Goal Form Modal */}
      <WeightGoalForm
        visible={showGoalForm}
        onClose={handleCloseGoalForm}
        currentGoal={editingGoal}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['weight-goals'] });
        }}
      />
    </ScrollView>
  );
}