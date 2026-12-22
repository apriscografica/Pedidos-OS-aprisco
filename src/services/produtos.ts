import pb from '@/lib/pocketbase/client'
import type { Produto } from '@/types'

export async function listarProdutos(): Promise<Produto[]> {
  const records = await pb.collection('produtos').getFullList<Produto>({
    sort: 'nome',
  })
  return records
}

export async function criarProduto(
  dados: Omit<Produto, 'id' | 'created' | 'updated'>,
): Promise<Produto> {
  return await pb.collection('produtos').create<Produto>(dados)
}

export async function atualizarProduto(id: string, dados: Partial<Produto>): Promise<Produto> {
  return await pb.collection('produtos').update<Produto>(id, dados)
}

export async function excluirProduto(id: string): Promise<boolean> {
  return await pb.collection('produtos').delete(id)
}
