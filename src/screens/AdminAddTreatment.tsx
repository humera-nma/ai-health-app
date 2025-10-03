import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';

type TreatmentFormData = {
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
};

export default function AdminAddTreatment({ route, navigation }: { route: any; navigation: any }) {
  const queryClient = useQueryClient();
  const treatmentId = route.params?.treatmentId;
  const isEditing = !!treatmentId;

  const [formData, setFormData] = useState<TreatmentFormData>({
    name: '',
    slug: '',
    description: '',
    is_active: true,
  });
  const [saving, setSaving] = useState(false);
  const [autoSlug, setAutoSlug] = useState(true);

  // Fetch existing treatment if editing
  const { data: treatment, isLoading } = useQuery({
    queryKey: ['treatment', treatmentId],
    queryFn: async () => {
      if (!treatmentId) return null;
      const response = await api.get(`/catalog/treatments/${treatmentId}/`);
      return response.data;
    },
    enabled: isEditing,
  });

  useEffect(() => {
    if (treatment) {
      setFormData({
        name: treatment.name || '',
        slug: treatment.slug || '',
        description: treatment.description || '',
        is_active: treatment.is_active ?? true,
      });
      setAutoSlug(false);
    }
  }, [treatment]);

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const handleNameChange = (name: string) => {
    setFormData(prev => ({
      ...prev,
      name,
      ...(autoSlug ? { slug: generateSlug(name) } : {})
    }));
  };

  const handleSlugChange = (slug: string) => {
    setAutoSlug(false);
    setFormData(prev => ({ ...prev, slug }));
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      Alert.alert('Validation Error', 'Treatment name is required');
      return false;
    }
    if (!formData.slug.trim()) {
      Alert.alert('Validation Error', 'Slug is required');
      return false;
    }
    if (!/^[a-z0-9-]+$/.test(formData.slug)) {
      Alert.alert('Validation Error', 'Slug can only contain lowercase letters, numbers, and hyphens');
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setSaving(true);
      
      if (isEditing) {
        await api.patch(`/catalog/treatments/${treatmentId}/`, formData);
        Alert.alert('Success', 'Treatment updated successfully');
      } else {
        await api.post('/catalog/treatments/', formData);
        Alert.alert('Success', 'Treatment created successfully');
      }
      
      await queryClient.invalidateQueries({ queryKey: ['admin-treatments'] });
      navigation.goBack();
    } catch (error: any) {
      const errorMessage = error?.response?.data?.detail || 
        error?.response?.data?.slug?.[0] || 
        'Failed to save treatment';
      Alert.alert('Error', errorMessage);
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa' }}>
        <ActivityIndicator size="large" color="#74b9ff" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading treatment...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      <ScrollView style={{ flex: 1 }}>
        <View style={{ padding: 20 }}>
          {/* Header */}
          <View style={{ marginBottom: 24 }}>
            <Text style={{ fontSize: 28, fontWeight: '700', color: '#333', marginBottom: 8 }}>
              {isEditing ? 'Edit Treatment' : 'Add New Treatment'}
            </Text>
            <Text style={{ fontSize: 14, color: '#666' }}>
              {isEditing 
                ? 'Update treatment category details'
                : 'Create a new treatment category for your medications'
              }
            </Text>
          </View>

          {/* Form */}
          <View style={{
            backgroundColor: '#fff',
            padding: 20,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: '#e0e0e0',
            marginBottom: 20
          }}>
            {/* Name */}
            <View style={{ marginBottom: 20 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 }}>
                Treatment Name *
              </Text>
              <TextInput
                value={formData.name}
                onChangeText={handleNameChange}
                placeholder="e.g., Weight loss, Hair loss, Migraines"
                style={{
                  backgroundColor: '#f8f9fa',
                  padding: 14,
                  borderRadius: 10,
                  fontSize: 16,
                  borderWidth: 1,
                  borderColor: '#e0e0e0'
                }}
                placeholderTextColor="#999"
              />
              <Text style={{ fontSize: 12, color: '#666', marginTop: 6 }}>
                The name of the treatment category
              </Text>
            </View>

            {/* Slug */}
            <View style={{ marginBottom: 20 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#333' }}>
                  Slug *
                </Text>
                {!isEditing && (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Switch
                      value={autoSlug}
                      onValueChange={setAutoSlug}
                      trackColor={{ false: '#e0e0e0', true: '#74b9ff' }}
                      thumbColor="#fff"
                    />
                    <Text style={{ fontSize: 12, color: '#666', marginLeft: 8 }}>
                      Auto-generate
                    </Text>
                  </View>
                )}
              </View>
              <TextInput
                value={formData.slug}
                onChangeText={handleSlugChange}
                placeholder="e.g., weight-loss"
                style={{
                  backgroundColor: autoSlug && !isEditing ? '#f0f0f0' : '#f8f9fa',
                  padding: 14,
                  borderRadius: 10,
                  fontSize: 16,
                  borderWidth: 1,
                  borderColor: '#e0e0e0'
                }}
                placeholderTextColor="#999"
                editable={!autoSlug || isEditing}
              />
              <Text style={{ fontSize: 12, color: '#666', marginTop: 6 }}>
                URL-friendly identifier (lowercase, hyphens only)
              </Text>
            </View>

            {/* Description */}
            <View style={{ marginBottom: 20 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 }}>
                Description
              </Text>
              <TextInput
                value={formData.description}
                onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
                placeholder="Brief description of this treatment category..."
                multiline
                numberOfLines={4}
                style={{
                  backgroundColor: '#f8f9fa',
                  padding: 14,
                  borderRadius: 10,
                  fontSize: 16,
                  borderWidth: 1,
                  borderColor: '#e0e0e0',
                  minHeight: 100,
                  textAlignVertical: 'top'
                }}
                placeholderTextColor="#999"
              />
            </View>

            {/* Active Status */}
            <View style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingVertical: 12,
              paddingHorizontal: 16,
              backgroundColor: formData.is_active ? '#e8f5e8' : '#fff3cd',
              borderRadius: 10
            }}>
              <View>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 4 }}>
                  Active Status
                </Text>
                <Text style={{ fontSize: 12, color: '#666' }}>
                  {formData.is_active 
                    ? 'Treatment is visible and available'
                    : 'Treatment is hidden from users'
                  }
                </Text>
              </View>
              <Switch
                value={formData.is_active}
                onValueChange={(value) => setFormData(prev => ({ ...prev, is_active: value }))}
                trackColor={{ false: '#e0e0e0', true: '#00b894' }}
                thumbColor="#fff"
              />
            </View>
          </View>

          {/* Action Buttons */}
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 32 }}>
            <Pressable
              onPress={() => navigation.goBack()}
              style={{
                flex: 1,
                paddingVertical: 16,
                paddingHorizontal: 24,
                borderRadius: 12,
                backgroundColor: '#fff',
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
              onPress={handleSave}
              disabled={saving}
              style={{
                flex: 1,
                paddingVertical: 16,
                paddingHorizontal: 24,
                borderRadius: 12,
                backgroundColor: saving ? '#ddd' : '#74b9ff',
                alignItems: 'center'
              }}
            >
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>
                  {isEditing ? 'Update Treatment' : 'Create Treatment'}
                </Text>
              )}
            </Pressable>
          </View>

          {/* Help Text */}
          <View style={{
            backgroundColor: '#fffbf0',
            padding: 16,
            borderRadius: 12,
            borderLeftWidth: 3,
            borderLeftColor: '#fdcb6e'
          }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 }}>
              💡 Tips
            </Text>
            <Text style={{ fontSize: 13, color: '#666', lineHeight: 20 }}>
              • Use clear, descriptive names (e.g., "Weight loss" instead of "WL"){'\n'}
              • Slugs must be unique and URL-friendly{'\n'}
              • Add a description to help users understand the treatment{'\n'}
              • You can deactivate treatments without deleting them
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}