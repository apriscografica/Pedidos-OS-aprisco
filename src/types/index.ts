export interface Cliente {
  id: string
  nome: string
  contato?: string
  observacoes?: string
  created?: string
  updated?: string
}

export interface Produto {
  id: string
  nome: string
  tipo: 'produto' | 'servico'
  quantidade?: number
  preco: number
  descricao?: string
  created?: string
  updated?: string
}

export interface ItemPedido {
  id: string
  nome: string
  tipo: 'produto' | 'servico'
  quantidade: number
  preco: number
  subtotal: number
}

export interface Pedido {
  id: string
  cliente?: string
  cliente_nome?: string
  itens?: ItemPedido[] | string
  subtotal?: number
  desconto?: number
  total: number
  data?: string
  status?: 'aberto' | 'concluido' | 'cancelado'
  forma_pagamento?: string
  observacoes?: string
  created?: string
  updated?: string
}

export interface OrdemServico {
  id: string
  pedido: string
  numero_os?: string
  cliente_nome?: string
  prioridade: 'baixa' | 'normal' | 'alta' | 'urgente'
  previsao?: string
  status: 'pendente' | 'em_execucao' | 'concluida'
  descricao?: string
  observacoes?: string
  responsavel?: string
  created?: string
  updated?: string
}

export interface Movimentacao {
  id: string
  tipo: 'entrada' | 'saida' | 'atendimento'
  descricao: string
  valor: number
  data: string
  categoria?: string
  pedido?: string
  observacoes?: string
  created?: string
  updated?: string
}

export interface EmpresaConfig {
  nome: string
  documento?: string
  telefone?: string
  endereco?: string
  logoUrl?: string
}
