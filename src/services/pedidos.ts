import pb from '@/lib/pocketbase/client'
import type { Pedido, ItemPedido } from '@/types'

export function parseItensPedido(itens: ItemPedido[] | string | undefined): ItemPedido[] {
  if (!itens) return []
  if (Array.isArray(itens)) return itens
  try {
    const parsed = JSON.parse(itens)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function listarPedidos(): Promise<Pedido[]> {
  const records = await pb.collection('pedidos').getFullList<Pedido>({
    sort: '-created',
  })
  return records.map((p) => ({
    ...p,
    itens: parseItensPedido(p.itens),
  }))
}

export async function buscarPedidoPorId(id: string): Promise<Pedido> {
  const record = await pb.collection('pedidos').getOne<Pedido>(id)
  return {
    ...record,
    itens: parseItensPedido(record.itens),
  }
}

export async function criarPedido(dados: {
  cliente?: string
  cliente_nome?: string
  itens: ItemPedido[]
  subtotal: number
  desconto: number
  total: number
  data: string
  status: 'aberto' | 'concluido' | 'cancelado'
  forma_pagamento?: string
  observacoes?: string
}): Promise<Pedido> {
  const payload = {
    ...dados,
    itens: JSON.stringify(dados.itens),
  }
  const created = await pb.collection('pedidos').create<Pedido>(payload)
  return {
    ...created,
    itens: dados.itens,
  }
}

export async function atualizarPedido(id: string, dados: Partial<Pedido>): Promise<Pedido> {
  const payload: Record<string, unknown> = { ...dados }
  if (dados.itens !== undefined) {
    payload.itens = typeof dados.itens === 'string' ? dados.itens : JSON.stringify(dados.itens)
  }
  const updated = await pb.collection('pedidos').update<Pedido>(id, payload)
  return {
    ...updated,
    itens: parseItensPedido(updated.itens),
  }
}

export async function excluirPedido(id: string): Promise<boolean> {
  return await pb.collection('pedidos').delete(id)
}
