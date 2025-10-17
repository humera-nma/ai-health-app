import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';

// Use API exercise types instead of hardcoded
type ExerciseType = {
  id: number;
  name: string;
  category: string;
  met_low: number;
  met_moderate: number;
  met_high: number;
};

// Predefined duration options (in minutes)
const DURATION_OPTIONS = [
  { label: '5 minutes', value: 5 },
  { label: '10 minutes', value: 10 },
  { label: '15 minutes', value: 15 },
  { label: '20 minutes', value: 20 },
  { label: '30 minutes', value: 30 },
  { label: '45 minutes', value: 45 },
  { label: '60 minutes', value: 60 },
  { label: '90 minutes', value: 90 },
  { label: '120 minutes', value: 120 },
];

// Predefined intensity options
const INTENSITY_OPTIONS = [
  { label: 'Low', value: 'low' },
  { label: 'Moderate', value: 'moderate' },
  { label: 'High', value: 'high' },
];

export function AddExercise({ navigation }: { navigation: any }) {
  const [selectedExerciseType, setSelectedExerciseType] = useState<ExerciseType | null>(null);
  const [customName, setCustomName] = useState('');
  const [duration, setDuration] = useState(0);
  const [intensity, setIntensity] = useState('moderate');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [estimatedCalories, setEstimatedCalories] = useState<number | null>(null);
  
  // Modal states
  const [showExerciseModal, setShowExerciseModal] = useState(false);
  const [showDurationModal, setShowDurationModal] = useState(false);
  const [showIntensityModal, setShowIntensityModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const queryClient = useQueryClient();

  // Fetch exercise types from API
  const { data: exerciseTypes, isLoading: loadingTypes } = useQuery({
    queryKey: ['exercise-types'],
    queryFn: async () => {
      const response = await api.get<ExerciseType[]>('/exercise/types/');
      return response.data;
    },
  });

  // Filter exercises by search
  const filteredExercises = exerciseTypes?.filter(ex =>
    ex.name.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  // Group exercises by category
  const groupedExercises = filteredExercises.reduce((acc, ex) => {
    if (!acc[ex.category]) acc[ex.category] = [];
    acc[ex.category].push(ex);
    return acc;
  }, {} as Record<string, ExerciseType[]>);

  // Estimate calories when inputs change
  useEffect(() => {
    if (duration > 0 && intensity && selectedExerciseType) {
      estimateCalories();
    } else {
      setEstimatedCalories(null);
    }
  }, [duration, intensity, selectedExerciseType]);

  const estimateCalories = async () => {
    if (!selectedExerciseType) return;
    
    try {
      const response = await api.post('/exercise/estimate-calories/', {
        exercise_type_id: selectedExerciseType.id,
        duration_minutes: duration,
        intensity: intensity,
      });
      setEstimatedCalories(response.data.estimated_calories);
    } catch (error) {
      console.error('Failed to estimate calories:', error);
    }
  };

  const handleSubmit = async () => {
    console.log('=== SUBMIT EXERCISE ===');
    
    // Validation
    if (!selectedExerciseType && !customName.trim()) {
      Alert.alert('Error', 'Please select an exercise or enter a custom name');
      return;
    }

    if (duration === 0) {
      Alert.alert('Error', 'Please select duration');
      return;
    }

    if (!intensity.trim()) {
      Alert.alert('Error', 'Please select intensity');
      return;
    }

    setIsSubmitting(true);
    
    // Build payload - use exercise_type if selected, otherwise custom_name
    const payload: any = {
      duration_minutes: duration,
      intensity: intensity,
      occurred_at: new Date().toISOString(),
    };

    if (selectedExerciseType) {
      payload.exercise_type = selectedExerciseType.id;
    } else {
      payload.custom_name = customName.trim();
    }

    if (notes.trim()) {
      payload.notes = notes.trim();
    }
    
    console.log('Payload:', JSON.stringify(payload, null, 2));
    
    try {
      const response = await api.post('/exercise/entries/', payload);
      console.log('Success:', response.data);

      // Invalidate queries to refresh data
      await queryClient.invalidateQueries({ queryKey: ['exercise-entries'] });
      await queryClient.invalidateQueries({ queryKey: ['exercise-stats'] });
      await queryClient.invalidateQueries({ queryKey: ['exercise-stats-week'] });
      
      Alert.alert('Success', 'Exercise logged successfully!');
      navigation.goBack();
    } catch (error: any) {
      console.error('Error:', error.response?.data || error.message);
      
      let errorMessage = 'Failed to add exercise';
      if (error.response?.data) {
        if (typeof error.response.data === 'string') {
          errorMessage = error.response.data;
        } else if (error.response.data.detail) {
          errorMessage = error.response.data.detail;
        } else {
          errorMessage = JSON.stringify(error.response.data);
        }
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'cardio': return '🏃';
      case 'strength': return '💪';
      case 'flexibility': return '🧘';
      case 'sports': return '⚽';
      default: return '🏋️';
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      <View style={{ padding: 20 }}>
        <View style={{ backgroundColor: '#fff', borderRadius: 12, padding: 20, marginBottom: 20 }}>
          <Text style={{ fontSize: 24, fontWeight: '700', color: '#333', marginBottom: 20 }}>
            Log Exercise
          </Text>

          {/* Exercise Name */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 8 }}>
              Exercise *
            </Text>
            <Pressable
              onPress={() => setShowExerciseModal(true)}
              style={{
                borderWidth: 1,
                borderColor: '#e0e0e0',
                borderRadius: 8,
                padding: 12,
                backgroundColor: '#fff',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text style={{ 
                fontSize: 16, 
                color: selectedExerciseType || customName ? '#333' : '#999' 
              }}>
                {selectedExerciseType?.name || customName || 'Select an exercise'}
              </Text>
              <Text style={{ fontSize: 16, color: '#666' }}>▼</Text>
            </Pressable>
          </View>

          {/* Duration */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 8 }}>
              Duration *
            </Text>
            <Pressable
              onPress={() => setShowDurationModal(true)}
              style={{
                borderWidth: 1,
                borderColor: '#e0e0e0',
                borderRadius: 8,
                padding: 12,
                backgroundColor: '#fff',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text style={{ 
                fontSize: 16, 
                color: duration > 0 ? '#333' : '#999' 
              }}>
                {duration > 0 ? `${duration} minutes` : 'Select duration'}
              </Text>
              <Text style={{ fontSize: 16, color: '#666' }}>▼</Text>
            </Pressable>
          </View>

          {/* Intensity */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 8 }}>
              Intensity *
            </Text>
            <Pressable
              onPress={() => setShowIntensityModal(true)}
              style={{
                borderWidth: 1,
                borderColor: '#e0e0e0',
                borderRadius: 8,
                padding: 12,
                backgroundColor: '#fff',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text style={{ 
                fontSize: 16, 
                color: intensity ? '#333' : '#999' 
              }}>
                {intensity ? INTENSITY_OPTIONS.find(opt => opt.value === intensity)?.label : 'Select intensity'}
              </Text>
              <Text style={{ fontSize: 16, color: '#666' }}>▼</Text>
            </Pressable>
          </View>

          {/* Estimated Calories */}
          {estimatedCalories && (
            <View style={{
              marginBottom: 16,
              padding: 12,
              backgroundColor: '#e8f5e8',
              borderRadius: 8,
              borderWidth: 1,
              borderColor: '#55efc4',
            }}>
              <Text style={{ fontSize: 14, color: '#2d5a2d', fontWeight: '500' }}>
                🔥 Estimated Calories: {estimatedCalories} cal
              </Text>
              <Text style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                Based on your weight and exercise intensity
              </Text>
            </View>
          )}

          {/* Notes */}
          <View style={{ marginBottom: 24 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 8 }}>
              Notes (optional)
            </Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="How did you feel?"
              multiline
              numberOfLines={3}
              style={{
                borderWidth: 1,
                borderColor: '#e0e0e0',
                borderRadius: 8,
                padding: 12,
                fontSize: 16,
                backgroundColor: '#fff',
                height: 80,
                textAlignVertical: 'top',
              }}
            />
          </View>

          {/* Submit Button */}
          <Pressable
            onPress={handleSubmit}
            disabled={isSubmitting}
            style={{
              backgroundColor: isSubmitting ? '#ccc' : '#55efc4',
              paddingVertical: 16,
              borderRadius: 8,
              alignItems: 'center',
            }}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: '#fff', fontSize: 18, fontWeight: '600' }}>
                Log Exercise
              </Text>
            )}
          </Pressable>
        </View>
      </View>

      {/* Exercise Selection Modal */}
      <Modal
        visible={showExerciseModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowExerciseModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'flex-end',
        }}>
          <View style={{
            backgroundColor: '#fff',
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            maxHeight: '80%',
          }}>
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: 20,
              borderBottomWidth: 1,
              borderBottomColor: '#e0e0e0',
            }}>
              <Text style={{ fontSize: 18, fontWeight: '600', color: '#333' }}>
                Select Exercise
              </Text>
              <Pressable onPress={() => setShowExerciseModal(false)}>
                <Text style={{ fontSize: 18, color: '#666' }}>✕</Text>
              </Pressable>
            </View>
            
            {/* Search Box */}
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search exercises..."
              style={{
                padding: 12,
                borderBottomWidth: 1,
                borderBottomColor: '#f0f0f0',
                fontSize: 16,
              }}
            />

            <ScrollView style={{ maxHeight: 500 }}>
              {loadingTypes ? (
                <ActivityIndicator style={{ padding: 20 }} />
              ) : Object.keys(groupedExercises).length === 0 ? (
                <View style={{ padding: 20 }}>
                  <Text style={{ textAlign: 'center', color: '#666' }}>
                    No exercises found. Run: python manage.py seed_exercise_catalog
                  </Text>
                </View>
              ) : (
                Object.entries(groupedExercises).map(([category, exercises]) => (
                  <View key={category}>
                    <Text style={{
                      padding: 12,
                      paddingLeft: 16,
                      backgroundColor: '#f8f9fa',
                      fontSize: 14,
                      fontWeight: '600',
                      color: '#666',
                    }}>
                      {getCategoryIcon(category)} {category.toUpperCase()}
                    </Text>
                    {exercises.map((exercise) => (
                      <Pressable
                        key={exercise.id}
                        onPress={() => {
                          setSelectedExerciseType(exercise);
                          setCustomName('');
                          setShowExerciseModal(false);
                          setSearchQuery('');
                        }}
                        style={{
                          padding: 16,
                          borderBottomWidth: 1,
                          borderBottomColor: '#f0f0f0',
                          backgroundColor: selectedExerciseType?.id === exercise.id ? '#f0f8ff' : '#fff',
                        }}
                      >
                        <Text style={{
                          fontSize: 16,
                          color: selectedExerciseType?.id === exercise.id ? '#74b9ff' : '#333',
                          fontWeight: selectedExerciseType?.id === exercise.id ? '600' : '400',
                        }}>
                          {exercise.name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ))
              )}

              {/* Custom Exercise Option */}
              <View style={{ padding: 16, borderTopWidth: 2, borderTopColor: '#e0e0e0' }}>
                <Text style={{ fontSize: 14, fontWeight: '600', marginBottom: 8 }}>
                  Or enter custom exercise:
                </Text>
                <TextInput
                  value={customName}
                  onChangeText={(text) => {
                    setCustomName(text);
                    setSelectedExerciseType(null);
                  }}
                  placeholder="e.g., Morning walk"
                  style={{
                    borderWidth: 1,
                    borderColor: '#ddd',
                    borderRadius: 8,
                    padding: 12,
                    fontSize: 16,
                  }}
                />
                {customName && (
                  <Pressable
                    onPress={() => setShowExerciseModal(false)}
                    style={{
                      marginTop: 12,
                      padding: 12,
                      backgroundColor: '#74b9ff',
                      borderRadius: 8,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: '#fff', fontWeight: '600' }}>
                      Use "{customName}"
                    </Text>
                  </Pressable>
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Duration Selection Modal */}
      <Modal
        visible={showDurationModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDurationModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'flex-end',
        }}>
          <View style={{
            backgroundColor: '#fff',
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            maxHeight: '50%',
          }}>
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: 20,
              borderBottomWidth: 1,
              borderBottomColor: '#e0e0e0',
            }}>
              <Text style={{ fontSize: 18, fontWeight: '600', color: '#333' }}>
                Select Duration
              </Text>
              <Pressable onPress={() => setShowDurationModal(false)}>
                <Text style={{ fontSize: 18, color: '#666' }}>✕</Text>
              </Pressable>
            </View>
            
            <ScrollView>
              {DURATION_OPTIONS.map((option, index) => (
                <Pressable
                  key={index}
                  onPress={() => {
                    setDuration(option.value);
                    setShowDurationModal(false);
                  }}
                  style={{
                    padding: 16,
                    borderBottomWidth: 1,
                    borderBottomColor: '#f0f0f0',
                    backgroundColor: duration === option.value ? '#f0f8ff' : '#fff',
                  }}
                >
                  <Text style={{
                    fontSize: 16,
                    color: duration === option.value ? '#74b9ff' : '#333',
                    fontWeight: duration === option.value ? '600' : '400',
                  }}>
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Intensity Selection Modal */}
      <Modal
        visible={showIntensityModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowIntensityModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'flex-end',
        }}>
          <View style={{
            backgroundColor: '#fff',
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            maxHeight: '40%',
          }}>
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: 20,
              borderBottomWidth: 1,
              borderBottomColor: '#e0e0e0',
            }}>
              <Text style={{ fontSize: 18, fontWeight: '600', color: '#333' }}>
                Select Intensity
              </Text>
              <Pressable onPress={() => setShowIntensityModal(false)}>
                <Text style={{ fontSize: 18, color: '#666' }}>✕</Text>
              </Pressable>
            </View>
            
            <ScrollView>
              {INTENSITY_OPTIONS.map((option, index) => (
                <Pressable
                  key={index}
                  onPress={() => {
                    setIntensity(option.value);
                    setShowIntensityModal(false);
                  }}
                  style={{
                    padding: 16,
                    borderBottomWidth: 1,
                    borderBottomColor: '#f0f0f0',
                    backgroundColor: intensity === option.value ? '#f0f8ff' : '#fff',
                  }}
                >
                  <Text style={{
                    fontSize: 16,
                    color: intensity === option.value ? '#74b9ff' : '#333',
                    fontWeight: intensity === option.value ? '600' : '400',
                  }}>
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}