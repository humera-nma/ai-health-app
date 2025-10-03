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
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LineChart } from 'react-native-chart-kit';
import api from '../api/client';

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

  const { data: weights, isLoading } = useQuery({
    queryKey: ['weight-all'],
    queryFn: async () => {
      const response = await api.get('/weight/');
      return response.data as Weight[];
    },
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

    try {
      setSaving(true);
      await api.post('/weight/', {
        value_kg: weightValue,
        occurred_at: new Date().toISOString(),
      });
      
      await queryClient.invalidateQueries({ queryKey: ['weight-all'] });
      await queryClient.invalidateQueries({ queryKey: ['weight-recent'] });
      
      setNewWeight('');
      Alert.alert('Success!', 'Weight entry added successfully! 🎉');
    } catch (error: any) {
      Alert.alert('Error', 'Failed to add weight entry. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // Calculate stats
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

  // Prepare chart data
  const getChartData = () => {
    if (!weights || weights.length === 0) return null;

    const sortedWeights = [...weights].reverse().slice(-10); // Last 10 entries
    const labels = sortedWeights.map((w, i) => {
      if (sortedWeights.length <= 5) {
        return new Date(w.occurred_at).toLocaleDateString('en-GB', { 
          month: 'short', 
          day: 'numeric' 
        });
      }
      return i % 2 === 0 ? new Date(w.occurred_at).toLocaleDateString('en-GB', { 
        month: 'short', 
        day: 'numeric' 
      }) : '';
    });

    const data = sortedWeights.map(w => parseFloat(w.value_kg.toString()));
    
    return { labels, datasets: [{ data }] };
  };

  const chartData = getChartData();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa' }}>
        <ActivityIndicator size="large" color="#74b9ff" />
        <Text style={{ marginTop: 12, color: '#666', fontSize: 16 }}>Loading your progress...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      {/* Header */}
      <View style={{ 
        padding: 20, 
        paddingTop: 20,
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      }}>
        <Text style={{ fontSize: 28, fontWeight: '700', color: '#333', marginBottom: 4 }}>
          Weight Tracking
        </Text>
        <Text style={{ fontSize: 16, color: '#666' }}>
          Monitor your progress and stay motivated! 💪
        </Text>
      </View>

      <View style={{ padding: 16 }}>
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
                placeholder="Enter weight"
                keyboardType="decimal-pad"
                style={{
                  borderWidth: 2,
                  borderColor: '#e9ecef',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 18,
                  backgroundColor: '#f8f9fa',
                  textAlign: 'center',
                }}
                placeholderTextColor="#999"
              />
              <Text style={{ textAlign: 'center', color: '#666', marginTop: 8, fontSize: 14 }}>
                kilograms (kg)
              </Text>
            </View>
            
            <Pressable
              onPress={addWeight}
              disabled={saving}
              style={{
                backgroundColor: saving ? '#ddd' : '#74b9ff',
                paddingVertical: 16,
                paddingHorizontal: 24,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 56,
              }}
            >
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>
                  Add ✨
                </Text>
              )}
            </Pressable>
          </View>
        </View>

        {/* Stats Cards */}
        {stats && (
          <View style={{ flexDirection: 'row', marginBottom: 20, gap: 8 }}>
            <StatCard
              title="Current Weight"
              value={`${stats.current} kg`}
              color="#74b9ff"
              icon="⚖️"
            />
            <StatCard
              title="Recent Change"
              value={stats.weeklyChange ? `${stats.weeklyChange > 0 ? '+' : ''}${stats.weeklyChange.toFixed(1)} kg` : 'N/A'}
              subtitle="Since last entry"
              color={!stats.weeklyChange ? '#666' : stats.weeklyChange > 0 ? '#e17055' : '#00b894'}
              icon={!stats.weeklyChange ? '📊' : stats.weeklyChange > 0 ? '📈' : '📉'}
            />
            <StatCard
              title="Total Change"
              value={`${stats.totalChange > 0 ? '+' : ''}${stats.totalChange.toFixed(1)} kg`}
              subtitle={`${stats.entries} entries`}
              color={stats.totalChange > 0 ? '#e17055' : '#00b894'}
              icon={stats.totalChange > 0 ? '📈' : '📉'}
            />
          </View>
        )}

        {/* BMI Section */}
        {bmi && <BMIIndicator bmi={bmi} />}

        {/* Progress Chart */}
        {chartData && chartData.datasets[0].data.length > 1 && (
          <View style={{
            backgroundColor: '#fff',
            padding: 20,
            borderRadius: 16,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: '#f0f0f0'
          }}>
            <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 16, textAlign: 'center' }}>
              📈 Progress Chart
            </Text>
            
            <LineChart
              data={chartData}
              width={chartWidth - 40}
              height={220}
              chartConfig={{
                backgroundColor: '#ffffff',
                backgroundGradientFrom: '#ffffff',
                backgroundGradientTo: '#ffffff',
                decimalPlaces: 1,
                color: (opacity = 1) => `rgba(116, 185, 255, ${opacity})`,
                labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity * 0.7})`,
                style: { borderRadius: 16 },
                propsForDots: {
                  r: '4',
                  strokeWidth: '2',
                  stroke: '#74b9ff',
                  fill: '#ffffff'
                },
                propsForBackgroundLines: {
                  strokeDasharray: '',
                  stroke: '#f0f0f0',
                  strokeWidth: 1
                },
              }}
              bezier
              style={{
                marginVertical: 8,
                borderRadius: 16,
              }}
            />
          </View>
        )}

        {/* Weight History */}
        {weights && weights.length > 0 && (
          <View style={{
            backgroundColor: '#fff',
            padding: 20,
            borderRadius: 16,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: '#f0f0f0'
          }}>
            <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 16 }}>
              📋 Recent Entries
            </Text>
            
            {weights.slice(0, 5).map((weight, index) => (
              <View key={weight.id} style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingVertical: 12,
                borderBottomWidth: index < 4 ? 1 : 0,
                borderBottomColor: '#f0f0f0'
              }}>
                <View>
                  <Text style={{ fontSize: 16, fontWeight: '500' }}>
                    {weight.value_kg} kg
                  </Text>
                  <Text style={{ fontSize: 12, color: '#666' }}>
                    {new Date(weight.occurred_at).toLocaleDateString('en-GB', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </Text>
                </View>
                
                {index === 0 && (
                  <View style={{
                    backgroundColor: '#74b9ff20',
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 8
                  }}>
                    <Text style={{ fontSize: 12, color: '#74b9ff', fontWeight: '500' }}>
                      Latest
                    </Text>
                  </View>
                )}
              </View>
            ))}
            
            {weights.length > 5 && (
              <Text style={{ textAlign: 'center', color: '#666', marginTop: 12, fontSize: 14 }}>
                ... and {weights.length - 5} more entries
              </Text>
            )}
          </View>
        )}

        {/* Empty State */}
        {(!weights || weights.length === 0) && (
          <View style={{
            backgroundColor: '#fff',
            padding: 32,
            borderRadius: 16,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: '#f0f0f0'
          }}>
            <Text style={{ fontSize: 48, marginBottom: 16 }}>📊</Text>
            <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 8, textAlign: 'center' }}>
              Start Your Weight Journey
            </Text>
            <Text style={{ fontSize: 14, color: '#666', textAlign: 'center', lineHeight: 20 }}>
              Add your first weight entry above to begin tracking your progress.
              You'll see beautiful charts and insights as you log more data!
            </Text>
          </View>
        )}

        {/* Bottom Padding */}
        <View style={{ height: 40 }} />
      </View>
    </ScrollView>
  );
}