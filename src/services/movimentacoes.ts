import pb from '@/lib/pocketbase/client'
import type { Movimentacao } from '@/types'

export async function listarMovimentacoes(): Promise<Movimentacao[]> {
  const records = await pb.collection('movimentacoes').getFullList<Movimentacao>({
    sort: '-data,-created',
  })
  return records
}

export async function criarMovimentacao(
  dados: Omit<Movimentacao, 'id' | 'created' | 'updated'>,
): Promise<Movimentacao> {
  return await pb.collection('movimentacoes').create<Movimentacao>(dados)
}

export async function atualizarMovimentacao(
  id: string,
  dados: Partial<Movimentacao>,
): Promise<Movimentacao> {
  return await pb.collection('movimentacoes').update<Movimentacao>(id, dados)
}

export async function excluirMovimentacao(id: string): Promise<boolean> {
  return await pb.collection('movimentacoes').delete(id)
}
