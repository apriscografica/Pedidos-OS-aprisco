import { Printer, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Pedido, EmpresaConfig, ItemPedido } from '@/types'
import { parseItensPedido } from '@/services/pedidos'

interface ReciboModalProps {
  pedido: Pedido | null
  empresa: EmpresaConfig
  open: boolean
  onClose: () => void
}

export function ReciboModal({ pedido, empresa, open, onClose }: ReciboModalProps) {
  if (!open || !pedido) return null

  const itens: ItemPedido[] = parseItensPedido(pedido.itens)

  const handlePrint = () => {
    window.print()
  }

  const formatCurrency = (val: number | undefined) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
      <div className="bg-background rounded-lg shadow-2xl max-w-2xl w-full p-6 border flex flex-col max-h-[92vh]">
        {/* Barra superior de ações */}
        <div className="flex items-center justify-between border-b pb-3 mb-4 no-print">
          <div>
            <h2 className="text-xl font-bold tracking-tight">
              Recibo do Pedido #{pedido.id.slice(0, 6)}
            </h2>
            <p className="text-sm text-muted-foreground">
              Formato de impressão vertical padrão 200mm × 140mm
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handlePrint} className="gap-2">
              <Printer className="size-4" aria-hidden="true" />
              Imprimir Recibo
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fechar recibo">
              <X className="size-5" />
            </Button>
          </div>
        </div>

        {/* Pré-visualização com rolagem se necessário na tela */}
        <div className="flex-1 overflow-y-auto flex justify-center bg-muted/40 p-4 rounded border">
          {/* Elemento que recebe as regras CSS exatas de 200mm x 140mm */}
          <div
            className="print-area-recibo bg-white text-black p-5 border border-dashed border-gray-400 shadow-md text-xs leading-tight flex flex-col justify-between"
            style={{ width: '140mm', minHeight: '200mm', maxHeight: '200mm' }}
          >
            {/* Cabeçalho do Recibo */}
            <div>
              <div className="flex items-start justify-between border-b border-black pb-2 mb-2 gap-2">
                <div className="flex-1">
                  <h3 className="font-extrabold text-sm uppercase tracking-wide">{empresa.nome}</h3>
                  {empresa.documento && (
                    <p className="text-[10px] text-gray-700">CNPJ/CPF: {empresa.documento}</p>
                  )}
                  {empresa.telefone && (
                    <p className="text-[10px] text-gray-700">Tel: {empresa.telefone}</p>
                  )}
                  {empresa.endereco && (
                    <p className="text-[10px] text-gray-700">{empresa.endereco}</p>
                  )}
                </div>

                {/* Espaço reservado para o Logo da Empresa (JPG/PNG) */}
                <div className="w-[38mm] h-[18mm] border border-dashed border-gray-400 bg-gray-50 flex items-center justify-center p-1 rounded overflow-hidden shrink-0 text-center">
                  {empresa.logoUrl ? (
                    <img
                      src={empresa.logoUrl}
                      alt={`Logo da empresa ${empresa.nome}`}
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <span className="text-[9px] text-gray-500 italic">Espaço para Logo (JPG)</span>
                  )}
                </div>
              </div>

              {/* Título do Comprovante */}
              <div className="text-center py-1 bg-gray-100 rounded border border-gray-300 mb-2 font-bold tracking-wider uppercase text-[11px]">
                Recibo de Pedido Comercial
              </div>

              {/* Dados do Pedido e Cliente */}
              <div className="grid grid-cols-2 gap-2 mb-2 bg-gray-50 p-2 rounded border border-gray-200 text-[10px]">
                <div>
                  <p>
                    <strong>Nº Pedido:</strong> #{pedido.id.slice(0, 8).toUpperCase()}
                  </p>
                  <p>
                    <strong>Data:</strong> {pedido.data || new Date().toLocaleDateString('pt-BR')}
                  </p>
                  <p>
                    <strong>Status:</strong> {(pedido.status || 'aberto').toUpperCase()}
                  </p>
                </div>
                <div>
                  <p>
                    <strong>Cliente:</strong> {pedido.cliente_nome || 'Consumidor Balcão'}
                  </p>
                  <p>
                    <strong>Pagamento:</strong> {pedido.forma_pagamento || 'A Combinar'}
                  </p>
                </div>
              </div>

              {/* Tabela de Itens */}
              <div className="mb-2">
                <table className="w-full border-collapse text-[10px]">
                  <thead>
                    <tr className="border-b border-black text-left font-bold bg-gray-100">
                      <th className="py-1 px-1">Item</th>
                      <th className="py-1 px-1 text-center w-12">Qtd</th>
                      <th className="py-1 px-1 text-right w-16">Unit.</th>
                      <th className="py-1 px-1 text-right w-16">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {itens.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-2 text-center text-gray-500 italic">
                          Nenhum item discriminado.
                        </td>
                      </tr>
                    ) : (
                      itens.map((item, idx) => (
                        <tr key={idx} className="border-b border-gray-200">
                          <td className="py-1 px-1">
                            <span className="font-medium">{item.nome}</span>
                            <span className="text-[8px] text-gray-500 ml-1">({item.tipo})</span>
                          </td>
                          <td className="py-1 px-1 text-center">{item.quantidade}</td>
                          <td className="py-1 px-1 text-right">{formatCurrency(item.preco)}</td>
                          <td className="py-1 px-1 text-right font-semibold">
                            {formatCurrency(item.subtotal)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Totais e Desconto */}
              <div className="border-t border-black pt-2 mb-2 flex flex-col items-end gap-0.5 text-[11px]">
                {pedido.subtotal !== undefined && pedido.subtotal > 0 && (
                  <div className="flex justify-between w-48 text-gray-700">
                    <span>Subtotal:</span>
                    <span>{formatCurrency(pedido.subtotal)}</span>
                  </div>
                )}
                {pedido.desconto !== undefined && pedido.desconto > 0 && (
                  <div className="flex justify-between w-48 text-red-700 font-medium">
                    <span>Desconto:</span>
                    <span>- {formatCurrency(pedido.desconto)}</span>
                  </div>
                )}
                <div className="flex justify-between w-48 font-bold text-sm border-t border-gray-400 pt-1 mt-0.5">
                  <span>TOTAL:</span>
                  <span>{formatCurrency(pedido.total)}</span>
                </div>
              </div>

              {/* Observações */}
              {pedido.observacoes && (
                <div className="text-[9px] text-gray-700 bg-gray-50 p-1.5 rounded border border-gray-200 mb-2">
                  <strong>Observações:</strong> {pedido.observacoes}
                </div>
              )}
            </div>

            {/* Rodapé e Assinatura */}
            <div className="border-t border-gray-300 pt-3 mt-2 text-center text-[9px]">
              <div className="w-48 mx-auto border-b border-black mb-1"></div>
              <p className="font-semibold">{pedido.cliente_nome || 'Assinatura do Cliente'}</p>
              <p className="text-gray-500 text-[8px] mt-1">
                Documento emitido para conferência e controle comercial • Gestão Comercial Integrada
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
