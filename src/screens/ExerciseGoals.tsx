import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';

type ExerciseGoal = {
  id: number;
  weekly_minutes_target: number;
  weekly_sessions_target: number;
  daily_steps_target: number | null;
};

const PRESET_MINUTES = [60, 90, 120, 150, 180, 210, 240, 300];
const PRESET_SESSIONS = [2, 3, 4, 5, 6, 7];

export default function ExerciseGoals({ navigation }: { navigation: any }) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [customMinutes, setCustomMinutes] = useState('');
  const [customSessions, setCustomSessions] = useState('');

  const { data: goal, isLoading, error, refetch } = useQuery({
    queryKey: ['exercise-goals'],
    queryFn: async () => {
      const response = await api.get<ExerciseGoal>('/exercise/goals/');
      return response.data;
    },
  });

  useEffect(() => {
    if (goal) {
      setCustomMinutes(goal.weekly_minutes_target.toString());
      setCustomSessions(goal.weekly_sessions_target.toString());
    }
  }, [goal]);

  const updateGoal = async (minutes?: number, sessions?: number) => {
    if (!goal) return;

    const newMinutes = minutes ?? goal.weekly_minutes_target;
    const newSessions = sessions ?? goal.weekly_sessions_target;

    // Validation
    if (newMinutes < 0 || newMinutes > 10080) {
      Alert.alert('Invalid Target', 'Minutes must be between 0 and 10,080 (1 week)');
      return;
    }

    if (newSessions < 0 || newSessions > 50) {
      Alert.alert('Invalid Target', 'Sessions must be between 0 and 50');
      return;
    }

    try {
      setSaving(true);
      await api.put('/exercise/goals/', {
        weekly_minutes_target: newMinutes,
        weekly_sessions_target: newSessions,
      });

      // Refresh data
      await queryClient.invalidateQueries({ queryKey: ['exercise-goals'] });
      await queryClient.invalidateQueries({ queryKey: ['exercise-stats'] });
      await queryClient.invalidateQueries({ queryKey: ['exercise-stats-week'] });

      Alert.alert('Success', 'Exercise goals updated!');
    } catch (error: any) {
      console.error('Error updating goals:', error);
      Alert.alert('Error', 'Failed to update goals');
    } finally {
      setSaving(false);
    }
  };

  const saveCustomGoals = () => {
    const minutes = parseInt(customMinutes);
    const sessions = parseInt(customSessions);

    if (isNaN(minutes) || isNaN(sessions)) {
      Alert.alert('Invalid Input', 'Please enter valid numbers');
      return;
    }

    updateGoal(minutes, sessions);
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa' }}>
        <ActivityIndicator size="large" color="#55efc4" />
      </View>
    );
  }

  if (error || !goal) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa', padding: 16 }}>
        <Text style={{ color: '#ff7675', marginBottom: 12 }}>Failed to load goals</Text>
        <Pressable
          onPress={() => refetch()}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 16,
            backgroundColor: '#55efc4',
            borderRadius: 8,
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '500' }}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      <ScrollView>
        {/* Header */}
        <View style={{ padding: 16, paddingTop: 20 }}>
          <Text style={{ fontSize: 24, fontWeight: '700', color: '#333' }}>
            Exercise Goals
          </Text>
          <Text style={{ fontSize: 14, color: '#666', marginTop: 2 }}>
            Set your weekly exercise targets
          </Text>
        </View>

        {/* Current Goals Summary */}
        <View style={{
          marginHorizontal: 16,
          marginBottom: 16,
          padding: 16,
          backgroundColor: '#fff',
          borderRadius: 12,
          borderWidth: 1,
          borderColor: '#e0e0e0',
        }}>
          <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 12, color: '#333' }}>
            Current Goals
          </Text>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 32, fontWeight: '700', color: '#55efc4' }}>
                {goal.weekly_minutes_target}
              </Text>
              <Text style={{ fontSize: 14, color: '#666' }}>minutes/week</Text>
            </View>
            
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 32, fontWeight: '700', color: '#74b9ff' }}>
                {goal.weekly_sessions_target}
              </Text>
              <Text style={{ fontSize: 14, color: '#666' }}>sessions/week</Text>
            </View>
          </View>

          <View style={{
            marginTop: 12,
            paddingTop: 12,
            borderTopWidth: 1,
            borderTopColor: '#f0f0f0',
          }}>
            <Text style={{ fontSize: 12, color: '#999', textAlign: 'center' }}>
              That's about {Math.round(goal.weekly_minutes_target / goal.weekly_sessions_target)} minutes per session
            </Text>
          </View>
        </View>

        {/* Weekly Minutes Target */}
        <View style={{
          marginHorizontal: 16,
          marginBottom: 16,
          padding: 16,
          backgroundColor: '#fff',
          borderRadius: 12,
          borderWidth: 1,
          borderColor: '#e0e0e0',
        }}>
          <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 4, color: '#333' }}>
            ⏱️ Weekly Minutes Target
          </Text>
          <Text style={{ fontSize: 12, color: '#666', marginBottom: 12 }}>
            WHO recommends 150-300 minutes of moderate activity per week
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {PRESET_MINUTES.map((minutes) => (
              <Pressable
                key={minutes}
                onPress={() => updateGoal(minutes, undefined)}
                disabled={saving}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: goal.weekly_minutes_target === minutes ? '#55efc4' : '#e0e0e0',
                  backgroundColor: goal.weekly_minutes_target === minutes ? '#e8f5e8' : '#fff',
                  minWidth: 80,
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: goal.weekly_minutes_target === minutes ? '600' : '400',
                  color: goal.weekly_minutes_target === minutes ? '#2d5a2d' : '#333',
                }}>
                  {minutes}
                </Text>
                <Text style={{ fontSize: 12, color: '#666' }}>min</Text>
              </Pressable>
            ))}
          </View>

          {/* Custom Minutes Input */}
          <View>
            <Text style={{ fontSize: 14, fontWeight: '500', marginBottom: 6, color: '#333' }}>
              Or enter custom:
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={customMinutes}
                onChangeText={setCustomMinutes}
                keyboardType="numeric"
                placeholder="e.g., 200"
                style={{
                  flex: 1,
                  borderWidth: 1,
                  borderColor: '#e0e0e0',
                  borderRadius: 8,
                  padding: 12,
                  fontSize: 16,
                  backgroundColor: '#fff',
                }}
              />
              <Pressable
                onPress={saveCustomGoals}
                disabled={saving}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 20,
                  backgroundColor: saving ? '#ddd' : '#55efc4',
                  borderRadius: 8,
                  justifyContent: 'center',
                }}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={{ color: '#fff', fontWeight: '600' }}>Set</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>

        {/* Weekly Sessions Target */}
        <View style={{
          marginHorizontal: 16,
          marginBottom: 16,
          padding: 16,
          backgroundColor: '#fff',
          borderRadius: 12,
          borderWidth: 1,
          borderColor: '#e0e0e0',
        }}>
          <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 4, color: '#333' }}>
            🎯 Weekly Sessions Target
          </Text>
          <Text style={{ fontSize: 12, color: '#666', marginBottom: 12 }}>
            How many times per week do you want to exercise?
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {PRESET_SESSIONS.map((sessions) => (
              <Pressable
                key={sessions}
                onPress={() => updateGoal(undefined, sessions)}
                disabled={saving}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: goal.weekly_sessions_target === sessions ? '#74b9ff' : '#e0e0e0',
                  backgroundColor: goal.weekly_sessions_target === sessions ? '#e3f2fd' : '#fff',
                  minWidth: 70,
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: goal.weekly_sessions_target === sessions ? '600' : '400',
                  color: goal.weekly_sessions_target === sessions ? '#0984e3' : '#333',
                }}>
                  {sessions}×
                </Text>
                <Text style={{ fontSize: 12, color: '#666' }}>week</Text>
              </Pressable>
            ))}
          </View>

          {/* Custom Sessions Input */}
          <View>
            <Text style={{ fontSize: 14, fontWeight: '500', marginBottom: 6, color: '#333' }}>
              Or enter custom:
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={customSessions}
                onChangeText={setCustomSessions}
                keyboardType="numeric"
                placeholder="e.g., 4"
                style={{
                  flex: 1,
                  borderWidth: 1,
                  borderColor: '#e0e0e0',
                  borderRadius: 8,
                  padding: 12,
                  fontSize: 16,
                  backgroundColor: '#fff',
                }}
              />
              <Pressable
                onPress={saveCustomGoals}
                disabled={saving}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 20,
                  backgroundColor: saving ? '#ddd' : '#74b9ff',
                  borderRadius: 8,
                  justifyContent: 'center',
                }}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={{ color: '#fff', fontWeight: '600' }}>Set</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>

        {/* Tips Section */}
        <View style={{
          marginHorizontal: 16,
          marginBottom: 32,
          padding: 16,
          backgroundColor: '#fff3cd',
          borderRadius: 12,
          borderLeftWidth: 4,
          borderLeftColor: '#ffc107',
        }}>
          <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 8, color: '#856404' }}>
            💡 Goal Setting Tips
          </Text>
          <Text style={{ fontSize: 14, color: '#856404', lineHeight: 20 }}>
            • Start with achievable goals and gradually increase{'\n'}
            • WHO recommends 150-300 min of moderate activity/week{'\n'}
            • Break it down: 30 min × 5 days = 150 min{'\n'}
            • Consistency is more important than intensity{'\n'}
            • Track your progress and celebrate milestones!
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}