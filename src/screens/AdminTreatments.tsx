import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';

type Treatment = {
  id: number;
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
  created_at: string;
};

interface TreatmentCardProps {
  treatment: Treatment;
  onEdit: () => void;
  onToggleActive: () => void;
  isLoading: boolean;
}

function TreatmentCard({ treatment, onEdit, onToggleActive, isLoading }: TreatmentCardProps) {
  return (
    <View style={{
      backgroundColor: '#fff',
      padding: 20,
      borderRadius: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: treatment.is_active ? '#00b89420' : '#e0e0e0',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: '#333', marginBottom: 4 }}>
            {treatment.name}
          </Text>
          <Text style={{ fontSize: 12, color: '#999', marginBottom: 8 }}>
            Slug: {treatment.slug}
          </Text>
          {treatment.description && (
            <Text style={{ fontSize: 14, color: '#666', lineHeight: 20 }}>
              {treatment.description}
            </Text>
          )}
        </View>
        
        <View style={{ alignItems: 'flex-end' }}>
          <View style={{
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 12,
            backgroundColor: treatment.is_active ? '#e8f5e8' : '#fff3cd',
            marginBottom: 8
          }}>
            <Text style={{
              fontSize: 12,
              fontWeight: '600',
              color: treatment.is_active ? '#2d5a2d' : '#856404'
            }}>
              {treatment.is_active ? '✓ Active' : '⏸ Inactive'}
            </Text>
          </View>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable
          onPress={onEdit}
          style={{
            flex: 1,
            paddingVertical: 10,
            paddingHorizontal: 16,
            borderRadius: 10,
            backgroundColor: '#74b9ff',
            alignItems: 'center',
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>
            ✏️ Edit
          </Text>
        </Pressable>

        <Pressable
          onPress={onToggleActive}
          disabled={isLoading}
          style={{
            flex: 1,
            paddingVertical: 10,
            paddingHorizontal: 16,
            borderRadius: 10,
            backgroundColor: isLoading ? '#ddd' : (treatment.is_active ? '#ffeaa7' : '#00b894'),
            alignItems: 'center',
          }}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>
              {treatment.is_active ? '⏸ Deactivate' : '✓ Activate'}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

export default function AdminTreatments({ navigation }: { navigation: any }) {
  const queryClient = useQueryClient();
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const { data: treatments, isLoading, refetch } = useQuery({
    queryKey: ['admin-treatments'],
    queryFn: async () => {
      const response = await api.get('/catalog/treatments/');
      return response.data as Treatment[];
    },
  });

  const toggleActive = async (treatmentId: number, currentStatus: boolean) => {
    try {
      setActionLoading(treatmentId);
      
      // Update treatment active status
      await api.patch(`/catalog/treatments/${treatmentId}/`, {
        is_active: !currentStatus
      });
      
      await refetch();
      Alert.alert('Success', `Treatment ${!currentStatus ? 'activated' : 'deactivated'} successfully`);
    } catch (error: any) {
      Alert.alert('Error', 'Failed to update treatment status');
      console.error(error);
    } finally {
      setActionLoading(null);
    }
  };

  // Filter treatments by search
  const filteredTreatments = treatments?.filter(t =>
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa' }}>
        <ActivityIndicator size="large" color="#74b9ff" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading treatments...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      {/* Header */}
      <View style={{
        backgroundColor: '#fff',
        padding: 20,
        paddingTop: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0'
      }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <View>
            <Text style={{ fontSize: 24, fontWeight: '700', color: '#333' }}>
              Treatments
            </Text>
            <Text style={{ fontSize: 14, color: '#666', marginTop: 4 }}>
              {treatments?.length || 0} total treatments
            </Text>
          </View>
          <Pressable
            onPress={() => navigation.navigate('AdminAddTreatment')}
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

        {/* Search Bar */}
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search treatments..."
          style={{
            backgroundColor: '#f8f9fa',
            padding: 12,
            borderRadius: 10,
            fontSize: 14,
            borderWidth: 1,
            borderColor: '#e0e0e0'
          }}
          placeholderTextColor="#999"
        />
      </View>

      {/* Treatments List */}
      <ScrollView style={{ flex: 1 }}>
        <View style={{ padding: 16 }}>
          {(!filteredTreatments || filteredTreatments.length === 0) ? (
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
                {searchQuery ? 'No treatments found' : 'No Treatments Yet'}
              </Text>
              <Text style={{ fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 20, lineHeight: 20 }}>
                {searchQuery 
                  ? 'Try adjusting your search query'
                  : 'Create your first treatment category to get started'
                }
              </Text>
              {!searchQuery && (
                <Pressable
                  onPress={() => navigation.navigate('AdminAddTreatment')}
                  style={{
                    paddingVertical: 14,
                    paddingHorizontal: 28,
                    backgroundColor: '#74b9ff',
                    borderRadius: 12
                  }}
                >
                  <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>
                    Create First Treatment
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            filteredTreatments.map((treatment) => (
              <TreatmentCard
                key={treatment.id}
                treatment={treatment}
                onEdit={() => navigation.navigate('AdminEditTreatment', { treatmentId: treatment.id })}
                onToggleActive={() => toggleActive(treatment.id, treatment.is_active)}
                isLoading={actionLoading === treatment.id}
              />
            ))
          )}
        </View>
        
        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}