import { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api, APIError } from '@/lib/api-client';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';
import { maskPhone, isValidBrazilianPhone } from '@/lib/utils';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

const CATEGORIES = [
  { key: 'SHOW', label: 'Shows e Música' },
  { key: 'TEATRO', label: 'Teatro' },
  { key: 'ESPORTES', label: 'Esportes' },
  { key: 'FESTAS', label: 'Festas' },
  { key: 'STAND_UP', label: 'Stand-Up' },
  { key: 'FESTIVAL', label: 'Festivais' },
  { key: 'CONFERENCIA', label: 'Conferências' },
  { key: 'WORKSHOP', label: 'Workshops' },
  { key: 'PALESTRA', label: 'Palestras' },
  { key: 'CURSO', label: 'Cursos' },
  { key: 'INFANTIL', label: 'Infantil' },
  { key: 'GASTRONOMIA', label: 'Gastronomia' },
  { key: 'EXPOSICAO', label: 'Exposições' },
  { key: 'RELIGIOSO', label: 'Religioso' },
  { key: 'OUTRO', label: 'Outros' },
];

const STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

export default function BecomeOrganizerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [existingApp, setExistingApp] = useState<{ status: string; created_at: string } | null>(null);

  // Form state
  const [phone, setPhone] = useState(user?.phone_number || '');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  useEffect(() => {
    api.organizerApplications.getMine()
      .then(data => {
        if (data.application) setExistingApp(data.application);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const toggleCategory = (key: string) => {
    setSelectedCategories(prev =>
      prev.includes(key)
        ? prev.filter(c => c !== key)
        : [...prev, key]
    );
  };

  const handleSubmit = async () => {
    if (!phone.trim() || !description.trim() || !city.trim() || !state) {
      showToast('Preencha todos os campos', 'error');
      return;
    }
    if (!isValidBrazilianPhone(phone)) {
      showToast('Telefone inválido', 'error');
      return;
    }
    if (selectedCategories.length === 0) {
      showToast('Selecione ao menos uma categoria', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await api.organizerApplications.submit({
        phone: phone.replace(/[^\d]/g, ''),
        description: description.trim(),
        city: city.trim(),
        state,
        categories: selectedCategories,
      });
      showToast('Solicitação enviada com sucesso!');
      router.back();
    } catch (err) {
      showToast(err instanceof APIError ? err.message : 'Erro ao enviar solicitação', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 items-center justify-center">
        <ActivityIndicator size="large" color="#534AB7" />
      </View>
    );
  }

  // Show existing application status
  if (existingApp) {
    const statusConfig: Record<string, { icon: string; color: string; bg: string; label: string; desc: string }> = {
      PENDING: {
        icon: 'time',
        color: '#d97706',
        bg: 'bg-amber-100',
        label: 'Em Análise',
        desc: 'Sua solicitação está sendo analisada pela equipe. Você será notificado quando houver uma atualização.',
      },
      APPROVED: {
        icon: 'checkmark-circle',
        color: '#16a34a',
        bg: 'bg-green-100',
        label: 'Aprovada',
        desc: 'Sua solicitação foi aprovada! Faça logout e login novamente para acessar as funcionalidades de organizador.',
      },
      REJECTED: {
        icon: 'close-circle',
        color: '#dc2626',
        bg: 'bg-red-100',
        label: 'Recusada',
        desc: 'Sua solicitação foi recusada. Entre em contato com o suporte para mais informações.',
      },
    };

    const config = statusConfig[existingApp.status] || statusConfig.PENDING;

    return (
      <View className="flex-1 bg-gray-50">
        <View
          className="bg-white px-4 pb-4 flex-row items-center border-b border-gray-100"
          style={{ paddingTop: insets.top + 12 }}
        >
          <Pressable onPress={() => router.back()} className="mr-3">
            <Ionicons name="arrow-back" size={24} color="#111827" />
          </Pressable>
          <Text className="text-xl font-bold text-gray-900">Solicitação</Text>
        </View>

        <View className="p-6 items-center">
          <View className={`w-16 h-16 rounded-full ${config.bg} items-center justify-center mb-4`}>
            <Ionicons name={config.icon as any} size={32} color={config.color} />
          </View>
          <Text className="text-xl font-bold text-gray-900 mb-2">{config.label}</Text>
          <Text className="text-gray-500 text-center mb-4">{config.desc}</Text>
          <Text className="text-xs text-gray-400">
            Enviada em {new Date(existingApp.created_at).toLocaleDateString('pt-BR')}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      <View
        className="bg-white px-4 pb-4 flex-row items-center border-b border-gray-100"
        style={{ paddingTop: insets.top + 12 }}
      >
        <Pressable onPress={() => router.back()} className="mr-3">
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </Pressable>
        <Text className="text-xl font-bold text-gray-900">Se Tornar Organizador</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Text className="text-gray-500 mb-4">
          Preencha os dados abaixo para solicitar acesso como organizador de eventos.
        </Text>

        <Input
          label="Telefone"
          value={maskPhone(phone)}
          onChangeText={t => setPhone(t.replace(/[^\d]/g, ''))}
          placeholder="(11) 99999-9999"
          keyboardType="phone-pad"
        />

        <Input
          label="Cidade"
          value={city}
          onChangeText={setCity}
          placeholder="Sua cidade"
        />

        {/* State selector */}
        <Text className="text-sm font-medium text-gray-700 mb-2">Estado</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
          {STATES.map(s => (
            <Pressable
              key={s}
              onPress={() => setState(s)}
              className={`px-3 py-2 rounded-lg mr-2 ${state === s ? 'bg-violet-600' : 'bg-gray-100'}`}
            >
              <Text className={`text-sm font-medium ${state === s ? 'text-white' : 'text-gray-700'}`}>{s}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Input
          label="Descrição"
          value={description}
          onChangeText={setDescription}
          placeholder="Descreva o tipo de eventos que pretende organizar..."
          multiline
          numberOfLines={4}
        />

        {/* Categories */}
        <Text className="text-sm font-medium text-gray-700 mb-2">Categorias de interesse</Text>
        <View className="flex-row flex-wrap gap-2 mb-6">
          {CATEGORIES.map(cat => (
            <Pressable
              key={cat.key}
              onPress={() => toggleCategory(cat.key)}
              className={`px-3 py-2 rounded-lg ${
                selectedCategories.includes(cat.key) ? 'bg-violet-600' : 'bg-gray-100'
              }`}
            >
              <Text className={`text-sm ${
                selectedCategories.includes(cat.key) ? 'text-white font-medium' : 'text-gray-700'
              }`}>
                {cat.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Button onPress={handleSubmit} loading={submitting}>
          Enviar Solicitação
        </Button>
      </ScrollView>
    </View>
  );
}
