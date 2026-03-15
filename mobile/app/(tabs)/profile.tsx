import { useState } from 'react';
import { View, Text, Pressable, ScrollView, TextInput, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useTheme } from '@/contexts/ThemeContext';
import { api, APIError } from '@/lib/api-client';
import { isValidPassword } from '@/lib/utils';
import Button from '@/components/ui/Button';

type ThemeMode = 'light' | 'dark' | 'system';

const themeLabels: Record<ThemeMode, string> = {
  light: 'Claro',
  dark: 'Escuro',
  system: 'Sistema',
};

export default function ProfileScreen() {
  const { user, logout, updateUser } = useAuth();
  const { showToast } = useToast();
  const { themeMode, setThemeMode, isDark } = useTheme();
  const router = useRouter();

  // Edit name
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [savingName, setSavingName] = useState(false);

  // Change password
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const roleLabels: Record<string, string> = {
    BUYER: 'Comprador',
    ORGANIZER: 'Organizador',
    ADMIN: 'Administrador',
  };

  const bgMain = isDark ? 'bg-gray-900' : 'bg-gray-50';
  const bgCard = isDark ? 'bg-gray-800' : 'bg-white';
  const textPrimary = isDark ? 'text-gray-100' : 'text-gray-900';
  const textSecondary = isDark ? 'text-gray-400' : 'text-gray-500';
  const textTertiary = isDark ? 'text-gray-500' : 'text-gray-400';
  const borderColor = isDark ? 'border-gray-700' : 'border-gray-100';
  const inputBorder = isDark ? 'border-gray-600' : 'border-gray-300';
  const inputBg = isDark ? 'bg-gray-700 text-gray-100' : 'text-gray-900';

  const handleSaveName = async () => {
    if (!name.trim()) return;
    setSavingName(true);
    try {
      const data = await api.auth.updateProfile(name.trim());
      updateUser(data.user);
      setEditingName(false);
      showToast('Nome atualizado!');
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Erro ao atualizar nome', 'error');
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast('Preencha todos os campos', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Senhas não conferem', 'error');
      return;
    }
    if (!isValidPassword(newPassword)) {
      showToast('Senha: mín. 8 caracteres, maiúscula, minúscula e número', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await api.auth.changePassword(currentPassword, newPassword);
      showToast('Senha alterada com sucesso!');
      setShowPasswordForm(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Erro ao alterar senha', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleVerifyEmail = async () => {
    try {
      await api.auth.sendVerificationEmail();
      showToast('Email de verificação enviado!');
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Erro ao enviar verificação', 'error');
    }
  };

  const handleLogout = () => {
    Alert.alert('Sair', 'Tem certeza que deseja sair?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: logout },
    ]);
  };

  const trustColor = (user?.trust_score || 0) >= 80 ? '#16a34a' : (user?.trust_score || 0) >= 50 ? '#d97706' : '#dc2626';

  return (
    <ScrollView className={`flex-1 ${bgMain}`} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {/* Email verification banner */}
      {user && !user.email_verified && (
        <Pressable
          onPress={() => router.push('/settings/verify-email')}
          className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex-row items-center mb-4"
        >
          <Ionicons name="mail-outline" size={20} color="#d97706" />
          <View className="flex-1 ml-3">
            <Text className="text-sm font-medium text-amber-800">Verifique seu email</Text>
            <Text className="text-xs text-amber-700">Necessário para realizar compras</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color="#d97706" />
        </Pressable>
      )}

      {/* Avatar + basic info */}
      <View className={`${bgCard} rounded-xl p-6 items-center`} style={{ elevation: 2 }}>
        <View className="w-20 h-20 rounded-full bg-violet-100 items-center justify-center mb-4">
          <Ionicons name="person" size={40} color="#7c3aed" />
        </View>

        {editingName ? (
          <View className="w-full mb-2">
            <TextInput
              value={name}
              onChangeText={setName}
              className={`border ${inputBorder} rounded-lg px-4 py-2 ${inputBg} text-center mb-2`}
              autoFocus
            />
            <View className="flex-row justify-center gap-3">
              <Pressable
                onPress={() => { setEditingName(false); setName(user?.name || ''); }}
                className={`px-4 py-2 rounded-lg border ${inputBorder}`}
              >
                <Text className={`${textSecondary} font-medium`}>Cancelar</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveName}
                disabled={savingName}
                className="px-4 py-2 rounded-lg bg-violet-600"
                style={{ opacity: savingName ? 0.6 : 1 }}
              >
                <Text className="text-white font-medium">{savingName ? 'Salvando...' : 'Salvar'}</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable onPress={() => setEditingName(true)} className="flex-row items-center mb-1">
            <Text className={`text-xl font-bold ${textPrimary}`}>{user?.name}</Text>
            <Ionicons name="pencil-outline" size={16} color="#9ca3af" style={{ marginLeft: 6 }} />
          </Pressable>
        )}

        <Text className={`text-sm ${textSecondary} mt-1`}>{user?.email}</Text>
        {user?.cpf && <Text className={`text-sm ${textTertiary} mt-1`}>CPF: {user.cpf}</Text>}

        <View className="flex-row items-center mt-3">
          <View className="bg-violet-100 px-3 py-1 rounded-full mr-2">
            <Text className="text-violet-700 text-xs font-medium">
              {roleLabels[user?.role || 'BUYER']}
            </Text>
          </View>
          <View className="px-3 py-1 rounded-full" style={{ backgroundColor: trustColor + '20' }}>
            <Text className="text-xs font-medium" style={{ color: trustColor }}>
              Score: {user?.trust_score || 0}
            </Text>
          </View>
        </View>
      </View>

      {/* Verification status */}
      <View className={`${bgCard} rounded-xl p-4 mt-4`} style={{ elevation: 2 }}>
        <Pressable
          className={`flex-row items-center py-3 border-b ${borderColor}`}
          onPress={!user?.email_verified ? () => router.push('/settings/verify-email') : undefined}
        >
          <Ionicons name="mail-outline" size={20} color="#6b7280" />
          <Text className={`${isDark ? 'text-gray-300' : 'text-gray-700'} ml-3 flex-1`}>Email verificado</Text>
          {!user?.email_verified && (
            <Text className="text-violet-600 text-xs font-medium mr-2">Verificar</Text>
          )}
          <Ionicons
            name={user?.email_verified ? 'checkmark-circle' : 'close-circle'}
            size={20}
            color={user?.email_verified ? '#16a34a' : '#dc2626'}
          />
        </Pressable>
        <Pressable
          className={`flex-row items-center py-3 border-b ${borderColor}`}
          onPress={!user?.phone_verified ? () => router.push('/settings/verify-phone') : undefined}
        >
          <Ionicons name="call-outline" size={20} color="#6b7280" />
          <Text className={`${isDark ? 'text-gray-300' : 'text-gray-700'} ml-3 flex-1`}>Telefone verificado</Text>
          {!user?.phone_verified && (
            <Text className="text-violet-600 text-xs font-medium mr-2">Verificar</Text>
          )}
          <Ionicons
            name={user?.phone_verified ? 'checkmark-circle' : 'close-circle'}
            size={20}
            color={user?.phone_verified ? '#16a34a' : '#dc2626'}
          />
        </Pressable>
        <Pressable
          className="flex-row items-center py-3"
          onPress={() => router.push('/settings/two-factor')}
        >
          <Ionicons name="shield-checkmark-outline" size={20} color="#6b7280" />
          <Text className={`${isDark ? 'text-gray-300' : 'text-gray-700'} ml-3 flex-1`}>Autenticação 2FA</Text>
          <Ionicons
            name={user?.totp_enabled ? 'checkmark-circle' : 'close-circle'}
            size={20}
            color={user?.totp_enabled ? '#16a34a' : '#9ca3af'}
          />
          <Ionicons name="chevron-forward" size={16} color="#9ca3af" style={{ marginLeft: 4 }} />
        </Pressable>
      </View>

      {/* Theme selector */}
      <View className={`${bgCard} rounded-xl p-4 mt-4`} style={{ elevation: 2 }}>
        <View className="flex-row items-center mb-3">
          <Ionicons name="color-palette-outline" size={20} color="#6b7280" />
          <Text className={`${isDark ? 'text-gray-300' : 'text-gray-700'} ml-3 font-medium`}>Tema</Text>
        </View>
        <View className="flex-row gap-2">
          {(['light', 'dark', 'system'] as ThemeMode[]).map(mode => (
            <Pressable
              key={mode}
              onPress={() => setThemeMode(mode)}
              className={`flex-1 py-2.5 rounded-lg items-center ${
                themeMode === mode ? 'bg-violet-600' : isDark ? 'bg-gray-700' : 'bg-gray-100'
              }`}
            >
              <Text className={`text-sm font-medium ${
                themeMode === mode ? 'text-white' : isDark ? 'text-gray-300' : 'text-gray-700'
              }`}>
                {themeLabels[mode]}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Validate tickets (organizer/admin only) */}
      {(user?.role === 'ORGANIZER' || user?.role === 'ADMIN') && (
        <Pressable
          className={`${bgCard} rounded-xl p-4 mt-4 flex-row items-center`}
          style={{ elevation: 2 }}
          onPress={() => router.push('/scanner')}
        >
          <Ionicons name="qr-code-outline" size={20} color="#7c3aed" />
          <Text className={`${isDark ? 'text-gray-300' : 'text-gray-700'} ml-3 flex-1 font-medium`}>
            Validar Ingressos
          </Text>
          <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
        </Pressable>
      )}

      {/* Become organizer (only for BUYER) */}
      {user?.role === 'BUYER' && (
        <Pressable
          className={`${bgCard} rounded-xl p-4 mt-4 flex-row items-center`}
          style={{ elevation: 2 }}
          onPress={() => router.push('/settings/become-organizer')}
        >
          <Ionicons name="star-outline" size={20} color="#7c3aed" />
          <Text className={`${isDark ? 'text-gray-300' : 'text-gray-700'} ml-3 flex-1 font-medium`}>
            Se Tornar Organizador
          </Text>
          <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
        </Pressable>
      )}

      {/* Change password */}
      <View className={`${bgCard} rounded-xl p-4 mt-4`} style={{ elevation: 2 }}>
        <Pressable
          className="flex-row items-center justify-between py-1"
          onPress={() => setShowPasswordForm(!showPasswordForm)}
        >
          <View className="flex-row items-center">
            <Ionicons name="key-outline" size={20} color="#6b7280" />
            <Text className={`${isDark ? 'text-gray-300' : 'text-gray-700'} ml-3 font-medium`}>Alterar Senha</Text>
          </View>
          <Ionicons name={showPasswordForm ? 'chevron-up' : 'chevron-down'} size={20} color="#9ca3af" />
        </Pressable>

        {showPasswordForm && (
          <View className="mt-4">
            <TextInput
              placeholder="Senha atual"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              className={`border ${inputBorder} rounded-lg px-4 py-2.5 ${inputBg} mb-3`}
              placeholderTextColor="#9ca3af"
            />
            <TextInput
              placeholder="Nova senha"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              className={`border ${inputBorder} rounded-lg px-4 py-2.5 ${inputBg} mb-3`}
              placeholderTextColor="#9ca3af"
            />
            <TextInput
              placeholder="Confirmar nova senha"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              className={`border ${inputBorder} rounded-lg px-4 py-2.5 ${inputBg} mb-3`}
              placeholderTextColor="#9ca3af"
            />
            <Text className={`text-xs ${textTertiary} mb-3`}>
              Mínimo 8 caracteres, com maiúscula, minúscula e número.
            </Text>
            <Button onPress={handleChangePassword} loading={savingPassword}>
              Alterar Senha
            </Button>
          </View>
        )}
      </View>

      {/* Logout */}
      <View className="mt-6">
        <Button variant="danger" onPress={handleLogout}>
          Sair da conta
        </Button>
      </View>
    </ScrollView>
  );
}
