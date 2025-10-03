import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  ScrollView, 
  Pressable, 
  Alert, 
  ActivityIndicator,
  Platform 
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';

type UserProfile = {
  id?: number;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string;
  gender: string;
  height_cm: number | null;
  current_weight_kg: number | null;
  mobile_number: string;
  contact_preference: string;
  full_name?: string;
  age?: number;
  bmi?: number;
};

const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

const CONTACT_PREFERENCES = [
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'SMS' },
  { value: 'both', label: 'Both Email and SMS' },
  { value: 'none', label: 'No notifications' },
];

interface SelectFieldProps {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onSelect: (value: string) => void;
}

function SelectField({ label, value, options, onSelect }: SelectFieldProps) {
  const [showOptions, setShowOptions] = useState(false);
  
  const selectedOption = options.find(opt => opt.value === value);
  
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ fontSize: 14, fontWeight: '500', marginBottom: 6, color: '#333' }}>
        {label}
      </Text>
      <Pressable
        onPress={() => setShowOptions(!showOptions)}
        style={{
          borderWidth: 1,
          borderColor: '#ddd',
          borderRadius: 8,
          padding: 12,
          backgroundColor: '#fff'
        }}
      >
        <Text style={{ color: selectedOption ? '#333' : '#999' }}>
          {selectedOption ? selectedOption.label : `Select ${label.toLowerCase()}`}
        </Text>
      </Pressable>
      
      {showOptions && (
        <View style={{
          borderWidth: 1,
          borderColor: '#ddd',
          borderRadius: 8,
          marginTop: 4,
          backgroundColor: '#fff',
          maxHeight: 200
        }}>
          {options.map((option) => (
            <Pressable
              key={option.value}
              onPress={() => {
                onSelect(option.value);
                setShowOptions(false);
              }}
              style={{
                padding: 12,
                borderBottomWidth: 1,
                borderBottomColor: '#f0f0f0'
              }}
            >
              <Text style={{ color: '#333' }}>{option.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

export default function PersonalInfo({ navigation }: { navigation: any }) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<UserProfile>({
    first_name: '',
    last_name: '',
    email: '',
    date_of_birth: '',
    gender: '',
    height_cm: null,
    current_weight_kg: null,
    mobile_number: '',
    contact_preference: 'email',
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const response = await api.get('/profile/');
      return response.data as UserProfile;
    },
  });

  const { data: stats } = useQuery({
    queryKey: ['user-profile-stats'],
    queryFn: async () => {
      const response = await api.get('/profile/stats/');
      return response.data;
    },
  });

  useEffect(() => {
    if (data) {
      setProfile(data);
    }
  }, [data]);

  const updateField = (field: keyof UserProfile, value: string | number | null) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  const formatDateForInput = (dateString: string) => {
    if (!dateString) return '';
    return dateString.split('T')[0]; // Extract YYYY-MM-DD part
  };

  const saveProfile = async () => {
    try {
      setSaving(true);
      
      // Validate required fields
      if (!profile.first_name.trim()) {
        Alert.alert('Validation Error', 'First name is required');
        return;
      }
      
      await api.put('/profile/', profile);
      await queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      await queryClient.invalidateQueries({ queryKey: ['user-profile-stats'] });
      
      Alert.alert('Success', 'Profile updated successfully');
    } catch (error: any) {
      console.error('Failed to save profile:', error);
      Alert.alert('Error', error?.response?.data?.detail || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa' }}>
        <ActivityIndicator size="large" color="#74b9ff" />
        <Text style={{ marginTop: 8, color: '#666' }}>Loading your profile...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa', padding: 16 }}>
        <Text style={{ color: '#ff7675', marginBottom: 12, textAlign: 'center' }}>
          Failed to load profile
        </Text>
        <Pressable
          onPress={() => queryClient.invalidateQueries({ queryKey: ['user-profile'] })}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 16,
            backgroundColor: '#74b9ff',
            borderRadius: 8
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '500' }}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      <ScrollView style={{ flex: 1 }}>
        {/* Header */}
        <View style={{ padding: 16, paddingTop: 20 }}>
          <Text style={{ fontSize: 24, fontWeight: '700', color: '#333' }}>Personal Information</Text>
          <Text style={{ fontSize: 14, color: '#666', marginTop: 2 }}>
            Manage your health profile and preferences
          </Text>
          
          {/* Profile Completeness */}
          {stats && (
            <View style={{
              marginTop: 16,
              padding: 12,
              backgroundColor: '#fff',
              borderRadius: 8,
              borderWidth: 1,
              borderColor: '#e0e0e0'
            }}>
              <Text style={{ fontSize: 14, fontWeight: '500', marginBottom: 4 }}>
                Profile Completeness: {stats.profile_completeness}%
              </Text>
              <View style={{
                height: 6,
                backgroundColor: '#e0e0e0',
                borderRadius: 3,
                overflow: 'hidden'
              }}>
                <View style={{
                  height: '100%',
                  width: `${stats.profile_completeness}%`,
                  backgroundColor: '#74b9ff'
                }} />
              </View>
            </View>
          )}
        </View>

        {/* Form Fields */}
        <View style={{ paddingHorizontal: 16 }}>
          {/* Personal Details Section */}
          <View style={{
            backgroundColor: '#fff',
            padding: 16,
            borderRadius: 12,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: '#e0e0e0'
          }}>
            <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 16, color: '#333' }}>
              Personal Details
            </Text>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', marginBottom: 6, color: '#333' }}>
                First Name *
              </Text>
              <TextInput
                value={profile.first_name}
                onChangeText={(text) => updateField('first_name', text)}
                style={{
                  borderWidth: 1,
                  borderColor: '#ddd',
                  borderRadius: 8,
                  padding: 12,
                  backgroundColor: '#fff'
                }}
                placeholder="Enter your first name"
              />
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', marginBottom: 6, color: '#333' }}>
                Last Name
              </Text>
              <TextInput
                value={profile.last_name}
                onChangeText={(text) => updateField('last_name', text)}
                style={{
                  borderWidth: 1,
                  borderColor: '#ddd',
                  borderRadius: 8,
                  padding: 12,
                  backgroundColor: '#fff'
                }}
                placeholder="Enter your last name"
              />
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', marginBottom: 6, color: '#333' }}>
                Date of Birth
              </Text>
              <TextInput
                value={formatDateForInput(profile.date_of_birth)}
                onChangeText={(text) => updateField('date_of_birth', text)}
                style={{
                  borderWidth: 1,
                  borderColor: '#ddd',
                  borderRadius: 8,
                  padding: 12,
                  backgroundColor: '#fff'
                }}
                placeholder="YYYY-MM-DD"
              />
            </View>

            <SelectField
              label="Gender"
              value={profile.gender}
              options={GENDER_OPTIONS}
              onSelect={(value) => updateField('gender', value)}
            />
          </View>

          {/* Physical Information Section */}
          <View style={{
            backgroundColor: '#fff',
            padding: 16,
            borderRadius: 12,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: '#e0e0e0'
          }}>
            <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 16, color: '#333' }}>
              Physical Information
            </Text>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', marginBottom: 6, color: '#333' }}>
                Height (cm)
              </Text>
              <TextInput
                value={profile.height_cm?.toString() || ''}
                onChangeText={(text) => updateField('height_cm', text ? parseInt(text) : null)}
                keyboardType="numeric"
                style={{
                  borderWidth: 1,
                  borderColor: '#ddd',
                  borderRadius: 8,
                  padding: 12,
                  backgroundColor: '#fff'
                }}
                placeholder="Enter your height in centimeters"
              />
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', marginBottom: 6, color: '#333' }}>
                Current Weight (kg)
              </Text>
              <TextInput
                value={profile.current_weight_kg?.toString() || ''}
                onChangeText={(text) => updateField('current_weight_kg', text ? parseFloat(text) : null)}
                keyboardType="numeric"
                style={{
                  borderWidth: 1,
                  borderColor: '#ddd',
                  borderRadius: 8,
                  padding: 12,
                  backgroundColor: '#fff'
                }}
                placeholder="Enter your current weight in kilograms"
              />
            </View>

            {/* Show BMI if both height and weight are available */}
            {profile.height_cm && profile.current_weight_kg && (
              <View style={{
                padding: 12,
                backgroundColor: '#f8f9fa',
                borderRadius: 8,
                marginBottom: 16
              }}>
                <Text style={{ fontSize: 14, color: '#666' }}>
                  BMI: {data?.bmi || 'Calculating...'}
                  {stats?.bmi_category && ` (${stats.bmi_category})`}
                </Text>
              </View>
            )}
          </View>

          {/* Contact Information Section */}
          <View style={{
            backgroundColor: '#fff',
            padding: 16,
            borderRadius: 12,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: '#e0e0e0'
          }}>
            <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 16, color: '#333' }}>
              Contact Information
            </Text>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', marginBottom: 6, color: '#333' }}>
                Email
              </Text>
              <TextInput
                value={profile.email}
                onChangeText={(text) => updateField('email', text)}
                keyboardType="email-address"
                autoCapitalize="none"
                style={{
                  borderWidth: 1,
                  borderColor: '#ddd',
                  borderRadius: 8,
                  padding: 12,
                  backgroundColor: '#fff'
                }}
                placeholder="Enter your email address"
              />
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '500', marginBottom: 6, color: '#333' }}>
                Mobile Number
              </Text>
              <TextInput
                value={profile.mobile_number}
                onChangeText={(text) => updateField('mobile_number', text)}
                keyboardType="phone-pad"
                style={{
                  borderWidth: 1,
                  borderColor: '#ddd',
                  borderRadius: 8,
                  padding: 12,
                  backgroundColor: '#fff'
                }}
                placeholder="Enter your mobile number"
              />
            </View>

            <SelectField
              label="Contact Preference"
              value={profile.contact_preference}
              options={CONTACT_PREFERENCES}
              onSelect={(value) => updateField('contact_preference', value)}
            />
          </View>

          {/* Save Button */}
          <Pressable
            onPress={saveProfile}
            disabled={saving}
            style={{
              backgroundColor: saving ? '#ddd' : '#74b9ff',
              padding: 16,
              borderRadius: 8,
              alignItems: 'center',
              marginBottom: 32
            }}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>
                Save Profile
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}