'use client';

import { useState } from 'react';

interface FAQItem {
  question: string;
  answer: string;
}

interface FAQSection {
  title: string;
  icon: React.ReactNode;
  items: FAQItem[];
}

const sections: FAQSection[] = [
  {
    title: 'Compra de Ingressos',
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" /></svg>,
    items: [
      {
        question: 'Como compro um ingresso?',
        answer: 'Basta acessar a página do evento desejado, selecionar o tipo e quantidade de ingressos, e prosseguir para o pagamento. Aceitamos cartão de crédito, Pix e boleto bancário via Mercado Pago.',
      },
      {
        question: 'Preciso criar uma conta para comprar?',
        answer: 'Sim, é necessário ter uma conta na Ticketify para realizar a compra. O cadastro é rápido, gratuito e você só precisa de nome, e-mail e CPF.',
      },
      {
        question: 'Onde encontro meus ingressos após a compra?',
        answer: 'Seus ingressos ficam disponíveis na seção "Meus Ingressos" do seu perfil. Cada ingresso possui um QR Code único que será validado na entrada do evento. Você também pode baixar o ingresso em PDF.',
      },
      {
        question: 'Posso comprar ingressos para outras pessoas?',
        answer: 'Sim! Após a compra, você pode transferir o ingresso para outra pessoa cadastrada na plataforma utilizando o CPF dela na opção de transferência.',
      },
    ],
  },
  {
    title: 'Pagamentos',
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>,
    items: [
      {
        question: 'Quais formas de pagamento são aceitas?',
        answer: 'Aceitamos cartão de crédito (Visa, Mastercard, Elo, American Express), Pix (aprovação instantânea) e boleto bancário (compensação em até 3 dias úteis). Todos os pagamentos são processados pelo Mercado Pago.',
      },
      {
        question: 'O pagamento via Pix é instantâneo?',
        answer: 'Sim! O pagamento por Pix é confirmado em segundos, e seu ingresso fica disponível imediatamente após a confirmação.',
      },
      {
        question: 'É seguro pagar pela Ticketify?',
        answer: 'Totalmente. Não armazenamos dados do seu cartão. Todo o processamento é feito pelo Mercado Pago, que possui certificação PCI DSS e criptografia de ponta a ponta.',
      },
    ],
  },
  {
    title: 'Eventos e Organização',
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>,
    items: [
      {
        question: 'Como posso criar um evento na plataforma?',
        answer: 'Primeiro, você precisa se tornar um organizador. Acesse "Ser Organizador" no menu, preencha o formulário de solicitação e aguarde a aprovação. Após aprovado, você terá acesso ao painel de criação de eventos.',
      },
      {
        question: 'Quanto custa criar um evento?',
        answer: 'Criar uma conta e publicar eventos é totalmente gratuito. A Ticketify cobra uma pequena taxa de serviço sobre cada ingresso vendido, sem mensalidades ou taxas de adesão.',
      },
      {
        question: 'Posso criar diferentes tipos de ingresso?',
        answer: 'Sim! Você pode criar múltiplos tipos de ingresso (ex: Pista, VIP, Camarote) com preços, descrições e quantidades diferentes para cada um.',
      },
      {
        question: 'Como faço a validação dos ingressos na entrada?',
        answer: 'Utilize o painel do organizador para acessar a lista de participantes e validar ingressos pelo QR Code usando a câmera do celular. O sistema mostra em tempo real se o ingresso é válido.',
      },
    ],
  },
  {
    title: 'Conta e Segurança',
    icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>,
    items: [
      {
        question: 'Esqueci minha senha, o que faço?',
        answer: 'Clique em "Esqueci a senha" na tela de login. Enviaremos um link de redefinição para o e-mail cadastrado. O link expira em 1 hora por segurança.',
      },
      {
        question: 'Como ativo a autenticação em duas etapas (2FA)?',
        answer: 'Acesse seu perfil, vá em configurações de segurança e ative a autenticação em duas etapas. Você precisará de um aplicativo autenticador (Google Authenticator, Authy, etc.) para gerar os códigos.',
      },
      {
        question: 'Posso alterar meus dados cadastrais?',
        answer: 'Sim, você pode alterar seu nome e senha na página de perfil. O e-mail e CPF cadastrados não podem ser alterados por segurança.',
      },
    ],
  },
];

function AccordionItem({ item, isOpen, onToggle }: { item: FAQItem; isOpen: boolean; onToggle: () => void }) {
  return (
    <div className="border-b border-gray-200 dark:border-gray-700/50 last:border-b-0">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between py-4 px-1 text-left group"
      >
        <span className="font-medium text-gray-900 dark:text-white pr-4 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
          {item.question}
        </span>
        <svg
          className={`w-5 h-5 shrink-0 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isOpen ? 'max-h-96 pb-4' : 'max-h-0'
        }`}
      >
        <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed px-1">
          {item.answer}
        </p>
      </div>
    </div>
  );
}

function FAQSectionBlock({ section }: { section: FAQSection }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden border border-transparent dark:border-gray-700/40">
      <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800/80 border-b border-gray-200 dark:border-gray-700/50 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 flex items-center justify-center">
          {section.icon}
        </div>
        <h2 className="font-semibold text-lg text-gray-900 dark:text-white">{section.title}</h2>
      </div>
      <div className="px-6">
        {section.items.map((item, i) => (
          <AccordionItem
            key={i}
            item={item}
            isOpen={openIndex === i}
            onToggle={() => setOpenIndex(openIndex === i ? null : i)}
          />
        ))}
      </div>
    </div>
  );
}

export default function FAQPage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-violet-600 to-indigo-800 text-white py-16">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Perguntas Frequentes</h1>
          <p className="text-lg text-violet-100">
            Encontre respostas rápidas para as dúvidas mais comuns sobre a Ticketify.
          </p>
        </div>
      </section>

      {/* FAQ Content */}
      <section className="py-12 bg-gray-50 dark:bg-gray-900">
        <div className="container mx-auto px-4 max-w-3xl space-y-6">
          {sections.map((section) => (
            <FAQSectionBlock key={section.title} section={section} />
          ))}
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-12 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4 text-center max-w-2xl">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">
            Não encontrou o que procurava?
          </h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Nossa equipe de suporte está pronta para ajudar você.
          </p>
          <a
            href="mailto:suporte@ticketify.com.br"
            className="inline-flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-semibold px-6 py-3 rounded-full transition-all duration-200"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
            Falar com Suporte
          </a>
        </div>
      </section>
    </div>
  );
}
