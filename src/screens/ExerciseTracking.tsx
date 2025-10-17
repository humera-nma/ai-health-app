import React from 'react';
import { View, Text, FlatList, Pressable, ActivityIndicator, ScrollView } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import api from '../api/client';

type ExerciseEntry = {
  id: number;
  exercise_name: string;
  duration_minutes: number;
  intensity: string;
  calories_burned: number;
  occurred_at: string;
  notes?: string;
};

type ExerciseStats = {
  total_minutes: number;
  total_sessions: number;
  total_calories: number;
  goal_minutes_target: number;
  minutes_progress_percent: number;
  current_streak_days: number;
};

export default function ExerciseTracking({ navigation }: { navigation: any }) {
  const { data: entries, isLoading: entriesLoading, refetch } = useQuery({
    queryKey: ['exercise-entries'],
    queryFn: async () => {
      const response = await api.get<ExerciseEntry[]>('/exercise/entries/');
      return response.data;
    },
  });

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['exercise-stats'],
    queryFn: async () => {
      const response = await api.get<ExerciseStats>('/exercise/stats/?period=week');
      return response.data;
    },
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getIntensityColor = (intensity: string) => {
    switch (intensity) {
      case 'low': return '#74b9ff';
      case 'moderate': return '#fdcb6e';
      case 'high': return '#ff7675';
      default: return '#dfe6e9';
    }
  };

  const renderEntry = ({ item }: { item: ExerciseEntry }) => (
    <View style={{
      backgroundColor: '#fff',
      marginBottom: 12,
      padding: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#e0e0e0',
    }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: '#333', flex: 1 }}>
          {item.exercise_name}
        </Text>
        <View style={{
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: 12,
          backgroundColor: getIntensityColor(item.intensity),
        }}>
          <Text style={{ fontSize: 12, fontWeight: '500', color: '#fff' }}>
            {item.intensity.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
        <Text style={{ fontSize: 14, color: '#666' }}>
          ⏱️ {item.duration_minutes} minutes
        </Text>
        <Text style={{ fontSize: 14, color: '#666' }}>
          🔥 {item.calories_burned} cal
        </Text>
      </View>

      <Text style={{ fontSize: 12, color: '#999' }}>
        {formatDate(item.occurred_at)} at {formatTime(item.occurred_at)}
      </Text>

      {item.notes && (
        <Text style={{ fontSize: 13, color: '#666', marginTop: 8, fontStyle: 'italic' }}>
          {item.notes}
        </Text>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      <ScrollView>
        {/* Header */}
        <View style={{ padding: 16, paddingTop: 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={{ fontSize: 24, fontWeight: '700', color: '#333' }}>
                Exercise Tracking
              </Text>
              <Text style={{ fontSize: 14, color: '#666', marginTop: 2 }}>
                Track your workouts and progress
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => navigation.navigate('ExerciseGoals')}
                style={{
                  paddingVertical: 10,
                  paddingHorizontal: 16,
                  backgroundColor: '#74b9ff',
                  borderRadius: 8,
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '500' }}>⚙️ Goals</Text>
              </Pressable>
              <Pressable
                onPress={() => navigation.navigate('AddExercise')}
                style={{
                  paddingVertical: 10,
                  paddingHorizontal: 16,
                  backgroundColor: '#55efc4',
                  borderRadius: 8,
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '500' }}>+ Add</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Stats Summary */}
        {statsLoading ? (
          <View style={{ padding: 16 }}>
            <ActivityIndicator />
          </View>
        ) : stats && (
          <View style={{
            marginHorizontal: 16,
            marginBottom: 16,
            padding: 16,
            backgroundColor: '#fff',
            borderRadius: 12,
            borderWidth: 1,
            borderColor: '#e0e0e0',
          }}>
            <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 12 }}>
              This Week
            </Text>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
              <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 24, fontWeight: '700', color: '#2d5a2d' }}>
                  {stats.total_minutes}
                </Text>
                <Text style={{ fontSize: 12, color: '#666' }}>minutes</Text>
              </View>

              <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 24, fontWeight: '700', color: '#74b9ff' }}>
                  {stats.total_sessions}
                </Text>
                <Text style={{ fontSize: 12, color: '#666' }}>sessions</Text>
              </View>

              <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 24, fontWeight: '700', color: '#fd79a8' }}>
                  {stats.total_calories}
                </Text>
                <Text style={{ fontSize: 12, color: '#666' }}>calories</Text>
              </View>
            </View>

            {/* Progress Bar */}
            <View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={{ fontSize: 12, color: '#666' }}>Weekly Goal</Text>
                <Text style={{ fontSize: 12, fontWeight: '500' }}>
                  {stats.total_minutes} / {stats.goal_minutes_target} min
                </Text>
              </View>
              <View style={{
                height: 8,
                backgroundColor: '#e0e0e0',
                borderRadius: 4,
                overflow: 'hidden',
              }}>
                <View style={{
                  height: '100%',
                  width: `${Math.min(stats.minutes_progress_percent, 100)}%`,
                  backgroundColor: stats.minutes_progress_percent >= 100 ? '#55efc4' : '#74b9ff',
                }} />
              </View>
            </View>

            {stats.current_streak_days > 0 && (
              <View style={{
                marginTop: 12,
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: '#f0f0f0',
                flexDirection: 'row',
                alignItems: 'center',
              }}>
                <Text style={{ fontSize: 20, marginRight: 8 }}>🔥</Text>
                <Text style={{ fontSize: 14, color: '#666' }}>
                  {stats.current_streak_days} day streak!
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Exercise List */}
        <View style={{ paddingHorizontal: 16 }}>
          <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 12, color: '#333' }}>
            Recent Workouts
          </Text>

          {entriesLoading ? (
            <ActivityIndicator style={{ marginTop: 20 }} />
          ) : !entries || entries.length === 0 ? (
            <View style={{
              backgroundColor: '#fff',
              padding: 32,
              borderRadius: 12,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#e0e0e0',
            }}>
              <Text style={{ fontSize: 16, color: '#666', textAlign: 'center', marginBottom: 16 }}>
                No workouts logged yet
              </Text>
              <Pressable
                onPress={() => navigation.navigate('AddExercise')}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 24,
                  backgroundColor: '#55efc4',
                  borderRadius: 8,
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '500', fontSize: 16 }}>
                  Log Your First Workout
                </Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              data={entries}
              renderItem={renderEntry}
              keyExtractor={(item) => item.id.toString()}
              scrollEnabled={false}
            />
          )}
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}