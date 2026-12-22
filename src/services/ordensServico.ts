import pb from '@/lib/pocketbase/client'
import type { OrdemServico } from '@/types'

export async function listarOrdensServico(): Promise<OrdemServico[]> {
  const records = await pb.collection('ordens_servico').getFullList<OrdemServico>({
    sort: '-created',
  })
  return records
}

export async function criarOrdemServico(
  dados: Omit<OrdemServico, 'id' | 'created' | 'updated'>,
): Promise<OrdemServico> {
  return await pb.collection('ordens_servico').create<OrdemServico>(dados)
}

export async function atualizarStatusOS(
  id: string,
  status: 'pendente' | 'em_execucao' | 'concluida',
): Promise<OrdemServico> {
  return await pb.collection('ordens_servico').update<OrdemServico>(id, { status })
}

export async function atualizarOrdemServico(
  id: string,
  dados: Partial<OrdemServico>,
): Promise<OrdemServico> {
  return await pb.collection('ordens_servico').update<OrdemServico>(id, dados)
}

export async function excluirOrdemServico(id: string): Promise<boolean> {
  return await pb.collection('ordens_servico').delete(id)
}
