import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import api from '../api/client';

type DashboardStats = {
  totalTreatments: number;
  totalProducts: number;
  totalStrengths: number;
  totalVariants: number;
  activeTreatments: number;
  recentlyAdded: number;
};

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: string;
  color: string;
  onPress?: () => void;
}

function StatCard({ title, value, subtitle, icon, color, onPress }: StatCardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 16,
        marginBottom: 16,
        borderLeftWidth: 4,
        borderLeftColor: color,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <View style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: color + '20',
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 12
        }}>
          <Text style={{ fontSize: 24 }}>{icon}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>
            {title}
          </Text>
          <Text style={{ fontSize: 28, fontWeight: '700', color: '#333' }}>
            {value}
          </Text>
        </View>
        {onPress && (
          <Text style={{ fontSize: 24, color: color }}>→</Text>
        )}
      </View>
      {subtitle && (
        <Text style={{ fontSize: 12, color: '#999' }}>
          {subtitle}
        </Text>
      )}
    </Pressable>
  );
}

interface QuickActionProps {
  title: string;
  description: string;
  icon: string;
  color: string;
  onPress: () => void;
}

function QuickAction({ title, description, icon, color, onPress }: QuickActionProps) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <View style={{
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: color + '20',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16
      }}>
        <Text style={{ fontSize: 28 }}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 4 }}>
          {title}
        </Text>
        <Text style={{ fontSize: 13, color: '#666' }}>
          {description}
        </Text>
      </View>
      <Text style={{ fontSize: 20, color: color }}>→</Text>
    </Pressable>
  );
}

export default function AdminDashboard({ navigation }: { navigation: any }) {
  // Fetch dashboard stats
  const { data: treatments, isLoading: treatmentsLoading } = useQuery({
    queryKey: ['admin-treatments'],
    queryFn: async () => {
      const response = await api.get('/catalog/treatments/');
      return response.data;
    },
  });

  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: async () => {
      const response = await api.get('/catalog/medications/');
      return response.data;
    },
  });

  const isLoading = treatmentsLoading || productsLoading;

  // Calculate stats
  const stats: DashboardStats = {
    totalTreatments: treatments?.length || 0,
    totalProducts: products?.length || 0,
    totalStrengths: products?.reduce((acc: number, p: any) => acc + (p.strengths?.length || 0), 0) || 0,
    totalVariants: products?.reduce((acc: number, p: any) => 
      acc + (p.strengths?.reduce((a: number, s: any) => a + (s.variants?.length || 0), 0) || 0), 0) || 0,
    activeTreatments: treatments?.filter((t: any) => t.is_active)?.length || 0,
    recentlyAdded: 0, // Would need timestamp data
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa' }}>
        <ActivityIndicator size="large" color="#74b9ff" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
      {/* Header */}
      <View style={{
        backgroundColor: '#fff',
        padding: 20,
        paddingTop: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0'
      }}>
        <Text style={{ fontSize: 28, fontWeight: '700', color: '#333', marginBottom: 4 }}>
          Admin Dashboard
        </Text>
        <Text style={{ fontSize: 14, color: '#666' }}>
          Manage your treatment catalog
        </Text>
      </View>

      <View style={{ padding: 16 }}>
        {/* Stats Grid */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 16 }}>
            📊 Overview
          </Text>
          
          <StatCard
            title="Total Treatments"
            value={stats.totalTreatments}
            subtitle={`${stats.activeTreatments} active`}
            icon="💊"
            color="#74b9ff"
            onPress={() => navigation.navigate('AdminTreatments')}
          />

          <StatCard
            title="Medication Products"
            value={stats.totalProducts}
            subtitle="Available medications"
            icon="🏥"
            color="#00b894"
            onPress={() => navigation.navigate('AdminProducts')}
          />

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <StatCard
                title="Strengths"
                value={stats.totalStrengths}
                icon="⚡"
                color="#fdcb6e"
              />
            </View>
            <View style={{ flex: 1 }}>
              <StatCard
                title="Variants"
                value={stats.totalVariants}
                icon="📦"
                color="#e17055"
              />
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 16 }}>
            ⚡ Quick Actions
          </Text>

          <QuickAction
            title="Add New Treatment"
            description="Create a new treatment category"
            icon="➕"
            color="#74b9ff"
            onPress={() => navigation.navigate('AdminAddTreatment')}
          />

          <QuickAction
            title="Add New Medication"
            description="Add a new medication product"
            icon="💊"
            color="#00b894"
            onPress={() => navigation.navigate('AdminAddProduct')}
          />

          <QuickAction
            title="Manage Treatments"
            description="View and edit all treatment categories"
            icon="📋"
            color="#6c5ce7"
            onPress={() => navigation.navigate('AdminTreatments')}
          />

          <QuickAction
            title="Manage Medications"
            description="View and edit all medication products"
            icon="🏥"
            color="#fdcb6e"
            onPress={() => navigation.navigate('AdminProducts')}
          />
        </View>

        {/* Recent Activity (Placeholder) */}
        <View style={{
          backgroundColor: '#fff',
          padding: 20,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: '#e0e0e0',
          marginBottom: 24
        }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 12 }}>
            📈 Recent Activity
          </Text>
          <Text style={{ fontSize: 14, color: '#666', textAlign: 'center', paddingVertical: 20 }}>
            Activity tracking coming soon
          </Text>
        </View>

        <View style={{ height: 32 }} />
      </View>
    </ScrollView>
  );
}