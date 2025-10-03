import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';

type Variant = {
  id?: number;
  title: string;
  position: number;
  recommended_frequency: string;
  custom_interval_days: number | null;
  recommended_time: string;
  dosing_instructions: string;
};

type Strength = {
  id?: number;
  strength_value: string;
  strength_unit: string;
  position: number;
  variants: Variant[];
};

type ProductFormData = {
  treatment_id: string;
  brand_name: string;
  generic_name: string;
  form: string;
  route: string;
  strengths: Strength[];
};

const DRUG_FORMS = [
  'Prefilled Pen', 'Tablet', 'Capsule', 'Nasal Spray', 
  'Solution', 'Patch', 'Other'
];

const ROUTES = [
  'oral', 'sc', 'im', 'iv', 'topical', 'nasal', 'inhaled'
];

const UNITS = [
  'mg', 'µg', 'mg/mL', '%w/v', 'capsule', 'tablet', 'mg per pen', 'dose'
];

const FREQUENCIES = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Bi-weekly (Every 2 weeks)' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'as_needed', label: 'As needed' },
  { value: 'custom', label: 'Custom interval' },
];

interface SelectFieldProps {
  label: string;
  value: string;
  options: string[] | { value: string; label: string }[];
  onSelect: (value: string) => void;
  placeholder?: string;
}

function SelectField({ label, value, options, onSelect, placeholder }: SelectFieldProps) {
  const [showOptions, setShowOptions] = useState(false);
  
  const displayValue = typeof options[0] === 'string' 
    ? value 
    : (options as { value: string; label: string }[]).find(opt => opt.value === value)?.label || value;
  
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 }}>
        {label}
      </Text>
      <Pressable
        onPress={() => setShowOptions(!showOptions)}
        style={{
          backgroundColor: '#f8f9fa',
          padding: 14,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: '#e0e0e0'
        }}
      >
        <Text style={{ color: value ? '#333' : '#999', fontSize: 16 }}>
          {value ? displayValue : (placeholder || `Select ${label.toLowerCase()}`)}
        </Text>
      </Pressable>
      
      {showOptions && (
        <View style={{
          backgroundColor: '#fff',
          borderWidth: 1,
          borderColor: '#e0e0e0',
          borderRadius: 10,
          marginTop: 4,
          maxHeight: 200,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
        }}>
          <ScrollView>
            {options.map((option) => {
              const optValue = typeof option === 'string' ? option : option.value;
              const optLabel = typeof option === 'string' ? option : option.label;
              
              return (
                <Pressable
                  key={optValue}
                  onPress={() => {
                    onSelect(optValue);
                    setShowOptions(false);
                  }}
                  style={{
                    padding: 14,
                    borderBottomWidth: 1,
                    borderBottomColor: '#f0f0f0',
                    backgroundColor: value === optValue ? '#f8f9fa' : '#fff'
                  }}
                >
                  <Text style={{ 
                    color: '#333',
                    fontWeight: value === optValue ? '600' : '400'
                  }}>
                    {optLabel}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

export default function AdminAddProduct({ route, navigation }: { route: any; navigation: any }) {
  const queryClient = useQueryClient();
  const productId = route.params?.productId;
  const isEditing = !!productId;

  const [formData, setFormData] = useState<ProductFormData>({
    treatment_id: '',
    brand_name: '',
    generic_name: '',
    form: 'Tablet',
    route: 'oral',
    strengths: []
  });
  
  const [saving, setSaving] = useState(false);
  const [expandedStrength, setExpandedStrength] = useState<number | null>(null);

  const { data: treatments } = useQuery({
    queryKey: ['admin-treatments'],
    queryFn: async () => {
      const response = await api.get('/catalog/treatments/');
      return response.data;
    },
  });

  // Fetch existing product if editing
  const { data: product, isLoading } = useQuery({
    queryKey: ['product', productId],
    queryFn: async () => {
      if (!productId) return null;
      const response = await api.get(`/catalog/medications/${productId}/`);
      return response.data;
    },
    enabled: isEditing,
  });

  useEffect(() => {
    if (product) {
      setFormData({
        treatment_id: product.treatment.id.toString(),
        brand_name: product.brand_name || '',
        generic_name: product.generic_name || '',
        form: product.form || 'Tablet',
        route: product.route || 'oral',
        strengths: product.strengths || []
      });
    }
  }, [product]);

  const addStrength = () => {
    setFormData(prev => ({
      ...prev,
      strengths: [
        ...prev.strengths,
        {
          strength_value: '',
          strength_unit: 'mg',
          position: prev.strengths.length,
          variants: []
        }
      ]
    }));
    setExpandedStrength(formData.strengths.length);
  };

  const removeStrength = (index: number) => {
    setFormData(prev => ({
      ...prev,
      strengths: prev.strengths.filter((_, i) => i !== index)
    }));
  };

  const updateStrength = (index: number, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      strengths: prev.strengths.map((s, i) => 
        i === index ? { ...s, [field]: value } : s
      )
    }));
  };

  const addVariant = (strengthIndex: number) => {
    setFormData(prev => ({
      ...prev,
      strengths: prev.strengths.map((s, i) => 
        i === strengthIndex 
          ? {
              ...s,
              variants: [
                ...s.variants,
                {
                  title: '',
                  position: s.variants.length,
                  recommended_frequency: 'daily',
                  custom_interval_days: null,
                  recommended_time: '09:00:00',
                  dosing_instructions: ''
                }
              ]
            }
          : s
      )
    }));
  };

  const removeVariant = (strengthIndex: number, variantIndex: number) => {
    setFormData(prev => ({
      ...prev,
      strengths: prev.strengths.map((s, i) => 
        i === strengthIndex
          ? {
              ...s,
              variants: s.variants.filter((_, vi) => vi !== variantIndex)
            }
          : s
      )
    }));
  };

  const updateVariant = (strengthIndex: number, variantIndex: number, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      strengths: prev.strengths.map((s, i) => 
        i === strengthIndex
          ? {
              ...s,
              variants: s.variants.map((v, vi) => 
                vi === variantIndex ? { ...v, [field]: value } : v
              )
            }
          : s
      )
    }));
  };

  const validateForm = () => {
    if (!formData.treatment_id) {
      Alert.alert('Validation Error', 'Please select a treatment');
      return false;
    }
    if (!formData.brand_name.trim()) {
      Alert.alert('Validation Error', 'Brand name is required');
      return false;
    }
    if (formData.strengths.length === 0) {
      Alert.alert('Validation Error', 'Please add at least one strength');
      return false;
    }
    for (const strength of formData.strengths) {
      if (!strength.strength_value || !strength.strength_unit) {
        Alert.alert('Validation Error', 'All strengths must have a value and unit');
        return false;
      }
    }
    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setSaving(true);
      
      if (isEditing) {
        await api.patch(`/catalog/medications/${productId}/`, formData);
        Alert.alert('Success', 'Product updated successfully');
      } else {
        await api.post('/catalog/medications/', formData);
        Alert.alert('Success', 'Product created successfully');
      }
      
      await queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      navigation.goBack();
    } catch (error: any) {
      const errorMessage = error?.response?.data?.detail || 'Failed to save product';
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
        <Text style={{ marginTop: 12, color: '#666' }}>Loading product...</Text>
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
              {isEditing ? 'Edit Medication' : 'Add New Medication'}
            </Text>
            <Text style={{ fontSize: 14, color: '#666' }}>
              {isEditing 
                ? 'Update medication details, strengths, and variants'
                : 'Create a new medication with strengths and pack sizes'
              }
            </Text>
          </View>

          {/* Basic Info */}
          <View style={{
            backgroundColor: '#fff',
            padding: 20,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: '#e0e0e0',
            marginBottom: 20
          }}>
            <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 16, color: '#333' }}>
              📋 Basic Information
            </Text>

            {/* Treatment */}
            <SelectField
              label="Treatment Category *"
              value={formData.treatment_id}
              options={treatments?.map((t: any) => ({ 
                value: t.id.toString(), 
                label: t.name 
              })) || []}
              onSelect={(value) => setFormData(prev => ({ ...prev, treatment_id: value }))}
              placeholder="Select treatment category"
            />

            {/* Brand Name */}
            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 }}>
                Brand Name *
              </Text>
              <TextInput
                value={formData.brand_name}
                onChangeText={(text) => setFormData(prev => ({ ...prev, brand_name: text }))}
                placeholder="e.g., Mounjaro, Wegovy, Orlistat"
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
            </View>

            {/* Generic Name */}
            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 }}>
                Generic Name
              </Text>
              <TextInput
                value={formData.generic_name}
                onChangeText={(text) => setFormData(prev => ({ ...prev, generic_name: text }))}
                placeholder="e.g., tirzepatide, semaglutide"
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
            </View>

            {/* Form */}
            <SelectField
              label="Form *"
              value={formData.form}
              options={DRUG_FORMS}
              onSelect={(value) => setFormData(prev => ({ ...prev, form: value }))}
            />

            {/* Route */}
            <SelectField
              label="Route *"
              value={formData.route}
              options={ROUTES}
              onSelect={(value) => setFormData(prev => ({ ...prev, route: value }))}
            />
          </View>

          {/* Strengths */}
          <View style={{
            backgroundColor: '#fff',
            padding: 20,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: '#e0e0e0',
            marginBottom: 20
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontSize: 18, fontWeight: '600', color: '#333' }}>
                ⚡ Strengths & Variants
              </Text>
              <Pressable
                onPress={addStrength}
                style={{
                  paddingVertical: 8,
                  paddingHorizontal: 16,
                  backgroundColor: '#74b9ff',
                  borderRadius: 8
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>
                  + Add Strength
                </Text>
              </Pressable>
            </View>

            {formData.strengths.length === 0 ? (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ fontSize: 14, color: '#999', textAlign: 'center' }}>
                  No strengths added yet.{'\n'}Click "Add Strength" to create one.
                </Text>
              </View>
            ) : (
              formData.strengths.map((strength, sIndex) => (
                <View 
                  key={sIndex}
                  style={{
                    backgroundColor: '#f8f9fa',
                    padding: 16,
                    borderRadius: 12,
                    marginBottom: 12,
                    borderWidth: 1,
                    borderColor: '#e0e0e0'
                  }}
                >
                  {/* Strength Header */}
                  <Pressable
                    onPress={() => setExpandedStrength(expandedStrength === sIndex ? null : sIndex)}
                    style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: expandedStrength === sIndex ? 16 : 0 }}
                  >
                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#333' }}>
                      Strength #{sIndex + 1} {strength.strength_value && `(${strength.strength_value}${strength.strength_unit})`}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Pressable onPress={() => removeStrength(sIndex)}>
                        <Text style={{ fontSize: 18 }}>🗑️</Text>
                      </Pressable>
                      <Text style={{ fontSize: 18 }}>
                        {expandedStrength === sIndex ? '▼' : '▶'}
                      </Text>
                    </View>
                  </Pressable>

                  {/* Strength Details (Expanded) */}
                  {expandedStrength === sIndex && (
                    <View>
                      {/* Value & Unit */}
                      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                        <View style={{ flex: 2 }}>
                          <Text style={{ fontSize: 13, fontWeight: '600', color: '#333', marginBottom: 6 }}>
                            Value *
                          </Text>
                          <TextInput
                            value={strength.strength_value}
                            onChangeText={(text) => updateStrength(sIndex, 'strength_value', text)}
                            placeholder="e.g., 2.5"
                            keyboardType="decimal-pad"
                            style={{
                              backgroundColor: '#fff',
                              padding: 12,
                              borderRadius: 8,
                              fontSize: 15,
                              borderWidth: 1,
                              borderColor: '#e0e0e0'
                            }}
                            placeholderTextColor="#999"
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 13, fontWeight: '600', color: '#333', marginBottom: 6 }}>
                            Unit *
                          </Text>
                          <SelectField
                            label=""
                            value={strength.strength_unit}
                            options={UNITS}
                            onSelect={(value) => updateStrength(sIndex, 'strength_unit', value)}
                          />
                        </View>
                      </View>

                      {/* Variants */}
                      <View style={{ 
                        backgroundColor: '#fff', 
                        padding: 12, 
                        borderRadius: 8,
                        marginTop: 8
                      }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                          <Text style={{ fontSize: 14, fontWeight: '600', color: '#333' }}>
                            📦 Pack Sizes / Variants
                          </Text>
                          <Pressable
                            onPress={() => addVariant(sIndex)}
                            style={{
                              paddingVertical: 6,
                              paddingHorizontal: 12,
                              backgroundColor: '#00b894',
                              borderRadius: 6
                            }}
                          >
                            <Text style={{ color: '#fff', fontWeight: '600', fontSize: 12 }}>
                              + Add Variant
                            </Text>
                          </Pressable>
                        </View>

                        {strength.variants.length === 0 ? (
                          <Text style={{ fontSize: 12, color: '#999', textAlign: 'center', paddingVertical: 8 }}>
                            No variants yet
                          </Text>
                        ) : (
                          strength.variants.map((variant, vIndex) => (
                            <View 
                              key={vIndex}
                              style={{
                                backgroundColor: '#f8f9fa',
                                padding: 12,
                                borderRadius: 8,
                                marginBottom: 8,
                                borderWidth: 1,
                                borderColor: '#e0e0e0'
                              }}
                            >
                              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                                <Text style={{ fontSize: 13, fontWeight: '600', color: '#333' }}>
                                  Variant #{vIndex + 1}
                                </Text>
                                <Pressable onPress={() => removeVariant(sIndex, vIndex)}>
                                  <Text style={{ fontSize: 16 }}>🗑️</Text>
                                </Pressable>
                              </View>

                              {/* Title */}
                              <View style={{ marginBottom: 8 }}>
                                <Text style={{ fontSize: 12, fontWeight: '600', color: '#333', marginBottom: 4 }}>
                                  Title *
                                </Text>
                                <TextInput
                                  value={variant.title}
                                  onChangeText={(text) => updateVariant(sIndex, vIndex, 'title', text)}
                                  placeholder="e.g., 4-week supply, starter pack"
                                  style={{
                                    backgroundColor: '#fff',
                                    padding: 10,
                                    borderRadius: 6,
                                    fontSize: 14,
                                    borderWidth: 1,
                                    borderColor: '#e0e0e0'
                                  }}
                                  placeholderTextColor="#999"
                                />
                              </View>

                              {/* Frequency */}
                              <View style={{ marginBottom: 8 }}>
                                <Text style={{ fontSize: 12, fontWeight: '600', color: '#333', marginBottom: 4 }}>
                                  Frequency
                                </Text>
                                <SelectField
                                  label=""
                                  value={variant.recommended_frequency}
                                  options={FREQUENCIES}
                                  onSelect={(value) => updateVariant(sIndex, vIndex, 'recommended_frequency', value)}
                                />
                              </View>

                              {/* Custom Interval (if custom selected) */}
                              {variant.recommended_frequency === 'custom' && (
                                <View style={{ marginBottom: 8 }}>
                                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#333', marginBottom: 4 }}>
                                    Interval (days)
                                  </Text>
                                  <TextInput
                                    value={variant.custom_interval_days?.toString() || ''}
                                    onChangeText={(text) => updateVariant(sIndex, vIndex, 'custom_interval_days', parseInt(text) || null)}
                                    placeholder="e.g., 10"
                                    keyboardType="number-pad"
                                    style={{
                                      backgroundColor: '#fff',
                                      padding: 10,
                                      borderRadius: 6,
                                      fontSize: 14,
                                      borderWidth: 1,
                                      borderColor: '#e0e0e0'
                                    }}
                                    placeholderTextColor="#999"
                                  />
                                </View>
                              )}

                              {/* Recommended Time */}
                              <View style={{ marginBottom: 8 }}>
                                <Text style={{ fontSize: 12, fontWeight: '600', color: '#333', marginBottom: 4 }}>
                                  Recommended Time
                                </Text>
                                <TextInput
                                  value={variant.recommended_time}
                                  onChangeText={(text) => updateVariant(sIndex, vIndex, 'recommended_time', text)}
                                  placeholder="e.g., 09:00:00"
                                  style={{
                                    backgroundColor: '#fff',
                                    padding: 10,
                                    borderRadius: 6,
                                    fontSize: 14,
                                    borderWidth: 1,
                                    borderColor: '#e0e0e0'
                                  }}
                                  placeholderTextColor="#999"
                                />
                                <Text style={{ fontSize: 11, color: '#666', marginTop: 4 }}>
                                  Format: HH:MM:SS (24-hour)
                                </Text>
                              </View>

                              {/* Dosing Instructions */}
                              <View>
                                <Text style={{ fontSize: 12, fontWeight: '600', color: '#333', marginBottom: 4 }}>
                                  Dosing Instructions
                                </Text>
                                <TextInput
                                  value={variant.dosing_instructions}
                                  onChangeText={(text) => updateVariant(sIndex, vIndex, 'dosing_instructions', text)}
                                  placeholder="e.g., Take with food, inject subcutaneously"
                                  multiline
                                  numberOfLines={2}
                                  style={{
                                    backgroundColor: '#fff',
                                    padding: 10,
                                    borderRadius: 6,
                                    fontSize: 14,
                                    borderWidth: 1,
                                    borderColor: '#e0e0e0',
                                    minHeight: 60,
                                    textAlignVertical: 'top'
                                  }}
                                  placeholderTextColor="#999"
                                />
                              </View>
                            </View>
                          ))
                        )}
                      </View>
                    </View>
                  )}
                </View>
              ))
            )}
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
                backgroundColor: saving ? '#ddd' : '#00b894',
                alignItems: 'center'
              }}
            >
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>
                  {isEditing ? 'Update Product' : 'Create Product'}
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
            borderLeftColor: '#fdcb6e',
            marginBottom: 32
          }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 }}>
              💡 Tips
            </Text>
            <Text style={{ fontSize: 13, color: '#666', lineHeight: 20 }}>
              • Add all available strengths for this medication{'\n'}
              • Each strength can have multiple variants (pack sizes){'\n'}
              • Variants define frequency and dosing schedules{'\n'}
              • Time format must be HH:MM:SS (e.g., 09:00:00 for 9 AM){'\n'}
              • Custom intervals are in days (e.g., 10 for every 10 days)
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}