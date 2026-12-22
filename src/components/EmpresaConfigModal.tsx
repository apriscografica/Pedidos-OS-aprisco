import { useState, useEffect } from 'react'
import { Settings, Upload, Save, Building2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import type { EmpresaConfig } from '@/types'
import { carregarConfiguracaoEmpresa, salvarConfiguracaoEmpresa } from '@/services/configuracoes'

interface EmpresaConfigModalProps {
  onSaved?: (config: EmpresaConfig) => void
}

export function EmpresaConfigModal({ onSaved }: EmpresaConfigModalProps) {
  const [open, setOpen] = useState(false)
  const [nome, setNome] = useState('')
  const [documento, setDocumento] = useState('')
  const [telefone, setTelefone] = useState('')
  const [endereco, setEndereco] = useState('')
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [logoFile, setLogoFile] = useState<File | undefined>(undefined)
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (open) {
      carregarConfiguracaoEmpresa().then((cfg) => {
        setNome(cfg.nome || '')
        setDocumento(cfg.documento || '')
        setTelefone(cfg.telefone || '')
        setEndereco(cfg.endereco || '')
        setLogoPreview(cfg.logoUrl || null)
      })
    }
  }, [open])

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error('Por favor, selecione uma imagem em formato JPG ou PNG.')
        return
      }
      setLogoFile(file)
      const reader = new FileReader()
      reader.onload = () => {
        setLogoPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSalvando(true)
    try {
      const atualizado = await salvarConfiguracaoEmpresa(
        {
          nome: nome.trim() || 'Gestão Comercial Integrada',
          documento: documento.trim(),
          telefone: telefone.trim(),
          endereco: endereco.trim(),
          logoUrl: logoPreview || undefined,
        },
        logoFile,
      )
      toast.success('Dados da empresa e logo atualizados com sucesso!')
      onSaved?.(atualizado)
      setOpen(false)
    } catch {
      toast.error('Erro ao salvar configurações da empresa.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Settings className="size-4" aria-hidden="true" />
          <span>Configurar Logo & Empresa</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="size-5" />
            Dados da Empresa e Logo (Recibo / OS)
          </DialogTitle>
          <DialogDescription>
            Insira os dados e o logo em JPG/PNG que serão impressos no Recibo (200x140mm) e na Ordem
            de Serviço (96x200mm).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4 pt-2">
          <div>
            <Label htmlFor="empresa-nome">Nome da Empresa / Fantasia *</Label>
            <Input
              id="empresa-nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Gestão Comercial Integrada"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="empresa-doc">CNPJ ou CPF</Label>
              <Input
                id="empresa-doc"
                value={documento}
                onChange={(e) => setDocumento(e.target.value)}
                placeholder="00.000.000/0001-00"
              />
            </div>
            <div>
              <Label htmlFor="empresa-tel">Telefone / WhatsApp</Label>
              <Input
                id="empresa-tel"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="(00) 00000-0000"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="empresa-end">Endereço Comercial</Label>
            <Input
              id="empresa-end"
              value={endereco}
              onChange={(e) => setEndereco(e.target.value)}
              placeholder="Rua, Número, Bairro, Cidade - UF"
            />
          </div>

          <div className="border rounded-lg p-3 bg-muted/30 space-y-2">
            <Label htmlFor="empresa-logo" className="font-semibold block">
              Logo da Empresa (JPG ou PNG)
            </Label>
            <p className="text-xs text-muted-foreground">
              Ocupará o espaço reservado no Recibo e na Ordem de Serviço.
            </p>

            <div className="flex items-center gap-4 pt-1">
              <div className="w-24 h-16 border border-dashed rounded flex items-center justify-center bg-background overflow-hidden p-1 shrink-0">
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Pré-visualização do logo"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-[10px] text-muted-foreground text-center">Sem logo</span>
                )}
              </div>

              <div className="flex-1">
                <Input
                  id="empresa-logo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleLogoChange}
                  className="cursor-pointer text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvando} className="gap-2">
              <Save className="size-4" />
              {salvando ? 'Salvando...' : 'Salvar Configurações'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
