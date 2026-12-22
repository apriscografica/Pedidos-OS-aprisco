import pb from '@/lib/pocketbase/client'
import type { EmpresaConfig } from '@/types'

const LOCAL_STORAGE_KEY = 'gestao_comercial_empresa_config'

export async function carregarConfiguracaoEmpresa(): Promise<EmpresaConfig> {
  // Tentar carregar do PocketBase primeiro
  try {
    const records = await pb.collection('configuracoes').getList(1, 1, {
      filter: 'chave = "empresa"',
    })
    if (records.items.length > 0) {
      const item = records.items[0]
      let configObj: EmpresaConfig = { nome: 'Gestão Comercial Integrada' }
      if (item.valor) {
        try {
          configObj = { ...configObj, ...JSON.parse(item.valor) }
        } catch {
          // fallback
        }
      }
      if (item.logo) {
        configObj.logoUrl = pb.files.getURL(item, item.logo)
      }
      return configObj
    }
  } catch {
    // fallback se offline ou sem registro
  }

  // Fallback para LocalStorage se existir
  try {
    const local = localStorage.getItem(LOCAL_STORAGE_KEY)
    if (local) {
      return JSON.parse(local)
    }
  } catch {
    // ignore
  }

  return {
    nome: 'Gestão Comercial Integrada',
    documento: '12.345.678/0001-90',
    telefone: '(11) 98765-4321',
    endereco: 'Av. Comercial, 1000 - Centro',
  }
}

export async function salvarConfiguracaoEmpresa(
  dados: Partial<EmpresaConfig>,
  logoFile?: File,
): Promise<EmpresaConfig> {
  let recordId: string | null = null
  let existingLogo: string | undefined

  try {
    const records = await pb.collection('configuracoes').getList(1, 1, {
      filter: 'chave = "empresa"',
    })
    if (records.items.length > 0) {
      recordId = records.items[0].id
      existingLogo = records.items[0].logo
    }
  } catch {
    // ignore
  }

  const formData = new FormData()
  formData.append('chave', 'empresa')
  formData.append(
    'valor',
    JSON.stringify({
      nome: dados.nome || 'Gestão Comercial Integrada',
      documento: dados.documento || '',
      telefone: dados.telefone || '',
      endereco: dados.endereco || '',
    }),
  )

  if (logoFile) {
    formData.append('logo', logoFile)
  }

  try {
    let saved
    if (recordId) {
      saved = await pb.collection('configuracoes').update(recordId, formData)
    } else {
      saved = await pb.collection('configuracoes').create(formData)
    }

    const result: EmpresaConfig = {
      nome: dados.nome || 'Gestão Comercial Integrada',
      documento: dados.documento,
      telefone: dados.telefone,
      endereco: dados.endereco,
      logoUrl: saved.logo
        ? pb.files.getURL(saved, saved.logo)
        : existingLogo
          ? pb.files.getURL(saved, existingLogo)
          : dados.logoUrl,
    }

    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(result))
    return result
  } catch {
    // Se der erro no upload de arquivo, salva pelo menos no LocalStorage
    const fallbackResult: EmpresaConfig = {
      nome: dados.nome || 'Gestão Comercial Integrada',
      documento: dados.documento,
      telefone: dados.telefone,
      endereco: dados.endereco,
      logoUrl: dados.logoUrl,
    }
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(fallbackResult))
    return fallbackResult
  }
}
