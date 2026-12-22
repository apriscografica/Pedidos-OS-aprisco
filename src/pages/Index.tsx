import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  ShoppingCart,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Users,
  Package,
  Wrench,
  FileSpreadsheet,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  Receipt,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { listarPedidos } from '@/services/pedidos'
import { listarMovimentacoes } from '@/services/movimentacoes'
import { listarClientes } from '@/services/clientes'
import { listarProdutos } from '@/services/produtos'
import { listarOrdensServico } from '@/services/ordensServico'
import { carregarConfiguracaoEmpresa } from '@/services/configuracoes'
import { ReciboModal } from '@/components/ReciboModal'
import { OrdemServicoModal } from '@/components/OrdemServicoModal'
import type { Pedido, Movimentacao, OrdemServico, EmpresaConfig } from '@/types'

export default function PainelIndex() {
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [movimentacoes, setMovimentacoes] = useState<Movimentacao[]>([])
  const [ordensServico, setOrdensServico] = useState<OrdemServico[]>([])
  const [totalClientes, setTotalClientes] = useState<number>(0)
  const [totalProdutos, setTotalProdutos] = useState<number>(0)
  const [empresa, setEmpresa] = useState<EmpresaConfig>({ nome: 'Gestão Comercial Integrada' })
  const [loading, setLoading] = useState(true)

  // Modais de Impressão Rápida
  const [reciboModalPedido, setReciboModalPedido] = useState<Pedido | null>(null)
  const [osModalOrdem, setOsModalOrdem] = useState<OrdemServico | null>(null)

  useEffect(() => {
    document.title = 'Painel de Gestão Comercial Integrada'

    async function loadData() {
      try {
        const [peds, movs, oss, clis, prods, emp] = await Promise.all([
          listarPedidos(),
          listarMovimentacoes(),
          listarOrdensServico(),
          listarClientes(),
          listarProdutos(),
          carregarConfiguracaoEmpresa(),
        ])
        setPedidos(peds)
        setMovimentacoes(movs)
        setOrdensServico(oss)
        setTotalClientes(clis.length)
        setTotalProdutos(prods.length)
        setEmpresa(emp)
      } catch (err) {
        console.error('Erro ao carregar dados do painel:', err)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  // Métricas Calculadas
  const totalEmPedidos = pedidos.reduce((acc, p) => acc + (p.total || 0), 0)

  const totalEntradasCaixa = movimentacoes
    .filter((m) => m.tipo === 'entrada')
    .reduce((acc, m) => acc + (m.valor || 0), 0)

  const totalSaidasCaixa = movimentacoes
    .filter((m) => m.tipo === 'saida')
    .reduce((acc, m) => acc + (m.valor || 0), 0)

  const saldoCaixa = totalEntradasCaixa - totalSaidasCaixa

  const osPendentes = ordensServico.filter((os) => os.status === 'pendente').length
  const osEmExecucao = ordensServico.filter((os) => os.status === 'em_execucao').length
  const osConcluidas = ordensServico.filter((os) => os.status === 'concluida').length

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-8 max-w-7xl">
      {/* Topo / Boas-vindas e Ações Rápidas */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Painel de Gestão Comercial</h1>
          <p className="text-muted-foreground mt-1">
            Visão geral de pedidos, fluxo de caixa, fila de ordens de serviço e catálogo comercial.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button asChild className="gap-2">
            <Link to="/pedidos?novo=1">
              <PlusCircle className="size-4" />
              <span>Novo Pedido</span>
            </Link>
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link to="/movimentacoes">
              <DollarSign className="size-4" />
              <span>Lançar no Caixa</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Cards de Indicadores Principais (Critério 1: Total em Pedidos, Saldo e Resumo de Caixa) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total em Pedidos */}
        <Card className="border-l-4 border-l-primary shadow-sm hover:shadow transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-semibold text-muted-foreground">
              Total em Pedidos
            </CardTitle>
            <div className="p-2 bg-primary/10 rounded-full text-primary">
              <ShoppingCart className="size-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight">
              {formatCurrency(totalEmPedidos)}
            </div>
            <p className="text-xs text-muted-foreground mt-1 flex items-center justify-between">
              <span>{pedidos.length} pedidos registrados</span>
              <Link
                to="/pedidos"
                className="text-primary hover:underline font-medium inline-flex items-center gap-1"
              >
                Ver todos <ArrowRight className="size-3" />
              </Link>
            </p>
          </CardContent>
        </Card>

        {/* Saldo de Caixa */}
        <Card
          className={`border-l-4 shadow-sm hover:shadow transition-shadow ${saldoCaixa >= 0 ? 'border-l-emerald-500' : 'border-l-red-500'}`}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-semibold text-muted-foreground">
              Saldo Atual em Caixa
            </CardTitle>
            <div
              className={`p-2 rounded-full ${saldoCaixa >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}
            >
              <DollarSign className="size-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold tracking-tight ${saldoCaixa >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}
            >
              {formatCurrency(saldoCaixa)}
            </div>
            <p className="text-xs text-muted-foreground mt-1 flex items-center justify-between">
              <span>Diferença entradas e saídas</span>
              <Link
                to="/movimentacoes"
                className="text-primary hover:underline font-medium inline-flex items-center gap-1"
              >
                Extrato <ArrowRight className="size-3" />
              </Link>
            </p>
          </CardContent>
        </Card>

        {/* Entradas de Caixa */}
        <Card className="border-l-4 border-l-emerald-600 shadow-sm hover:shadow transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-semibold text-muted-foreground">
              Entradas de Caixa
            </CardTitle>
            <div className="p-2 bg-emerald-50 rounded-full text-emerald-600">
              <TrendingUp className="size-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
              {formatCurrency(totalEntradasCaixa)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Recebimentos e faturamentos</p>
          </CardContent>
        </Card>

        {/* Saídas de Caixa */}
        <Card className="border-l-4 border-l-red-600 shadow-sm hover:shadow transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-semibold text-muted-foreground">
              Saídas de Caixa
            </CardTitle>
            <div className="p-2 bg-red-50 rounded-full text-red-600">
              <TrendingDown className="size-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight text-red-600 dark:text-red-400">
              {formatCurrency(totalSaidasCaixa)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Despesas e pagamentos efetuados</p>
          </CardContent>
        </Card>
      </div>

      {/* Seção Intermediária: Status da Fila de Produção e Atalhos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Fila de Produção de OS */}
        <Card className="lg:col-span-2 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Wrench className="size-5 text-primary" />
                Fila de Produção (Ordens de Serviço)
              </CardTitle>
              <CardDescription>
                Acompanhe o andamento das ordens emitidas a partir dos pedidos
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/fila-producao">Ver Fila Completa</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="bg-amber-50 border border-amber-200 dark:bg-amber-950/20 dark:border-amber-900 rounded-lg p-3 text-center">
                <div className="flex items-center justify-center gap-1.5 text-amber-800 dark:text-amber-400 text-xs font-semibold uppercase">
                  <Clock className="size-4" /> Pendente
                </div>
                <div className="text-2xl font-extrabold text-amber-900 dark:text-amber-200 mt-1">
                  {osPendentes}
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 dark:bg-blue-950/20 dark:border-blue-900 rounded-lg p-3 text-center">
                <div className="flex items-center justify-center gap-1.5 text-blue-800 dark:text-blue-400 text-xs font-semibold uppercase">
                  <Wrench className="size-4" /> Em Execução
                </div>
                <div className="text-2xl font-extrabold text-blue-900 dark:text-blue-200 mt-1">
                  {osEmExecucao}
                </div>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900 rounded-lg p-3 text-center">
                <div className="flex items-center justify-center gap-1.5 text-emerald-800 dark:text-emerald-400 text-xs font-semibold uppercase">
                  <CheckCircle2 className="size-4" /> Concluída
                </div>
                <div className="text-2xl font-extrabold text-emerald-900 dark:text-emerald-200 mt-1">
                  {osConcluidas}
                </div>
              </div>
            </div>

            {/* Últimas Ordens de Serviço */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Últimas OS Emitidas:
              </p>
              {ordensServico.length === 0 ? (
                <p className="text-sm text-muted-foreground italic py-2">
                  Nenhuma Ordem de Serviço cadastrada ainda.
                </p>
              ) : (
                <div className="divide-y rounded-md border">
                  {ordensServico.slice(0, 4).map((os) => (
                    <div
                      key={os.id}
                      className="p-3 flex items-center justify-between text-sm hover:bg-muted/30"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold">
                            {os.numero_os || `OS-${os.id.slice(0, 6)}`}
                          </span>
                          <Badge
                            variant={
                              os.status === 'concluida'
                                ? 'default'
                                : os.status === 'em_execucao'
                                  ? 'secondary'
                                  : 'outline'
                            }
                            className="text-[10px]"
                          >
                            {os.status === 'em_execucao'
                              ? 'Em Execução'
                              : os.status === 'concluida'
                                ? 'Concluída'
                                : 'Pendente'}
                          </Badge>
                          <span className="text-xs text-muted-foreground font-mono">
                            Prioridade: {os.prioridade}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Cliente:{' '}
                          <strong className="text-foreground">
                            {os.cliente_nome || 'Não informado'}
                          </strong>{' '}
                          • Previsão: {os.previsao || 'Sem data'}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setOsModalOrdem(os)}
                        className="text-xs gap-1"
                        title="Imprimir OS em 96mm x 200mm"
                      >
                        <Wrench className="size-3.5" />
                        <span>Ver OS</span>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Resumo do Catálogo e Exportação */}
        <Card className="shadow-sm flex flex-col justify-between">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-bold">Acesso Rápido</CardTitle>
            <CardDescription>Controle cadastral e alimentação para o Access</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 bg-muted/40 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Users className="size-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-semibold">Clientes Cadastrados</p>
                  <p className="text-xs text-muted-foreground">Histórico de pedidos vinculado</p>
                </div>
              </div>
              <span className="text-xl font-bold">{totalClientes}</span>
            </div>

            <div className="p-3 bg-muted/40 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Package className="size-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-semibold">Produtos & Serviços</p>
                  <p className="text-xs text-muted-foreground">Itens para montar orçamentos</p>
                </div>
              </div>
              <span className="text-xl font-bold">{totalProdutos}</span>
            </div>

            <div className="border border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20 dark:border-emerald-900 rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-sm">
                <FileSpreadsheet className="size-4" />
                Integração Microsoft Access
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Exporte todo o banco de dados atualizado em uma planilha <strong>.xlsx</strong>{' '}
                contendo abas estruturadas de Clientes, Produtos, Pedidos, OS e Movimentações.
              </p>
              <Button asChild variant="outline" size="sm" className="w-full text-xs font-medium">
                <Link to="/movimentacoes">Ir para Exportação de Dados</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pedidos Recentes com Acesso Direto ao Recibo (Critério 1 e 3) */}
      <Card className="shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Receipt className="size-5 text-primary" />
              Pedidos Recentes & Emissão de Recibos
            </CardTitle>
            <CardDescription>
              Acompanhe os pedidos concluídos ou em aberto e imprima o recibo vertical 200mm × 140mm
            </CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/pedidos">Ver Todos os Pedidos</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground py-4">Carregando pedidos...</p>
          ) : pedidos.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>Nenhum pedido lançado ainda.</p>
              <Button asChild size="sm" className="mt-3">
                <Link to="/pedidos?novo=1">Criar Primeiro Pedido</Link>
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-muted text-muted-foreground border-y">
                  <tr>
                    <th scope="col" className="py-2.5 px-3">
                      Nº Pedido
                    </th>
                    <th scope="col" className="py-2.5 px-3">
                      Data
                    </th>
                    <th scope="col" className="py-2.5 px-3">
                      Cliente
                    </th>
                    <th scope="col" className="py-2.5 px-3">
                      Status
                    </th>
                    <th scope="col" className="py-2.5 px-3 text-right">
                      Total
                    </th>
                    <th scope="col" className="py-2.5 px-3 text-center">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pedidos.slice(0, 6).map((pedido) => (
                    <tr key={pedido.id} className="hover:bg-muted/40 transition-colors">
                      <td className="py-3 px-3 font-semibold font-mono">
                        #{pedido.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="py-3 px-3 text-muted-foreground">{pedido.data || 'Hoje'}</td>
                      <td className="py-3 px-3 font-medium">
                        {pedido.cliente_nome || 'Consumidor Balcão'}
                      </td>
                      <td className="py-3 px-3">
                        <Badge
                          variant={
                            pedido.status === 'concluido'
                              ? 'default'
                              : pedido.status === 'cancelado'
                                ? 'destructive'
                                : 'secondary'
                          }
                          className="text-xs capitalize"
                        >
                          {pedido.status || 'aberto'}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-right font-bold">
                        {formatCurrency(pedido.total)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 px-2.5 text-xs gap-1"
                            onClick={() => setReciboModalPedido(pedido)}
                            aria-label={`Imprimir recibo do pedido #${pedido.id.slice(0, 8)}`}
                            title="Imprimir recibo vertical 200mm x 140mm com espaço para logo"
                          >
                            <Receipt className="size-3.5" />
                            <span>Recibo</span>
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

      {/* Modais de Impressão Acoplados */}
      <ReciboModal
        pedido={reciboModalPedido}
        empresa={empresa}
        open={Boolean(reciboModalPedido)}
        onClose={() => setReciboModalPedido(null)}
      />

      <OrdemServicoModal
        ordemServico={osModalOrdem}
        empresa={empresa}
        open={Boolean(osModalOrdem)}
        onClose={() => setOsModalOrdem(null)}
      />
    </div>
  )
}
