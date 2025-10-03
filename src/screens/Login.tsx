import React, { useState } from 'react';
import { View, Text, TextInput, Button, Alert } from 'react-native';
import api, { auth } from '../api/client';
import * as SecureStore from 'expo-secure-store';
import { storage } from '../utils/storage';

export default function Login({ navigation }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('adminpass');
  const [loading, setLoading] = useState(false);

  const login = async () => {
    try {
      setLoading(true);
      const res = await api.post('/auth/jwt/create', { username, password });
      await auth.setTokens(res.data.access, res.data.refresh);
      navigation.replace('Home');
    } catch (e:any) {
      Alert.alert('Login failed', e?.response?.data?.detail || 'Check server & credentials');
    } finally {
      setLoading(false);
    }
  };

  

  return (
    <View style={{ padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 22, fontWeight: '600' }}>Sign in</Text>
      <TextInput placeholder="Username" value={username} onChangeText={setUsername}
        autoCapitalize="none" style={{ borderWidth:1,padding:10,borderRadius:6 }} />
      <TextInput placeholder="Password" value={password} onChangeText={setPassword}
        secureTextEntry style={{ borderWidth:1,padding:10,borderRadius:6 }} />
      <Button title={loading ? 'Signing in...' : 'Sign in'} onPress={login} />
    </View>
  );
}
