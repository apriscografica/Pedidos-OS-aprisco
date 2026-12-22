import { useState, useEffect, useMemo } from 'react'
import {
  ArrowLeftRight,
  TrendingUp,
  TrendingDown,
  UserCheck,
  Plus,
  Trash2,
  Calendar,
  FileSpreadsheet,
  Filter,
  DollarSign,
  Download,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import {
  listarMovimentacoes,
  criarMovimentacao,
  excluirMovimentacao,
} from '@/services/movimentacoes'
import { listarClientes } from '@/services/clientes'
import { listarProdutos } from '@/services/produtos'
import { listarPedidos } from '@/services/pedidos'
import { listarOrdensServico } from '@/services/ordensServico'
import { downloadXlsxFile } from '@/lib/excelExport'
import type { Movimentacao } from '@/types'

export default function MovimentacoesPage() {
  const [movimentacoes, setMovimentacoes] = useState<Movimentacao[]>([])
  const [loading, setLoading] = useState(true)

  // Filtros de Data e Tipo (Critério 5: filtro por data e tipo)
  const [filtroTipo, setFiltroTipo] = useState<string>('todos')
  const [dataInicio, setDataInicio] = useState<string>('')
  const [dataFim, setDataFim] = useState<string>('')

  // Modal Novo Lançamento
  const [modalOpen, setModalOpen] = useState(false)
  const [formTipo, setFormTipo] = useState<'entrada' | 'saida' | 'atendimento'>('entrada')
  const [formDescricao, setFormDescricao] = useState('')
  const [formValor, setFormValor] = useState('')
  const [formData, setFormData] = useState(new Date().toISOString().slice(0, 10))
  const [formCategoria, setFormCategoria] = useState('')
  const [formObservacoes, setFormObservacoes] = useState('')
  const [salvando, setSalvando] = useState(false)

  // Estado de Exportação de Planilha
  const [exportando, setExportando] = useState(false)

  useEffect(() => {
    document.title = 'Movimentações de Caixa & Exportação | Gestão Comercial'
    carregarMovimentacoes()
  }, [])

  async function carregarMovimentacoes() {
    setLoading(true)
    try {
      const lista = await listarMovimentacoes()
      setMovimentacoes(lista)
    } catch {
      toast.error('Erro ao carregar movimentações do caixa.')
    } finally {
      setLoading(false)
    }
  }

  // Filtragem por Data e Tipo
  const movimentacoesFiltradas = useMemo(() => {
    return movimentacoes.filter((m) => {
      // Filtro Tipo
      if (filtroTipo !== 'todos' && m.tipo !== filtroTipo) {
        return false
      }
      // Filtro Data Inicial
      if (dataInicio && m.data < dataInicio) {
        return false
      }
      // Filtro Data Final
      if (dataFim && m.data > dataFim) {
        return false
      }
      return true
    })
  }, [movimentacoes, filtroTipo, dataInicio, dataFim])

  // Cálculos do Resumo Filtrado
  const totalEntradas = useMemo(() => {
    return movimentacoesFiltradas
      .filter((m) => m.tipo === 'entrada')
      .reduce((acc, m) => acc + (m.valor || 0), 0)
  }, [movimentacoesFiltradas])

  const totalSaidas = useMemo(() => {
    return movimentacoesFiltradas
      .filter((m) => m.tipo === 'saida')
      .reduce((acc, m) => acc + (m.valor || 0), 0)
  }, [movimentacoesFiltradas])

  const saldoLiquido = totalEntradas - totalSaidas

  const totalAtendimentos = useMemo(() => {
    return movimentacoesFiltradas.filter((m) => m.tipo === 'atendimento').length
  }, [movimentacoesFiltradas])

  const handleNovoLancamento = () => {
    setFormTipo('entrada')
    setFormDescricao('')
    setFormValor('')
    setFormData(new Date().toISOString().slice(0, 10))
    setFormCategoria('')
    setFormObservacoes('')
    setModalOpen(true)
  }

  const handleSalvarLancamento = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formDescricao.trim()) {
      toast.error('Informe a descrição do lançamento.')
      return
    }

    const valorNum = parseFloat(formValor.replace(',', '.')) || 0
    if (formTipo !== 'atendimento' && valorNum <= 0) {
      toast.error('Para entradas e saídas, o valor deve ser maior que zero.')
      return
    }

    setSalvando(true)
    try {
      const criado = await criarMovimentacao({
        tipo: formTipo,
        descricao: formDescricao.trim(),
        valor: valorNum,
        data: formData || new Date().toISOString().slice(0, 10),
        categoria: formCategoria.trim(),
        observacoes: formObservacoes.trim(),
      })

      setMovimentacoes((prev) => [criado, ...prev])
      toast.success('Movimentação registrada com sucesso!')
      setModalOpen(false)
    } catch {
      toast.error('Erro ao registrar movimentação no caixa.')
    } finally {
      setSalvando(false)
    }
  }

  const handleExcluir = async (m: Movimentacao) => {
    if (!window.confirm(`Excluir o lançamento "${m.descricao}"?`)) return
    try {
      await excluirMovimentacao(m.id)
      setMovimentacoes((prev) => prev.filter((item) => item.id !== m.id))
      toast.success('Lançamento excluído.')
    } catch {
      toast.error('Erro ao excluir lançamento.')
    }
  }

  // EXPORTAÇÃO EXCEL (.XLSX) COMPLETA PARA MICROSOFT ACCESS (Critério 5)
  const handleExportarXlsxAccess = async () => {
    setExportando(true)
    try {
      const [clientes, produtos, pedidos, ordens, movs] = await Promise.all([
        listarClientes(),
        listarProdutos(),
        listarPedidos(),
        listarOrdensServico(),
        listarMovimentacoes(),
      ])

      const sheets = [
        {
          name: 'Clientes',
          headers: ['ID', 'Nome', 'Contato', 'Observações', 'Data_Cadastro'],
          rows: clientes.map((c) => [
            c.id,
            c.nome,
            c.contato || '',
            c.observacoes || '',
            c.created || '',
          ]),
        },
        {
          name: 'Produtos_Servicos',
          headers: [
            'ID',
            'Nome',
            'Tipo',
            'Quantidade',
            'Preco_Unitario',
            'Descricao',
            'Data_Cadastro',
          ],
          rows: produtos.map((p) => [
            p.id,
            p.nome,
            p.tipo,
            p.quantidade || 0,
            p.preco,
            p.descricao || '',
            p.created || '',
          ]),
        },
        {
          name: 'Pedidos',
          headers: [
            'ID',
            'Cliente_ID',
            'Cliente_Nome',
            'Subtotal',
            'Desconto',
            'Total',
            'Data',
            'Status',
            'Forma_Pagamento',
            'Observacoes',
          ],
          rows: pedidos.map((pe) => [
            pe.id,
            pe.cliente || '',
            pe.cliente_nome || '',
            pe.subtotal || 0,
            pe.desconto || 0,
            pe.total,
            pe.data || '',
            pe.status || 'aberto',
            pe.forma_pagamento || '',
            pe.observacoes || '',
          ]),
        },
        {
          name: 'Ordens_Servico',
          headers: [
            'ID',
            'Pedido_ID',
            'Numero_OS',
            'Cliente_Nome',
            'Prioridade',
            'Previsao',
            'Status',
            'Responsavel',
            'Descricao',
          ],
          rows: ordens.map((os) => [
            os.id,
            os.pedido,
            os.numero_os || '',
            os.cliente_nome || '',
            os.prioridade,
            os.previsao || '',
            os.status,
            os.responsavel || '',
            os.descricao || '',
          ]),
        },
        {
          name: 'Movimentacoes_Caixa',
          headers: [
            'ID',
            'Data',
            'Tipo',
            'Descricao',
            'Valor',
            'Categoria',
            'Pedido_ID',
            'Observacoes',
          ],
          rows: movs.map((m) => [
            m.id,
            m.data,
            m.tipo,
            m.descricao,
            m.valor,
            m.categoria || '',
            m.pedido || '',
            m.observacoes || '',
          ]),
        },
      ]

      const dataHoje = new Date().toISOString().slice(0, 10)
      downloadXlsxFile(sheets, `gestao_comercial_access_${dataHoje}.xlsx`)
      toast.success(
        'Planilha Excel (.xlsx) gerada com sucesso! Contém abas separadas para Clientes, Produtos, Pedidos, Ordens de Serviço e Movimentações.',
      )
    } catch {
      toast.error('Erro ao gerar arquivo Excel.')
    } finally {
      setExportando(false)
    }
  }

  const formatCurrency = (val: number | undefined) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0)
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6 max-w-7xl">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-2">
            <ArrowLeftRight className="size-8 text-primary" />
            Movimentações de Caixa & Exportação
          </h1>
          <p className="text-muted-foreground mt-1">
            Controle de entradas, saídas e atendimentos comerciais com filtro por data e exportação
            Excel (.xlsx) para o Access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={handleExportarXlsxAccess}
            disabled={exportando}
            className="gap-2 bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800"
          >
            <FileSpreadsheet className="size-4" />
            <span>{exportando ? 'Exportando...' : 'Exportar Planilha Excel (.xlsx)'}</span>
          </Button>

          <Button onClick={handleNovoLancamento} className="gap-2">
            <Plus className="size-4" />
            <span>Novo Lançamento</span>
          </Button>
        </div>
      </div>

      {/* Cards de Resumo do Período Filtrado */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-emerald-600 shadow-xs">
          <CardHeader className="p-4 pb-1">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase flex items-center justify-between">
              <span>Entradas (Período)</span>
              <TrendingUp className="size-4 text-emerald-600" />
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(totalEntradas)}
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-600 shadow-xs">
          <CardHeader className="p-4 pb-1">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase flex items-center justify-between">
              <span>Saídas (Período)</span>
              <TrendingDown className="size-4 text-red-600" />
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">
              {formatCurrency(totalSaidas)}
            </div>
          </CardContent>
        </Card>

        <Card
          className={`border-l-4 shadow-xs ${saldoLiquido >= 0 ? 'border-l-primary' : 'border-l-red-500'}`}
        >
          <CardHeader className="p-4 pb-1">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase flex items-center justify-between">
              <span>Saldo Líquido</span>
              <DollarSign className="size-4 text-primary" />
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div
              className={`text-2xl font-bold ${saldoLiquido >= 0 ? 'text-foreground' : 'text-red-600'}`}
            >
              {formatCurrency(saldoLiquido)}
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-blue-600 shadow-xs">
          <CardHeader className="p-4 pb-1">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase flex items-center justify-between">
              <span>Atendimentos / Balcão</span>
              <UserCheck className="size-4 text-blue-600" />
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {totalAtendimentos} registros
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Barra de Filtros por Data e Tipo (Critério 5) */}
      <Card className="shadow-xs bg-muted/20">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <Label htmlFor="filtro-tipo" className="text-xs font-semibold">
                Tipo de Movimentação
              </Label>
              <Select value={filtroTipo} onValueChange={setFiltroTipo}>
                <SelectTrigger id="filtro-tipo" className="bg-background">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os Tipos</SelectItem>
                  <SelectItem value="entrada">Apenas Entradas</SelectItem>
                  <SelectItem value="saida">Apenas Saídas</SelectItem>
                  <SelectItem value="atendimento">Apenas Atendimentos</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="filtro-inicio" className="text-xs font-semibold">
                A partir de (Data Inicial)
              </Label>
              <Input
                id="filtro-inicio"
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                className="bg-background"
              />
            </div>

            <div>
              <Label htmlFor="filtro-fim" className="text-xs font-semibold">
                Até (Data Final)
              </Label>
              <Input
                id="filtro-fim"
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                className="bg-background"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFiltroTipo('todos')
                  setDataInicio('')
                  setDataFim('')
                }}
                className="w-full text-xs"
              >
                Limpar Filtros
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabela de Lançamentos */}
      <Card className="shadow-sm">
        <CardHeader className="py-3 px-4 bg-muted/20 border-b flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Lançamentos Encontrados: {movimentacoesFiltradas.length}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              Carregando movimentações...
            </p>
          ) : movimentacoesFiltradas.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground space-y-3">
              <p>Nenhuma movimentação para o período e filtros selecionados.</p>
              <Button onClick={handleNovoLancamento} variant="outline" size="sm">
                Registrar movimentação
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-muted/60 text-muted-foreground border-b">
                  <tr>
                    <th scope="col" className="py-3 px-4">
                      Data
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Tipo
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Descrição
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Categoria
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      Valor
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {movimentacoesFiltradas.map((m) => (
                    <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-muted-foreground">
                        {m.data}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            m.tipo === 'entrada'
                              ? 'default'
                              : m.tipo === 'saida'
                                ? 'destructive'
                                : 'secondary'
                          }
                          className="capitalize text-xs font-semibold"
                        >
                          {m.tipo}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 font-medium">
                        <div>
                          <span>{m.descricao}</span>
                          {m.observacoes && (
                            <p className="text-[11px] text-muted-foreground truncate">
                              {m.observacoes}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-muted-foreground">
                        {m.categoria || 'Geral'}
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold">
                        {m.tipo === 'entrada' && (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            + {formatCurrency(m.valor)}
                          </span>
                        )}
                        {m.tipo === 'saida' && (
                          <span className="text-red-600 dark:text-red-400">
                            - {formatCurrency(m.valor)}
                          </span>
                        )}
                        {m.tipo === 'atendimento' && (
                          <span className="text-muted-foreground text-xs italic">
                            {m.valor > 0 ? formatCurrency(m.valor) : 'Registro sem valor'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleExcluir(m)}
                          className="size-8 text-destructive hover:text-destructive"
                          aria-label={`Excluir ${m.descricao}`}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Novo Lançamento */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar Movimentação de Caixa</DialogTitle>
            <DialogDescription>
              Adicione uma entrada (faturamento/recebimento), saída (despesa/compra) ou registro de
              atendimento.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSalvarLancamento} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="mov-tipo">Tipo de Lançamento *</Label>
                <Select
                  value={formTipo}
                  onValueChange={(val: 'entrada' | 'saida' | 'atendimento') => setFormTipo(val)}
                >
                  <SelectTrigger id="mov-tipo" className="bg-background">
                    <SelectValue placeholder="Tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="entrada">Entrada (Receita)</SelectItem>
                    <SelectItem value="saida">Saída (Despesa)</SelectItem>
                    <SelectItem value="atendimento">Atendimento / Visita</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="mov-data">Data *</Label>
                <Input
                  id="mov-data"
                  type="date"
                  value={formData}
                  onChange={(e) => setFormData(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="mov-desc">Descrição do Lançamento *</Label>
              <Input
                id="mov-desc"
                value={formDescricao}
                onChange={(e) => setFormDescricao(e.target.value)}
                placeholder="Ex: Recebimento de serviço, compra de insumos, etc."
                required
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="mov-valor">
                  {formTipo === 'atendimento' ? 'Valor Estimado (R$)' : 'Valor (R$) *'}
                </Label>
                <Input
                  id="mov-valor"
                  type="text"
                  inputMode="decimal"
                  value={formValor}
                  onChange={(e) => setFormValor(e.target.value)}
                  placeholder="0,00"
                  required={formTipo !== 'atendimento'}
                />
              </div>

              <div>
                <Label htmlFor="mov-cat">Categoria</Label>
                <Input
                  id="mov-cat"
                  value={formCategoria}
                  onChange={(e) => setFormCategoria(e.target.value)}
                  placeholder="Ex: Vendas, Suprimentos, Balcão"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="mov-obs">Observações Adicionais</Label>
              <Textarea
                id="mov-obs"
                value={formObservacoes}
                onChange={(e) => setFormObservacoes(e.target.value)}
                placeholder="Detalhes sobre cliente, forma de pagamento ou comprovante..."
                rows={2}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={salvando}>
                {salvando ? 'Salvando...' : 'Lançar no Caixa'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
