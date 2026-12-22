import pb from '@/lib/pocketbase/client'
import type { Cliente } from '@/types'

export async function listarClientes(): Promise<Cliente[]> {
  const records = await pb.collection('clientes').getFullList<Cliente>({
    sort: 'nome',
  })
  return records
}

export async function buscarClientePorId(id: string): Promise<Cliente> {
  return await pb.collection('clientes').getOne<Cliente>(id)
}

export async function criarCliente(
  dados: Omit<Cliente, 'id' | 'created' | 'updated'>,
): Promise<Cliente> {
  return await pb.collection('clientes').create<Cliente>(dados)
}

export async function atualizarCliente(id: string, dados: Partial<Cliente>): Promise<Cliente> {
  return await pb.collection('clientes').update<Cliente>(id, dados)
}

export async function excluirCliente(id: string): Promise<boolean> {
  return await pb.collection('clientes').delete(id)
}
