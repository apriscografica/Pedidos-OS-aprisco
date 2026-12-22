import { useState, useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ShoppingCart,
  Plus,
  Receipt,
  Wrench,
  Trash2,
  Edit2,
  Calendar,
  CheckCircle,
  Clock,
  XCircle,
  FilePlus,
  Send,
  Building,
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
import { listarPedidos, criarPedido, atualizarPedido, excluirPedido } from '@/services/pedidos'
import { listarClientes } from '@/services/clientes'
import { listarProdutos } from '@/services/produtos'
import { criarOrdemServico } from '@/services/ordensServico'
import { criarMovimentacao } from '@/services/movimentacoes'
import { carregarConfiguracaoEmpresa } from '@/services/configuracoes'
import { ReciboModal } from '@/components/ReciboModal'
import { OrdemServicoModal } from '@/components/OrdemServicoModal'
import type { Pedido, ItemPedido, Cliente, Produto, OrdemServico, EmpresaConfig } from '@/types'

export default function PedidosPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [empresa, setEmpresa] = useState<EmpresaConfig>({ nome: 'Gestão Comercial Integrada' })
  const [loading, setLoading] = useState(true)

  // Modais de Impressão (Recibo 200x140 e OS 96x200)
  const [reciboModalPedido, setReciboModalPedido] = useState<Pedido | null>(null)
  const [osModalOrdem, setOsModalOrdem] = useState<OrdemServico | null>(null)

  // Modal de Criação / Edição do Pedido
  const [novoPedidoOpen, setNovoPedidoOpen] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [pedidoEditandoId, setPedidoEditandoId] = useState<string | null>(null)

  // Campos do Formulário de Pedido
  const [selectedClienteId, setSelectedClienteId] = useState<string>('')
  const [clienteNomeManual, setClienteNomeManual] = useState<string>('')
  const [dataPedido, setDataPedido] = useState<string>(new Date().toISOString().slice(0, 10))
  const [statusPedido, setStatusPedido] = useState<'aberto' | 'concluido' | 'cancelado'>('aberto')
  const [formaPagamento, setFormaPagamento] = useState<string>('Pix')
  const [observacoesPedido, setObservacoesPedido] = useState<string>('')

  // Itens do Pedido (com quantidade e preço editáveis)
  const [itens, setItens] = useState<ItemPedido[]>([])

  // Desconto editável (com recálculo automático do total)
  const [descontoValor, setDescontoValor] = useState<string>('0')

  // Seletor para adicionar novo item ao pedido
  const [produtoSelecionadoId, setProdutoSelecionadoId] = useState<string>('')

  // Modal para Emitir Ordem de Serviço a partir do pedido (Critério 4)
  const [emitirOsModalOpen, setEmitirOsModalOpen] = useState(false)
  const [pedidoParaEmitirOs, setPedidoParaEmitirOs] = useState<Pedido | null>(null)
  const [osPrioridade, setOsPrioridade] = useState<'baixa' | 'normal' | 'alta' | 'urgente'>(
    'normal',
  )
  const [osPrevisao, setOsPrevisao] = useState<string>(new Date().toISOString().slice(0, 10))
  const [osDescricao, setOsDescricao] = useState<string>('')
  const [osResponsavel, setOsResponsavel] = useState<string>('')
  const [osObservacoes, setOsObservacoes] = useState<string>('')
  const [emitindoOs, setEmitindoOs] = useState(false)

  useEffect(() => {
    document.title = 'Pedidos & Recibos | Gestão Comercial'
    carregarTudo()

    if (searchParams.get('novo') === '1') {
      abrirCriarPedido()
      setSearchParams({})
    }
  }, [])

  async function carregarTudo() {
    setLoading(true)
    try {
      const [listaPeds, listaClis, listaProds, emp] = await Promise.all([
        listarPedidos(),
        listarClientes(),
        listarProdutos(),
        carregarConfiguracaoEmpresa(),
      ])
      setPedidos(listaPeds)
      setClientes(listaClis)
      setProdutos(listaProds)
      setEmpresa(emp)
    } catch {
      toast.error('Erro ao carregar pedidos e catálogo.')
    } finally {
      setLoading(false)
    }
  }

  // CÁLCULOS DINÂMICOS AUTOMÁTICOS (Critério 3: preço e desconto editáveis com recálculo do total)
  const subtotalCalculado = useMemo(() => {
    return itens.reduce((acc, item) => acc + (item.subtotal || 0), 0)
  }, [itens])

  const descontoCalculado = useMemo(() => {
    const val = parseFloat(descontoValor.replace(',', '.'))
    return isNaN(val) || val < 0 ? 0 : val
  }, [descontoValor])

  const totalCalculado = useMemo(() => {
    return Math.max(0, subtotalCalculado - descontoCalculado)
  }, [subtotalCalculado, descontoCalculado])

  const abrirCriarPedido = () => {
    setPedidoEditandoId(null)
    setSelectedClienteId('')
    setClienteNomeManual('')
    setDataPedido(new Date().toISOString().slice(0, 10))
    setStatusPedido('aberto')
    setFormaPagamento('Pix')
    setObservacoesPedido('')
    setItens([])
    setDescontoValor('0')
    setProdutoSelecionadoId('')
    setNovoPedidoOpen(true)
  }

  // Adicionar item a partir do catálogo
  const handleAdicionarItemDoCatalogo = () => {
    if (!produtoSelecionadoId) return
    const prod = produtos.find((p) => p.id === produtoSelecionadoId)
    if (!prod) return

    const novoItem: ItemPedido = {
      id: prod.id,
      nome: prod.nome,
      tipo: prod.tipo,
      quantidade: 1,
      preco: prod.preco,
      subtotal: prod.preco,
    }

    setItens((prev) => [...prev, novoItem])
    setProdutoSelecionadoId('')
  }

  // Atualiza quantidade de um item e recalcula subtotal
  const handleQuantidadeChange = (index: number, novaQtdStr: string) => {
    const qtd = Math.max(1, parseInt(novaQtdStr, 10) || 1)
    setItens((prev) => {
      const copy = [...prev]
      const item = copy[index]
      copy[index] = {
        ...item,
        quantidade: qtd,
        subtotal: qtd * item.preco,
      }
      return copy
    })
  }

  // Edição livre do preço unitário com recálculo instantâneo
  const handlePrecoUnitarioChange = (index: number, novoPrecoStr: string) => {
    const preco = Math.max(0, parseFloat(novoPrecoStr.replace(',', '.')) || 0)
    setItens((prev) => {
      const copy = [...prev]
      const item = copy[index]
      copy[index] = {
        ...item,
        preco: preco,
        subtotal: item.quantidade * preco,
      }
      return copy
    })
  }

  // Remover item
  const handleRemoverItem = (index: number) => {
    setItens((prev) => prev.filter((_, idx) => idx !== index))
  }

  // Salvar o Pedido
  const handleSalvarPedido = async (e: React.FormEvent) => {
    e.preventDefault()

    if (itens.length === 0) {
      toast.error('Adicione pelo menos um item ao pedido.')
      return
    }

    // Determina nome do cliente
    let nomeFinal = clienteNomeManual.trim()
    if (selectedClienteId) {
      const cli = clientes.find((c) => c.id === selectedClienteId)
      if (cli) nomeFinal = cli.nome
    }
    if (!nomeFinal) {
      nomeFinal = 'Consumidor Balcão'
    }

    setSalvando(true)
    try {
      if (pedidoEditandoId) {
        const atualizado = await atualizarPedido(pedidoEditandoId, {
          cliente: selectedClienteId || undefined,
          cliente_nome: nomeFinal,
          itens,
          subtotal: subtotalCalculado,
          desconto: descontoCalculado,
          total: totalCalculado,
          data: dataPedido,
          status: statusPedido,
          forma_pagamento: formaPagamento,
          observacoes: observacoesPedido.trim(),
        })
        setPedidos((prev) => prev.map((p) => (p.id === atualizado.id ? atualizado : p)))
        toast.success('Pedido atualizado com sucesso!')
      } else {
        const criado = await criarPedido({
          cliente: selectedClienteId || undefined,
          cliente_nome: nomeFinal,
          itens,
          subtotal: subtotalCalculado,
          desconto: descontoCalculado,
          total: totalCalculado,
          data: dataPedido,
          status: statusPedido,
          forma_pagamento: formaPagamento,
          observacoes: observacoesPedido.trim(),
        })

        // Se o pedido for criado como concluído, já pode lançar uma movimentação automática de entrada no caixa
        if (statusPedido === 'concluido' && totalCalculado > 0) {
          try {
            await criarMovimentacao({
              tipo: 'entrada',
              descricao: `Venda Pedido #${criado.id.slice(0, 8).toUpperCase()} - ${nomeFinal}`,
              valor: totalCalculado,
              data: dataPedido,
              categoria: 'Vendas e Pedidos',
              pedido: criado.id,
            })
          } catch {
            // falha suave se não puder lançar
          }
        }

        setPedidos((prev) => [criado, ...prev])
        toast.success('Pedido criado com sucesso!')

        // Abrir automaticamente o Recibo para conferência e impressão
        setReciboModalPedido(criado)
      }

      setNovoPedidoOpen(false)
    } catch {
      toast.error('Erro ao salvar pedido.')
    } finally {
      setSalvando(false)
    }
  }

  // Excluir Pedido
  const handleExcluirPedido = async (p: Pedido) => {
    if (!window.confirm(`Tem certeza que deseja excluir o pedido #${p.id.slice(0, 8)}?`)) return
    try {
      await excluirPedido(p.id)
      setPedidos((prev) => prev.filter((item) => item.id !== p.id))
      toast.success('Pedido removido com sucesso.')
    } catch {
      toast.error('Erro ao excluir pedido.')
    }
  }

  // Emitir Ordem de Serviço a partir do Pedido (Critério 4)
  const handleAbrirEmitirOs = (pedido: Pedido) => {
    setPedidoParaEmitirOs(pedido)
    setOsPrioridade('normal')
    setOsPrevisao(pedido.data || new Date().toISOString().slice(0, 10))

    // Monta descrição baseada nos itens do pedido
    const itensNomes = Array.isArray(pedido.itens)
      ? pedido.itens.map((it) => `${it.quantidade}x ${it.nome}`).join(', ')
      : 'Itens do pedido'
    setOsDescricao(
      `Execução e entrega referente ao Pedido #${pedido.id.slice(0, 8).toUpperCase()}: ${itensNomes}`,
    )
    setOsResponsavel('')
    setOsObservacoes(pedido.observacoes || '')
    setEmitirOsModalOpen(true)
  }

  const handleConfirmarEmissaoOs = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pedidoParaEmitirOs) return

    setEmitindoOs(true)
    try {
      const numOs = `OS-${Math.floor(1000 + Math.random() * 9000)}`
      const novaOs = await criarOrdemServico({
        pedido: pedidoParaEmitirOs.id,
        numero_os: numOs,
        cliente_nome: pedidoParaEmitirOs.cliente_nome || 'Consumidor',
        prioridade: osPrioridade,
        previsao: osPrevisao,
        status: 'pendente',
        descricao: osDescricao.trim(),
        responsavel: osResponsavel.trim(),
        observacoes: osObservacoes.trim(),
      })

      toast.success(`Ordem de Serviço ${numOs} emitida com sucesso!`)
      setEmitirOsModalOpen(false)

      // Abre o modal de impressão da OS vertical 96x200
      setOsModalOrdem(novaOs)
    } catch {
      toast.error('Erro ao emitir Ordem de Serviço.')
    } finally {
      setEmitindoOs(false)
    }
  }

  const formatCurrency = (val: number | undefined) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0)
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6 max-w-7xl">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-2">
            <ShoppingCart className="size-8 text-primary" />
            Pedidos & Emissão de Recibos
          </h1>
          <p className="text-muted-foreground mt-1">
            Crie pedidos com itens e quantidades, edite preços e descontos livres com recálculo
            automático e imprima o Recibo 200mm×140mm ou emita a OS.
          </p>
        </div>

        <Button onClick={abrirCriarPedido} className="gap-2">
          <Plus className="size-4" />
          <span>Criar Novo Pedido</span>
        </Button>
      </div>

      {/* Lista de Pedidos */}
      <Card className="shadow-sm">
        <CardHeader className="py-3 px-4 bg-muted/20 border-b flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Pedidos Registrados: {pedidos.length}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <p className="p-8 text-center text-sm text-muted-foreground">Carregando pedidos...</p>
          ) : pedidos.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground space-y-3">
              <p>Nenhum pedido lançado no momento.</p>
              <Button onClick={abrirCriarPedido} variant="outline" size="sm">
                Criar o primeiro pedido
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-muted/60 text-muted-foreground border-b">
                  <tr>
                    <th scope="col" className="py-3 px-4">
                      Nº Pedido
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Data
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Cliente
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Status
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Pagamento
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      Subtotal
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      Desconto
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      Total Final
                    </th>
                    <th scope="col" className="py-3 px-4 text-center">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pedidos.map((p) => (
                    <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-foreground">
                        #{p.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="py-3.5 px-4 text-muted-foreground">{p.data || 'Hoje'}</td>
                      <td className="py-3.5 px-4 font-semibold">
                        {p.cliente_nome || 'Consumidor Balcão'}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant={
                            p.status === 'concluido'
                              ? 'default'
                              : p.status === 'cancelado'
                                ? 'destructive'
                                : 'secondary'
                          }
                          className="capitalize text-xs"
                        >
                          {p.status || 'aberto'}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-muted-foreground">
                        {p.forma_pagamento || 'Padrão'}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs text-muted-foreground">
                        {formatCurrency(p.subtotal)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs text-red-600 font-medium">
                        {p.desconto && p.desconto > 0
                          ? `- ${formatCurrency(p.desconto)}`
                          : 'R$ 0,00'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-primary">
                        {formatCurrency(p.total)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Imprimir Recibo Vertical 200mm x 140mm */}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setReciboModalPedido(p)}
                            className="h-8 px-2.5 text-xs gap-1 font-semibold"
                            title="Imprimir Recibo 200mm x 140mm com Logo"
                          >
                            <Receipt className="size-3.5" />
                            <span>Recibo</span>
                          </Button>

                          {/* Emitir Ordem de Serviço */}
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleAbrirEmitirOs(p)}
                            className="h-8 px-2.5 text-xs gap-1"
                            title="Emitir Ordem de Serviço 96mm x 200mm para este pedido"
                          >
                            <Wrench className="size-3.5" />
                            <span>Emitir OS</span>
                          </Button>

                          {/* Excluir Pedido */}
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleExcluirPedido(p)}
                            className="size-8 text-destructive hover:text-destructive"
                            aria-label={`Excluir pedido #${p.id}`}
                            title="Excluir pedido"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de Criação / Edição do Pedido (Critério 3) */}
      <Dialog open={novoPedidoOpen} onOpenChange={setNovoPedidoOpen}>
        <DialogContent className="max-w-3xl max-h-[92vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {pedidoEditandoId ? 'Editar Pedido' : 'Criar Novo Pedido Comercial'}
            </DialogTitle>
            <DialogDescription>
              Selecione o cliente, adicione itens, edite preços ou descontos livremente e o total
              recalcula automaticamente.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSalvarPedido} className="space-y-4 flex-1 overflow-y-auto pr-1">
            {/* Linha 1: Cliente e Data */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <Label htmlFor="pedido-cli">Cliente Cadastrado</Label>
                <Select
                  value={selectedClienteId}
                  onValueChange={(val) => {
                    setSelectedClienteId(val)
                    const cli = clientes.find((c) => c.id === val)
                    if (cli) setClienteNomeManual(cli.nome)
                  }}
                >
                  <SelectTrigger id="pedido-cli" className="bg-background">
                    <SelectValue placeholder="Selecione um cliente (ou digite abaixo)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="balcao">Consumidor Balcão / Avulso</SelectItem>
                    {clientes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nome} {c.contato ? `(${c.contato})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="pedido-cli-nome">Nome para o Recibo / Nota</Label>
                <Input
                  id="pedido-cli-nome"
                  value={clienteNomeManual}
                  onChange={(e) => setClienteNomeManual(e.target.value)}
                  placeholder="Nome do cliente ou empresa"
                />
              </div>
            </div>

            {/* Linha 2: Data, Status e Forma de Pagamento */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label htmlFor="pedido-data">Data do Pedido</Label>
                <Input
                  id="pedido-data"
                  type="date"
                  value={dataPedido}
                  onChange={(e) => setDataPedido(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="pedido-status">Status</Label>
                <Select
                  value={statusPedido}
                  onValueChange={(val: 'aberto' | 'concluido' | 'cancelado') =>
                    setStatusPedido(val)
                  }
                >
                  <SelectTrigger id="pedido-status" className="bg-background">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="aberto">Em Aberto</SelectItem>
                    <SelectItem value="concluido">Concluído (Pago)</SelectItem>
                    <SelectItem value="cancelado">Cancelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="pedido-pagamento">Forma de Pagamento</Label>
                <Input
                  id="pedido-pagamento"
                  value={formaPagamento}
                  onChange={(e) => setFormaPagamento(e.target.value)}
                  placeholder="Pix, Boleto, Cartão, Dinheiro"
                />
              </div>
            </div>

            {/* Seção de Adição de Itens do Catálogo */}
            <div className="border rounded-lg p-3 bg-muted/20 space-y-2">
              <Label
                htmlFor="add-produto"
                className="font-bold text-xs uppercase tracking-wider block text-muted-foreground"
              >
                Adicionar Produtos ou Serviços ao Pedido
              </Label>
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <div className="flex-1 w-full">
                  <Select
                    value={produtoSelecionadoId}
                    onValueChange={(val) => setProdutoSelecionadoId(val)}
                  >
                    <SelectTrigger id="add-produto" className="bg-background">
                      <SelectValue placeholder="Selecione um item do catálogo..." />
                    </SelectTrigger>
                    <SelectContent>
                      {produtos.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          [{p.tipo.toUpperCase()}] {p.nome} — {formatCurrency(p.preco)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleAdicionarItemDoCatalogo}
                  disabled={!produtoSelecionadoId}
                  className="w-full sm:w-auto gap-1"
                >
                  <Plus className="size-4" />
                  <span>Adicionar Item</span>
                </Button>
              </div>
            </div>

            {/* Tabela de Itens Selecionados com Quantidade e Preço Editáveis (Critério 3) */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                Itens do Pedido (Quantidade e Preço Editáveis com Recálculo):
              </p>

              {itens.length === 0 ? (
                <div className="p-6 text-center border border-dashed rounded-lg text-muted-foreground text-xs italic">
                  Nenhum item adicionado ainda. Selecione um item acima para compor o pedido.
                </div>
              ) : (
                <div className="border rounded-lg overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted/60 text-muted-foreground uppercase border-b">
                      <tr>
                        <th className="py-2 px-3">Item</th>
                        <th className="py-2 px-2 text-center w-20">Qtd</th>
                        <th className="py-2 px-2 text-right w-28">Preço Unit. (R$)</th>
                        <th className="py-2 px-3 text-right w-28">Subtotal</th>
                        <th className="py-2 px-2 text-center w-12">Remover</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {itens.map((item, idx) => (
                        <tr key={idx} className="hover:bg-muted/20">
                          <td className="py-2 px-3 font-semibold">
                            {item.nome}
                            <span className="text-[10px] text-muted-foreground ml-1.5 capitalize">
                              ({item.tipo})
                            </span>
                          </td>
                          <td className="py-2 px-2 text-center">
                            <Input
                              type="number"
                              min="1"
                              value={item.quantidade}
                              onChange={(e) => handleQuantidadeChange(idx, e.target.value)}
                              className="h-8 w-16 text-center mx-auto text-xs"
                              aria-label={`Quantidade de ${item.nome}`}
                            />
                          </td>
                          <td className="py-2 px-2 text-right">
                            <Input
                              type="text"
                              inputMode="decimal"
                              value={item.preco}
                              onChange={(e) => handlePrecoUnitarioChange(idx, e.target.value)}
                              className="h-8 w-24 text-right ml-auto text-xs"
                              aria-label={`Preço unitário de ${item.nome}`}
                            />
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-foreground">
                            {formatCurrency(item.subtotal)}
                          </td>
                          <td className="py-2 px-2 text-center">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRemoverItem(idx)}
                              className="size-7 text-destructive hover:text-destructive"
                              aria-label={`Remover ${item.nome}`}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Subtotais, Desconto Editável e Total Final com Recálculo */}
            <div className="bg-muted/30 p-3 rounded-lg border space-y-2">
              <div className="flex justify-between items-center text-sm text-muted-foreground">
                <span>Subtotal dos Itens:</span>
                <span className="font-semibold text-foreground">
                  {formatCurrency(subtotalCalculado)}
                </span>
              </div>

              <div className="flex justify-between items-center text-sm">
                <Label
                  htmlFor="pedido-desc"
                  className="text-red-700 dark:text-red-400 font-semibold"
                >
                  Desconto Concedido (R$):
                </Label>
                <Input
                  id="pedido-desc"
                  type="text"
                  inputMode="decimal"
                  value={descontoValor}
                  onChange={(e) => setDescontoValor(e.target.value)}
                  className="h-8 w-32 text-right text-xs font-bold text-red-600"
                  placeholder="0,00"
                />
              </div>

              <div className="flex justify-between items-center text-base font-extrabold border-t pt-2 text-primary">
                <span>TOTAL A PAGAR:</span>
                <span className="text-xl">{formatCurrency(totalCalculado)}</span>
              </div>
            </div>

            {/* Observações */}
            <div>
              <Label htmlFor="pedido-obs">Observações do Pedido / Condições</Label>
              <Textarea
                id="pedido-obs"
                value={observacoesPedido}
                onChange={(e) => setObservacoesPedido(e.target.value)}
                placeholder="Prazo de entrega, detalhes técnicos ou instruções adicionais..."
                rows={2}
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setNovoPedidoOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={salvando} className="gap-2">
                <Receipt className="size-4" />
                <span>{salvando ? 'Salvando...' : 'Salvar Pedido & Gerar Recibo'}</span>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal para Emitir Ordem de Serviço a partir do Pedido (Critério 4) */}
      <Dialog open={emitirOsModalOpen} onOpenChange={setEmitirOsModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wrench className="size-5 text-primary" />
              Emitir Ordem de Serviço
            </DialogTitle>
            <DialogDescription>
              Emita a OS a partir do pedido selecionado com prioridade, previsão e envio para a Fila
              de Produção.
            </DialogDescription>
          </DialogHeader>

          {pedidoParaEmitirOs && (
            <form onSubmit={handleConfirmarEmissaoOs} className="space-y-4 pt-2">
              <div className="p-2.5 bg-muted/40 rounded border text-xs">
                <p>
                  <strong>Pedido:</strong> #{pedidoParaEmitirOs.id.slice(0, 8).toUpperCase()} •{' '}
                  <strong>Cliente:</strong> {pedidoParaEmitirOs.cliente_nome}
                </p>
                <p className="text-muted-foreground mt-0.5">
                  <strong>Total:</strong> {formatCurrency(pedidoParaEmitirOs.total)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="os-prio">Prioridade *</Label>
                  <Select
                    value={osPrioridade}
                    onValueChange={(val: 'baixa' | 'normal' | 'alta' | 'urgente') =>
                      setOsPrioridade(val)
                    }
                  >
                    <SelectTrigger id="os-prio" className="bg-background">
                      <SelectValue placeholder="Prioridade" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="baixa">Baixa</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="alta">Alta</SelectItem>
                      <SelectItem value="urgente">Urgente</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="os-prev">Previsão de Entrega *</Label>
                  <Input
                    id="os-prev"
                    type="date"
                    value={osPrevisao}
                    onChange={(e) => setOsPrevisao(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="os-resp">Responsável Técnico / Operador</Label>
                <Input
                  id="os-resp"
                  value={osResponsavel}
                  onChange={(e) => setOsResponsavel(e.target.value)}
                  placeholder="Nome do técnico encarregado"
                />
              </div>

              <div>
                <Label htmlFor="os-desc">Descrição do Trabalho / Serviços *</Label>
                <Textarea
                  id="os-desc"
                  value={osDescricao}
                  onChange={(e) => setOsDescricao(e.target.value)}
                  placeholder="Instruções para o corte, usinagem, montagem ou acabamento..."
                  rows={3}
                  required
                />
              </div>

              <div>
                <Label htmlFor="os-obs">Observações de Produção</Label>
                <Textarea
                  id="os-obs"
                  value={osObservacoes}
                  onChange={(e) => setOsObservacoes(e.target.value)}
                  placeholder="Avisos sobre tolerâncias, materiais ou cuidados..."
                  rows={2}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button type="button" variant="outline" onClick={() => setEmitirOsModalOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={emitindoOs} className="gap-2">
                  <Wrench className="size-4" />
                  <span>{emitindoOs ? 'Emitindo...' : 'Emitir e Imprimir OS (96×200mm)'}</span>
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal de Impressão do Recibo Vertical 200mm × 140mm (Critério 3) */}
      <ReciboModal
        pedido={reciboModalPedido}
        empresa={empresa}
        open={Boolean(reciboModalPedido)}
        onClose={() => setReciboModalPedido(null)}
      />

      {/* Modal de Impressão da Ordem de Serviço Vertical 96mm × 200mm (Critério 4) */}
      <OrdemServicoModal
        ordemServico={osModalOrdem}
        empresa={empresa}
        open={Boolean(osModalOrdem)}
        onClose={() => setOsModalOrdem(null)}
      />
    </div>
  )
}
