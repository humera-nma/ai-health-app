import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';

type Treatment = {
  id: number;
  name: string;
  slug: string;
};

type Product = {
  id: number;
  brand_name: string;
  generic_name: string;
  form: string;
  route: string;
  treatment: Treatment;
  strengths: any[];
};

interface ProductCardProps {
  product: Product;
  onEdit: () => void;
  onDelete: () => void;
  isLoading: boolean;
}

function ProductCard({ product, onEdit, onDelete, isLoading }: ProductCardProps) {
  const getRouteEmoji = (route: string) => {
    const routeMap: { [key: string]: string } = {
      'oral': '💊',
      'sc': '💉',
      'im': '💉',
      'iv': '💉',
      'topical': '🧴',
      'nasal': '👃',
      'inhaled': '🫁',
    };
    return routeMap[route.toLowerCase()] || '💊';
  };

  return (
    <View style={{
      backgroundColor: '#fff',
      padding: 20,
      borderRadius: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: '#e0e0e0',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
        {/* Icon */}
        <View style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: '#74b9ff20',
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 12
        }}>
          <Text style={{ fontSize: 24 }}>{getRouteEmoji(product.route)}</Text>
        </View>

        {/* Content */}
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: '#333', marginBottom: 4 }}>
            {product.brand_name}
          </Text>
          {product.generic_name && (
            <Text style={{ fontSize: 13, color: '#666', marginBottom: 6 }}>
              {product.generic_name}
            </Text>
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            <View style={{
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 8,
              backgroundColor: '#e3f2fd'
            }}>
              <Text style={{ fontSize: 11, fontWeight: '600', color: '#1976d2' }}>
                {product.treatment.name}
              </Text>
            </View>
            <View style={{
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 8,
              backgroundColor: '#f3e5f5'
            }}>
              <Text style={{ fontSize: 11, fontWeight: '600', color: '#7b1fa2' }}>
                {product.form}
              </Text>
            </View>
            <View style={{
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 8,
              backgroundColor: '#fff3e0'
            }}>
              <Text style={{ fontSize: 11, fontWeight: '600', color: '#e65100' }}>
                {product.route}
              </Text>
            </View>
          </View>
          <Text style={{ fontSize: 12, color: '#999' }}>
            {product.strengths?.length || 0} strength{product.strengths?.length !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      {/* Actions */}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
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
          onPress={onDelete}
          disabled={isLoading}
          style={{
            paddingVertical: 10,
            paddingHorizontal: 16,
            borderRadius: 10,
            backgroundColor: isLoading ? '#ddd' : '#ff7675',
            alignItems: 'center',
            minWidth: 80,
          }}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>
              🗑️ Delete
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

export default function AdminProducts({ navigation }: { navigation: any }) {
  const queryClient = useQueryClient();
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTreatment, setFilterTreatment] = useState<string>('all');

  const { data: products, isLoading: productsLoading, refetch } = useQuery({
    queryKey: ['admin-products'],
    queryFn: async () => {
      const response = await api.get('/catalog/medications/');
      return response.data as Product[];
    },
  });

  const { data: treatments } = useQuery({
    queryKey: ['admin-treatments'],
    queryFn: async () => {
      const response = await api.get('/catalog/treatments/');
      return response.data as Treatment[];
    },
  });

  const deleteProduct = async (productId: number, productName: string) => {
    Alert.alert(
      'Delete Product',
      `Are you sure you want to delete "${productName}"? This will also delete all associated strengths and variants. This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionLoading(productId);
              await api.delete(`/catalog/medications/${productId}/`);
              await refetch();
              Alert.alert('Success', 'Product deleted successfully');
            } catch (error: any) {
              Alert.alert('Error', 'Failed to delete product');
              console.error(error);
            } finally {
              setActionLoading(null);
            }
          }
        }
      ]
    );
  };

  // Filter products
  const filteredProducts = products?.filter(p => {
    const matchesSearch = 
      p.brand_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.generic_name?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTreatment = filterTreatment === 'all' || 
      p.treatment.id.toString() === filterTreatment;
    
    return matchesSearch && matchesTreatment;
  });

  if (productsLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa' }}>
        <ActivityIndicator size="large" color="#74b9ff" />
        <Text style={{ marginTop: 12, color: '#666' }}>Loading products...</Text>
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
              Medications
            </Text>
            <Text style={{ fontSize: 14, color: '#666', marginTop: 4 }}>
              {products?.length || 0} total products
            </Text>
          </View>
          <Pressable
            onPress={() => navigation.navigate('AdminAddProduct')}
            style={{
              paddingVertical: 10,
              paddingHorizontal: 16,
              backgroundColor: '#00b894',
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
          placeholder="Search medications..."
          style={{
            backgroundColor: '#f8f9fa',
            padding: 12,
            borderRadius: 10,
            fontSize: 14,
            borderWidth: 1,
            borderColor: '#e0e0e0',
            marginBottom: 12
          }}
          placeholderTextColor="#999"
        />

        {/* Treatment Filter */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: 4 }}
        >
          <Pressable
            onPress={() => setFilterTreatment('all')}
            style={{
              paddingVertical: 8,
              paddingHorizontal: 16,
              borderRadius: 20,
              backgroundColor: filterTreatment === 'all' ? '#74b9ff' : '#fff',
              marginRight: 8,
              borderWidth: 1,
              borderColor: filterTreatment === 'all' ? '#74b9ff' : '#e0e0e0',
            }}
          >
            <Text style={{ 
              color: filterTreatment === 'all' ? '#fff' : '#666',
              fontWeight: filterTreatment === 'all' ? '600' : '400',
              fontSize: 13
            }}>
              All Treatments
            </Text>
          </Pressable>
          {treatments?.map((treatment) => (
            <Pressable
              key={treatment.id}
              onPress={() => setFilterTreatment(treatment.id.toString())}
              style={{
                paddingVertical: 8,
                paddingHorizontal: 16,
                borderRadius: 20,
                backgroundColor: filterTreatment === treatment.id.toString() ? '#74b9ff' : '#fff',
                marginRight: 8,
                borderWidth: 1,
                borderColor: filterTreatment === treatment.id.toString() ? '#74b9ff' : '#e0e0e0',
              }}
            >
              <Text style={{ 
                color: filterTreatment === treatment.id.toString() ? '#fff' : '#666',
                fontWeight: filterTreatment === treatment.id.toString() ? '600' : '400',
                fontSize: 13
              }}>
                {treatment.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Products List */}
      <ScrollView style={{ flex: 1 }}>
        <View style={{ padding: 16 }}>
          {(!filteredProducts || filteredProducts.length === 0) ? (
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
                {searchQuery || filterTreatment !== 'all' ? 'No products found' : 'No Products Yet'}
              </Text>
              <Text style={{ fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 20, lineHeight: 20 }}>
                {searchQuery || filterTreatment !== 'all'
                  ? 'Try adjusting your filters or search query'
                  : 'Create your first medication product to get started'
                }
              </Text>
              {!searchQuery && filterTreatment === 'all' && (
                <Pressable
                  onPress={() => navigation.navigate('AdminAddProduct')}
                  style={{
                    paddingVertical: 14,
                    paddingHorizontal: 28,
                    backgroundColor: '#00b894',
                    borderRadius: 12
                  }}
                >
                  <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>
                    Create First Product
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onEdit={() => navigation.navigate('AdminEditProduct', { productId: product.id })}
                onDelete={() => deleteProduct(product.id, product.brand_name)}
                isLoading={actionLoading === product.id}
              />
            ))
          )}
        </View>
        
        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}