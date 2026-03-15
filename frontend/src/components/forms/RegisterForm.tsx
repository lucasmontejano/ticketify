'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { isValidEmail, isValidCPF, isValidBrazilianPhone, phoneToE164, maskCPF, maskPhone } from '@/lib/utils';
import { api, APIError } from '@/lib/api-client';

export default function RegisterForm() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    cpf: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    let maskedValue = value;
    if (name === 'cpf') maskedValue = maskCPF(value);
    else if (name === 'phoneNumber') maskedValue = maskPhone(value);

    setFormData({ ...formData, [name]: maskedValue });
    if (errors[name]) {
      setErrors({ ...errors, [name]: '' });
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Nome é obrigatório';
    }

    if (!isValidEmail(formData.email)) {
      newErrors.email = 'Email inválido';
    }

    if (!isValidCPF(formData.cpf)) {
      newErrors.cpf = 'CPF inválido';
    }

    if (!isValidBrazilianPhone(formData.phoneNumber)) {
      newErrors.phoneNumber = 'Número de celular inválido';
    }

    if (formData.password.length < 8) {
      newErrors.password = 'Senha deve ter no mínimo 8 caracteres';
    } else if (!/[A-Z]/.test(formData.password) || !/[a-z]/.test(formData.password) || !/[0-9]/.test(formData.password)) {
      newErrors.password = 'Senha deve conter maiúscula, minúscula e número';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Senhas não coincidem';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setIsLoading(true);

    try {
      await api.auth.register({
        name: formData.name,
        email: formData.email,
        cpf: formData.cpf.replace(/[^\d]/g, ''),
        password: formData.password,
        phone_number: phoneToE164(formData.phoneNumber),
      });

      router.push('/login?registered=true');
    } catch (err) {
      if (err instanceof APIError) {
        setErrors({ general: err.message });
      } else {
        setErrors({ general: 'Erro ao conectar com servidor' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Nome Completo"
        name="name"
        type="text"
        value={formData.name}
        onChange={handleChange}
        error={errors.name}
        placeholder="João Silva"
        required
      />

      <Input
        label="Email"
        name="email"
        type="email"
        value={formData.email}
        onChange={handleChange}
        error={errors.email}
        placeholder="joao@example.com"
        required
      />

      <Input
        label="CPF"
        name="cpf"
        type="text"
        value={formData.cpf}
        onChange={handleChange}
        error={errors.cpf}
        placeholder="123.456.789-00"
        maxLength={14}
        required
      />

      <Input
        label="Celular"
        name="phoneNumber"
        type="tel"
        value={formData.phoneNumber}
        onChange={handleChange}
        error={errors.phoneNumber}
        placeholder="(11) 99999-9999"
        maxLength={15}
        required
      />

      <Input
        label="Senha"
        name="password"
        type="password"
        value={formData.password}
        onChange={handleChange}
        error={errors.password}
        placeholder="Mínimo 8 caracteres, maiúscula, minúscula e número"
        required
      />

      <Input
        label="Confirmar Senha"
        name="confirmPassword"
        type="password"
        value={formData.confirmPassword}
        onChange={handleChange}
        error={errors.confirmPassword}
        placeholder="Digite a senha novamente"
        required
      />

      {errors.general && (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded">
          {errors.general}
        </div>
      )}

      <Button
        type="submit"
        className="w-full"
        disabled={isLoading}
      >
        {isLoading ? 'Criando conta...' : 'Criar Conta'}
      </Button>
    </form>
  );
}
