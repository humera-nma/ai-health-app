// src/screens/WaterTracking.tsx
import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator, Alert } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';
import WaterWidget from '../widgets/WaterWidget';

type WaterGoal = {
  id: number;
  daily_goal_ml: number;
  auto_calculate: boolean;
  reminder_enabled: boolean;
  reminder_interval_hours: number;
  recommended_intake: number;
  effective_goal: number;
};

type DailyStats = {
  id: number;
  date: string;
  total_ml: number;
  goal_ml: number;
  entry_count: number;
  goal_achieved: boolean;
  progress_percentage: number;
};

export default function WaterTracking({ navigation }: { navigation: any }) {
  const queryClient = useQueryClient();
  const [updatingGoal, setUpdatingGoal] = useState(false);

  const { data: goal, isLoading: goalLoading } = useQuery({
    queryKey: ['water-goal'],
    queryFn: async () => {
      const response = await api.get<WaterGoal>('/water/goal/');
      return response.data;
    },
  });

  const { data: history, isLoading: historyLoading } = useQuery({
    queryKey: ['water-history'],
    queryFn: async () => {
      const response = await api.get<DailyStats[]>('/water/history/?days=7');
      return response.data;
    },
  });

  const toggleAutoCalculate = async () => {
    if (!goal) return;

    try {
      setUpdatingGoal(true);
      await api.put('/water/goal/', {
        auto_calculate: !goal.auto_calculate,
        daily_goal_ml: goal.daily_goal_ml,
        reminder_enabled: goal.reminder_enabled,
        reminder_interval_hours: goal.reminder_interval_hours,
      });
      await queryClient.invalidateQueries({ queryKey: ['water-goal'] });
      await queryClient.invalidateQueries({ queryKey: ['water-summary'] });
    } catch (error) {
      Alert.alert('Error', 'Failed to update goal settings');
    } finally {
      setUpdatingGoal(false);
    }
  };

  const updateManualGoal = async (newGoal: number) => {
    if (!goal) return;

    try {
      setUpdatingGoal(true);
      await api.put('/water/goal/', {
        auto_calculate: false,
        daily_goal_ml: newGoal,
        reminder_enabled: goal.reminder_enabled,
        reminder_interval_hours: goal.reminder_interval_hours,
      });
      await queryClient.invalidateQueries({ queryKey: ['water-goal'] });
      await queryClient.invalidateQueries({ queryKey: ['water-summary'] });
    } catch (error) {
      Alert.alert('Error', 'Failed to update goal');
    } finally {
      setUpdatingGoal(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';

    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const PRESET_GOALS = [1500, 2000, 2500, 3000, 3500];

  return (
    <View style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      <ScrollView style={{ flex: 1 }}>
        {/* Header */}
        <View style={{ padding: 16, paddingTop: 20 }}>
          <Text style={{ fontSize: 24, fontWeight: '700', color: '#333' }}>
            Water Tracking
          </Text>
          <Text style={{ fontSize: 14, color: '#666', marginTop: 2 }}>
            Stay hydrated for better health
          </Text>
        </View>

        {/* Main Widget */}
        <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
          <WaterWidget />
        </View>

        {/* Goal Settings */}
        <View style={{
          marginHorizontal: 16,
          marginBottom: 16,
          backgroundColor: '#fff',
          borderRadius: 16,
          padding: 20,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 4,
        }}>
          <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 16, color: '#2d3436' }}>
            ⚙️ Daily Goal Settings
          </Text>

          {goalLoading ? (
            <ActivityIndicator />
          ) : goal ? (
            <>
              {/* Auto-calculate Toggle */}
              <Pressable
                onPress={toggleAutoCalculate}
                disabled={updatingGoal}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  backgroundColor: '#f8f9fa',
                  borderRadius: 12,
                  marginBottom: 16,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: '#2d3436' }}>
                    Auto-calculate based on weight
                  </Text>
                  {goal.auto_calculate && (
                    <Text style={{ fontSize: 12, color: '#636e72', marginTop: 2 }}>
                      Recommended: {goal.recommended_intake}ml (30ml per kg)
                    </Text>
                  )}
                </View>
                <View style={{
                  width: 50,
                  height: 30,
                  borderRadius: 15,
                  backgroundColor: goal.auto_calculate ? '#00b894' : '#dfe6e9',
                  padding: 2,
                  justifyContent: 'center',
                }}>
                  <View style={{
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    backgroundColor: '#fff',
                    alignSelf: goal.auto_calculate ? 'flex-end' : 'flex-start',
                  }} />
                </View>
              </Pressable>

              {/* Manual Goal Selection */}
              {!goal.auto_calculate && (
                <>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: '#2d3436', marginBottom: 12 }}>
                    Select your daily goal:
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {PRESET_GOALS.map((presetGoal) => (
                      <Pressable
                        key={presetGoal}
                        onPress={() => updateManualGoal(presetGoal)}
                        disabled={updatingGoal}
                        style={{
                          paddingVertical: 12,
                          paddingHorizontal: 20,
                          borderRadius: 12,
                          backgroundColor: goal.daily_goal_ml === presetGoal ? '#74b9ff' : '#f8f9fa',
                          borderWidth: 2,
                          borderColor: goal.daily_goal_ml === presetGoal ? '#74b9ff' : '#e1e8ed',
                        }}
                      >
                        <Text style={{
                          fontSize: 16,
                          fontWeight: '600',
                          color: goal.daily_goal_ml === presetGoal ? '#fff' : '#2d3436',
                        }}>
                          {presetGoal}ml
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              )}

              {/* Current Goal Display */}
              <View style={{
                marginTop: 16,
                paddingVertical: 12,
                paddingHorizontal: 16,
                backgroundColor: '#e3f2fd',
                borderRadius: 12,
                borderLeftWidth: 4,
                borderLeftColor: '#74b9ff',
              }}>
                <Text style={{ fontSize: 14, color: '#636e72', marginBottom: 2 }}>
                  Current Daily Goal
                </Text>
                <Text style={{ fontSize: 24, fontWeight: '700', color: '#0984e3' }}>
                  {goal.effective_goal}ml
                </Text>
                <Text style={{ fontSize: 12, color: '#636e72', marginTop: 2 }}>
                  ≈ {(goal.effective_goal / 250).toFixed(1)} glasses
                </Text>
              </View>
            </>
          ) : null}
        </View>

        {/* Weekly History */}
        <View style={{
          marginHorizontal: 16,
          marginBottom: 32,
          backgroundColor: '#fff',
          borderRadius: 16,
          padding: 20,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 4,
        }}>
          <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 16, color: '#2d3436' }}>
            📊 This Week
          </Text>

          {historyLoading ? (
            <ActivityIndicator />
          ) : history && history.length > 0 ? (
            <View style={{ gap: 12 }}>
              {history.map((day) => {
                // Fix percentage calculation - allow over 100%
                const dayProgress = Math.round(
                  day.goal_ml > 0 ? (day.total_ml / day.goal_ml) * 100 : 0
                );
                
                // Cap the visual bar at 100% but show real percentage in text
                const visualProgress = Math.min(dayProgress, 100);
                
                return (
                  <View
                    key={day.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: '#636e72',
                      width: 80,
                    }}>
                      {formatDate(day.date)}
                    </Text>

                    <View style={{ flex: 1 }}>
                      <View style={{
                        height: 32,
                        backgroundColor: '#f8f9fa',
                        borderRadius: 8,
                        overflow: 'hidden',
                        flexDirection: 'row',
                        alignItems: 'center',
                      }}>
                        <View style={{
                          height: '100%',
                          width: `${visualProgress}%`,
                          backgroundColor: day.goal_achieved ? '#00b894' : '#74b9ff',
                          justifyContent: 'center',
                          paddingLeft: 8,
                        }}>
                          {visualProgress > 15 && (
                            <Text style={{ fontSize: 12, fontWeight: '600', color: '#fff' }}>
                              {dayProgress}%
                            </Text>
                          )}
                        </View>
                      </View>
                    </View>

                    <Text style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: day.goal_achieved ? '#00b894' : '#636e72',
                      width: 60,
                      textAlign: 'right',
                    }}>
                      {day.total_ml}ml
                    </Text>

                    {day.goal_achieved && (
                      <Text style={{ fontSize: 16 }}>✓</Text>
                    )}
                  </View>
                );
              })}
            </View>
          ) : (
            <Text style={{ fontSize: 14, color: '#636e72', textAlign: 'center', paddingVertical: 16 }}>
              No history yet. Start logging your water intake!
            </Text>
          )}
        </View>

        {/* Tips Section */}
        <View style={{
          marginHorizontal: 16,
          marginBottom: 32,
          backgroundColor: '#fff3cd',
          borderRadius: 16,
          padding: 20,
          borderLeftWidth: 4,
          borderLeftColor: '#ffc107',
        }}>
          <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 12, color: '#856404' }}>
            💡 Hydration Tips
          </Text>
          <Text style={{ fontSize: 14, color: '#856404', lineHeight: 20 }}>
            • Drink water first thing in the morning{'\n'}
            • Keep a water bottle with you throughout the day{'\n'}
            • Drink before, during, and after exercise{'\n'}
            • Listen to your body's thirst signals{'\n'}
            • Increase intake in hot weather or during illness
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}