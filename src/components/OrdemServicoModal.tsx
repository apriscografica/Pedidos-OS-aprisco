import { Printer, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { OrdemServico, EmpresaConfig } from '@/types'

interface OrdemServicoModalProps {
  ordemServico: OrdemServico | null
  empresa: EmpresaConfig
  open: boolean
  onClose: () => void
}

export function OrdemServicoModal({
  ordemServico,
  empresa,
  open,
  onClose,
}: OrdemServicoModalProps) {
  if (!open || !ordemServico) return null

  const handlePrint = () => {
    window.print()
  }

  const getPrioridadeColor = (p: string) => {
    switch (p) {
      case 'urgente':
        return 'text-red-700 bg-red-100 border-red-300'
      case 'alta':
        return 'text-orange-700 bg-orange-100 border-orange-300'
      case 'normal':
        return 'text-blue-700 bg-blue-100 border-blue-300'
      default:
        return 'text-gray-700 bg-gray-100 border-gray-300'
    }
  }

  const getStatusLabel = (st: string) => {
    switch (st) {
      case 'pendente':
        return 'PENDENTE'
      case 'em_execucao':
        return 'EM EXECUÇÃO'
      case 'concluida':
        return 'CONCLUÍDA'
      default:
        return st.toUpperCase()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
      <div className="bg-background rounded-lg shadow-2xl max-w-xl w-full p-6 border flex flex-col max-h-[92vh]">
        {/* Barra superior de ações */}
        <div className="flex items-center justify-between border-b pb-3 mb-4 no-print">
          <div>
            <h2 className="text-xl font-bold tracking-tight">
              Ordem de Serviço #{ordemServico.numero_os || ordemServico.id.slice(0, 6)}
            </h2>
            <p className="text-sm text-muted-foreground">
              Formato de impressão vertical padrão 96mm × 200mm
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handlePrint} className="gap-2">
              <Printer className="size-4" aria-hidden="true" />
              Imprimir OS
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Fechar Ordem de Serviço"
            >
              <X className="size-5" />
            </Button>
          </div>
        </div>

        {/* Pré-visualização com rolagem se necessário */}
        <div className="flex-1 overflow-y-auto flex justify-center bg-muted/40 p-4 rounded border">
          {/* Elemento que recebe as regras CSS exatas de 96mm x 200mm */}
          <div
            className="print-area-os bg-white text-black p-4 border border-dashed border-gray-400 shadow-md text-[10px] leading-tight flex flex-col justify-between"
            style={{ width: '96mm', minHeight: '200mm', maxHeight: '200mm' }}
          >
            <div>
              {/* Topo com Logo e Empresa */}
              <div className="border-b border-black pb-2 mb-2 text-center">
                {/* Espaço reservado para o Logo da Empresa (JPG/PNG) */}
                <div className="w-[34mm] h-[16mm] mx-auto mb-1.5 border border-dashed border-gray-400 bg-gray-50 flex items-center justify-center p-1 rounded overflow-hidden text-center">
                  {empresa.logoUrl ? (
                    <img
                      src={empresa.logoUrl}
                      alt={`Logo da empresa ${empresa.nome}`}
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <span className="text-[8px] text-gray-500 italic">Logo da Empresa (JPG)</span>
                  )}
                </div>

                <h3 className="font-extrabold text-xs uppercase tracking-wide">{empresa.nome}</h3>
                {empresa.telefone && (
                  <p className="text-[9px] text-gray-700">Contato: {empresa.telefone}</p>
                )}
              </div>

              {/* Título da Ficha Técnica */}
              <div className="text-center py-1 bg-gray-200 rounded border border-gray-400 mb-2 font-black uppercase text-[11px] tracking-wider">
                ORDEM DE SERVIÇO
              </div>

              {/* Identificação e Status */}
              <div className="bg-gray-50 p-2 rounded border border-gray-300 mb-2 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-[11px]">Nº OS:</span>
                  <span className="font-extrabold text-xs bg-black text-white px-1.5 py-0.5 rounded">
                    {ordemServico.numero_os || `OS-${ordemServico.id.slice(0, 6).toUpperCase()}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Pedido Origem:</span>
                  <span className="font-semibold">
                    #{ordemServico.pedido ? ordemServico.pedido.slice(0, 8).toUpperCase() : 'S/N'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Prioridade:</span>
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase ${getPrioridadeColor(ordemServico.prioridade)}`}
                  >
                    {ordemServico.prioridade}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Previsão de Entrega:</span>
                  <span className="font-bold text-red-700">
                    {ordemServico.previsao || 'Não informada'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Status Atual:</span>
                  <span className="font-bold underline">{getStatusLabel(ordemServico.status)}</span>
                </div>
              </div>

              {/* Dados do Cliente */}
              <div className="bg-gray-50 p-2 rounded border border-gray-300 mb-2">
                <p className="text-[9px] font-semibold text-gray-600 uppercase tracking-wide">
                  Cliente:
                </p>
                <p className="font-bold text-[11px] text-black">
                  {ordemServico.cliente_nome || 'Consumidor / Não informado'}
                </p>
              </div>

              {/* Descrição do Trabalho / Serviços */}
              <div className="mb-2 border border-gray-300 rounded p-2">
                <p className="font-bold text-[10px] border-b border-gray-200 pb-1 mb-1 text-gray-800 uppercase">
                  Descrição Técnica do Serviço
                </p>
                <p className="whitespace-pre-wrap text-[9px] text-gray-800 leading-snug">
                  {ordemServico.descricao || 'Conforme itens especificados no pedido anexo.'}
                </p>
              </div>

              {/* Responsável Técnico */}
              {ordemServico.responsavel && (
                <div className="mb-2 text-[9px] bg-gray-50 p-1.5 rounded border border-gray-200 flex justify-between">
                  <span>Responsável Técnico:</span>
                  <strong className="text-black">{ordemServico.responsavel}</strong>
                </div>
              )}

              {/* Observações Operacionais */}
              {ordemServico.observacoes && (
                <div className="text-[9px] text-gray-700 bg-amber-50/80 p-1.5 rounded border border-amber-200 mb-2">
                  <strong>Obs. de Produção:</strong> {ordemServico.observacoes}
                </div>
              )}
            </div>

            {/* Controle de Assinatura e Fila */}
            <div className="border-t border-black pt-2 mt-2 text-center text-[8px] space-y-3">
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <div className="border-b border-gray-400 mb-0.5 h-4"></div>
                  <p className="text-gray-600">Técnico / Produção</p>
                </div>
                <div>
                  <div className="border-b border-gray-400 mb-0.5 h-4"></div>
                  <p className="text-gray-600">Conferência / Cliente</p>
                </div>
              </div>
              <p className="text-gray-500 italic">
                Ficha de Acompanhamento • Fila de Produção Integrada
              </p>
            </div>
          </div>
        </div>

        {/* Rodapé do Modal */}
        <div className="flex justify-end gap-2 pt-4 border-t mt-4 no-print">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          <Button onClick={handlePrint} className="gap-2">
            <Printer className="size-4" aria-hidden="true" />
            Imprimir
          </Button>
        </div>
      </div>
    </div>
  )
}
